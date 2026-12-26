//! Bütün kaynakların dönüştürüldüğü ortak modeller. Sözleşme: docs/API_DOCUMENTATION.md

use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize)]
pub struct Envelope<T> {
    pub data: Option<T>,
    pub meta: Meta,
    pub error: Option<ErrorBody>,
}

#[derive(Debug, Serialize)]
pub struct Meta {
    pub generated_at: DateTime<Utc>,
    pub sources: Vec<SourceStatus>,
}

impl Meta {
    pub fn new(sources: Vec<SourceStatus>) -> Self {
        Self {
            generated_at: Utc::now(),
            sources,
        }
    }
}

#[derive(Debug, Serialize)]
pub struct ErrorBody {
    pub code: &'static str,
    pub message: String,
}

/// Sıralama önemlidir: birleştirmede daha kötü olan kazanır.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Health {
    Unknown,
    Ok,
    Stale,
    Error,
}

#[derive(Debug, Clone, Serialize)]
pub struct SourceStatus {
    pub id: String,
    pub name: String,
    pub url: String,
    pub status: Health,
    pub fetched_at: Option<DateTime<Utc>>,
    pub stale: bool,
    pub message: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct SourceRef {
    pub id: String,
    pub name: String,
    pub url: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Category {
    Turkey,
    World,
    Economy,
    Sports,
    Science,
    Technology,
    Health,
    Culture,
    Gaming,
}

impl Category {
    /// API'de kullanılan ad.
    pub fn id(self) -> &'static str {
        match self {
            Self::Turkey => "turkey",
            Self::World => "world",
            Self::Economy => "economy",
            Self::Sports => "sports",
            Self::Science => "science",
            Self::Technology => "technology",
            Self::Health => "health",
            Self::Culture => "culture",
            Self::Gaming => "gaming",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Topic {
    Ai,
    Software,
    Hardware,
    Security,
}

#[derive(Debug, Clone, Serialize)]
pub struct NewsItem {
    pub id: String,
    pub title: String,
    pub summary: Option<String>,
    pub url: String,
    pub image_url: Option<String>,
    pub category: Category,
    pub topics: Vec<Topic>,
    pub language: &'static str,
    pub published_at: Option<DateTime<Utc>>,
    pub source: SourceRef,
    /// Aynı olayı anlatan öteki yayıncılar; yalnızca birleştirme istendiğinde dolar.
    pub related: Vec<RelatedArticle>,
}

#[derive(Debug, Clone, Serialize)]
pub struct RelatedArticle {
    pub title: String,
    pub url: String,
    pub source: SourceRef,
}

/// Kullanıcının eklediği akışın haberi; konusu bilinmediği için kategorisi yoktur.
#[derive(Debug, Clone, Serialize)]
pub struct FeedItem {
    pub id: String,
    pub title: String,
    pub url: String,
    pub image_url: Option<String>,
    pub published_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize)]
pub struct CustomFeed {
    pub title: String,
    /// Akışın son adresi; site adresi verildiyse sayfadan bulunan akıştır.
    pub url: String,
    pub site_url: String,
    pub language: Option<String>,
    pub items: Vec<FeedItem>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Price {
    pub currency: String,
    pub current: f64,
    pub original: Option<f64>,
    pub discount_percent: u32,
}

#[derive(Debug, Clone, Serialize)]
pub struct Game {
    pub id: String,
    pub title: String,
    pub url: String,
    pub image_url: Option<String>,
    pub store: String,
    pub release_date: Option<NaiveDate>,
    pub release_date_text: Option<String>,
    pub price: Option<Price>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Serialize)]
pub struct GameDeal {
    pub id: String,
    pub title: String,
    pub url: String,
    pub image_url: Option<String>,
    pub store: String,
    pub price: Price,
    pub ends_at: Option<DateTime<Utc>>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Serialize)]
pub struct AllTimeLow {
    pub currency: String,
    pub amount: f64,
    pub date: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize)]
pub struct GamePrice {
    pub id: String,
    pub title: String,
    pub url: String,
    pub image_url: Option<String>,
    pub store: String,
    pub price: Price,
    pub all_time_low: Option<AllTimeLow>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum GiveawayStatus {
    Active,
    Upcoming,
}

#[derive(Debug, Clone, Serialize)]
pub struct Giveaway {
    pub id: String,
    pub title: String,
    pub url: String,
    pub image_url: Option<String>,
    pub platform: String,
    pub description: Option<String>,
    pub original_price_text: Option<String>,
    pub starts_at: Option<DateTime<Utc>>,
    pub ends_at: Option<DateTime<Utc>>,
    pub status: GiveawayStatus,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EventKind {
    PublicHoliday,
    National,
    Religious,
    World,
    GameRelease,
}

#[derive(Debug, Clone, Serialize)]
pub struct CalendarEvent {
    pub id: String,
    pub date: NaiveDate,
    pub end_date: Option<NaiveDate>,
    pub title: String,
    pub kind: EventKind,
    pub note: Option<String>,
    pub url: Option<String>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Serialize)]
pub struct TopicTrend {
    pub term: String,
    pub count: usize,
    pub source_count: usize,
    pub items: Vec<NewsItem>,
}

#[derive(Debug, Serialize)]
pub struct Items<T> {
    pub items: Vec<T>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TrendArticle {
    pub title: String,
    pub url: String,
    pub publisher: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct SocialTrend {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub url: String,
    pub image_url: Option<String>,
    pub volume_text: Option<String>,
    pub started_at: Option<DateTime<Utc>>,
    pub language: &'static str,
    pub articles: Vec<TrendArticle>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Serialize)]
pub struct LeaderboardEntry {
    pub rank: u32,
    pub model: String,
    pub organization: Option<String>,
    pub open_license: bool,
    pub rating: i64,
    /// Puanın güven aralığının yarısı (±).
    pub margin: i64,
    pub votes: Option<u64>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Leaderboard {
    pub id: &'static str,
    pub label: &'static str,
    pub published: NaiveDate,
    pub entries: Vec<LeaderboardEntry>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AiModel {
    pub id: String,
    pub name: String,
    pub organization: String,
    pub url: String,
    pub released_at: DateTime<Utc>,
    pub description: Option<String>,
    pub context_length: Option<u64>,
    /// Milyon token başına dolar.
    pub input_price: Option<f64>,
    pub output_price: Option<f64>,
    pub open_weight: bool,
    pub input_modalities: Vec<String>,
    pub output_modalities: Vec<String>,
    /// Artificial Analysis zekâ endeksi (OpenRouter aktarıyor).
    pub intelligence_index: Option<f64>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Serialize)]
pub struct OpenModel {
    pub id: String,
    pub name: String,
    pub author: String,
    pub url: String,
    pub image_url: String,
    pub created_at: Option<DateTime<Utc>>,
    pub downloads: u64,
    pub likes: u64,
    pub task: Option<String>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Serialize)]
pub struct ExchangeRate {
    pub code: &'static str,
    pub name: &'static str,
    /// Kurun kaç birim için verildiği (Japon yeni 100).
    pub unit: u32,
    pub buying: f64,
    pub selling: f64,
    /// Bir önceki bültenin satış kuruna göre.
    pub change_percent: Option<f64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum MatchStatus {
    Scheduled,
    Live,
    Finished,
    Postponed,
    Cancelled,
}

#[derive(Debug, Clone, Serialize)]
pub struct Team {
    pub name: String,
    pub badge_url: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Match {
    pub id: String,
    pub url: String,
    pub round: Option<u32>,
    pub starts_at: DateTime<Utc>,
    pub status: MatchStatus,
    pub home: Team,
    pub away: Team,
    pub home_score: Option<u32>,
    pub away_score: Option<u32>,
    pub venue: Option<String>,
}

/// Bir günün fiyatı (TL).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct PricePoint {
    pub date: NaiveDate,
    pub value: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct Place {
    pub id: u64,
    pub name: String,
    /// İlçe ve il; aynı adlı yerleri ayırır.
    pub region: String,
    pub latitude: f64,
    pub longitude: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct Weather {
    pub temperature: f64,
    pub feels_like: f64,
    pub humidity: f64,
    pub wind_kmh: f64,
    /// WMO hava kodu.
    pub code: u8,
    pub is_day: bool,
    pub days: Vec<WeatherDay>,
}

#[derive(Debug, Clone, Serialize)]
pub struct WeatherDay {
    pub date: NaiveDate,
    pub code: u8,
    pub min: f64,
    pub max: f64,
    pub rain_percent: Option<f64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum HappeningKind {
    Technology,
    Culture,
}

/// Konferans, sergi gibi gidilebilen ya da çevrim içi izlenebilen etkinlik.
#[derive(Debug, Clone, Serialize)]
pub struct Happening {
    pub id: String,
    pub title: String,
    pub kind: HappeningKind,
    pub starts_on: NaiveDate,
    pub ends_on: NaiveDate,
    pub city: Option<String>,
    pub venue: Option<String>,
    pub online: bool,
    pub is_free: Option<bool>,
    pub url: String,
    pub image_url: Option<String>,
    pub source: SourceRef,
}

#[derive(Debug, Clone, Serialize)]
pub struct Earthquake {
    pub id: String,
    pub place: String,
    pub magnitude: f64,
    pub depth_km: f64,
    pub latitude: f64,
    pub longitude: f64,
    pub occurred_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TableRow {
    pub rank: u32,
    pub team: Team,
    pub played: u32,
    pub won: u32,
    pub drawn: u32,
    pub lost: u32,
    pub goals_for: u32,
    pub goals_against: u32,
    pub points: u32,
}

#[derive(Debug, Clone, Serialize)]
pub struct Race {
    pub round: u32,
    pub name: String,
    pub circuit: String,
    pub city: String,
    pub country: String,
    pub url: Option<String>,
    pub date: NaiveDate,
    pub starts_at: Option<DateTime<Utc>>,
    pub qualifying_at: Option<DateTime<Utc>>,
    pub sprint_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize)]
pub struct RaceResult {
    pub position: u32,
    pub driver: String,
    pub team: String,
    /// Süre, fark ya da yarış dışı kalma nedeni.
    pub outcome: String,
    pub points: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct LastRace {
    pub name: String,
    pub date: NaiveDate,
    pub results: Vec<RaceResult>,
}

#[derive(Debug, Clone, Serialize)]
pub struct DriverStanding {
    pub position: u32,
    pub driver: String,
    pub team: Option<String>,
    pub points: f64,
    pub wins: u32,
}

#[derive(Debug, Clone, Serialize)]
pub struct TeamStanding {
    pub position: u32,
    pub team: String,
    pub points: f64,
    pub wins: u32,
}

#[derive(Debug, Clone, Serialize)]
pub struct Episode {
    pub id: String,
    pub show: String,
    pub title: Option<String>,
    pub season: Option<u32>,
    pub number: Option<u32>,
    pub airs_at: DateTime<Utc>,
    pub channel: Option<String>,
    pub url: String,
    pub image_url: Option<String>,
    /// Dizinin kendi resmî kanalı; bilinmiyorsa `None`.
    pub youtube_url: Option<String>,
    #[serde(skip)]
    pub imdb_id: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Movie {
    pub id: String,
    pub title: String,
    pub url: String,
    pub image_url: Option<String>,
    pub release_date: Option<NaiveDate>,
    /// Fiyat ya da izleyici puanı.
    pub note: Option<String>,
    /// Resmî fragman; bilinmiyorsa `None`.
    pub youtube_url: Option<String>,
}
