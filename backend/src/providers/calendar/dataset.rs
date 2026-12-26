//! Kendi özel gün veri setimiz. Kaynaklar `data/calendar.json` içinde her grup için yazılıdır.

use std::sync::LazyLock;

use chrono::{Datelike, NaiveDate};
use serde::Deserialize;

use crate::models::{CalendarEvent, EventKind, SourceRef};

static DATASET: LazyLock<Dataset> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../../data/calendar.json"))
        .expect("calendar.json geçerli")
});

#[derive(Deserialize)]
struct Dataset {
    groups: Vec<Group>,
}

#[derive(Deserialize)]
struct Group {
    source: Source,
    kind: EventKind,
    /// Her yıl aynı günde tekrar edenler ("AA-GG").
    #[serde(default)]
    yearly: Vec<Yearly>,
    /// Tek bir tarihe bağlı olanlar.
    #[serde(default)]
    dated: Vec<Dated>,
}

#[derive(Deserialize)]
struct Source {
    id: String,
    name: String,
    url: String,
}

#[derive(Deserialize)]
struct Yearly {
    day: String,
    title: String,
    note: Option<String>,
}

#[derive(Deserialize)]
struct Dated {
    date: NaiveDate,
    end_date: Option<NaiveDate>,
    title: String,
    note: Option<String>,
}

pub fn events(from: NaiveDate, to: NaiveDate) -> Vec<CalendarEvent> {
    let mut events = Vec::new();
    for group in &DATASET.groups {
        let mut push =
            |date: NaiveDate, end_date: Option<NaiveDate>, title: &str, note: &Option<String>| {
                if date <= to && end_date.unwrap_or(date) >= from {
                    events.push(CalendarEvent {
                        id: format!("{}:{date}:{}", group.source.id, title.len()),
                        date,
                        end_date,
                        title: title.to_owned(),
                        kind: group.kind,
                        note: note.clone(),
                        url: None,
                        source: SourceRef {
                            id: group.source.id.clone(),
                            name: group.source.name.clone(),
                            url: group.source.url.clone(),
                        },
                    });
                }
            };
        for item in &group.dated {
            push(item.date, item.end_date, &item.title, &item.note);
        }
        for year in from.year()..=to.year() {
            for item in &group.yearly {
                let date = format!("{year}-{}", item.day).parse().expect("geçerli gün");
                push(date, None, &item.title, &item.note);
            }
        }
    }
    events
}

/// Dinî günlerin doğrulandığı son yıl; sonrası için kullanıcıya uyarı gösterilir.
pub fn religious_until() -> i32 {
    DATASET
        .groups
        .iter()
        .filter(|g| g.kind == EventKind::Religious)
        .flat_map(|g| &g.dated)
        .map(|d| d.date.year())
        .max()
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn day(text: &str) -> NaiveDate {
        text.parse().unwrap()
    }

    #[test]
    fn religious_dates_match_diyanet() {
        let events = events(day("2027-01-01"), day("2027-12-31"));
        let find = |title: &str| events.iter().find(|e| e.title == title).unwrap();
        assert_eq!(find("Ramazan Bayramı").date, day("2027-03-09"));
        assert_eq!(find("Ramazan Bayramı").end_date, Some(day("2027-03-11")));
        assert_eq!(find("Kurban Bayramı").date, day("2027-05-16"));
        assert_eq!(religious_until(), 2027);
    }

    #[test]
    fn includes_ongoing_ranges_and_respects_bounds() {
        let ongoing = events(day("2027-03-10"), day("2027-03-10"));
        assert_eq!(ongoing.len(), 1);
        assert_eq!(ongoing[0].title, "Ramazan Bayramı");
    }

    #[test]
    fn ids_are_unique() {
        let events = events(day("2027-01-01"), day("2028-12-31"));
        let ids: std::collections::HashSet<_> = events.iter().map(|e| &e.id).collect();
        assert_eq!(ids.len(), events.len());
    }
}
