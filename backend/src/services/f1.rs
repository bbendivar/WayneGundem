use std::sync::Arc;

use chrono::{Datelike, Utc};
use serde::Serialize;

use super::{App, istanbul_date, merge_statuses, ttl};
use crate::{
    models::{DriverStanding, LastRace, Race, SourceStatus, TeamStanding},
    providers::{JOLPICA, sports::f1},
};

#[derive(Debug, Serialize)]
pub struct Formula1 {
    pub season: i32,
    pub races: Vec<Race>,
    /// Bu sezon bittiyse gelecek sezonun takvimi; yayımlanmadıysa boştur.
    pub next_season: Option<NextSeason>,
    pub last_race: Option<LastRace>,
    pub drivers: Vec<DriverStanding>,
    pub teams: Vec<TeamStanding>,
}

#[derive(Debug, Serialize)]
pub struct NextSeason {
    pub season: i32,
    pub races: Vec<Race>,
}

impl App {
    pub async fn formula1(&self) -> (Formula1, Vec<SourceStatus>) {
        let today = istanbul_date(Utc::now());
        let season = today.year();
        let (http, base) = (&self.http, &*self.endpoints.jolpica);
        let calendar = |season: i32| async move {
            self.load(
                JOLPICA,
                JOLPICA.id,
                &self.races,
                &season.to_string(),
                ttl::HISTORY,
                || f1::calendar(http, base, season),
            )
            .await
        };
        let (races, last, drivers, teams) = tokio::join!(
            calendar(season),
            self.load(
                JOLPICA,
                JOLPICA.id,
                &self.last_race,
                "last",
                ttl::UPCOMING,
                || { f1::last_race(http, base) }
            ),
            self.load(
                JOLPICA,
                JOLPICA.id,
                &self.drivers,
                "drivers",
                ttl::UPCOMING,
                || { f1::drivers(http, base) }
            ),
            self.load(
                JOLPICA,
                JOLPICA.id,
                &self.teams,
                "teams",
                ttl::UPCOMING,
                || { f1::teams(http, base) }
            ),
        );
        let mut statuses = vec![races.status, last.status, drivers.status, teams.status];
        let races = races.value.map(Arc::unwrap_or_clone).unwrap_or_default();
        let is_over = races.last().is_some_and(|race| race.date < today);
        let next_season = if is_over {
            let next = calendar(season + 1).await;
            statuses.push(next.status);
            // Alınamayan takvim "yayımlanmadı" diye gösterilmez.
            next.value.map(|races| NextSeason {
                season: season + 1,
                races: Arc::unwrap_or_clone(races),
            })
        } else {
            None
        };
        let formula1 = Formula1 {
            season,
            races,
            next_season,
            last_race: last.value.and_then(Arc::unwrap_or_clone),
            drivers: drivers.value.map(Arc::unwrap_or_clone).unwrap_or_default(),
            teams: teams.value.map(Arc::unwrap_or_clone).unwrap_or_default(),
        };
        (formula1, merge_statuses(statuses))
    }
}
