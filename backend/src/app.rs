use std::sync::Arc;

use axum::{
    Router,
    http::{HeaderValue, Method},
};
use tower_http::{
    compression::CompressionLayer,
    cors::{AllowOrigin, CorsLayer},
    trace::TraceLayer,
};

use crate::{config::Config, handlers, routes, services::App};

pub fn router(config: &Config, app: Arc<App>) -> Result<Router, String> {
    let origins = config
        .cors_origins
        .iter()
        .map(|o| HeaderValue::from_str(o).map_err(|_| format!("geçersiz CORS adresi: {o}")))
        .collect::<Result<Vec<_>, _>>()?;
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([Method::GET]);
    Ok(Router::new()
        .nest("/api/v1", routes::api())
        .fallback(handlers::not_found)
        .layer(cors)
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(app))
}
