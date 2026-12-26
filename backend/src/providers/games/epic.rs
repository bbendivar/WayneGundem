//! Epic Games Store ücretsiz oyun promosyonları.

use chrono::{DateTime, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{Giveaway, GiveawayStatus},
    providers::{EPIC, http::Http, safe_url},
};

#[derive(Deserialize)]
struct Root {
    data: Data,
}
#[derive(Deserialize)]
struct Data {
    #[serde(rename = "Catalog")]
    catalog: Catalog,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Catalog {
    search_store: SearchStore,
}
#[derive(Deserialize)]
struct SearchStore {
    elements: Vec<Element>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Element {
    id: String,
    title: String,
    description: Option<String>,
    product_slug: Option<String>,
    #[serde(default)]
    key_images: Vec<Image>,
    offer_mappings: Option<Vec<Mapping>>,
    catalog_ns: Option<CatalogNs>,
    promotions: Option<Promotions>,
}
#[derive(Deserialize)]
struct Image {
    #[serde(rename = "type")]
    kind: String,
    url: String,
}
#[derive(Deserialize)]
struct CatalogNs {
    mappings: Option<Vec<Mapping>>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Mapping {
    page_slug: String,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Promotions {
    #[serde(default)]
    promotional_offers: Vec<OfferGroup>,
    #[serde(default)]
    upcoming_promotional_offers: Vec<OfferGroup>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct OfferGroup {
    promotional_offers: Vec<Offer>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Offer {
    start_date: Option<DateTime<Utc>>,
    end_date: Option<DateTime<Utc>>,
    discount_setting: DiscountSetting,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct DiscountSetting {
    /// Ödenecek yüzde: 0 tamamen ücretsiz demektir.
    discount_percentage: u32,
}

pub async fn giveaways(http: &Http, base: &str) -> Result<Vec<Giveaway>, ProviderError> {
    let root = http
        .json(
            &format!("{base}/freeGamesPromotions"),
            &[
                ("locale", "tr"),
                ("country", "TR"),
                ("allowCountries", "TR"),
            ],
        )
        .await?;
    Ok(convert(root, Utc::now()))
}

fn convert(root: Root, now: DateTime<Utc>) -> Vec<Giveaway> {
    root.data
        .catalog
        .search_store
        .elements
        .into_iter()
        .filter_map(|e| convert_element(e, now))
        .collect()
}

fn convert_element(element: Element, now: DateTime<Utc>) -> Option<Giveaway> {
    let promotions = element.promotions.as_ref()?;
    let offer = promotions
        .promotional_offers
        .iter()
        .chain(&promotions.upcoming_promotional_offers)
        .flat_map(|g| &g.promotional_offers)
        .filter(|o| o.discount_setting.discount_percentage == 0)
        .filter(|o| o.end_date.is_none_or(|end| end > now))
        .min_by_key(|o| o.start_date)?;
    let status = if offer.start_date.is_some_and(|start| start > now) {
        GiveawayStatus::Upcoming
    } else {
        GiveawayStatus::Active
    };
    let slug = element
        .offer_mappings
        .iter()
        .flatten()
        .chain(
            element
                .catalog_ns
                .iter()
                .flat_map(|c| c.mappings.iter().flatten()),
        )
        .map(|m| m.page_slug.as_str())
        .chain(element.product_slug.as_deref())
        .map(|s| s.trim_end_matches("/home"))
        // Duyurulmamış oyunlarda Epic slug yerine "[]" gönderir.
        .find(|s| {
            !s.is_empty()
                && s.chars()
                    .all(|c| c.is_ascii_alphanumeric() || "-_".contains(c))
        });
    let url = slug.map_or(EPIC.url.to_owned(), |s| {
        format!("https://store.epicgames.com/tr/p/{s}")
    });
    let image = [
        "OfferImageWide",
        "DieselStoreFrontWide",
        "VaultClosed",
        "Thumbnail",
    ]
    .iter()
    .find_map(|kind| element.key_images.iter().find(|i| i.kind == *kind))
    .or(element.key_images.first());

    Some(Giveaway {
        id: format!("epic:{}", element.id),
        url,
        image_url: image.and_then(|i| safe_url(&i.url)),
        platform: EPIC.name.into(),
        description: element
            .description
            .filter(|d| !d.is_empty() && *d != element.title),
        title: element.title,
        original_price_text: None,
        starts_at: offer.start_date,
        ends_at: offer.end_date,
        status,
        source: EPIC.source(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    fn at(now: &str) -> Vec<Giveaway> {
        let root = parse_json(include_bytes!("../../../tests/fixtures/epic.json")).unwrap();
        convert(root, now.parse().unwrap())
    }

    #[test]
    fn separates_active_and_upcoming() {
        let items = at("2026-12-26T12:00:00Z");
        assert_eq!(items.len(), 2);
        assert_eq!(items[0].status, GiveawayStatus::Active);
        assert_eq!(items[0].url, "https://store.epicgames.com/tr/p/deathloop");
        assert_eq!(items[1].status, GiveawayStatus::Upcoming);
        assert_eq!(items[1].url, EPIC.url);
    }

    #[test]
    fn drops_expired_offers() {
        let items = at("2026-12-26T17:00:00Z");
        assert_eq!(items.len(), 1);
        assert_eq!(items[0].status, GiveawayStatus::Active);
        assert!(at("2027-01-05T00:00:00Z").is_empty());
    }
}
