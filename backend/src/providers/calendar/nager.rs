//! Nager.Date resmî tatilleri. "Tentative" dinî tarihler Diyanet takviminden sapabildiği için atılır.

use chrono::NaiveDate;
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{CalendarEvent, EventKind},
    providers::{NAGER, http::Http},
};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Raw {
    date: NaiveDate,
    local_name: String,
    name: String,
}

pub async fn holidays(
    http: &Http,
    base: &str,
    year: i32,
) -> Result<Vec<CalendarEvent>, ProviderError> {
    let raw = http
        .json(&format!("{base}/api/v3/PublicHolidays/{year}/TR"), &[])
        .await?;
    Ok(convert(raw))
}

fn convert(raw: Vec<Raw>) -> Vec<CalendarEvent> {
    raw.into_iter()
        .filter(|h| !h.name.contains("Tentative") && !h.local_name.contains("Tentative"))
        .map(|h| CalendarEvent {
            id: format!("nager:{}", h.date),
            date: h.date,
            end_date: None,
            title: h.local_name,
            kind: EventKind::PublicHoliday,
            note: None,
            url: None,
            source: NAGER.source(),
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn drops_tentative_dates() {
        let raw: Vec<Raw> =
            parse_json(include_bytes!("../../../tests/fixtures/nager.json")).unwrap();
        assert!(raw.iter().any(|h| h.name.contains("Tentative")));
        let events = convert(raw);
        assert!(!events.is_empty());
        assert!(events.iter().all(|e| !e.title.contains("Bayramı 1. Gün")));
    }
}
