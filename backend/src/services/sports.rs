use std::{
    collections::HashMap,
    sync::Arc,
    time::{Duration as StdDuration, Instant},
};

use chrono::{DateTime, Duration, Utc};
use serde::Serialize;

use super::{App, Sourced, istanbul_date, merge_statuses, ttl};
use crate::{
    cache::FAILURE_COOLDOWN,
    errors::ProviderError,
    models::{Match, MatchStatus, SourceStatus},
    providers::{
        THESPORTSDB,
        sports::thesportsdb::{Client, LEAGUES, Sport},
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
        let mut board = self.board.lock().expect("maç kilidi");
        board.is_refreshing = false;
        let wait = if has_error {
            RETRY_AFTER_ERROR
        } else {
            ttl::MATCHES
        };
        board.next_refresh = Some(Instant::now() + wait);
    }

    async fn league(&self, id: &'static str) -> Sourced<Vec<Match>> {
        let known = {
            let board = self.board.lock().expect("maç kilidi");
            board.leagues.get(id).and_then(|l| l.value.clone())
        };
        let client = Client {
            http: &self.http,
            base: &self.endpoints.thesportsdb,
            interval: self.sports_interval,
        };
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
