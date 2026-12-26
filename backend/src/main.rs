use std::{error::Error, sync::Arc};

use gundem_backend::{
    app,
    config::Config,
    providers::{Endpoints, news::feeds},
    services::App,
};
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenvy::dotenv().ok();
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "gundem_backend=info,tower_http=info".into()),
        )
        .init();

    let config = Config::from_env()?;
    let state = Arc::new(App::new(&config, Endpoints::default(), feeds())?);
    // Maçlar yavaş dolar (kaynağın istek sınırı); ilk ziyaretçi beklemesin.
    state.sports();
    let router = app::router(&config, state)?;
    let listener = tokio::net::TcpListener::bind(config.addr).await?;
    tracing::info!("GÜNDEM API http://{} adresinde", config.addr);
    axum::serve(listener, router)
        .with_graceful_shutdown(async {
            tokio::signal::ctrl_c().await.ok();
        })
        .await?;
    Ok(())
}
