//! HTTP katmanı: parametre doğrulama ve ortak yanıt zarfı.

use std::sync::Arc;

use axum::{
    Json,
    extract::{FromRequestParts, Query, State, rejection::JsonRejection},
    http::request::Parts,
};
use chrono::{Datelike, Duration, NaiveDate, Utc};
use serde::{Deserialize, Serialize, de::DeserializeOwned};

use crate::{
    errors::ApiError,
    models::{
        CalendarEvent, Category, CustomFeed, Earthquake, Envelope, EventKind, Game, GameDeal,
        GamePrice, Giveaway, Happening, Items, Meta, NewsItem, Place, PricePoint, SourceRef,
        SourceStatus, Topic, TopicTrend, Weather,
    },
    providers::feed::normalize,
    services::{
        App, ProviderReport,
        ai::AiOverview,
        all_failed,
        dashboard::Dashboard,
        economy::{Economy, history_factor},
        f1::Formula1,
        istanbul_date, merge_statuses,
        news::{Hidden, NewsFilter, Publisher},
        screen::Screen,
        search::{SearchResults, SearchType},
        social::Platform,
        sports::League,
        stories,
        summary::SummaryState,
        trending,
    },
};

type Shared = State<Arc<App>>;
type Reply<T> = Result<Json<Envelope<T>>, ApiError>;

/// axum'un düz metin hatası yerine ortak hata zarfını döndüren sorgu okuyucu.
pub struct Params<T>(pub T);

impl<S: Send + Sync, T: DeserializeOwned> FromRequestParts<S> for Params<T> {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, _: &S) -> Result<Self, ApiError> {
        Query::<T>::try_from_uri(&parts.uri)
            .map(|Query(value)| Self(value))
            .map_err(|e| ApiError::InvalidParameter(e.body_text()))
    }
}

fn reply<T>(data: T, sources: Vec<SourceStatus>) -> Reply<T> {
    Ok(Json(Envelope {
        data: Some(data),
        meta: Meta::new(sources),
        error: None,
    }))
}

/// Hiçbir kaynaktan veri alınamadıysa boş liste yerine hata döner.
fn reply_or_upstream<T>(data: T, sources: Vec<SourceStatus>) -> Reply<T> {
    if all_failed(&sources) {
        return Err(ApiError::Upstream(sources));
    }
    reply(data, sources)
}

fn invalid<T>(message: &str) -> Result<T, ApiError> {
    Err(ApiError::InvalidParameter(message.into()))
}

fn check_range(from: Option<NaiveDate>, to: Option<NaiveDate>) -> Result<(), ApiError> {
    if [from, to]
        .iter()
        .flatten()
        .any(|d| !(1900..=2100).contains(&d.year()))
    {
        return invalid("tarih 1900 ile 2100 arasında olmalı");
    }
    match (from, to) {
        (Some(from), Some(to)) if from > to => invalid("from, to tarihinden sonra olamaz"),
        _ => Ok(()),
    }
}

fn check_query(query: &str) -> Result<&str, ApiError> {
    let query = query.trim();
    match query.chars().count() {
        2..=100 => Ok(query),
        _ => invalid("q 2 ile 100 karakter arasında olmalı"),
    }
}

/// Formlardan gelen `source=` gibi boş değerler filtre sayılmaz.
fn non_empty(value: Option<String>) -> Option<String> {
    value.map(|v| v.trim().to_owned()).filter(|v| !v.is_empty())
}

fn id_list(value: Option<String>) -> Vec<String> {
    non_empty(value)
        .map(|ids| ids.split(',').map(|id| id.trim().to_owned()).collect())
        .unwrap_or_default()
}

const MAX_WORDS: usize = 50;

/// Virgülle ayrılmış kelime ya da söz öbekleri.
fn word_list(value: Option<String>) -> Result<Vec<String>, ApiError> {
    let words = id_list(value);
    if words.len() > MAX_WORDS {
        return invalid("en çok 50 kelime verilebilir");
    }
    for word in &words {
        check_query(word)?;
    }
    Ok(words)
}

/// `exclude`: kapatılan yayıncılar; `aa` her yerde, `sports:aa` yalnızca o kategoride.
/// `mute`: haberleri gizlenecek kelimeler.
#[derive(Deserialize)]
pub struct HiddenParams {
    exclude: Option<String>,
    mute: Option<String>,
}

impl HiddenParams {
    fn hidden(self) -> Result<Hidden, ApiError> {
        Ok(Hidden {
            sources: id_list(self.exclude),
            words: word_list(self.mute)?,
        })
    }
}

#[derive(Serialize)]
pub struct HealthData {
    status: &'static str,
    version: &'static str,
    uptime_seconds: u64,
}

pub async fn health(State(app): Shared) -> Reply<HealthData> {
    reply(
        HealthData {
            status: "ok",
            version: env!("CARGO_PKG_VERSION"),
            uptime_seconds: app.started.elapsed().as_secs(),
        },
        vec![],
    )
}

#[derive(Serialize)]
pub struct Providers {
    providers: Vec<ProviderReport>,
}

pub async fn providers_status(State(app): Shared) -> Reply<Providers> {
    let providers = app.provider_reports();
    reply(Providers { providers }, vec![])
}

#[derive(Deserialize)]
pub struct DashboardParams {
    exclude: Option<String>,
    mute: Option<String>,
    #[serde(default)]
    group: bool,
}

pub async fn dashboard(
    State(app): Shared,
    Params(params): Params<DashboardParams>,
) -> Reply<Dashboard> {
    let hidden = Hidden {
        sources: id_list(params.exclude),
        words: word_list(params.mute)?,
    };
    let (data, sources) = app.dashboard(&hidden, params.group).await;
    reply(data, sources)
}

#[derive(Deserialize)]
pub struct NewsParams {
    category: Option<Category>,
    topic: Option<Topic>,
    source: Option<String>,
    exclude: Option<String>,
    mute: Option<String>,
    /// Takip edilen kelimeler; en az biri geçen haberler.
    any: Option<String>,
    /// `true`: aynı olayı anlatan haberler tek kayıtta birleşir.
    #[serde(default)]
    group: bool,
    q: Option<String>,
    from: Option<NaiveDate>,
    to: Option<NaiveDate>,
    limit: Option<usize>,
    offset: Option<usize>,
}

#[derive(Serialize)]
pub struct NewsPage {
    items: Vec<NewsItem>,
    total: usize,
    available_sources: Vec<SourceRef>,
}

async fn news_page(app: &App, params: NewsParams) -> Reply<NewsPage> {
    check_range(params.from, params.to)?;
    let limit = params.limit.unwrap_or(30);
    if !(1..=100).contains(&limit) {
        return invalid("limit 1 ile 100 arasında olmalı");
    }
    let query = non_empty(params.q);
    if let Some(query) = &query {
        check_query(query)?;
    }
    let filter = NewsFilter {
        category: params.category,
        topic: params.topic,
        source: non_empty(params.source),
        query,
        from: params.from,
        to: params.to,
        any: word_list(params.any)?,
        hidden: Hidden {
            sources: id_list(params.exclude),
            words: word_list(params.mute)?,
        },
    };
    let (items, available_sources, sources) = app.filtered_news(&filter).await;
    let items = if params.group {
        stories::group(items)
    } else {
        items
    };
    let total = items.len();
    let items = items
        .into_iter()
        .skip(params.offset.unwrap_or(0))
        .take(limit)
        .collect();
    reply_or_upstream(
        NewsPage {
            items,
            total,
            available_sources,
        },
        sources,
    )
}

pub async fn news(State(app): Shared, Params(params): Params<NewsParams>) -> Reply<NewsPage> {
    news_page(&app, params).await
}

pub async fn technology(
    State(app): Shared,
    Params(mut params): Params<NewsParams>,
) -> Reply<NewsPage> {
    params.category = Some(Category::Technology);
    news_page(&app, params).await
}

#[derive(Deserialize)]
pub struct FeedParams {
    #[serde(default)]
    url: String,
    mute: Option<String>,
}

pub async fn feed(State(app): Shared, Params(params): Params<FeedParams>) -> Reply<CustomFeed> {
    if params.url.len() > 2000 {
        return invalid("url en çok 2000 karakter olabilir");
    }
    let Some(url) = normalize(&params.url) else {
        return invalid("geçerli bir site veya RSS adresi yazın");
    };
    let hidden = Hidden {
        words: word_list(params.mute)?,
        ..Hidden::default()
    };
    let feed = app.custom_feed(&url).await;
    match feed.value {
        Some(value) => {
            let mut value = Arc::unwrap_or_clone(value);
            value.items.retain(|item| !hidden.mutes(&item.title));
            reply(value, vec![feed.status])
        }
        None => Err(ApiError::Upstream(vec![feed.status])),
    }
}

#[derive(Serialize)]
pub struct Publishers {
    publishers: Vec<Publisher>,
}

pub async fn news_sources(State(app): Shared) -> Reply<Publishers> {
    let publishers = app.publishers();
    reply(Publishers { publishers }, vec![])
}

#[derive(Serialize)]
pub struct Topics {
    topics: Vec<TopicTrend>,
}

pub async fn news_trending(State(app): Shared) -> Reply<Topics> {
    let (news, sources) = app.news(None, &Hidden::default()).await;
    let topics = trending::compute(&news, Utc::now(), 20);
    reply_or_upstream(Topics { topics }, sources)
}

#[derive(Serialize)]
pub struct GamesOverview {
    news: Vec<NewsItem>,
    new_releases: Vec<Game>,
    top_sellers: Vec<Game>,
}

pub async fn games(
    State(app): Shared,
    Params(params): Params<HiddenParams>,
) -> Reply<GamesOverview> {
    let hidden = params.hidden()?;
    let ((news, mut sources), featured) =
        tokio::join!(app.news(Some(Category::Gaming), &hidden), app.featured());
    sources.push(featured.status);
    let (new_releases, top_sellers) = featured
        .value
        .map(|f| (f.new_releases.clone(), f.top_sellers.clone()))
        .unwrap_or_default();
    reply_or_upstream(
        GamesOverview {
            news: news.into_iter().take(30).collect(),
            new_releases,
            top_sellers,
        },
        sources,
    )
}

pub async fn games_free(State(app): Shared) -> Reply<Items<Giveaway>> {
    let (items, sources) = app.giveaways().await;
    reply_or_upstream(Items { items }, sources)
}

pub async fn games_upcoming(State(app): Shared) -> Reply<Items<Game>> {
    let (items, sources) = app.upcoming_games().await;
    reply_or_upstream(Items { items }, sources)
}

pub async fn games_deals(State(app): Shared) -> Reply<Items<GameDeal>> {
    let (items, sources) = app.deals().await;
    reply_or_upstream(Items { items }, sources)
}

#[derive(Deserialize)]
pub struct GamePricesParams {
    ids: Option<String>,
}

pub async fn games_prices(
    State(app): Shared,
    Params(params): Params<GamePricesParams>,
) -> Reply<Items<GamePrice>> {
    let mut ids = id_list(params.ids);
    ids.sort();
    ids.dedup();
    // 25, CheapShark'ın tek istekte kabul ettiği en yüksek sayıdır.
    let is_id = |id: &String| id.len() <= 10 && id.bytes().all(|b| b.is_ascii_digit());
    if !(1..=25).contains(&ids.len()) || !ids.iter().all(is_id) {
        return invalid("ids 1 ile 25 arası oyun kimliği olmalı");
    }
    let (items, source) = app.game_prices(&ids).await;
    reply_or_upstream(Items { items }, vec![source])
}

#[derive(Deserialize)]
pub struct QueryParams {
    #[serde(default)]
    q: String,
}

#[derive(Serialize)]
pub struct GameSearch {
    games: Vec<Game>,
    prices: Vec<GamePrice>,
}

pub async fn games_search(
    State(app): Shared,
    Params(params): Params<QueryParams>,
) -> Reply<GameSearch> {
    let query = check_query(&params.q)?;
    let (games, prices, sources) = app.search_games(query).await;
    reply_or_upstream(GameSearch { games, prices }, sources)
}

#[derive(Deserialize)]
pub struct CalendarParams {
    from: Option<NaiveDate>,
    to: Option<NaiveDate>,
    kind: Option<EventKind>,
}

pub async fn calendar(
    State(app): Shared,
    Params(params): Params<CalendarParams>,
) -> Reply<Items<CalendarEvent>> {
    check_range(params.from, params.to)?;
    let from = params.from.unwrap_or_else(|| istanbul_date(Utc::now()));
    let to = params.to.unwrap_or(from + Duration::days(365));
    check_range(Some(from), Some(to))?;
    if to - from > Duration::days(731) {
        return invalid("takvim aralığı en çok iki yıl olabilir");
    }
    let (items, sources) = app.calendar(from, to, params.kind).await;
    // Kendi veri setimiz her zaman vardır; yalnızca sonuç boşken kaynak hatası öne çıkar.
    if items.is_empty() {
        return reply_or_upstream(Items { items }, sources);
    }
    reply(Items { items }, sources)
}

#[derive(Deserialize)]
pub struct SearchParams {
    #[serde(default)]
    q: String,
    #[serde(rename = "type")]
    types: Option<String>,
    category: Option<Category>,
    source: Option<String>,
    exclude: Option<String>,
    from: Option<NaiveDate>,
    to: Option<NaiveDate>,
}

pub async fn search(
    State(app): Shared,
    Params(params): Params<SearchParams>,
) -> Reply<SearchResults> {
    let query = check_query(&params.q)?;
    check_range(params.from, params.to)?;
    let types = match non_empty(params.types) {
        None => SearchType::ALL.to_vec(),
        Some(list) => {
            let parsed: Option<Vec<_>> = list
                .split(',')
                .map(|t| SearchType::parse(t.trim()))
                .collect();
            match parsed {
                Some(types) => types,
                None => return invalid("type: news, games, deals, giveaways, calendar"),
            }
        }
    };
    let filter = NewsFilter {
        category: params.category,
        source: non_empty(params.source),
        from: params.from,
        to: params.to,
        hidden: Hidden {
            sources: id_list(params.exclude),
            ..Hidden::default()
        },
        ..NewsFilter::default()
    };
    let (results, sources) = app.search(query, &types, filter).await;
    reply(results, merge_statuses(sources))
}

#[derive(Serialize)]
pub struct Social {
    platforms: Vec<Platform>,
}

pub async fn social(State(app): Shared) -> Reply<Social> {
    let (platforms, sources) = app.social().await;
    reply_or_upstream(Social { platforms }, sources)
}

pub async fn ai(State(app): Shared, Params(params): Params<HiddenParams>) -> Reply<AiOverview> {
    let (overview, sources) = app.ai(&params.hidden()?).await;
    reply_or_upstream(overview, sources)
}

pub async fn economy(State(app): Shared) -> Reply<Economy> {
    let (economy, sources) = app.economy().await;
    reply_or_upstream(economy, sources)
}

#[derive(Deserialize)]
pub struct HistoryParams {
    #[serde(default)]
    code: String,
    days: Option<i64>,
}

pub async fn economy_history(
    State(app): Shared,
    Params(params): Params<HistoryParams>,
) -> Reply<Items<PricePoint>> {
    let Some(factor) = history_factor(&params.code) else {
        return invalid("code: XAU, XAG, USD, EUR, GBP, CHF, SAR, JPY, CAD, AUD");
    };
    let days = params.days.unwrap_or(30);
    if !matches!(days, 30 | 90 | 365) {
        return invalid("days: 30, 90, 365");
    }
    let history = app.price_history(&params.code, days, factor).await;
    let items = history.value.map(Arc::unwrap_or_clone).unwrap_or_default();
    reply_or_upstream(Items { items }, vec![history.status])
}

#[derive(Deserialize)]
pub struct WeatherParams {
    lat: f64,
    lon: f64,
}

pub async fn weather(State(app): Shared, Params(params): Params<WeatherParams>) -> Reply<Weather> {
    if !(-90.0..=90.0).contains(&params.lat) || !(-180.0..=180.0).contains(&params.lon) {
        return invalid("lat ve lon geçerli bir koordinat olmalı");
    }
    let weather = app.weather(params.lat, params.lon).await;
    match weather.value {
        Some(value) => reply(Arc::unwrap_or_clone(value), vec![weather.status]),
        None => Err(ApiError::Upstream(vec![weather.status])),
    }
}

pub async fn weather_places(
    State(app): Shared,
    Params(params): Params<QueryParams>,
) -> Reply<Items<Place>> {
    let query = check_query(&params.q)?;
    let places = app.places(query).await;
    let items = places.value.map(Arc::unwrap_or_clone).unwrap_or_default();
    reply_or_upstream(Items { items }, vec![places.status])
}

pub async fn events(State(app): Shared) -> Reply<Items<Happening>> {
    let (items, sources) = app.happenings().await;
    reply_or_upstream(Items { items }, sources)
}

#[derive(Serialize)]
pub struct Sports {
    /// İlk yükleme sürüyor; istemci kısa süre sonra yeniden sormalı.
    pending: bool,
    leagues: Vec<League>,
}

pub async fn sports(State(app): Shared) -> Reply<Sports> {
    let (leagues, pending, sources) = app.sports();
    let sports = Sports { pending, leagues };
    if pending {
        return reply(sports, sources);
    }
    reply_or_upstream(sports, sources)
}

pub async fn formula1(State(app): Shared) -> Reply<Formula1> {
    let (formula1, sources) = app.formula1().await;
    reply_or_upstream(formula1, sources)
}

pub async fn earthquakes(State(app): Shared) -> Reply<Items<Earthquake>> {
    let quakes = app.earthquakes().await;
    let items = quakes.value.map(Arc::unwrap_or_clone).unwrap_or_default();
    reply_or_upstream(Items { items }, vec![quakes.status])
}

pub async fn screen(State(app): Shared) -> Reply<Screen> {
    let (screen, sources) = app.screen().await;
    reply_or_upstream(screen, sources)
}

pub async fn summary(State(app): Shared) -> Reply<SummaryState> {
    reply(app.summary().await, vec![])
}

/// Ücretli istek. JSON gövdesi zorunlu: başka bir site, izin istemeden bu isteği gönderemez.
pub async fn write_summary(
    State(app): Shared,
    body: Result<Json<HiddenParams>, JsonRejection>,
) -> Reply<SummaryState> {
    let Json(params) = body.map_err(|e| ApiError::InvalidParameter(e.body_text()))?;
    reply(app.write_summary(&params.hidden()?).await?, vec![])
}

#[derive(Serialize)]
pub struct Network {
    /// Telefonun açacağı adres; uygulama ev ağına açılmadıysa `null`.
    phone_url: Option<String>,
}

pub async fn network(State(app): Shared) -> Reply<Network> {
    let phone_url = app.lan_url();
    reply(Network { phone_url }, vec![])
}

pub async fn not_found() -> ApiError {
    ApiError::NotFound
}
