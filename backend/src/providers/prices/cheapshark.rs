//! CheapShark mağaza fiyatları (USD). Yalnızca kullanıcı isteğiyle sorgulanır, toplu tarama yapılmaz.

use std::collections::HashMap;

use chrono::{DateTime, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{AllTimeLow, GameDeal, GamePrice, Price},
    providers::{CHEAPSHARK, http::Http, safe_url},
};

const CURRENCY: &str = "USD";
const SEARCH_LIMIT: &str = "10";

pub type Stores = HashMap<String, String>;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawStore {
    #[serde(rename = "storeID")]
    id: String,
    store_name: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawDeal {
    title: String,
    #[serde(rename = "dealID")]
    deal_id: String,
    #[serde(rename = "storeID")]
    store_id: String,
    sale_price: String,
    normal_price: String,
    thumb: Option<String>,
}

#[derive(Deserialize)]
struct RawGame {
    #[serde(rename = "gameID")]
    id: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawDetails {
    info: Info,
    cheapest_price_ever: Option<Cheapest>,
    #[serde(default)]
    deals: Vec<Offer>,
}
#[derive(Deserialize)]
struct Info {
    title: String,
    thumb: Option<String>,
}
#[derive(Deserialize)]
struct Cheapest {
    price: String,
    date: i64,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Offer {
    #[serde(rename = "storeID")]
    store_id: String,
    #[serde(rename = "dealID")]
    deal_id: String,
    price: String,
    retail_price: String,
}

/// `dealID` zaten URL kodlu gelir; ikinci kez kodlamak yönlendirmeyi bozar.
fn redirect(deal_id: &str) -> Option<String> {
    safe_url(&format!("{}/redirect?dealID={deal_id}", CHEAPSHARK.url))
}

fn price(current: &str, original: &str) -> Option<Price> {
    let current: f64 = current.parse().ok()?;
    let original: f64 = original.parse().ok()?;
    let discounted = original > current;
    Some(Price {
        currency: CURRENCY.into(),
        current,
        original: discounted.then_some(original),
        discount_percent: if discounted {
            ((original - current) / original * 100.0).round() as u32
        } else {
            0
        },
    })
}

fn store_name(stores: &Stores, id: &str) -> String {
    stores
        .get(id)
        .cloned()
        .unwrap_or_else(|| format!("Mağaza #{id}"))
}

pub async fn stores(http: &Http, base: &str) -> Result<Stores, ProviderError> {
    let raw: Vec<RawStore> = http.json(&format!("{base}/api/1.0/stores"), &[]).await?;
    Ok(raw.into_iter().map(|s| (s.id, s.store_name)).collect())
}

pub async fn deals(
    http: &Http,
    base: &str,
    stores: &Stores,
) -> Result<Vec<GameDeal>, ProviderError> {
    let raw = http
        .json(
            &format!("{base}/api/1.0/deals"),
            &[("pageSize", "30"), ("onSale", "1")],
        )
        .await?;
    Ok(convert_deals(raw, stores))
}

fn convert_deals(raw: Vec<RawDeal>, stores: &Stores) -> Vec<GameDeal> {
    raw.into_iter()
        .filter_map(|deal| {
            Some(GameDeal {
                id: format!("cheapshark:{}", deal.deal_id),
                url: redirect(&deal.deal_id)?,
                image_url: deal.thumb.as_deref().and_then(safe_url),
                store: store_name(stores, &deal.store_id),
                price: price(&deal.sale_price, &deal.normal_price)
                    .filter(|p| p.discount_percent > 0)?,
                title: deal.title,
                ends_at: None,
                source: CHEAPSHARK.source(),
            })
        })
        .collect()
}

pub async fn search(
    http: &Http,
    base: &str,
    stores: &Stores,
    title: &str,
) -> Result<Vec<GamePrice>, ProviderError> {
    let url = format!("{base}/api/1.0/games");
    let found: Vec<RawGame> = http
        .json(&url, &[("title", title), ("limit", SEARCH_LIMIT)])
        .await?;
    if found.is_empty() {
        return Ok(vec![]);
    }
    let ids: Vec<String> = found.into_iter().map(|g| g.id).collect();
    by_ids(http, base, stores, &ids).await
}

/// Kimliği bilinen oyunların güncel fiyatları.
pub async fn by_ids(
    http: &Http,
    base: &str,
    stores: &Stores,
    ids: &[String],
) -> Result<Vec<GamePrice>, ProviderError> {
    let url = format!("{base}/api/1.0/games");
    let mut details: HashMap<String, RawDetails> =
        http.json(&url, &[("ids", &ids.join(","))]).await?;
    Ok(ids
        .iter()
        .filter_map(|id| convert_details(id, details.remove(id)?, stores))
        .collect())
}

fn convert_details(id: &str, raw: RawDetails, stores: &Stores) -> Option<GamePrice> {
    let (best, price) = raw
        .deals
        .iter()
        .filter_map(|d| Some((d, price(&d.price, &d.retail_price)?)))
        .min_by(|a, b| a.1.current.total_cmp(&b.1.current))?;
    Some(GamePrice {
        id: format!("cheapshark:{id}"),
        title: raw.info.title,
        url: redirect(&best.deal_id)?,
        image_url: raw.info.thumb.as_deref().and_then(safe_url),
        store: store_name(stores, &best.store_id),
        price,
        all_time_low: raw.cheapest_price_ever.and_then(|c| {
            Some(AllTimeLow {
                currency: CURRENCY.into(),
                amount: c.price.parse().ok()?,
                date: DateTime::<Utc>::from_timestamp(c.date, 0),
            })
        }),
        source: CHEAPSHARK.source(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    fn stores() -> Stores {
        let raw: Vec<RawStore> = parse_json(include_bytes!(
            "../../../tests/fixtures/cheapshark_stores.json"
        ))
        .unwrap();
        raw.into_iter().map(|s| (s.id, s.store_name)).collect()
    }

    #[test]
    fn converts_deals_without_double_encoding() {
        let raw = parse_json(include_bytes!(
            "../../../tests/fixtures/cheapshark_deals.json"
        ))
        .unwrap();
        let deals = convert_deals(raw, &stores());
        assert_eq!(deals[0].price.discount_percent, 96);
        assert!(deals[0].url.contains("%2B") && !deals[0].url.contains("%25"));
        assert!(!deals[0].store.starts_with("Mağaza #"));
    }

    #[test]
    fn converts_all_time_low() {
        let raw = parse_json(include_bytes!(
            "../../../tests/fixtures/cheapshark_game.json"
        ))
        .unwrap();
        let game = convert_details("612", raw, &stores()).unwrap();
        let low = game.all_time_low.unwrap();
        assert_eq!(low.amount, 2.28);
        assert_eq!(low.date.unwrap().date_naive().to_string(), "2025-09-29");
        assert_eq!(game.price.current, 2.49);
    }
}
