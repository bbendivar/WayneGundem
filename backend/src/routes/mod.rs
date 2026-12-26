use std::sync::Arc;

use axum::{Router, routing::get};

use crate::{handlers as h, services::App};

pub fn api() -> Router<Arc<App>> {
    Router::new()
        .route("/dashboard", get(h::dashboard))
        .route("/news", get(h::news))
        .route("/news/sources", get(h::news_sources))
        .route("/news/trending", get(h::news_trending))
        .route("/feed", get(h::feed))
        .route("/technology", get(h::technology))
        .route("/games", get(h::games))
        .route("/games/free", get(h::games_free))
        .route("/games/upcoming", get(h::games_upcoming))
        .route("/games/deals", get(h::games_deals))
        .route("/games/prices", get(h::games_prices))
        .route("/games/search", get(h::games_search))
        .route("/calendar", get(h::calendar))
        .route("/search", get(h::search))
        .route("/social", get(h::social))
        .route("/ai", get(h::ai))
        .route("/economy", get(h::economy))
        .route("/economy/history", get(h::economy_history))
        .route("/weather", get(h::weather))
        .route("/weather/places", get(h::weather_places))
        .route("/events", get(h::events))
        .route("/sports", get(h::sports))
        .route("/sports/f1", get(h::formula1))
        .route("/earthquakes", get(h::earthquakes))
        .route("/screen", get(h::screen))
        .route("/summary", get(h::summary).post(h::write_summary))
        .route("/network", get(h::network))
        .route("/health", get(h::health))
        .route("/providers/status", get(h::providers_status))
}
