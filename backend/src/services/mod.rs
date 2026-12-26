//! Kaynakları birleştiren iş mantığı.

pub mod ai;
pub mod calendar;
pub mod dashboard;
pub mod economy;
pub mod events;
pub mod f1;
pub mod games;
pub mod network;
pub mod news;
pub mod quakes;
pub mod screen;
pub mod search;
pub mod social;
pub mod sports;
pub mod stories;
pub mod summary;
pub mod text;
pub mod trending;
pub mod weather;

use std::{
    collections::HashMap,
    future::Future,
    net::SocketAddr,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

use chrono::{DateTime, NaiveDate, Utc};
use serde::Serialize;

use crate::{
    cache::{Loaded, TtlCache},
    config::Config,
    errors::ProviderError,
    models::{
        AiModel, CalendarEvent, CustomFeed, DriverStanding, Earthquake, Episode, Game, GameDeal,
        GamePrice, Giveaway, Happening, Health, LastRace, Leaderboard, Match, Movie, NewsItem,
        OpenModel, Place, PricePoint, Race, SocialTrend, SourceRef, SourceStatus, TeamStanding,
        Weather,
    },
    providers::{
        AFAD, ARENA, BLUESKY, CHEAPSHARK, CONFS_TECH, EPIC, Endpoints, FRANKFURTER, GAMERPOWER,
        GOLD_API, GOOGLE_TRENDS, HUGGINGFACE, ITUNES, IZMIR, JOLPICA, MASTODON, NAGER, OPEN_METEO,
        OPENROUTER, Provider, STEAM, TCMB, THESPORTSDB, TMDB, TVMAZE, WIKIDATA, X,
        economy::{gold::Quote, tcmb::Bulletin},
        games::steam::Featured,
        http::Http,
        news::Feed,
        prices::cheapshark::Stores,
    },
};

pub mod ttl {
    use std::time::Duration;

    pub const NEWS: Duration = Duration::from_secs(5 * 60);
    pub const GAME_NEWS: Duration = Duration::from_secs(10 * 60);
    pub const GIVEAWAYS: Duration = Duration::from_secs(15 * 60);
    pub const PRICES: Duration = Duration::from_secs(15 * 60);
    pub const SOCIAL: Duration = Duration::from_secs(10 * 60);
    pub const PAID: Duration = Duration::from_secs(60 * 60);
    pub const AI: Duration = Duration::from_secs(60 * 60);
    pub const METALS: Duration = Duration::from_secs(5 * 60);
    pub const RATES: Duration = Duration::from_secs(30 * 60);
    pub const WEATHER: Duration = Duration::from_secs(30 * 60);
    pub const HISTORY: Duration = Duration::from_secs(3 * 60 * 60);
    pub const MATCHES: Duration = Duration::from_secs(15 * 60);
    pub const UPCOMING: Duration = Duration::from_secs(60 * 60);
    pub const QUAKES: Duration = Duration::from_secs(2 * 60);
    pub const DAILY: Duration = Duration::from_secs(24 * 60 * 60);
}

const SEARCH_CAPACITY: usize = 200;
const CUSTOM_CAPACITY: usize = 50;

#[derive(Debug, Default, Clone)]
struct ProviderHealth {
    last_success_at: Option<DateTime<Utc>>,
    last_attempt_at: Option<DateTime<Utc>>,
    last_error: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ProviderReport {
    pub id: String,
    pub name: String,
    pub url: String,
    /// Haberlerdeki `source` ile aynı kimlik; bir yayıncının birden çok akışı olabilir.
    pub source: SourceRef,
    pub status: Health,
    pub last_success_at: Option<DateTime<Utc>>,
    pub last_attempt_at: Option<DateTime<Utc>>,
    pub last_error: Option<String>,
    pub ttl_seconds: u64,
}

/// Uygulamanın paylaşılan durumu.
pub struct App {
    pub http: Http,
    pub endpoints: Endpoints,
    pub feeds: Vec<Feed>,
    pub started: Instant,
    health: Mutex<HashMap<String, ProviderHealth>>,
    news: TtlCache<Vec<NewsItem>>,
    custom: TtlCache<CustomFeed>,
    featured: TtlCache<Featured>,
    upcoming: TtlCache<Vec<Game>>,
    giveaways: TtlCache<Vec<Giveaway>>,
    stores: TtlCache<Stores>,
    deals: TtlCache<Vec<GameDeal>>,
    steam_search: TtlCache<Vec<Game>>,
    price_search: TtlCache<Vec<GamePrice>>,
    holidays: TtlCache<Vec<CalendarEvent>>,
    x_token: Option<String>,
    social: TtlCache<Vec<SocialTrend>>,
    leaderboards: TtlCache<Leaderboard>,
    ai_models: TtlCache<Vec<AiModel>>,
    open_models: TtlCache<Vec<OpenModel>>,
    rates: TtlCache<Bulletin>,
    metals: TtlCache<Quote>,
    history: TtlCache<Vec<PricePoint>>,
    weather: TtlCache<Weather>,
    places: TtlCache<Vec<Place>>,
    happenings: TtlCache<Vec<Happening>>,
    matches: TtlCache<Vec<Match>>,
    board: Mutex<sports::Board>,
    sports_interval: Duration,
    quakes: TtlCache<Vec<Earthquake>>,
    races: TtlCache<Vec<Race>>,
    last_race: TtlCache<Option<LastRace>>,
    drivers: TtlCache<Vec<DriverStanding>>,
    teams: TtlCache<Vec<TeamStanding>>,
    episodes: TtlCache<Vec<Episode>>,
    movies: TtlCache<Vec<Movie>>,
    youtube: TtlCache<HashMap<String, String>>,
    tmdb_token: Option<String>,
    summarizer: summary::Summarizer,
    addr: SocketAddr,
}

/// Bir kaynaktan gelen veri ve o kaynağın durumu.
pub struct Sourced<T> {
    pub value: Option<Arc<T>>,
    pub status: SourceStatus,
    pub error: Option<ProviderError>,
}

impl App {
    pub fn new(config: &Config, endpoints: Endpoints, feeds: Vec<Feed>) -> Result<Self, String> {
        Ok(Self {
            http: Http::new(config).map_err(|e| e.to_string())?,
            endpoints,
            started: Instant::now(),
            health: Mutex::default(),
            news: TtlCache::new(feeds.len().max(1)),
            feeds,
            custom: TtlCache::new(CUSTOM_CAPACITY),
            featured: TtlCache::new(1),
            upcoming: TtlCache::new(1),
            giveaways: TtlCache::new(2),
            stores: TtlCache::new(1),
            deals: TtlCache::new(1),
            steam_search: TtlCache::new(SEARCH_CAPACITY),
            price_search: TtlCache::new(SEARCH_CAPACITY),
            holidays: TtlCache::new(8),
            x_token: config.x_token.clone(),
            social: TtlCache::new(8),
            leaderboards: TtlCache::new(8),
            ai_models: TtlCache::new(1),
            open_models: TtlCache::new(1),
            rates: TtlCache::new(1),
            metals: TtlCache::new(2),
            history: TtlCache::new(32),
            weather: TtlCache::new(32),
            places: TtlCache::new(SEARCH_CAPACITY),
            happenings: TtlCache::new(2),
            matches: TtlCache::new(8),
            board: Mutex::default(),
            sports_interval: config.sports_interval,
            quakes: TtlCache::new(1),
            races: TtlCache::new(2),
            last_race: TtlCache::new(1),
            drivers: TtlCache::new(1),
            teams: TtlCache::new(1),
            episodes: TtlCache::new(2),
            movies: TtlCache::new(2),
            youtube: TtlCache::new(2),
            tmdb_token: config.tmdb_token.clone(),
            summarizer: summary::Summarizer::new(config)?,
            addr: config.addr,
        })
    }

    /// Telefonun açacağı adres; yalnızca ev ağına açıksa vardır.
    pub fn lan_url(&self) -> Option<String> {
        network::lan_url(self.addr)
    }

    /// Bütün kaynak istekleri buradan geçer: cache, durum kaydı ve loglama tek yerdedir.
    async fn load<T, F, Fut>(
        &self,
        provider: Provider,
        health_id: &str,
        cache: &TtlCache<T>,
        key: &str,
        ttl: Duration,
        fetch: F,
    ) -> Sourced<T>
    where
        F: FnOnce() -> Fut,
        Fut: Future<Output = Result<T, ProviderError>>,
    {
        let loaded = cache
            .get_or_fetch(key, ttl, || async {
                let result = fetch().await;
                self.record(health_id, &result);
                result
            })
            .await;
        sourced(provider.source(), loaded)
    }

    fn record<T>(&self, id: &str, result: &Result<T, ProviderError>) {
        let mut health = self.health.lock().expect("durum kilidi");
        let entry = health.entry(id.to_owned()).or_default();
        let now = Utc::now();
        entry.last_attempt_at = Some(now);
        match result {
            Ok(_) => {
                entry.last_success_at = Some(now);
                entry.last_error = None;
            }
            Err(error) => {
                tracing::warn!(provider = id, %error, "kaynak alınamadı");
                entry.last_error = Some(error.to_string());
            }
        }
    }

    pub fn provider_reports(&self) -> Vec<ProviderReport> {
        let health = self.health.lock().expect("durum kilidi");
        let report = |id: &str, name: String, provider: Provider, ttl: Duration| {
            let state = health.get(id).cloned().unwrap_or_default();
            let status = match (&state.last_error, state.last_success_at) {
                (None, None) => Health::Unknown,
                (None, Some(_)) => Health::Ok,
                (Some(_), Some(_)) => Health::Stale,
                (Some(_), None) => Health::Error,
            };
            ProviderReport {
                id: id.into(),
                name,
                url: provider.url.into(),
                source: provider.source(),
                status,
                last_success_at: state.last_success_at,
                last_attempt_at: state.last_attempt_at,
                last_error: state.last_error,
                ttl_seconds: ttl.as_secs(),
            }
        };
        let feeds = self.feeds.iter().map(|f| {
            let name = format!("{} · {}", f.publisher.name, f.label);
            report(&f.id, name, f.publisher, news::feed_ttl(f))
        });
        let others = [
            (STEAM, ttl::PRICES),
            (EPIC, ttl::GIVEAWAYS),
            (GAMERPOWER, ttl::GIVEAWAYS),
            (CHEAPSHARK, ttl::PRICES),
            (NAGER, ttl::DAILY),
            (GOOGLE_TRENDS, ttl::SOCIAL),
            (BLUESKY, ttl::SOCIAL),
            (MASTODON, ttl::SOCIAL),
            (ARENA, ttl::AI),
            (OPENROUTER, ttl::AI),
            (HUGGINGFACE, ttl::AI),
            (TCMB, ttl::RATES),
            (GOLD_API, ttl::METALS),
            (THESPORTSDB, ttl::MATCHES),
            (FRANKFURTER, ttl::HISTORY),
            (OPEN_METEO, ttl::WEATHER),
            (CONFS_TECH, ttl::DAILY),
            (IZMIR, ttl::UPCOMING),
            (JOLPICA, ttl::UPCOMING),
            (AFAD, ttl::QUAKES),
            (TVMAZE, ttl::HISTORY),
            (ITUNES, ttl::HISTORY),
            (WIKIDATA, ttl::DAILY),
        ];
        let tmdb = self.tmdb_token.as_ref().map(|_| (TMDB, ttl::HISTORY));
        let x = self.x_token.as_ref().map(|_| (X, ttl::PAID));
        feeds
            .chain(
                others
                    .into_iter()
                    .chain(x)
                    .chain(tmdb)
                    .map(|(p, ttl)| report(p.id, p.name.into(), p, ttl)),
            )
            .collect()
    }
}

fn sourced<T>(source: SourceRef, loaded: Loaded<T>) -> Sourced<T> {
    let status = match (&loaded.value, &loaded.error) {
        (Some(_), None) => Health::Ok,
        (Some(_), Some(_)) => Health::Stale,
        (None, _) => Health::Error,
    };
    Sourced {
        value: loaded.value,
        status: SourceStatus {
            id: source.id,
            name: source.name,
            url: source.url,
            status,
            fetched_at: loaded.fetched_at,
            stale: status == Health::Stale,
            message: loaded.error.as_ref().map(ToString::to_string),
        },
        error: loaded.error,
    }
}

/// Aynı kaynağın birden çok durumunu tek satırda toplar; en kötü durum ve hata mesajı korunur.
pub fn merge_statuses(statuses: impl IntoIterator<Item = SourceStatus>) -> Vec<SourceStatus> {
    let mut merged: Vec<SourceStatus> = Vec::new();
    for status in statuses {
        let Some(existing) = merged.iter_mut().find(|s| s.id == status.id) else {
            merged.push(status);
            continue;
        };
        existing.fetched_at = existing.fetched_at.max(status.fetched_at);
        existing.stale |= status.stale;
        existing.status = existing.status.max(status.status);
        if let Some(message) = status.message {
            existing.message = Some(match existing.message.take() {
                Some(previous) if previous != message => format!("{previous}; {message}"),
                _ => message,
            });
        }
    }
    merged
}

pub fn all_failed(statuses: &[SourceStatus]) -> bool {
    !statuses.is_empty() && statuses.iter().all(|s| s.fetched_at.is_none())
}

/// Türkiye 2016'dan beri sabit UTC+3 kullanıyor.
pub fn istanbul_date(time: DateTime<Utc>) -> NaiveDate {
    (time + chrono::Duration::hours(3)).date_naive()
}
