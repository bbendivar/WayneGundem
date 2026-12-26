//! RSS, Atom ve RDF akışlarını `NewsItem` listesine çevirir.

use chrono::{DateTime, Duration, Utc};
use feed_rs::model::Entry;
use reqwest::Url;

use super::{news::Feed, safe_url};
use crate::{
    errors::ProviderError,
    models::{Category, CustomFeed, FeedItem, NewsItem},
    services::text,
};

const SUMMARY_CHARS: usize = 280;
const CUSTOM_TITLE_CHARS: usize = 60;
const CUSTOM_ITEMS: usize = 12;

pub fn parse(
    feed: &Feed,
    bytes: &[u8],
    now: DateTime<Utc>,
) -> Result<Vec<NewsItem>, ProviderError> {
    Ok(read(bytes)?
        .entries
        .into_iter()
        .filter_map(|entry| convert(feed, entry, now))
        .collect())
}

/// Kullanıcının eklediği akış: adı ve dili akıştan okunur, yalnızca en yeni haberler alınır.
pub fn parse_custom(
    url: &Url,
    bytes: &[u8],
    now: DateTime<Utc>,
) -> Result<CustomFeed, ProviderError> {
    let parsed = read(bytes)?;
    let mut items: Vec<FeedItem> = parsed
        .entries
        .iter()
        .filter_map(|entry| Some(fields(entry, now)?.0))
        .collect();
    items.sort_by_key(|item| std::cmp::Reverse(item.published_at));
    items.truncate(CUSTOM_ITEMS);
    let title = parsed
        .title
        .map(|t| text::truncate(&text::plain(&t.content), CUSTOM_TITLE_CHARS))
        .filter(|t| !t.is_empty());
    let site_url = parsed
        .links
        .iter()
        .find(|l| l.rel.as_deref() != Some("self"))
        .and_then(|l| safe_url(&l.href));
    Ok(CustomFeed {
        title: title.unwrap_or_else(|| url.host_str().unwrap_or_default().to_owned()),
        url: url.to_string(),
        site_url: site_url.unwrap_or_else(|| url.to_string()),
        language: parsed.language,
        items,
    })
}

fn read(bytes: &[u8]) -> Result<feed_rs::model::Feed, ProviderError> {
    let xml = String::from_utf8_lossy(bytes);
    // AA görseli standart dışı `<item><image>URL</image>` ile veriyor; enclosure'a çevrilir.
    let xml = replace_item_images(xml.trim_start_matches('\u{feff}'));
    feed_rs::parser::parse(xml.as_bytes()).map_err(|e| ProviderError::Parse(e.to_string()))
}

fn replace_item_images(xml: &str) -> String {
    let mut out = String::with_capacity(xml.len());
    let mut rest = xml;
    while let Some(start) = rest.find("<image>http") {
        let url_start = start + "<image>".len();
        let Some(len) = rest[url_start..].find("</image>") else {
            break;
        };
        out.push_str(&rest[..start]);
        out.push_str(&format!(
            r#"<enclosure url="{}" type="image/jpeg" length="0"/>"#,
            rest[url_start..url_start + len].replace('"', "%22")
        ));
        rest = &rest[url_start + len + "</image>".len()..];
    }
    out.push_str(rest);
    out
}

/// Her akışta ortak olan alanlar ve özet.
fn fields(entry: &Entry, now: DateTime<Utc>) -> Option<(FeedItem, Option<String>)> {
    let title = text::plain(&entry.title.as_ref()?.content);
    if title.is_empty() {
        return None;
    }
    let link = entry
        .links
        .iter()
        .find(|l| l.rel.as_deref() == Some("alternate"))
        .or_else(|| entry.links.first())?;
    let url = safe_url(&link.href)?;

    let raw_summary = entry.summary.as_ref().map(|s| s.content.as_str());
    let raw_content = entry.content.as_ref().and_then(|c| c.body.as_deref());
    let summary = raw_summary
        .or(raw_content)
        .map(|s| text::truncate(&text::plain(s), SUMMARY_CHARS))
        .filter(|s| !s.is_empty() && *s != title);
    let image_url = entry
        .media
        .iter()
        .find_map(|m| {
            let content = m.content.iter().find(|c| {
                c.url.is_some()
                    && c.content_type
                        .as_ref()
                        .is_none_or(|t| t.to_string().starts_with("image"))
            });
            content
                .and_then(|c| c.url.as_ref().map(ToString::to_string))
                .or_else(|| m.thumbnails.first().map(|t| t.image.uri.clone()))
        })
        .or_else(|| raw_summary.and_then(text::first_image))
        .or_else(|| raw_content.and_then(text::first_image))
        .and_then(|u| safe_url(&u));

    // Saat dilimi hatalı akışlar gelecekten haber göstermesin.
    let published_at = entry
        .published
        .as_ref()
        .or(entry.updated.as_ref())
        .and_then(|date| DateTime::from_timestamp(date.timestamp().as_second(), 0))
        .filter(|date| *date <= now + Duration::hours(1));

    let item = FeedItem {
        id: text::stable_hash(&url),
        title,
        url,
        image_url,
        published_at,
    };
    Some((item, summary))
}

fn convert(feed: &Feed, entry: Entry, now: DateTime<Utc>) -> Option<NewsItem> {
    let (item, summary) = fields(&entry, now)?;
    Some(NewsItem {
        id: format!("{}:{}", feed.publisher.id, item.id),
        category: category(feed, &item.url),
        topics: text::topics(&item.title, feed.topic),
        title: item.title,
        summary,
        url: item.url,
        image_url: item.image_url,
        language: feed.language,
        published_at: item.published_at,
        source: feed.publisher.source(),
        related: vec![],
    })
}

/// AA'nın "güncel" akışı bütün bölümleri karıştırır; gerçek bölüm adresin içinde yazar.
fn category(feed: &Feed, url: &str) -> Category {
    if feed.publisher.id == "aa" {
        match url.split('/').nth(4) {
            Some("dunya") => return Category::World,
            Some("ekonomi") => return Category::Economy,
            Some("spor") => return Category::Sports,
            Some("kultur" | "kultur-sanat") => return Category::Culture,
            Some("saglik") => return Category::Health,
            Some("bilim-teknoloji") => return Category::Science,
            _ => {}
        }
    }
    feed.category
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::news::feeds;

    fn feed(id: &str) -> Feed {
        feeds().into_iter().find(|f| f.id == id).unwrap()
    }

    fn now() -> DateTime<Utc> {
        "2026-12-26T12:30:00Z".parse().unwrap()
    }

    #[test]
    fn parses_aa_with_bom_images_and_url_categories() {
        let bytes = include_bytes!("../../../tests/fixtures/aa.xml");
        assert!(bytes.starts_with(&[0xef, 0xbb, 0xbf]));
        let items = parse(&feed("aa-turkey"), bytes, now()).unwrap();
        assert_eq!(items.len(), 30);
        assert!(items.iter().all(|i| i.published_at.is_some()));
        assert!(items.iter().all(|i| i.image_url.is_some()));
        for item in &items {
            if item.url.contains("/tr/dunya/") {
                assert_eq!(item.category, Category::World);
            }
        }
    }

    #[test]
    fn parses_dw_rdf_with_dates_and_encoded_urls() {
        let bytes = include_bytes!("../../../tests/fixtures/dw.xml");
        let items = parse(&feed("dw"), bytes, now()).unwrap();
        assert!(!items.is_empty());
        assert!(items.iter().all(|i| i.url.is_ascii()));
        assert!(items.iter().any(|i| i.published_at.is_some()));
    }

    #[test]
    fn parses_atom_without_markup_in_text() {
        let bytes = include_bytes!("../../../tests/fixtures/verge.xml");
        let items = parse(&feed("verge"), bytes, now()).unwrap();
        assert_eq!(items.len(), 10);
        for item in items {
            assert!(!item.title.contains("&#"), "{}", item.title);
            assert!(!item.summary.unwrap_or_default().contains('<'));
        }
    }

    #[test]
    fn custom_feed_keeps_its_own_name_and_newest_items() {
        let bytes = include_bytes!("../../../tests/fixtures/verge.xml");
        let url = Url::parse("https://ornek.tr/akis").unwrap();
        let feed = parse_custom(&url, bytes, now()).unwrap();
        assert_eq!(feed.title, "The Verge");
        assert_eq!(feed.url, "https://ornek.tr/akis");
        assert!(feed.site_url.contains("theverge.com"), "{}", feed.site_url);
        assert_eq!(feed.items.len(), 10);
        assert!(
            feed.items
                .is_sorted_by(|a, b| a.published_at >= b.published_at)
        );
    }

    #[test]
    fn invalid_xml_is_an_error() {
        assert!(parse(&feed("dw"), b"<html>bakim</html>", now()).is_err());
    }
}
