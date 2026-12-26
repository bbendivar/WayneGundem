use chrono::{Datelike, Duration, NaiveDate, Utc};
use serde::Serialize;

use super::{App, istanbul_date, merge_statuses, news::NewsFilter, text};
use crate::models::{CalendarEvent, Game, GameDeal, GamePrice, Giveaway, NewsItem, SourceStatus};

const MAX_NEWS: usize = 50;
const MAX_EVENTS: usize = 50;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SearchType {
    News,
    Games,
    Deals,
    Giveaways,
    Calendar,
}

impl SearchType {
    pub const ALL: [Self; 5] = [
        Self::News,
        Self::Games,
        Self::Deals,
        Self::Giveaways,
        Self::Calendar,
    ];

    pub fn parse(value: &str) -> Option<Self> {
        Some(match value {
            "news" => Self::News,
            "games" => Self::Games,
            "deals" => Self::Deals,
            "giveaways" => Self::Giveaways,
            "calendar" => Self::Calendar,
            _ => return None,
        })
    }
}

#[derive(Debug, Default, Serialize)]
pub struct SearchResults {
    pub query: String,
    pub news: Vec<NewsItem>,
    pub games: Vec<Game>,
    pub prices: Vec<GamePrice>,
    pub deals: Vec<GameDeal>,
    pub giveaways: Vec<Giveaway>,
    pub calendar: Vec<CalendarEvent>,
}

impl App {
    /// Kategori yalnızca haberlere, tarih yalnızca haber ve takvime uygulanır.
    /// Kaynak filtresi bütün türlerde geçerlidir.
    pub async fn search(
        &self,
        query: &str,
        types: &[SearchType],
        filter: NewsFilter,
    ) -> (SearchResults, Vec<SourceStatus>) {
        let wants = |t| types.contains(&t);
        let from_source = |id: &str| filter.source.as_deref().is_none_or(|source| source == id);
        let news_filter = NewsFilter {
            query: Some(query.to_owned()),
            ..filter.clone()
        };
        let (from, to) = calendar_range(&filter, istanbul_date(Utc::now()));

        let (news, games, deals, giveaways, calendar) = tokio::join!(
            async {
                match wants(SearchType::News) {
                    true => {
                        let (items, _, status) = self.filtered_news(&news_filter).await;
                        (items, status)
                    }
                    false => Default::default(),
                }
            },
            async {
                match wants(SearchType::Games) {
                    true => self.search_games(query).await,
                    false => Default::default(),
                }
            },
            async {
                match wants(SearchType::Deals) {
                    true => self.deals().await,
                    false => Default::default(),
                }
            },
            async {
                match wants(SearchType::Giveaways) {
                    true => self.giveaways().await,
                    false => Default::default(),
                }
            },
            async {
                match wants(SearchType::Calendar) && from <= to {
                    true => self.calendar(from, to, None).await,
                    false => Default::default(),
                }
            },
        );

        let results = SearchResults {
            query: query.to_owned(),
            news: news.0.into_iter().take(MAX_NEWS).collect(),
            games: keep(games.0, |g| from_source(&g.source.id)),
            prices: keep(games.1, |g| from_source(&g.source.id)),
            deals: keep(deals.0, |d| {
                from_source(&d.source.id) && text::matches(&d.title, query)
            }),
            giveaways: keep(giveaways.0, |g| {
                from_source(&g.source.id) && text::matches(&g.title, query)
            }),
            calendar: keep(calendar.0, |e| {
                from_source(&e.source.id) && text::matches(&e.title, query)
            })
            .into_iter()
            .take(MAX_EVENTS)
            .collect(),
        };
        let statuses = [news.1, games.2, deals.1, giveaways.1, calendar.1];
        (results, merge_statuses(statuses.into_iter().flatten()))
    }
}

fn keep<T>(mut items: Vec<T>, accept: impl Fn(&T) -> bool) -> Vec<T> {
    items.retain(accept);
    items
}

/// Varsayılan aralık bugünden bir yıl sonrasıdır; çok geniş aralıklar iki yılla sınırlanır.
fn calendar_range(filter: &NewsFilter, today: NaiveDate) -> (NaiveDate, NaiveDate) {
    let from = filter.from.unwrap_or(today);
    let to = filter.to.unwrap_or(from.max(today) + Duration::days(365));
    let limit = from
        .with_year(from.year() + 2)
        .unwrap_or(from + Duration::days(730));
    (from, to.min(limit))
}
