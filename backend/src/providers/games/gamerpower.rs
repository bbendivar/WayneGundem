//! GamerPower dağıtımları. Kullanım şartı: GamerPower.com'a aktif bağlantı gösterilmeli.

use chrono::{DateTime, NaiveDateTime, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{Giveaway, GiveawayStatus, SourceRef},
    providers::{GAMERPOWER, http::Http, safe_url},
    services::text,
};

#[derive(Deserialize)]
struct Raw {
    id: u64,
    title: String,
    worth: Option<String>,
    image: Option<String>,
    description: Option<String>,
    open_giveaway_url: String,
    gamerpower_url: String,
    published_date: Option<String>,
    platforms: String,
    end_date: Option<String>,
    status: String,
}

pub async fn giveaways(http: &Http, base: &str) -> Result<Vec<Giveaway>, ProviderError> {
    let raw: Vec<Raw> = http
        .json(&format!("{base}/api/giveaways"), &[("type", "game")])
        .await?;
    Ok(raw.into_iter().filter_map(convert).collect())
}

/// Kaynak saat dilimi belirtmiyor; UTC kabul edilir. "N/A" tarihler `None` olur.
fn date(value: Option<String>) -> Option<DateTime<Utc>> {
    NaiveDateTime::parse_from_str(&value?, "%Y-%m-%d %H:%M:%S")
        .ok()
        .map(|d| d.and_utc())
}

fn convert(raw: Raw) -> Option<Giveaway> {
    if raw.status != "Active" {
        return None;
    }
    Some(Giveaway {
        id: format!("gamerpower:{}", raw.id),
        title: text::plain(raw.title.trim_end_matches(" Giveaway")),
        url: safe_url(&raw.open_giveaway_url)?,
        image_url: raw.image.as_deref().and_then(safe_url),
        platform: raw.platforms,
        description: raw
            .description
            .map(|d| text::truncate(&text::plain(&d), 240))
            .filter(|d| !d.is_empty()),
        original_price_text: raw.worth.filter(|w| w != "N/A"),
        starts_at: date(raw.published_date),
        ends_at: date(raw.end_date),
        status: GiveawayStatus::Active,
        source: SourceRef {
            url: safe_url(&raw.gamerpower_url)?,
            ..GAMERPOWER.source()
        },
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_giveaways_with_attribution() {
        let raw: Vec<Raw> =
            parse_json(include_bytes!("../../../tests/fixtures/gamerpower.json")).unwrap();
        let count = raw.len();
        let items: Vec<_> = raw.into_iter().filter_map(convert).collect();
        assert_eq!(items.len(), count);
        assert!(
            items
                .iter()
                .all(|i| i.source.url.starts_with("https://www.gamerpower.com/"))
        );
        assert!(items.iter().all(|i| !i.title.ends_with("Giveaway")));
        assert_eq!(items[0].original_price_text.as_deref(), Some("$2.99"));
    }

    #[test]
    fn missing_end_date_is_none() {
        assert_eq!(date(Some("N/A".into())), None);
    }
}
