//! mastodon.social üzerinde en çok paylaşılan bağlantılar.

use chrono::{DateTime, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::SocialTrend,
    providers::{MASTODON, http::Http, safe_url},
    services::text,
};

#[derive(Deserialize)]
struct Raw {
    url: String,
    title: String,
    description: Option<String>,
    provider_name: Option<String>,
    image: Option<String>,
    published_at: Option<DateTime<Utc>>,
    #[serde(default)]
    history: Vec<Day>,
}

#[derive(Deserialize)]
struct Day {
    accounts: String,
}

pub async fn trends(http: &Http, base: &str) -> Result<Vec<SocialTrend>, ProviderError> {
    let raw = http
        .json(&format!("{base}/api/v1/trends/links"), &[("limit", "10")])
        .await?;
    Ok(convert(raw))
}

fn convert(raw: Vec<Raw>) -> Vec<SocialTrend> {
    raw.into_iter()
        .filter_map(|link| {
            // Bugün ve dün; gün başında sayı sıfıra yakın olmasın.
            let accounts: u64 = link
                .history
                .iter()
                .take(2)
                .filter_map(|d| d.accounts.parse::<u64>().ok())
                .sum();
            let publisher = link.provider_name.filter(|p| !p.is_empty());
            let description = link
                .description
                .map(|d| text::truncate(&text::plain(&d), 200))
                .filter(|d| !d.is_empty());
            Some(SocialTrend {
                id: format!("mastodon:{}", text::stable_hash(&link.url)),
                title: text::plain(&link.title),
                description: match (publisher, description) {
                    (Some(p), Some(d)) => Some(format!("{p}: {d}")),
                    (p, d) => p.or(d),
                },
                url: safe_url(&link.url)?,
                image_url: link.image.as_deref().and_then(safe_url),
                volume_text: (accounts > 0).then(|| format!("{accounts} kişi paylaştı")),
                started_at: link.published_at,
                language: "en",
                articles: vec![],
                source: MASTODON.source(),
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_links() {
        let raw = parse_json(include_bytes!("../../../tests/fixtures/mastodon.json")).unwrap();
        let trends = convert(raw);
        assert_eq!(trends.len(), 5);
        assert!(trends.iter().any(|t| t.volume_text.is_some()));
    }
}
