//! Open-Meteo: anahtarsız hava tahmini ve yer arama. Ticari olmayan kullanım, CC BY 4.0.

use chrono::NaiveDate;
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{Place, Weather, WeatherDay},
    providers::http::Http,
};

#[derive(Deserialize)]
struct RawForecast {
    current: Current,
    daily: Daily,
}
#[derive(Deserialize)]
struct Current {
    temperature_2m: f64,
    apparent_temperature: f64,
    relative_humidity_2m: f64,
    wind_speed_10m: f64,
    weather_code: u8,
    is_day: u8,
}
#[derive(Deserialize)]
struct Daily {
    time: Vec<NaiveDate>,
    weather_code: Vec<u8>,
    temperature_2m_min: Vec<f64>,
    temperature_2m_max: Vec<f64>,
    precipitation_probability_max: Vec<Option<f64>>,
}

pub async fn forecast(
    http: &Http,
    base: &str,
    latitude: f64,
    longitude: f64,
) -> Result<Weather, ProviderError> {
    let query = [
        ("latitude", &*latitude.to_string()),
        ("longitude", &*longitude.to_string()),
        (
            "current",
            "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
        ),
        (
            "daily",
            "weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max",
        ),
        ("timezone", "auto"),
        ("forecast_days", "5"),
    ];
    let raw: RawForecast = http.json(&format!("{base}/v1/forecast"), &query).await?;
    Ok(convert(raw))
}

fn convert(RawForecast { current, daily }: RawForecast) -> Weather {
    let days = daily
        .time
        .into_iter()
        .zip(daily.weather_code)
        .zip(
            daily
                .temperature_2m_min
                .into_iter()
                .zip(daily.temperature_2m_max),
        )
        .zip(daily.precipitation_probability_max)
        .map(|(((date, code), (min, max)), rain_percent)| WeatherDay {
            date,
            code,
            min,
            max,
            rain_percent,
        })
        .collect();
    Weather {
        temperature: current.temperature_2m,
        feels_like: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        wind_kmh: current.wind_speed_10m,
        code: current.weather_code,
        is_day: current.is_day == 1,
        days,
    }
}

#[derive(Deserialize)]
struct RawPlaces {
    #[serde(default)]
    results: Vec<RawPlace>,
}
#[derive(Deserialize)]
struct RawPlace {
    id: u64,
    name: String,
    latitude: f64,
    longitude: f64,
    #[serde(default)]
    feature_code: String,
    country: Option<String>,
    country_code: Option<String>,
    admin1: Option<String>,
    admin2: Option<String>,
}

pub async fn places(http: &Http, base: &str, name: &str) -> Result<Vec<Place>, ProviderError> {
    let query = [("name", name), ("count", "20"), ("language", "tr")];
    let raw: RawPlaces = http.json(&format!("{base}/v1/search"), &query).await?;
    Ok(convert_places(raw))
}

fn convert_places(raw: RawPlaces) -> Vec<Place> {
    let mut results = raw.results;
    // Dağ, havaalanı gibi kayıtlar elenir; Türkiye'dekiler öne alınır.
    results.retain(|p| p.feature_code.starts_with("PPL"));
    results.sort_by_key(|p| p.country_code.as_deref() != Some("TR"));
    results
        .into_iter()
        .map(|p| {
            let country = p
                .country
                .filter(|_| p.country_code.as_deref() != Some("TR"));
            let mut region: Vec<String> = Vec::new();
            for part in [p.admin2, p.admin1, country].into_iter().flatten() {
                if part != p.name && !region.contains(&part) {
                    region.push(part);
                }
            }
            Place {
                id: p.id,
                name: p.name,
                region: region.join(", "),
                latitude: p.latitude,
                longitude: p.longitude,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn turkish_towns_come_first_and_other_features_are_dropped() {
        let raw = parse_json(include_bytes!("../../tests/fixtures/places.json")).unwrap();
        let places = convert_places(raw);
        assert_eq!(places[0].name, "İzmir");
        assert_eq!(places[1].region, "Düzce");
        assert!(places.iter().all(|p| p.name != "Boz Dağ"));
        assert_eq!(places.last().unwrap().region, "Haskovo, Bulgaristan");
    }
}
