//! TheSportsDB. Ücretsiz katman "sıradaki" ve "önceki" uçlarında tek maç verir;
//! o maçların haftası ayrıca istenerek tam fikstür elde edilir.

use std::time::Duration;

use chrono::{DateTime, Datelike, NaiveDate, NaiveDateTime, Utc};
use serde::{Deserialize, Serialize};

use crate::{
    errors::ProviderError,
    models::{Match, MatchStatus, TableRow, Team},
    providers::{THESPORTSDB, http::Http, safe_url},
};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Sport {
    Football,
    Basketball,
    Volleyball,
}

pub struct LeagueInfo {
    pub id: &'static str,
    pub name: &'static str,
    pub sport: Sport,
    /// Ligin Türkiye'deki yayıncıları. Maç bazında kanal veren açık bir kaynak yok;
    /// dayanaklar `docs/API_SOURCES.md` içindedir ve her sezon elle güncellenir.
    broadcasters: &'static [&'static str],
    /// Kaynağın puan durumunu da verdiği futbol ligleri.
    pub has_table: bool,
}

/// Yayıncı listesinin geçerli olduğu son gün (2026-27 sezonunun sonu).
const BROADCASTERS_UNTIL: NaiveDate = NaiveDate::from_ymd_opt(2027, 6, 30).unwrap();

impl LeagueInfo {
    /// Sezon bittiyse eski bilgi gösterilmez.
    pub fn broadcasters(&self, today: NaiveDate) -> &'static [&'static str] {
        if today <= BROADCASTERS_UNTIL {
            self.broadcasters
        } else {
            &[]
        }
    }
}

const fn league(
    id: &'static str,
    name: &'static str,
    sport: Sport,
    broadcasters: &'static [&'static str],
) -> LeagueInfo {
    LeagueInfo {
        id,
        name,
        sport,
        broadcasters,
        // Süper Lig, Premier League, La Liga.
        has_table: matches!(id.as_bytes(), b"4339" | b"4328" | b"4335"),
    }
}

/// Yükleme bu sırayla ilerler; her branş erken görünsün diye Türkiye ligleri öndedir.
pub static LEAGUES: [LeagueInfo; 7] = [
    league("4339", "Süper Lig", Sport::Football, &["beIN SPORTS"]),
    league(
        "4475",
        "Basketbol Süper Ligi",
        Sport::Basketball,
        &["beIN SPORTS"],
    ),
    league(
        "4543",
        "Efeler Ligi",
        Sport::Volleyball,
        &["TRT Spor", "TRT Spor Yıldız"],
    ),
    league(
        "4480",
        "Şampiyonlar Ligi",
        Sport::Football,
        &["TRT", "tabii Spor"],
    ),
    league(
        "4546",
        "EuroLeague",
        Sport::Basketball,
        &["S Sport", "S Sport Plus"],
    ),
    league("4328", "Premier League", Sport::Football, &["beIN SPORTS"]),
    league(
        "4335",
        "La Liga",
        Sport::Football,
        &["S Sport", "S Sport Plus"],
    ),
];

/// Bu ve üstü hafta numaraları kaynağın eleme turu kodlarıdır; ardışık değildir.
const FIRST_KNOCKOUT_ROUND: u32 = 100;

#[derive(Deserialize)]
struct Raw {
    events: Option<Vec<Event>>,
}

#[derive(Deserialize)]
struct RawTable {
    table: Option<Vec<RawRow>>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawRow {
    int_rank: String,
    str_team: String,
    str_badge: Option<String>,
    int_played: String,
    int_win: String,
    int_draw: String,
    int_loss: String,
    int_goals_for: String,
    int_goals_against: String,
    int_points: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Event {
    id_event: String,
    str_season: Option<String>,
    str_home_team: Option<String>,
    str_away_team: Option<String>,
    int_home_score: Option<String>,
    int_away_score: Option<String>,
    int_round: Option<String>,
    str_timestamp: Option<String>,
    str_status: Option<String>,
    str_postponed: Option<String>,
    str_home_team_badge: Option<String>,
    str_away_team_badge: Option<String>,
    str_venue: Option<String>,
}

/// İstekler bilerek sırayla ve `interval` arayla gider.
pub struct Client<'a> {
    pub http: &'a Http,
    pub base: &'a str,
    pub interval: Duration,
}

impl Client<'_> {
    async fn events(
        &self,
        path: &str,
        query: &[(&str, &str)],
    ) -> Result<Vec<Event>, ProviderError> {
        tokio::time::sleep(self.interval).await;
        let url = format!("{}/api/v1/json/123/{path}", self.base);
        let raw: Raw = self.http.json(&url, query).await?;
        Ok(raw.events.unwrap_or_default())
    }

    pub async fn round(
        &self,
        league: &str,
        round: u32,
        season: &str,
    ) -> Result<Vec<Match>, ProviderError> {
        let query = [("id", league), ("r", &round.to_string()), ("s", season)];
        Ok(convert(self.events("eventsround.php", &query).await?))
    }

    /// Ücretsiz katman yalnızca ilk beş takımı verir.
    pub async fn table_top(
        &self,
        league: &str,
        season: &str,
    ) -> Result<Vec<TableRow>, ProviderError> {
        tokio::time::sleep(self.interval).await;
        let url = format!("{}/api/v1/json/123/lookuptable.php", self.base);
        let raw: RawTable = self
            .http
            .json(&url, &[("l", league), ("s", season)])
            .await?;
        let rows = raw.table.unwrap_or_default();
        Ok(rows.into_iter().filter_map(table_row).collect())
    }

    /// Sıradaki maçın haftası, bir önceki ve bir sonraki hafta. Bütünüyle bitmiş hafta `known` içinden alınır.
    pub async fn matches(
        &self,
        league: &str,
        known: &[Match],
    ) -> Result<Vec<Match>, ProviderError> {
        let id = [("id", league)];
        let mut anchor = self.events("eventsnextleague.php", &id).await?;
        if anchor.is_empty() {
            // Sezon bitti: son oynanan haftaya bakılır.
            anchor = self.events("eventspastleague.php", &id).await?;
        }
        let Some(event) = anchor.first() else {
            return Ok(vec![]);
        };
        let (round, season) = (event.round(), event.str_season.clone());
        let (Some(round), Some(season)) = (round, season) else {
            return Ok(convert(anchor));
        };
        let mut all = self.round(league, round, &season).await?;
        if round > 1 {
            let finished: Vec<Match> = known
                .iter()
                .filter(|m| m.round == Some(round - 1))
                .cloned()
                .collect();
            let is_final =
                !finished.is_empty() && finished.iter().all(|m| m.status == MatchStatus::Finished);
            all.extend(if is_final {
                finished
            } else {
                self.round(league, round - 1, &season).await?
            });
        }
        if round + 1 < FIRST_KNOCKOUT_ROUND {
            all.extend(self.round(league, round + 1, &season).await?);
        }
        Ok(sorted(all))
    }
}

impl Event {
    fn round(&self) -> Option<u32> {
        self.int_round.as_ref()?.parse().ok().filter(|r| *r > 0)
    }
}

fn table_row(raw: RawRow) -> Option<TableRow> {
    Some(TableRow {
        rank: raw.int_rank.parse().ok()?,
        team: Team {
            name: raw.str_team,
            badge_url: raw.str_badge.as_deref().and_then(safe_url),
        },
        played: raw.int_played.parse().ok()?,
        won: raw.int_win.parse().ok()?,
        drawn: raw.int_draw.parse().ok()?,
        lost: raw.int_loss.parse().ok()?,
        goals_for: raw.int_goals_for.parse().ok()?,
        goals_against: raw.int_goals_against.parse().ok()?,
        points: raw.int_points.parse().ok()?,
    })
}

/// Avrupa ligleri yazın başlar: Aralık 2026 → "2026-2027".
pub fn season_of(date: DateTime<Utc>) -> String {
    let start = if date.month() >= 7 {
        date.year()
    } else {
        date.year() - 1
    };
    format!("{start}-{}", start + 1)
}

fn sorted(mut matches: Vec<Match>) -> Vec<Match> {
    matches.sort_by(|a, b| (a.starts_at, &a.id).cmp(&(b.starts_at, &b.id)));
    matches.dedup_by(|a, b| a.id == b.id);
    matches
}

fn convert(events: Vec<Event>) -> Vec<Match> {
    sorted(events.into_iter().filter_map(convert_one).collect())
}

fn convert_one(event: Event) -> Option<Match> {
    let score = |raw: Option<String>| raw?.parse().ok();
    let badge = |raw: Option<String>| raw.as_deref().and_then(safe_url);
    let round = event.round();
    let postponed = event.str_postponed.as_deref() == Some("yes");
    Some(Match {
        url: format!("{}/event/{}", THESPORTSDB.url, event.id_event),
        id: event.id_event,
        round,
        starts_at: parse_time(&event.str_timestamp?)?,
        status: if postponed {
            MatchStatus::Postponed
        } else {
            parse_status(event.str_status.as_deref().unwrap_or_default())
        },
        home: Team {
            name: event.str_home_team?,
            badge_url: badge(event.str_home_team_badge),
        },
        away: Team {
            name: event.str_away_team?,
            badge_url: badge(event.str_away_team_badge),
        },
        home_score: score(event.int_home_score),
        away_score: score(event.int_away_score),
        venue: event.str_venue.filter(|v| !v.is_empty()),
    })
}

/// Zaman UTC'dir, sonunda bazen dilim bilgisi bulunur.
fn parse_time(raw: &str) -> Option<DateTime<Utc>> {
    NaiveDateTime::parse_from_str(raw.get(..19)?, "%Y-%m-%dT%H:%M:%S")
        .ok()
        .map(|t| t.and_utc())
}

fn parse_status(raw: &str) -> MatchStatus {
    match raw {
        "" | "NS" | "TBD" | "Not Started" => MatchStatus::Scheduled,
        "FT" | "AET" | "PEN" | "AOT" | "AP" | "Match Finished" => MatchStatus::Finished,
        "PST" | "POST" | "SUSP" => MatchStatus::Postponed,
        "CANC" | "ABD" | "AWD" | "WO" => MatchStatus::Cancelled,
        _ => MatchStatus::Live,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_results_and_fixtures_in_utc() {
        let raw: Raw = parse_json(include_bytes!(
            "../../../tests/fixtures/sportsdb_round.json"
        ))
        .unwrap();
        let matches = convert(raw.events.unwrap());
        assert_eq!(matches.len(), 8);
        let first = &matches[0];
        assert_eq!(first.starts_at.to_rfc3339(), "2026-12-18T17:00:00+00:00");
        assert_eq!(first.status, MatchStatus::Finished);
        assert_eq!((first.home_score, first.away_score), (Some(0), Some(0)));
        let last = matches.last().unwrap();
        assert_eq!(last.status, MatchStatus::Scheduled);
        assert_eq!((last.home_score, last.round), (None, Some(17)));
    }

    #[test]
    fn broadcasters_expire_with_the_season() {
        let day = |y, m, d| NaiveDate::from_ymd_opt(y, m, d).unwrap();
        assert_eq!(LEAGUES[0].broadcasters(day(2027, 5, 1)), ["beIN SPORTS"]);
        assert!(LEAGUES[0].broadcasters(day(2027, 8, 1)).is_empty());
    }

    #[test]
    fn reads_the_official_top_five() {
        let raw: RawTable = parse_json(include_bytes!(
            "../../../tests/fixtures/sportsdb_table.json"
        ))
        .unwrap();
        let rows: Vec<_> = raw
            .table
            .unwrap()
            .into_iter()
            .filter_map(table_row)
            .collect();
        assert_eq!(rows.len(), 5);
        assert_eq!((&*rows[0].team.name, rows[0].points), ("Galatasaray", 39));
        assert_eq!(
            season_of("2027-05-01T00:00:00Z".parse().unwrap()),
            "2026-2027"
        );
    }

    #[test]
    fn unknown_status_means_live() {
        assert_eq!(parse_status("2H"), MatchStatus::Live);
        assert_eq!(parse_status("PST"), MatchStatus::Postponed);
    }
}
