use std::{
    collections::{BTreeSet, HashMap},
    sync::Arc,
};

use chrono::Utc;
use serde::Serialize;

use super::{App, istanbul_date, ttl};
use crate::{
    models::{Episode, Movie, SourceStatus},
    providers::{
        ITUNES, TMDB, TVMAZE, WIKIDATA,
        screen::{itunes, tmdb, tvmaze, wikidata},
    },
};

#[derive(Debug, Serialize)]
pub struct Screen {
    /// Önümüzdeki yedi günün Türk televizyonu akışı.
    pub episodes: Vec<Episode>,
    /// Dijital mağazada çok satanlar; sinema listesi değildir.
    pub digital: Vec<Movie>,
    /// TMDB anahtarı yoksa `None`.
    pub cinema: Option<Vec<Movie>>,
}

impl App {
    pub async fn screen(&self) -> (Screen, Vec<SourceStatus>) {
        let today = istanbul_date(Utc::now());
        let (http, urls) = (&self.http, &self.endpoints);
        let cinema = async {
            let token = self.tmdb_token.as_deref()?;
            let loaded = self.load(TMDB, TMDB.id, &self.movies, TMDB.id, ttl::HISTORY, || {
                tmdb::now_playing(http, &urls.tmdb, token)
            });
            Some(loaded.await)
        };
        let day = today.to_string();
        let (episodes, digital, cinema) = tokio::join!(
            self.load(
                TVMAZE,
                TVMAZE.id,
                &self.episodes,
                &day,
                ttl::HISTORY,
                || { tvmaze::week(http, &urls.tvmaze, today) }
            ),
            self.load(
                ITUNES,
                ITUNES.id,
                &self.movies,
                ITUNES.id,
                ttl::HISTORY,
                || { itunes::popular(http, &urls.itunes) }
            ),
            cinema,
        );
        let mut statuses = vec![episodes.status, digital.status];
        let cinema = cinema.map(|loaded| {
            statuses.push(loaded.status);
            loaded.value.map(Arc::unwrap_or_clone).unwrap_or_default()
        });
        let mut episodes = episodes.value.map(Arc::unwrap_or_clone).unwrap_or_default();
        statuses.extend(self.add_channels(&mut episodes).await);
        let screen = Screen {
            episodes,
            digital: digital.value.map(Arc::unwrap_or_clone).unwrap_or_default(),
            cinema,
        };
        (screen, statuses)
    }

    /// Kanal adresleri ektir: kaynak yanıt vermezse dizi listesi bağlantısız gösterilir.
    async fn add_channels(&self, episodes: &mut [Episode]) -> Option<SourceStatus> {
        let ids: BTreeSet<&str> = episodes
            .iter()
            .filter_map(|e| e.imdb_id.as_deref())
            .collect();
        if ids.is_empty() {
            return None;
        }
        let ids: Vec<&str> = ids.into_iter().collect();
        let (http, base) = (&self.http, &self.endpoints.wikidata);
        let loaded = self
            .load(
                WIKIDATA,
                WIKIDATA.id,
                &self.youtube,
                &ids.join(","),
                ttl::DAILY,
                || wikidata::channels(http, base, &ids),
            )
            .await;
        let channels: Arc<HashMap<String, String>> = loaded.value.unwrap_or_default();
        for episode in episodes {
            episode.youtube_url = episode
                .imdb_id
                .as_ref()
                .and_then(|id| channels.get(id).cloned());
        }
        Some(loaded.status)
    }
}
