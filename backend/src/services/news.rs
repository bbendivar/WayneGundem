use std::collections::HashSet;

use chrono::{NaiveDate, Utc};
use futures::future::join_all;

use reqwest::Url;
use serde::Serialize;

use super::{App, Sourced, istanbul_date, merge_statuses, sourced, text, ttl};
use crate::{
    models::{Category, CustomFeed, NewsItem, SourceRef, SourceStatus, Topic},
    providers::{feed, news::Feed, rss},
};

/// Kullanıcının görmek istemedikleri.
#[derive(Debug, Default, Clone)]
pub struct Hidden {
    /// `aa` her yerde, `sports:aa` yalnızca o kategoride kapalıdır.
    pub sources: Vec<String>,
    /// Bu kelimelerden biri geçen haberler.
    pub words: Vec<String>,
}

impl Hidden {
    pub fn mutes(&self, text: &str) -> bool {
        self.words.iter().any(|word| text::matches(text, word))
    }

    fn hides(&self, item: &NewsItem) -> bool {
        is_excluded(&self.sources, &item.source.id, item.category) || self.mutes(&body(item))
    }
}

fn body(item: &NewsItem) -> String {
    format!(
        "{} {}",
        item.title,
        item.summary.as_deref().unwrap_or_default()
    )
}

#[derive(Debug, Default, Clone)]
pub struct NewsFilter {
    pub category: Option<Category>,
    pub topic: Option<Topic>,
    pub source: Option<String>,
    pub query: Option<String>,
    pub from: Option<NaiveDate>,
    pub to: Option<NaiveDate>,
    /// Takip edilen kelimeler; en az biri geçmelidir. Boşsa uygulanmaz.
    pub any: Vec<String>,
    pub hidden: Hidden,
}

/// Arayüzde açılıp kapatılabilen yayıncı.
#[derive(Debug, Serialize)]
pub struct Publisher {
    pub source: SourceRef,
    pub language: &'static str,
    pub categories: Vec<Category>,
}

impl NewsFilter {
    fn accepts(&self, item: &NewsItem) -> bool {
        let date = item.published_at.map(istanbul_date);
        self.category.is_none_or(|c| item.category == c)
            && self.topic.is_none_or(|t| item.topics.contains(&t))
            && self.source.as_ref().is_none_or(|s| item.source.id == *s)
            && self.from.is_none_or(|from| date.is_some_and(|d| d >= from))
            && self.to.is_none_or(|to| date.is_some_and(|d| d <= to))
            && self
                .query
                .as_ref()
                .is_none_or(|q| text::matches(&body(item), q))
            && (self.any.is_empty() || {
                let body = body(item);
                self.any.iter().any(|word| text::matches(&body, word))
            })
    }
}

pub fn feed_ttl(feed: &Feed) -> std::time::Duration {
    if feed.category == Category::Gaming {
        ttl::GAME_NEWS
    } else {
        ttl::NEWS
    }
}

/// Yayıncı tümden (`aa`), bu kategoride (`sports:aa`) ya da kategori bütünüyle (`sports:*`) kapatılmış mı?
fn is_excluded(exclude: &[String], publisher: &str, category: Category) -> bool {
    exclude.iter().any(|entry| match entry.split_once(':') {
        Some((only, id)) => (id == "*" || id == publisher) && only == category.id(),
        None => entry == publisher,
    })
}

/// AA'nın karma akışı başka bölümlerin haberini de taşır; o yüzden her kategoride okunur.
fn feed_serves(feed: &Feed, category: Category) -> bool {
    feed.category == category || (feed.id == "aa-turkey" && category != Category::Gaming)
}

impl App {
    async fn feed(&self, feed: &Feed) -> Sourced<Vec<NewsItem>> {
        let mut result = self
            .load(
                feed.publisher,
                &feed.id,
                &self.news,
                &feed.id,
                feed_ttl(feed),
                || async {
                    let bytes = self.http.bytes(&feed.url, &[]).await?;
                    rss::parse(feed, &bytes, Utc::now())
                },
            )
            .await;
        // Birden çok akışı olan yayıncılarda hangisinin düştüğü belli olsun.
        let has_siblings = self
            .feeds
            .iter()
            .any(|f| f.publisher.id == feed.publisher.id && f.id != feed.id);
        if has_siblings && let Some(message) = &mut result.status.message {
            *message = format!("{}: {message}", feed.label);
        }
        result
    }

    /// Kullanıcının eklediği akış. Kaynak durumu listesine girmez; o liste yerleşik kaynaklarındır.
    pub async fn custom_feed(&self, url: &Url) -> Sourced<CustomFeed> {
        let loaded = self
            .custom
            .get_or_fetch(url.as_str(), ttl::NEWS, || feed::fetch(&self.http, url))
            .await;
        let source = match &loaded.value {
            Some(feed) => SourceRef {
                id: feed.url.clone(),
                name: feed.title.clone(),
                url: feed.site_url.clone(),
            },
            None => SourceRef {
                id: url.to_string(),
                name: url.host_str().unwrap_or_default().to_owned(),
                url: url.to_string(),
            },
        };
        sourced(source, loaded)
    }

    pub fn publishers(&self) -> Vec<Publisher> {
        let mut publishers: Vec<Publisher> = Vec::new();
        for feed in &self.feeds {
            match publishers
                .iter_mut()
                .find(|p| p.source.id == feed.publisher.id)
            {
                Some(publisher) => {
                    if !publisher.categories.contains(&feed.category) {
                        publisher.categories.push(feed.category);
                    }
                }
                None => publishers.push(Publisher {
                    source: feed.publisher.source(),
                    language: feed.language,
                    categories: vec![feed.category],
                }),
            }
        }
        // AA'nın sağlık haberleri kendi akışından değil, karma akıştan gelir.
        if self.feeds.iter().any(|f| f.id == "aa-turkey")
            && let Some(aa) = publishers.iter_mut().find(|p| p.source.id == "aa")
        {
            aa.categories.push(Category::Health);
        }
        publishers
    }

    /// Yeniden eskiye sıralı, tekrarsız haberler. `None` bütün kategorileri getirir;
    /// `hidden` içindekiler gösterilmez.
    pub async fn news(
        &self,
        category: Option<Category>,
        hidden: &Hidden,
    ) -> (Vec<NewsItem>, Vec<SourceStatus>) {
        let feeds = self
            .feeds
            .iter()
            .filter(|f| category.is_none_or(|c| feed_serves(f, c)))
            .filter(|f| {
                // AA haberinin kategorisi adresinden çıkar; akışı ancak tümden kapalıysa atlanır.
                if f.publisher.id == "aa" {
                    !hidden.sources.iter().any(|entry| entry == "aa")
                } else {
                    !is_excluded(&hidden.sources, f.publisher.id, f.category)
                }
            });
        let results = join_all(feeds.map(|f| self.feed(f))).await;

        let mut seen = HashSet::new();
        let mut items: Vec<NewsItem> = results
            .iter()
            .filter_map(|r| r.value.as_ref())
            .flat_map(|items| items.iter())
            .filter(|item| category.is_none_or(|c| item.category == c))
            .filter(|item| !hidden.hides(item))
            .filter(|item| seen.insert(item.url.clone()))
            .cloned()
            .collect();
        items.sort_by_key(|item| std::cmp::Reverse(item.published_at));
        (items, merge_statuses(results.into_iter().map(|r| r.status)))
    }

    pub async fn filtered_news(
        &self,
        filter: &NewsFilter,
    ) -> (Vec<NewsItem>, Vec<SourceRef>, Vec<SourceStatus>) {
        let (mut items, statuses) = self.news(filter.category, &filter.hidden).await;
        let mut sources: Vec<SourceRef> = Vec::new();
        for item in &items {
            if !sources.iter().any(|s| s.id == item.source.id) {
                sources.push(item.source.clone());
            }
        }
        sources.sort_by(|a, b| a.name.cmp(&b.name));
        items.retain(|item| filter.accepts(item));
        (items, sources, statuses)
    }
}
