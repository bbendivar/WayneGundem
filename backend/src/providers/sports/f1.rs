//! Jolpica F1 (Ergast'ın devamı): anahtarsız yarış takvimi, sonuç ve puan durumu.

use chrono::{DateTime, NaiveDate, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{DriverStanding, LastRace, Race, RaceResult, TeamStanding},
    providers::{http::Http, safe_url},
};

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct Raw {
    #[serde(rename = "MRData")]
    data: Data,
}
#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct Data {
    race_table: Option<RaceTable>,
    standings_table: Option<StandingsTable>,
}
#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct RaceTable {
    races: Vec<RawRace>,
}
#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct StandingsTable {
    standings_lists: Vec<StandingsList>,
}
#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct StandingsList {
    #[serde(default)]
    driver_standings: Vec<RawDriverStanding>,
    #[serde(default)]
    constructor_standings: Vec<RawTeamStanding>,
}
#[derive(Deserialize)]
struct Session {
    date: NaiveDate,
    time: Option<String>,
}
#[derive(Deserialize)]
struct RawRace {
    round: String,
    url: Option<String>,
    #[serde(rename = "raceName")]
    name: String,
    #[serde(rename = "Circuit")]
    circuit: Circuit,
    date: NaiveDate,
    time: Option<String>,
    #[serde(rename = "Qualifying")]
    qualifying: Option<Session>,
    #[serde(rename = "Sprint")]
    sprint: Option<Session>,
    #[serde(rename = "Results", default)]
    results: Vec<RawResult>,
}
#[derive(Deserialize)]
struct Circuit {
    #[serde(rename = "circuitName")]
    name: String,
    #[serde(rename = "Location")]
    location: Location,
}
#[derive(Deserialize)]
struct Location {
    locality: String,
    country: String,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Driver {
    given_name: String,
    family_name: String,
}
impl Driver {
    fn full_name(&self) -> String {
        format!("{} {}", self.given_name, self.family_name)
    }
}
#[derive(Deserialize)]
struct Constructor {
    name: String,
}
#[derive(Deserialize)]
struct FinishTime {
    time: String,
}
#[derive(Deserialize)]
struct RawResult {
    position: String,
    points: String,
    status: String,
    #[serde(rename = "Driver")]
    driver: Driver,
    #[serde(rename = "Constructor")]
    constructor: Constructor,
    #[serde(rename = "Time")]
    time: Option<FinishTime>,
}
#[derive(Deserialize)]
struct RawDriverStanding {
    position: Option<String>,
    points: String,
    wins: String,
    #[serde(rename = "Driver")]
    driver: Driver,
    #[serde(rename = "Constructors", default)]
    constructors: Vec<Constructor>,
}
#[derive(Deserialize)]
struct RawTeamStanding {
    position: Option<String>,
    points: String,
    wins: String,
    #[serde(rename = "Constructor")]
    constructor: Constructor,
}

/// Saat açıklanmadıysa `None`; gün yine de `date` alanındadır.
fn at(date: NaiveDate, time: Option<&str>) -> Option<DateTime<Utc>> {
    format!("{date}T{}", time?).parse().ok()
}

async fn get(http: &Http, base: &str, path: &str) -> Result<Data, ProviderError> {
    let url = format!("{base}/ergast/f1/{path}.json");
    let raw: Raw = http.json(&url, &[("limit", "100")]).await?;
    Ok(raw.data)
}

fn races(data: Data) -> Vec<RawRace> {
    data.race_table.map(|t| t.races).unwrap_or_default()
}

/// Takvimi henüz yayımlanmamış sezon boş liste döner.
pub async fn calendar(http: &Http, base: &str, season: i32) -> Result<Vec<Race>, ProviderError> {
    let data = get(http, base, &season.to_string()).await?;
    Ok(races(data).into_iter().filter_map(race).collect())
}

fn race(raw: RawRace) -> Option<Race> {
    let session = |s: Option<Session>| s.and_then(|s| at(s.date, s.time.as_deref()));
    Some(Race {
        round: raw.round.parse().ok()?,
        name: raw.name,
        circuit: raw.circuit.name,
        city: raw.circuit.location.locality,
        country: raw.circuit.location.country,
        url: raw.url.as_deref().and_then(safe_url),
        date: raw.date,
        starts_at: at(raw.date, raw.time.as_deref()),
        qualifying_at: session(raw.qualifying),
        sprint_at: session(raw.sprint),
    })
}

pub async fn last_race(http: &Http, base: &str) -> Result<Option<LastRace>, ProviderError> {
    let data = get(http, base, "current/last/results").await?;
    Ok(races(data).into_iter().next().map(|raw| LastRace {
        name: raw.name,
        date: raw.date,
        results: raw
            .results
            .into_iter()
            .filter_map(|r| {
                Some(RaceResult {
                    position: r.position.parse().ok()?,
                    driver: r.driver.full_name(),
                    team: r.constructor.name,
                    // Zamanı olmayanlarda "Lapped", "Retired" gibi durum yazar.
                    outcome: r.time.map_or(r.status, |t| t.time),
                    points: r.points.parse().ok()?,
                })
            })
            .collect(),
    }))
}

fn standings(data: Data) -> Option<StandingsList> {
    data.standings_table?.standings_lists.into_iter().next()
}

pub async fn drivers(http: &Http, base: &str) -> Result<Vec<DriverStanding>, ProviderError> {
    let list = standings(get(http, base, "current/driverstandings").await?);
    let rows = list.map(|l| l.driver_standings).unwrap_or_default();
    Ok(rows
        .into_iter()
        .filter_map(|r| {
            Some(DriverStanding {
                position: r.position?.parse().ok()?,
                driver: r.driver.full_name(),
                team: r.constructors.into_iter().next_back().map(|c| c.name),
                points: r.points.parse().ok()?,
                wins: r.wins.parse().ok()?,
            })
        })
        .collect())
}

pub async fn teams(http: &Http, base: &str) -> Result<Vec<TeamStanding>, ProviderError> {
    let list = standings(get(http, base, "current/constructorstandings").await?);
    let rows = list.map(|l| l.constructor_standings).unwrap_or_default();
    Ok(rows
        .into_iter()
        .filter_map(|r| {
            Some(TeamStanding {
                position: r.position?.parse().ok()?,
                team: r.constructor.name,
                points: r.points.parse().ok()?,
                wins: r.wins.parse().ok()?,
            })
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_race_times() {
        let raw: Raw = parse_json(include_bytes!("../../../tests/fixtures/f1_races.json")).unwrap();
        let race = race(races(raw.data).remove(0)).unwrap();
        assert_eq!(race.city, "Melbourne");
        assert_eq!(
            race.starts_at.unwrap().to_rfc3339(),
            "2026-03-08T04:00:00+00:00"
        );
        assert!(race.qualifying_at.is_some() && race.sprint_at.is_none());
        assert_eq!(at(race.date, None), None);
    }
}
