use std::collections::HashMap;

use chrono::{Duration, Utc};
use serde::Serialize;

use super::{App, istanbul_date, merge_statuses, news::Hidden, trending};
use crate::models::{
    CalendarEvent, Category, EventKind, GameDeal, Giveaway, NewsItem, SourceStatus, TopicTrend,
};

/// Arayüzde bölüm başına seçilebilen en yüksek sayı.
const MAX_ITEMS: usize = 12;
const MAX_EVENTS: usize = 6;
const SECTIONS: [Category; 9] = [
    Category::Turkey,
    Category::World,
    Category::Economy,
    Category::Sports,
    Category::Technology,
    Category::Gaming,
    Category::Health,
    Category::Science,
    Category::Culture,
];

#[derive(Debug, Serialize)]
pub struct NewsSection {
    pub category: Category,
    pub items: Vec<NewsItem>,
}

#[derive(Debug, Serialize)]
pub struct Dashboard {
    pub latest: Vec<NewsItem>,
    pub sections: Vec<NewsSection>,
    pub giveaways: Vec<Giveaway>,
    pub deals: Vec<GameDeal>,
    pub upcoming_events: Vec<CalendarEvent>,
    pub trending: Vec<TopicTrend>,
}

/// En yeni haberler; tek kaynak listeyi doldurmasın diye önce kaynak başına en çok
/// `per_source` haber gelir, liste dolmazsa kalanlar sona eklenir.
fn balanced<'a>(items: impl Iterator<Item = &'a NewsItem>, per_source: usize) -> Vec<NewsItem> {
    let mut counts: HashMap<&str, usize> = HashMap::new();
    let (first, rest): (Vec<_>, Vec<_>) = items.partition(|item| {
        let count = counts.entry(&item.source.id).or_default();
        *count += 1;
        *count <= per_source
    });
    first
        .into_iter()
        .chain(rest)
        .take(MAX_ITEMS)
        .cloned()
        .collect()
}

impl App {
    pub async fn dashboard(&self, hidden: &Hidden) -> (Dashboard, Vec<SourceStatus>) {
        let now = Utc::now();
        let today = istanbul_date(now);
        let ((news, a), (giveaways, b), (deals, c), (events, d)) = tokio::join!(
            self.news(None, hidden),
            self.giveaways(),
            self.deals(),
            self.calendar(today, today + Duration::days(90), None),
        );
        let dashboard = Dashboard {
            latest: news
                .iter()
                .filter(|i| i.language == "tr")
                .take(MAX_ITEMS)
                .cloned()
                .collect(),
            sections: SECTIONS
                .map(|category| NewsSection {
                    category,
                    items: balanced(news.iter().filter(|i| i.category == category), 3),
                })
                .into(),
            giveaways: giveaways.into_iter().take(MAX_ITEMS).collect(),
            deals: deals.into_iter().take(MAX_ITEMS).collect(),
            upcoming_events: events
                .into_iter()
                .filter(|e| e.kind != EventKind::GameRelease)
                .take(MAX_EVENTS)
                .collect(),
            trending: trending::compute(&news, now, 8),
        };
        (
            dashboard,
            merge_statuses([a, b, c, d].into_iter().flatten()),
        )
    }
}
