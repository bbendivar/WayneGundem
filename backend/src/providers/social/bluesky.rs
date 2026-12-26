//! Bluesky'ın herkese açık trend listesi (dünya geneli, İngilizce).

use chrono::{DateTime, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::SocialTrend,
    providers::{BLUESKY, http::Http, safe_url},
};

#[derive(Deserialize)]
struct Root {
    trends: Vec<Raw>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Raw {
    topic: String,
    display_name: String,
    description: Option<String>,
    link: String,
    started_at: Option<DateTime<Utc>>,
    post_count: Option<u64>,
}

pub async fn trends(http: &Http, base: &str) -> Result<Vec<SocialTrend>, ProviderError> {
    let root = http
        .json(
            &format!("{base}/xrpc/app.bsky.unspecced.getTrends"),
            &[("limit", "10")],
        )
        .await?;
    Ok(convert(root))
}

fn convert(root: Root) -> Vec<SocialTrend> {
    root.trends
        .into_iter()
        .filter_map(|raw| {
            Some(SocialTrend {
                id: format!("bluesky:{}", raw.topic),
                title: raw.display_name,
                description: raw.description.filter(|d| !d.is_empty()),
                url: safe_url(&format!("{}{}", BLUESKY.url, raw.link))?,
                image_url: None,
                volume_text: raw.post_count.map(|n| format!("{n} gönderi")),
                started_at: raw.started_at,
                language: "en",
                articles: vec![],
                source: BLUESKY.source(),
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_trends() {
        let root = parse_json(include_bytes!("../../../tests/fixtures/bluesky.json")).unwrap();
        let trends = convert(root);
        assert!(!trends.is_empty());
        assert!(
            trends
                .iter()
                .all(|t| t.url.starts_with("https://bsky.app/profile/"))
        );
    }
}
