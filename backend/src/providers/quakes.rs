//! AFAD deprem kataloğu. Zamanlar UTC'dir (EMSC'deki aynı kayıtla karşılaştırıldı).

use chrono::{DateTime, Duration, NaiveDateTime, Utc};
use serde::Deserialize;

use crate::{errors::ProviderError, models::Earthquake, providers::http::Http};

pub const MIN_MAGNITUDE: &str = "2";
const DAYS: i64 = 3;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Raw {
    #[serde(rename = "eventID")]
    event_id: String,
    location: String,
    latitude: String,
    longitude: String,
    depth: String,
    magnitude: String,
    date: String,
}

pub async fn recent(
    http: &Http,
    base: &str,
    now: DateTime<Utc>,
) -> Result<Vec<Earthquake>, ProviderError> {
    let time = |t: DateTime<Utc>| t.format("%Y-%m-%dT%H:%M:%S").to_string();
    let raw: Vec<Raw> = http
        .json(
            &format!("{base}/apiv2/event/filter"),
            &[
                ("start", &time(now - Duration::days(DAYS))),
                ("end", &time(now)),
                ("minmag", MIN_MAGNITUDE),
                ("orderby", "timedesc"),
                ("limit", "300"),
            ],
        )
        .await?;
    Ok(raw.into_iter().filter_map(convert).collect())
}

fn convert(raw: Raw) -> Option<Earthquake> {
    Some(Earthquake {
        id: raw.event_id,
        place: raw.location,
        magnitude: raw.magnitude.parse().ok()?,
        depth_km: raw.depth.parse().ok()?,
        latitude: raw.latitude.parse().ok()?,
        longitude: raw.longitude.parse().ok()?,
        occurred_at: NaiveDateTime::parse_from_str(raw.date.get(..19)?, "%Y-%m-%dT%H:%M:%S")
            .ok()?
            .and_utc(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn reads_numbers_and_utc_time() {
        let raw: Vec<Raw> = parse_json(include_bytes!("../../tests/fixtures/afad.json")).unwrap();
        let quake = convert(raw.into_iter().next().unwrap()).unwrap();
        assert_eq!(quake.magnitude, 2.3);
        assert_eq!(quake.occurred_at.to_rfc3339(), "2026-12-26T10:20:29+00:00");
        assert!(quake.place.contains("Datça"));
    }
}
