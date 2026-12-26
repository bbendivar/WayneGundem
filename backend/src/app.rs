use std::sync::Arc;

use axum::{
    Router,
    http::{
        HeaderValue, Method,
        header::{CACHE_CONTROL, CONTENT_TYPE},
    },
    middleware::map_response,
    response::Response,
};
use tower_http::{
    compression::CompressionLayer,
    cors::{AllowOrigin, CorsLayer},
    services::{ServeDir, ServeFile},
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
        .allow_methods([Method::GET, Method::POST])
        .allow_headers([CONTENT_TYPE]);
    let router = Router::new().nest("/api/v1", routes::api().fallback(handlers::not_found));
    let router = match &config.web_dir {
        Some(dir) => {
            // Sayfa adreslerini (`/haberler`) arayüz kendisi çözer.
            let files = ServeDir::new(dir).fallback(ServeFile::new(dir.join("index.html")));
            router.fallback_service(
                Router::new()
                    .fallback_service(files)
                    .layer(map_response(revalidate)),
            )
        }
        None => router.fallback(handlers::not_found),
    };
    Ok(router
        .layer(cors)
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(app))
}

/// Güncellemeden sonra tarayıcı eski sayfayı göstermesin.
async fn revalidate(mut response: Response) -> Response {
    let value = HeaderValue::from_static("no-cache");
    response.headers_mut().insert(CACHE_CONTROL, value);
    response
}
