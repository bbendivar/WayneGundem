use std::{
    cmp::Ordering,
    collections::HashMap,
    future::Future,
    sync::Arc,
    time::{Duration as StdDuration, Instant},
};

use chrono::{DateTime, Duration, Utc};
use serde::Serialize;

use super::{App, Sourced, istanbul_date, merge_statuses, ttl};
use crate::{
    cache::FAILURE_COOLDOWN,
    errors::ProviderError,
    models::{Match, MatchStatus, SourceStatus, TableRow},
    providers::{
        THESPORTSDB,
        sports::thesportsdb::{Client, LEAGUES, LeagueInfo, Sport, season_of},
    },
};

const RETRY_AFTER_ERROR: StdDuration = StdDuration::from_secs(60);

#[derive(Debug, Serialize)]
pub struct League {
    pub id: &'static str,
    pub name: &'static str,
    pub sport: Sport,
    /// Ligin Türkiye'deki yayıncıları; tek tek maçların kanalı değildir.
    pub broadcasters: &'static [&'static str],
    /// Yakından uzağa; oynanan maç da buradadır.
    pub upcoming: Vec<Match>,
    /// Yeniden eskiye.
    pub results: Vec<Match>,
    pub table: Option<Table>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Table {
    /// `false`: kaynağın ücretsiz verdiği ilk beş sıra.
    pub is_complete: bool,
    pub rows: Vec<TableRow>,
}

/// Skoru hiç girilmemiş eski maçlar "sıradaki" gibi görünmesin.
fn split(matches: Vec<Match>, now: DateTime<Utc>) -> (Vec<Match>, Vec<Match>) {
    let (mut results, mut upcoming): (Vec<_>, Vec<_>) = matches
        .into_iter()
        .filter(|m| m.status != MatchStatus::Cancelled)
        .partition(|m| m.status == MatchStatus::Finished);
    upcoming.retain(|m| m.starts_at > now - Duration::hours(6));
    results.reverse();
    (upcoming, results)
}

/// Son alınan maçlar. Yenileme arka planda yürür; istekler hiç beklemez.
#[derive(Default)]
pub struct Board {
    leagues: HashMap<&'static str, Sourced<Vec<Match>>>,
    tables: HashMap<&'static str, Table>,
    /// Bütünüyle bitmiş haftalar bir daha istenmez.
    rounds: HashMap<(&'static str, u32), Vec<Match>>,
    is_refreshing: bool,
    next_refresh: Option<Instant>,
}

impl App {
    /// `true`: ilk yükleme sürüyor, listede eksik lig var.
    pub fn sports(self: &Arc<Self>) -> (Vec<League>, bool, Vec<SourceStatus>) {
        let now = Utc::now();
        let mut board = self.board.lock().expect("maç kilidi");
        if !board.is_refreshing && board.next_refresh.is_none_or(|at| at <= Instant::now()) {
            board.is_refreshing = true;
            tokio::spawn(self.clone().refresh_sports());
        }
        let leagues = LEAGUES
            .iter()
            .map(|info| {
                let matches = board.leagues.get(info.id).and_then(|l| l.value.as_deref());
                let (upcoming, results) = split(matches.cloned().unwrap_or_default(), now);
                League {
                    id: info.id,
                    name: info.name,
                    sport: info.sport,
                    broadcasters: info.broadcasters(istanbul_date(now)),
                    upcoming,
                    results,
                    table: board.tables.get(info.id).cloned(),
                }
            })
            .collect();
        let is_pending = board.leagues.len() < LEAGUES.len();
        let statuses = LEAGUES
            .iter()
            .filter_map(|info| board.leagues.get(info.id).map(|l| l.status.clone()));
        (leagues, is_pending, merge_statuses(statuses))
    }

    async fn refresh_sports(self: Arc<Self>) {
        let mut has_error = false;
        for info in &LEAGUES {
            let (id, name) = (info.id, info.name);
            let mut result = self.league(id).await;
            // Sınıra takılınca kaynağın istediği kadar beklenip bir kez daha denenir.
            if let Some(ProviderError::RateLimited(wait)) = result.error {
                let wait = wait.max(FAILURE_COOLDOWN) + StdDuration::from_secs(1);
                tokio::time::sleep(wait).await;
                result = self.league(id).await;
            }
            if let Some(message) = &mut result.status.message {
                has_error = true;
                *message = format!("{name}: {message}");
            }
            let mut board = self.board.lock().expect("maç kilidi");
            board.leagues.insert(id, result);
        }
        for info in LEAGUES.iter().filter(|info| info.has_table) {
            if let Err(error) = self.refresh_table(info).await {
                tracing::warn!(league = info.name, %error, "puan durumu alınamadı");
            }
        }
        let mut board = self.board.lock().expect("maç kilidi");
        board.is_refreshing = false;
        let wait = if has_error {
            RETRY_AFTER_ERROR
        } else {
            ttl::MATCHES
        };
        board.next_refresh = Some(Instant::now() + wait);
    }

    fn sports_client(&self) -> Client<'_> {
        Client {
            http: &self.http,
            base: &self.endpoints.thesportsdb,
            interval: self.sports_interval,
        }
    }

    /// Ücretsiz katman tablonun yalnızca ilk beş sırasını verir. Tamamı biten maçlardan
    /// hesaplanır ve ancak resmî ilk beşle tutuyorsa gösterilir.
    async fn refresh_table(&self, info: &LeagueInfo) -> Result<(), ProviderError> {
        let id = info.id;
        let client = self.sports_client();
        let (current, season) = {
            let board = self.board.lock().expect("maç kilidi");
            let matches = board.leagues.get(id).and_then(|l| l.value.clone());
            let Some(matches) = matches else {
                return Ok(());
            };
            let finished = matches.iter().filter(|m| m.status == MatchStatus::Finished);
            let Some(last) = finished.max_by_key(|m| m.round) else {
                return Ok(());
            };
            (last.round.unwrap_or_default(), season_of(last.starts_at))
        };
        let top = patiently(|| client.table_top(id, &season)).await?;
        if top.is_empty() {
            return Ok(());
        }
        let mut all = Vec::new();
        {
            let mut board = self.board.lock().expect("maç kilidi");
            board.tables.entry(id).or_insert_with(|| Table {
                is_complete: false,
                rows: top.clone(),
            });
        }
        let mut rows = Vec::new();
        for round in 1.. {
            // Öne alınan maç ileri bir haftaya kayıtlıdır; resmî tabloda fazladan maç varken aranır.
            if round > current && !is_behind(&rows, &top) {
                break;
            }
            let known = {
                let board = self.board.lock().expect("maç kilidi");
                board.rounds.get(&(id, round)).cloned()
            };
            let matches = match known {
                Some(matches) => matches,
                None => {
                    let matches = patiently(|| client.round(id, round, &season)).await?;
                    let is_final = !matches.is_empty()
                        && matches.iter().all(|m| m.status == MatchStatus::Finished);
                    if is_final {
                        let mut board = self.board.lock().expect("maç kilidi");
                        board.rounds.insert((id, round), matches.clone());
                    }
                    matches
                }
            };
            if matches.is_empty() {
                break;
            }
            all.extend(matches);
            rows = standings(&all);
        }
        let is_complete = agrees(&rows, &top);
        if !is_complete {
            tracing::warn!(
                league = info.name,
                "hesaplanan tablo resmî ilk beşle tutmuyor"
            );
        }
        let table = Table {
            rows: if is_complete { rows } else { top },
            is_complete,
        };
        let mut board = self.board.lock().expect("maç kilidi");
        board.tables.insert(id, table);
        Ok(())
    }

    async fn league(&self, id: &'static str) -> Sourced<Vec<Match>> {
        let known = {
            let board = self.board.lock().expect("maç kilidi");
            board.leagues.get(id).and_then(|l| l.value.clone())
        };
        let client = self.sports_client();
        self.load(
            THESPORTSDB,
            THESPORTSDB.id,
            &self.matches,
            id,
            ttl::MATCHES,
            || async {
                client
                    .matches(id, known.as_deref().map_or(&[], Vec::as_slice))
                    .await
            },
        )
        .await
    }
}

/// Sınıra takılınca kaynağın istediği kadar bekler, bir kez daha dener.
async fn patiently<T, F, Fut>(request: F) -> Result<T, ProviderError>
where
    F: Fn() -> Fut,
    Fut: Future<Output = Result<T, ProviderError>>,
{
    match request().await {
        Err(ProviderError::RateLimited(wait)) => {
            tokio::time::sleep(wait + StdDuration::from_secs(1)).await;
            request().await
        }
        result => result,
    }
}

/// Futbol: galibiyet 3, beraberlik 1. Eşitlikte genel averaj, sonra atılan gol.
fn standings(matches: &[Match]) -> Vec<TableRow> {
    let mut rows: HashMap<&str, TableRow> = HashMap::new();
    for m in matches {
        let (Some(home), Some(away)) = (m.home_score, m.away_score) else {
            continue;
        };
        if m.status != MatchStatus::Finished {
            continue;
        }
        for (team, scored, conceded) in [(&m.home, home, away), (&m.away, away, home)] {
            let row = rows.entry(&team.name).or_insert_with(|| TableRow {
                rank: 0,
                team: team.clone(),
                played: 0,
                won: 0,
                drawn: 0,
                lost: 0,
                goals_for: 0,
                goals_against: 0,
                points: 0,
            });
            row.played += 1;
            row.goals_for += scored;
            row.goals_against += conceded;
            match scored.cmp(&conceded) {
                Ordering::Greater => {
                    row.won += 1;
                    row.points += 3;
                }
                Ordering::Equal => {
                    row.drawn += 1;
                    row.points += 1;
                }
                Ordering::Less => row.lost += 1,
            }
        }
    }
    let mut rows: Vec<TableRow> = rows.into_values().collect();
    rows.sort_by(|a, b| {
        let key = |r: &TableRow| {
            let difference = i64::from(r.goals_for) - i64::from(r.goals_against);
            (r.points, difference, r.goals_for)
        };
        key(b)
            .cmp(&key(a))
            .then_with(|| a.team.name.cmp(&b.team.name))
    });
    for (rank, row) in (1..).zip(&mut rows) {
        row.rank = rank;
    }
    rows
}

/// Resmî tabloda bir takım, hesaba katılandan çok maç oynamış mı?
fn is_behind(rows: &[TableRow], official: &[TableRow]) -> bool {
    official.iter().any(|o| {
        let row = rows.iter().find(|r| r.team.name == o.team.name);
        row.map_or(0, |r| r.played) < o.played
    })
}

/// Eksik hafta ya da puan silme cezası varsa hesap resmî tabloyla tutmaz.
fn agrees(rows: &[TableRow], official: &[TableRow]) -> bool {
    !official.is_empty()
        && official.iter().all(|o| {
            rows.iter()
                .any(|r| r.team.name == o.team.name && r.points == o.points && r.played == o.played)
        })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::Team;

    fn played(home: &str, away: &str, home_score: u32, away_score: u32) -> Match {
        let team = |name: &str| Team {
            name: name.into(),
            badge_url: None,
        };
        Match {
            id: format!("{home}-{away}"),
            url: String::new(),
            round: Some(1),
            starts_at: Utc::now(),
            status: MatchStatus::Finished,
            home: team(home),
            away: team(away),
            home_score: Some(home_score),
            away_score: Some(away_score),
            venue: None,
        }
    }

    #[test]
    fn table_is_computed_and_checked_against_the_official_top() {
        let rows = standings(&[
            played("A", "B", 2, 0),
            played("C", "A", 1, 1),
            played("B", "C", 1, 4),
        ]);
        let summary: Vec<_> = rows
            .iter()
            .map(|r| (&*r.team.name, r.rank, r.points))
            .collect();
        assert_eq!(summary, [("C", 1, 4), ("A", 2, 4), ("B", 3, 0)]);
        assert!(agrees(&rows, &rows[..2]));
        assert!(!is_behind(&rows, &rows[..2]));
        let mut ahead = rows[..2].to_vec();
        ahead[0].played += 1;
        assert!(is_behind(&rows, &ahead));
        let mut penalised = rows[..2].to_vec();
        penalised[0].points = 1;
        assert!(!agrees(&rows, &penalised));
        assert!(!agrees(&rows, &[]));
    }
}
