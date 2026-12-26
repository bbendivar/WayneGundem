use super::{App, Sourced, ttl};
use crate::{
    models::{Place, Weather},
    providers::{OPEN_METEO, weather},
};

impl App {
    /// Koordinat iki basamağa yuvarlanır (~1 km): yakın istekler aynı cache kaydını kullanır.
    pub async fn weather(&self, latitude: f64, longitude: f64) -> Sourced<Weather> {
        let round = |value: f64| (value * 100.0).round() / 100.0;
        let (latitude, longitude) = (round(latitude), round(longitude));
        self.load(
            OPEN_METEO,
            OPEN_METEO.id,
            &self.weather,
            &format!("{latitude},{longitude}"),
            ttl::WEATHER,
            || weather::forecast(&self.http, &self.endpoints.open_meteo, latitude, longitude),
        )
        .await
    }

    pub async fn places(&self, name: &str) -> Sourced<Vec<Place>> {
        self.load(
            OPEN_METEO,
            OPEN_METEO.id,
            &self.places,
            &name.to_lowercase(),
            ttl::DAILY,
            || weather::places(&self.http, &self.endpoints.geocoding, name),
        )
        .await
    }
}
