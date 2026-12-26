//! Apple TV (iTunes) Türkiye mağazasının çok satan filmleri. Dijital satış listesidir, sinema değil.

use chrono::{DateTime, FixedOffset};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::Movie,
    providers::{http::Http, safe_url},
};

#[derive(Deserialize)]
struct Raw {
    feed: Feed,
}
#[derive(Deserialize)]
struct Feed {
    #[serde(default)]
    entry: Vec<Entry>,
}
#[derive(Deserialize)]
struct Label {
    label: String,
}
#[derive(Deserialize)]
struct Entry {
    #[serde(rename = "im:name")]
    name: Label,
    #[serde(rename = "im:image", default)]
    images: Vec<Label>,
    #[serde(rename = "im:price")]
    price: Option<Label>,
    #[serde(rename = "im:rentalPrice")]
    rental: Option<Label>,
    #[serde(rename = "im:releaseDate")]
    released: Option<Label>,
    id: Label,
}

pub async fn popular(http: &Http, base: &str) -> Result<Vec<Movie>, ProviderError> {
    let raw: Raw = http
        .json(&format!("{base}/tr/rss/topmovies/limit=25/json"), &[])
        .await?;
    Ok(raw.feed.entry.into_iter().filter_map(convert).collect())
}

fn convert(entry: Entry) -> Option<Movie> {
    let url = safe_url(&entry.id.label)?;
    let price = match (entry.rental, entry.price) {
        (Some(rental), _) => Some(format!("Kiralık {}", rental.label)),
        (None, Some(price)) => Some(price.label),
        (None, None) => None,
    };
    Some(Movie {
        id: url.clone(),
        title: entry.name.label,
        url,
        // Akıştaki kapak küçüktür; sunucu aynı adresten istenen boyu verir.
        image_url: entry
            .images
            .last()
            .and_then(|i| safe_url(&i.label.replace("115x170bb.png", "300x450bb.jpg"))),
        release_date: entry
            .released
            .and_then(|d| d.label.parse::<DateTime<FixedOffset>>().ok())
            .map(|d| d.date_naive()),
        note: price,
        youtube_url: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_a_store_entry() {
        let raw: Raw = parse_json(include_bytes!("../../../tests/fixtures/itunes.json")).unwrap();
        let movie = convert(raw.feed.entry.into_iter().next().unwrap()).unwrap();
        assert_eq!(movie.title, "The Odyssey (2026)");
        assert_eq!(movie.release_date.unwrap().to_string(), "2026-07-17");
        assert_eq!(movie.note.as_deref(), Some("Kiralık ₺29,99"));
        assert!(movie.image_url.unwrap().contains("300x450"));
    }
}
