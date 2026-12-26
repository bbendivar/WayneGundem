//! TVmaze: Türkiye kanallarının dizi yayın akışı. Lisans CC BY-SA, kaynak gösterilir.

use chrono::{DateTime, Days, NaiveDate, Utc};
use futures::future::try_join_all;
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::Episode,
    providers::{http::Http, safe_url, screen::wikidata::is_imdb_id},
};

const DAYS: u64 = 7;

#[derive(Deserialize)]
struct Raw {
    id: u64,
    url: String,
    name: Option<String>,
    season: Option<u32>,
    number: Option<u32>,
    airstamp: Option<DateTime<Utc>>,
    show: Show,
}
#[derive(Deserialize)]
struct Show {
    name: String,
    network: Option<Network>,
    image: Option<Image>,
    #[serde(default)]
    externals: Externals,
}
#[derive(Default, Deserialize)]
struct Externals {
    imdb: Option<String>,
}
#[derive(Deserialize)]
struct Network {
    name: String,
}
#[derive(Deserialize)]
struct Image {
    medium: Option<String>,
}

/// Bugünden başlayarak bir haftalık akış.
pub async fn week(
    http: &Http,
    base: &str,
    today: NaiveDate,
) -> Result<Vec<Episode>, ProviderError> {
    let url = format!("{base}/schedule");
    let days = (0..DAYS).filter_map(|n| today.checked_add_days(Days::new(n)));
    let days = try_join_all(days.map(|day| {
        let url = &url;
        async move {
            let query = [("country", "TR"), ("date", &*day.to_string())];
            http.json::<Vec<Raw>>(url, &query).await
        }
    }))
    .await?;
    let mut episodes: Vec<Episode> = days.into_iter().flatten().filter_map(convert).collect();
    episodes.sort_by_key(|e| e.airs_at);
    Ok(episodes)
}

fn convert(raw: Raw) -> Option<Episode> {
    Some(Episode {
        id: raw.id.to_string(),
        show: raw.show.name,
        title: raw.name,
        season: raw.season,
        number: raw.number,
        airs_at: raw.airstamp?,
        channel: raw.show.network.map(|n| n.name),
        url: safe_url(&raw.url)?,
        image_url: raw.show.image.and_then(|i| safe_url(&i.medium?)),
        youtube_url: None,
        imdb_id: raw.show.externals.imdb.filter(|id| is_imdb_id(id)),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_an_episode() {
        let raw: Vec<Raw> =
            parse_json(include_bytes!("../../../tests/fixtures/tvmaze.json")).unwrap();
        let episode = convert(raw.into_iter().next().unwrap()).unwrap();
        assert_eq!(episode.show, "Uzak Şehir");
        assert_eq!(episode.channel.as_deref(), Some("Kanal D"));
        assert_eq!(episode.airs_at.to_rfc3339(), "2026-12-28T17:00:00+00:00");
        assert_eq!(episode.imdb_id.as_deref(), Some("tt34063491"));
    }
}
