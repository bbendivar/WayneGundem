//! Confs.tech'in açık (MIT) konferans listesi: yıl ve konu başına bir JSON dosyası.

use chrono::NaiveDate;
use futures::future::try_join_all;
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{Happening, HappeningKind},
    providers::{CONFS_TECH, http::Http, safe_url},
};

const TOPICS: [&str; 16] = [
    "general",
    "android",
    "api",
    "data",
    "devops",
    "dotnet",
    "ios",
    "java",
    "javascript",
    "leadership",
    "opensource",
    "php",
    "product",
    "python",
    "security",
    "ux",
];

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Conference {
    name: String,
    url: String,
    start_date: NaiveDate,
    end_date: Option<NaiveDate>,
    city: Option<String>,
    country: Option<String>,
    #[serde(default)]
    online: bool,
}

/// Türkiye'dekiler ve çevrim içi izlenebilenler.
pub async fn happenings(
    http: &Http,
    base: &str,
    years: [i32; 2],
) -> Result<Vec<Happening>, ProviderError> {
    let files = years
        .iter()
        .flat_map(|year| TOPICS.map(|topic| format!("{base}/conferences/{year}/{topic}.json")));
    let lists = try_join_all(files.map(|url| async move {
        match http.json::<Vec<Conference>>(&url, &[]).await {
            // O yıl o konuda konferans yoksa dosya da yoktur.
            Err(ProviderError::Status(404)) => Ok(vec![]),
            other => other,
        }
    }))
    .await?;
    Ok(convert(lists.into_iter().flatten()))
}

fn convert(conferences: impl Iterator<Item = Conference>) -> Vec<Happening> {
    let mut items: Vec<Happening> = Vec::new();
    for conference in conferences {
        let is_turkish = matches!(conference.country.as_deref(), Some("Turkey" | "Türkiye"));
        if !is_turkish && !conference.online {
            continue;
        }
        let Some(url) = safe_url(&conference.url) else {
            continue;
        };
        let id = format!("confs:{}:{}", conference.start_date, conference.name);
        // Aynı konferans birden çok konu dosyasında yer alabilir.
        if items.iter().any(|item| item.id == id) {
            continue;
        }
        items.push(Happening {
            id,
            title: conference.name,
            kind: HappeningKind::Technology,
            starts_on: conference.start_date,
            ends_on: conference.end_date.unwrap_or(conference.start_date),
            city: conference.city.filter(|_| is_turkish).map(|city| {
                if city == "Istanbul" {
                    "İstanbul".into()
                } else {
                    city
                }
            }),
            venue: None,
            online: conference.online,
            is_free: None,
            url,
            image_url: None,
            source: CONFS_TECH.source(),
        });
    }
    items
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_turkish_and_online_conferences_once() {
        let raw: Vec<Conference> = serde_json::from_str(
            r#"[
            {"name":"Java Day Istanbul","url":"https://www.javaday.istanbul","startDate":"2027-04-17","endDate":"2027-04-17","city":"Istanbul","country":"Turkey","online":false},
            {"name":"Java Day Istanbul","url":"https://www.javaday.istanbul","startDate":"2027-04-17","city":"Istanbul","country":"Turkey"},
            {"name":"JavaLand","url":"https://www.javaland.eu","startDate":"2027-03-01","city":"Rust","country":"Germany","online":true},
            {"name":"Uzak","url":"https://a.example","startDate":"2027-03-01","city":"Paris","country":"France"}
        ]"#,
        )
        .unwrap();
        let items = convert(raw.into_iter());
        assert_eq!(items.len(), 2);
        assert_eq!(items[0].city.as_deref(), Some("İstanbul"));
        assert_eq!((items[1].city.as_deref(), items[1].online), (None, true));
    }
}
