use std::sync::Arc;

use chrono::{Datelike, Utc};

use super::{App, istanbul_date, ttl};
use crate::{
    models::{Happening, SourceStatus},
    providers::{
        CONFS_TECH, IZMIR,
        events::{confs, izmir},
    },
};

impl App {
    /// Süren ve gelecek etkinlikler, başlangıç tarihine göre.
    pub async fn happenings(&self) -> (Vec<Happening>, Vec<SourceStatus>) {
        let today = istanbul_date(Utc::now());
        let years = [today.year(), today.year() + 1];
        let (http, urls) = (&self.http, &self.endpoints);
        let (tech, culture) = tokio::join!(
            self.load(
                CONFS_TECH,
                CONFS_TECH.id,
                &self.happenings,
                CONFS_TECH.id,
                ttl::DAILY,
                || confs::happenings(http, &urls.confs_tech, years),
            ),
            self.load(
                IZMIR,
                IZMIR.id,
                &self.happenings,
                IZMIR.id,
                ttl::UPCOMING,
                || izmir::happenings(http, &urls.izmir),
            ),
        );
        let mut items: Vec<Happening> = [tech.value, culture.value]
            .into_iter()
            .flatten()
            .flat_map(Arc::unwrap_or_clone)
            .filter(|item| item.ends_on >= today)
            .collect();
        items.sort_by(|a, b| (a.starts_on, &a.title).cmp(&(b.starts_on, &b.title)));
        (items, vec![tech.status, culture.status])
    }
}
