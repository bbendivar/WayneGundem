//! Google Trends "Şu anda trend" RSS akışı (Türkiye). Görsel ve ilgili haberler `ht:` alanlarındadır.

use chrono::{DateTime, Utc};

use crate::{
    errors::ProviderError,
    models::{SocialTrend, TrendArticle},
    providers::{
        GOOGLE_TRENDS,
        http::Http,
        safe_url,
        xml::{blocks, field},
    },
    services::text,
};

const MAX_ARTICLES: usize = 3;

pub async fn trends(http: &Http, base: &str) -> Result<Vec<SocialTrend>, ProviderError> {
    let bytes = http
        .bytes(&format!("{base}/trending/rss"), &[("geo", "TR")])
        .await?;
    convert(&String::from_utf8_lossy(&bytes))
}

fn convert(xml: &str) -> Result<Vec<SocialTrend>, ProviderError> {
    if !xml.contains("<rss") {
        return Err(ProviderError::Parse("RSS bekleniyordu".into()));
    }
    Ok(blocks(xml, "item")
        .into_iter()
        .filter_map(|item| {
            // Haberlerin kendi başlıkları var; trend alanları ilk haberden öncedir.
            let head = item.split("<ht:news_item>").next()?;
            let title = field(head, "title")?;
            let mut url = reqwest::Url::parse("https://www.google.com/search").ok()?;
            url.query_pairs_mut().append_pair("q", &title);
            let articles = blocks(item, "ht:news_item")
                .into_iter()
                .filter_map(|news| {
                    Some(TrendArticle {
                        title: field(news, "ht:news_item_title")?,
                        url: safe_url(&field(news, "ht:news_item_url")?)?,
                        publisher: field(news, "ht:news_item_source"),
                    })
                })
                .take(MAX_ARTICLES)
                .collect();
            Some(SocialTrend {
                id: format!("google:{}", text::stable_hash(&title)),
                url: url.into(),
                description: None,
                image_url: field(head, "ht:picture").and_then(|u| safe_url(&u)),
                volume_text: field(head, "ht:approx_traffic").map(|t| format!("{t} arama")),
                started_at: field(head, "pubDate")
                    .and_then(|d| DateTime::parse_from_rfc2822(&d).ok())
                    .map(|d| d.with_timezone(&Utc)),
                language: "tr",
                articles,
                source: GOOGLE_TRENDS.source(),
                title,
            })
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_trends_with_images_and_articles() {
        let trends = convert(include_str!("../../../tests/fixtures/google_trends.xml")).unwrap();
        assert_eq!(trends.len(), 10);
        assert!(trends.iter().all(|t| t.image_url.is_some()));
        assert!(trends.iter().all(|t| !t.articles.is_empty()));
        assert!(trends[0].volume_text.as_ref().unwrap().ends_with("+ arama"));
        assert!(trends[0].started_at.is_some());
    }

    #[test]
    fn html_page_is_an_error() {
        assert!(convert("<html></html>").is_err());
    }
}
