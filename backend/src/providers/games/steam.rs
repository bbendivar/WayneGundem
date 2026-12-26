//! Steam mağaza uç noktaları. Resmî olarak belgelenmemiştir; yanıt biçimi değişebilir.

use std::collections::HashMap;

use chrono::{DateTime, NaiveDate, Utc};
use futures::{StreamExt, stream};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{Game, GameDeal, Price},
    providers::{STEAM, http::Http, safe_url},
};

const LOCALE: [(&str, &str); 2] = [("cc", "tr"), ("l", "turkish")];

#[derive(Debug, Default)]
pub struct Featured {
    pub deals: Vec<GameDeal>,
    pub new_releases: Vec<Game>,
    pub top_sellers: Vec<Game>,
    pub coming_soon: Vec<Game>,
}

#[derive(Deserialize)]
struct RawFeatured {
    specials: Option<Section>,
    new_releases: Option<Section>,
    top_sellers: Option<Section>,
    coming_soon: Option<Section>,
}

#[derive(Deserialize)]
struct Section {
    #[serde(default)]
    items: Vec<RawItem>,
}

#[derive(Deserialize)]
struct RawItem {
    id: u64,
    /// 0 oyun/uygulama; paket ve setlerin adresi farklıdır.
    #[serde(rename = "type", default)]
    kind: u8,
    name: String,
    #[serde(default)]
    discount_percent: u32,
    original_price: Option<i64>,
    final_price: Option<i64>,
    currency: Option<String>,
    header_image: Option<String>,
    large_capsule_image: Option<String>,
    discount_expiration: Option<i64>,
}

impl RawItem {
    fn price(&self) -> Option<Price> {
        let current = self.final_price?;
        price(
            self.currency.clone()?,
            current,
            self.original_price.unwrap_or(current),
            self.discount_percent,
        )
    }

    fn url(&self) -> String {
        let path = match self.kind {
            1 => "sub",
            2 => "bundle",
            _ => "app",
        };
        format!("{}/{path}/{}", STEAM.url, self.id)
    }

    fn image(&self) -> Option<String> {
        self.header_image
            .as_deref()
            .or(self.large_capsule_image.as_deref())
            .and_then(safe_url)
    }

    fn game(&self, with_price: bool) -> Game {
        Game {
            id: format!("steam:{}:{}", self.kind, self.id),
            title: self.name.trim().to_owned(),
            url: self.url(),
            image_url: self.image(),
            store: STEAM.name.into(),
            release_date: None,
            release_date_text: None,
            price: self.price().filter(|_| with_price),
            source: STEAM.source(),
        }
    }

    fn deal(&self) -> Option<GameDeal> {
        let price = self.price().filter(|p| p.discount_percent > 0)?;
        Some(GameDeal {
            id: format!("steam:{}:{}", self.kind, self.id),
            title: self.name.trim().to_owned(),
            url: self.url(),
            image_url: self.image(),
            store: STEAM.name.into(),
            price,
            ends_at: self
                .discount_expiration
                .and_then(|s| DateTime::<Utc>::from_timestamp(s, 0)),
            source: STEAM.source(),
        })
    }
}

/// Steam tutarları yüzde bir birimle (kuruş/cent) verir.
fn price(currency: String, current: i64, original: i64, discount_percent: u32) -> Option<Price> {
    (current >= 0).then(|| Price {
        currency,
        current: current as f64 / 100.0,
        original: (original > current).then_some(original as f64 / 100.0),
        discount_percent,
    })
}

pub async fn featured(http: &Http, base: &str) -> Result<Featured, ProviderError> {
    let raw = http
        .json(&format!("{base}/api/featuredcategories"), &LOCALE)
        .await?;
    convert_featured(raw)
}

fn convert_featured(raw: RawFeatured) -> Result<Featured, ProviderError> {
    let items = |section: Option<Section>| section.map(|s| s.items).unwrap_or_default();
    let mut featured = Featured {
        deals: items(raw.specials)
            .iter()
            .filter_map(RawItem::deal)
            .collect(),
        new_releases: items(raw.new_releases)
            .iter()
            .map(|i| i.game(true))
            .collect(),
        top_sellers: items(raw.top_sellers)
            .iter()
            .map(|i| i.game(true))
            .collect(),
        // Çıkmamış oyunlarda Steam fiyatı 0 gönderir; "ücretsiz" sanılmasın diye atılır.
        coming_soon: items(raw.coming_soon)
            .iter()
            .map(|i| i.game(false))
            .collect(),
    };
    // Steam aynı oyunu bir listede iki kez gönderebiliyor.
    let mut seen = std::collections::HashSet::new();
    featured.deals.retain(|d| seen.insert(d.id.clone()));
    for list in [
        &mut featured.new_releases,
        &mut featured.top_sellers,
        &mut featured.coming_soon,
    ] {
        let mut seen = std::collections::HashSet::new();
        list.retain(|g| seen.insert(g.id.clone()));
    }
    if featured.new_releases.is_empty() && featured.top_sellers.is_empty() {
        return Err(ProviderError::Parse("Steam listeleri boş geldi".into()));
    }
    Ok(featured)
}

#[derive(Deserialize)]
struct RawDetails {
    data: Option<DetailsData>,
}

#[derive(Deserialize)]
struct DetailsData {
    release_date: Option<ReleaseDate>,
}

#[derive(Deserialize)]
struct ReleaseDate {
    date: String,
}

/// Çıkış tarihlerini ekler. Tek bir oyunun ayrıntısı alınamazsa tarihi boş kalır.
pub async fn with_release_dates(http: &Http, base: &str, games: Vec<Game>) -> Vec<Game> {
    stream::iter(games)
        .map(|mut game| async move {
            let Some(app_id) = game.id.strip_prefix("steam:0:").map(str::to_owned) else {
                return game;
            };
            let query = [
                ("appids", app_id.as_str()),
                ("filters", "release_date"),
                LOCALE[0],
                LOCALE[1],
            ];
            let details: Result<HashMap<String, RawDetails>, _> =
                http.json(&format!("{base}/api/appdetails"), &query).await;
            match details {
                Ok(mut details) => {
                    let date = details
                        .remove(&app_id)
                        .and_then(|d| d.data?.release_date)
                        .map(|d| d.date.trim().to_owned())
                        .filter(|d| !d.is_empty());
                    game.release_date = date.as_deref().and_then(parse_turkish_date);
                    game.release_date_text = date;
                }
                Err(error) => tracing::warn!(%error, app_id, "Steam çıkış tarihi alınamadı"),
            }
            game
        })
        .buffered(3)
        .collect()
        .await
}

/// "26 Ara 2026" biçimini çözer; "2027 1. Çeyrek" gibi kesin olmayan tarihler `None` döner.
fn parse_turkish_date(text: &str) -> Option<NaiveDate> {
    const MONTHS: [&str; 12] = [
        "oca", "sub", "mar", "nis", "may", "haz", "tem", "agu", "eyl", "eki", "kas", "ara",
    ];
    let folded = crate::services::text::fold(text);
    let mut parts = folded.split_whitespace();
    let day = parts.next()?.parse().ok()?;
    let month: String = parts.next()?.chars().take(3).collect();
    let year = parts.next()?.parse().ok()?;
    if parts.next().is_some() {
        return None;
    }
    let month = MONTHS.iter().position(|m| *m == month)? as u32 + 1;
    NaiveDate::from_ymd_opt(year, month, day)
}

#[derive(Deserialize)]
struct RawSearch {
    #[serde(default)]
    items: Vec<SearchItem>,
}

#[derive(Deserialize)]
struct SearchItem {
    id: u64,
    name: String,
    price: Option<SearchPrice>,
    tiny_image: Option<String>,
}

#[derive(Deserialize)]
struct SearchPrice {
    currency: String,
    initial: i64,
    #[serde(rename = "final")]
    current: i64,
}

pub async fn search(http: &Http, base: &str, term: &str) -> Result<Vec<Game>, ProviderError> {
    let raw: RawSearch = http
        .json(
            &format!("{base}/api/storesearch/"),
            &[("term", term), LOCALE[0], LOCALE[1]],
        )
        .await?;
    Ok(convert_search(raw))
}

fn convert_search(raw: RawSearch) -> Vec<Game> {
    raw.items
        .into_iter()
        .map(|item| Game {
            id: format!("steam:0:{}", item.id),
            title: item.name,
            url: format!("{}/app/{}", STEAM.url, item.id),
            image_url: item.tiny_image.as_deref().and_then(safe_url),
            store: STEAM.name.into(),
            release_date: None,
            release_date_text: None,
            price: item.price.and_then(|p| {
                let discount = if p.initial > p.current {
                    ((p.initial - p.current) as f64 / p.initial as f64 * 100.0).round() as u32
                } else {
                    0
                };
                price(p.currency, p.current, p.initial, discount)
            }),
            source: STEAM.source(),
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_featured_lists() {
        let raw = parse_json(include_bytes!(
            "../../../tests/fixtures/steam_featured.json"
        ))
        .unwrap();
        let featured = convert_featured(raw).unwrap();
        let elden = featured
            .deals
            .iter()
            .find(|d| d.title == "ELDEN RING")
            .unwrap();
        assert_eq!(elden.price.current, 25.99);
        assert_eq!(elden.price.original, Some(39.99));
        assert_eq!(elden.price.currency, "USD");
        assert!(featured.coming_soon.iter().all(|g| g.price.is_none()));
        assert!(!featured.new_releases.is_empty());
    }

    #[test]
    fn drops_repeated_deals() {
        let item = r#"{"id":1,"name":"A","discount_percent":50,"original_price":200,"final_price":100,"currency":"USD"}"#;
        let json = format!(
            r#"{{"specials":{{"items":[{item},{item}]}},"new_releases":{{"items":[{item}]}}}}"#
        );
        let featured = convert_featured(parse_json(json.as_bytes()).unwrap()).unwrap();
        assert_eq!(featured.deals.len(), 1);
    }

    #[test]
    fn converts_search_prices() {
        let raw = parse_json(include_bytes!("../../../tests/fixtures/steam_search.json")).unwrap();
        let games = convert_search(raw);
        let portal = games.iter().find(|g| g.title == "Portal 2").unwrap();
        let price = portal.price.as_ref().unwrap();
        assert_eq!((price.current, price.discount_percent), (1.43, 80));
    }

    #[test]
    fn parses_only_exact_dates() {
        assert_eq!(
            parse_turkish_date("26 Ara 2026"),
            NaiveDate::from_ymd_opt(2026, 12, 26)
        );
        assert_eq!(
            parse_turkish_date("3 Ağu 2027"),
            NaiveDate::from_ymd_opt(2027, 8, 3)
        );
        assert_eq!(parse_turkish_date("2027 1. Çeyrek"), None);
        assert_eq!(parse_turkish_date("Yakında"), None);
    }
}
