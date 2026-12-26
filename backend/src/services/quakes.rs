use chrono::Utc;

use super::{App, Sourced, ttl};
use crate::{
    models::Earthquake,
    providers::{AFAD, quakes},
};

impl App {
    /// Son üç günün depremleri, yeniden eskiye.
    pub async fn earthquakes(&self) -> Sourced<Vec<Earthquake>> {
        self.load(AFAD, AFAD.id, &self.quakes, AFAD.id, ttl::QUAKES, || {
            quakes::recent(&self.http, &self.endpoints.afad, Utc::now())
        })
        .await
    }
}
