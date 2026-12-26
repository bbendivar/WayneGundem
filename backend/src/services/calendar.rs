use chrono::{Datelike, NaiveDate};
use futures::future::join_all;

use super::{App, merge_statuses, ttl};
use crate::{
    models::{CalendarEvent, EventKind, Health, SourceStatus},
    providers::{
        NAGER, STEAM,
        calendar::{dataset, nager},
    },
};

impl App {
    pub async fn calendar(
        &self,
        from: NaiveDate,
        to: NaiveDate,
        kind: Option<EventKind>,
    ) -> (Vec<CalendarEvent>, Vec<SourceStatus>) {
        let wants = |k: EventKind| kind.is_none_or(|kind| kind == k);
        let mut statuses = Vec::new();
        let mut events = dataset::events(from, to);

        if wants(EventKind::PublicHoliday) {
            let years = join_all((from.year()..=to.year()).map(|year| async move {
                self.load(
                    NAGER,
                    NAGER.id,
                    &self.holidays,
                    &year.to_string(),
                    ttl::DAILY,
                    || nager::holidays(&self.http, &self.endpoints.nager, year),
                )
                .await
            }))
            .await;
            for year in years {
                for holiday in year.value.iter().flat_map(|v| v.iter()) {
                    let known = events
                        .iter()
                        .any(|e| e.kind == EventKind::PublicHoliday && e.date == holiday.date);
                    if !known && holiday.date >= from && holiday.date <= to {
                        events.push(holiday.clone());
                    }
                }
                statuses.push(year.status);
            }
        }
        if wants(EventKind::GameRelease) {
            let (games, games_status) = self.upcoming_games().await;
            statuses.extend(games_status);
            events.extend(games.into_iter().filter_map(|game| {
                let date = game.release_date.filter(|d| *d >= from && *d <= to)?;
                Some(CalendarEvent {
                    id: format!("release:{}", game.id),
                    date,
                    end_date: None,
                    title: game.title,
                    kind: EventKind::GameRelease,
                    note: Some(STEAM.name.into()),
                    url: Some(game.url),
                    source: game.source,
                })
            }));
        }

        events.retain(|e| wants(e.kind));
        events.sort_by_key(|e| e.date);

        for event in &events {
            if !statuses.iter().any(|s| s.id == event.source.id) {
                statuses.push(SourceStatus {
                    id: event.source.id.clone(),
                    name: event.source.name.clone(),
                    url: event.source.url.clone(),
                    status: Health::Ok,
                    fetched_at: None,
                    stale: false,
                    message: None,
                });
            }
        }
        let verified = dataset::religious_until();
        if wants(EventKind::Religious)
            && to.year() > verified
            && let Some(status) = statuses.iter_mut().find(|s| s.id == "diyanet")
        {
            status.message = Some(format!("Dinî günler {verified} sonuna kadar doğrulandı"));
        }
        (events, merge_statuses(statuses))
    }
}
