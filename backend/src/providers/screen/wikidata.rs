//! Wikidata (CC0): dizinin kendi resmî YouTube kanalı. Kanalı yazmayan dizide bağlantı gösterilmez;
//! ada göre arama yapılmaz, çünkü başkasının yüklediği videoya götürebilir.

use std::collections::HashMap;

use serde::Deserialize;

use crate::{errors::ProviderError, providers::http::Http};

#[derive(Deserialize)]
struct Raw {
    results: Results,
}
#[derive(Deserialize)]
struct Results {
    bindings: Vec<Row>,
}
#[derive(Deserialize)]
struct Row {
    imdb: Value,
    channel: Value,
}
#[derive(Deserialize)]
struct Value {
    value: String,
}

pub fn is_imdb_id(id: &str) -> bool {
    id.strip_prefix("tt")
        .is_some_and(|n| !n.is_empty() && n.bytes().all(|b| b.is_ascii_digit()))
}

/// IMDb kimliğinden kanal adresine eşleme. Kimlikler `is_imdb_id` ile denetlenmiş olmalıdır.
pub async fn channels(
    http: &Http,
    base: &str,
    imdb_ids: &[&str],
) -> Result<HashMap<String, String>, ProviderError> {
    let values: String = imdb_ids.iter().map(|id| format!("\"{id}\" ")).collect();
    let query = format!(
        "SELECT ?imdb ?channel WHERE {{ VALUES ?imdb {{ {values}}} \
         ?show wdt:P345 ?imdb; wdt:P2397 ?channel. }} ORDER BY ?imdb ?channel"
    );
    let raw: Raw = http
        .json(
            &format!("{base}/sparql"),
            &[("format", "json"), ("query", &query)],
        )
        .await?;
    Ok(convert(raw))
}

fn convert(raw: Raw) -> HashMap<String, String> {
    let mut channels = HashMap::new();
    for Row { imdb, channel } in raw.results.bindings {
        if is_channel_id(&channel.value) {
            channels
                .entry(imdb.value)
                .or_insert_with(|| format!("https://www.youtube.com/channel/{}", channel.value));
        }
    }
    channels
}

fn is_channel_id(id: &str) -> bool {
    id.len() == 24
        && id.starts_with("UC")
        && id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_only_valid_channels() {
        let raw = serde_json::from_str(
            r#"{"results":{"bindings":[
                {"imdb":{"value":"tt1"},"channel":{"value":"UCBmIU28lqzGn_7ehXaJuzhA"}},
                {"imdb":{"value":"tt2"},"channel":{"value":"../watch?v=x"}}]}}"#,
        )
        .unwrap();
        let channels = convert(raw);
        assert_eq!(channels.len(), 1);
        assert_eq!(
            channels["tt1"],
            "https://www.youtube.com/channel/UCBmIU28lqzGn_7ehXaJuzhA"
        );
        assert!(is_imdb_id("tt34063491"));
        assert!(!is_imdb_id("tt1\" } #"));
    }
}
