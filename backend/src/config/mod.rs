use std::{env, net::SocketAddr, time::Duration};

// Anahtar loglara düşmesin diye Debug türetilmez.
#[derive(Clone)]
pub struct Config {
    pub addr: SocketAddr,
    pub cors_origins: Vec<String>,
    pub user_agent: String,
    pub http_timeout: Duration,
    /// TheSportsDB istekleri arasındaki bekleme. Belge dakikada 30 istek diyor ama ölçümde
    /// yaklaşık 10 istekten sonra 2 dakikalık engel geldi.
    pub sports_interval: Duration,
    pub x_token: Option<String>,
    /// Yalnızca testler içindir: kullanıcının eklediği akış yerel ağda olabilir.
    pub allow_private_feeds: bool,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            addr: SocketAddr::from(([127, 0, 0, 1], 8080)),
            cors_origins: vec![
                "http://127.0.0.1:5173".into(),
                "http://localhost:5173".into(),
            ],
            user_agent: concat!("GundemApp/", env!("CARGO_PKG_VERSION")).into(),
            http_timeout: Duration::from_secs(8),
            sports_interval: Duration::from_secs(7),
            x_token: None,
            allow_private_feeds: false,
        }
    }
}

impl Config {
    /// Ortam değişkenlerini okur; hatalı değerde sessizce varsayılana dönmek yerine hata verir.
    pub fn from_env() -> Result<Self, String> {
        let mut config = Self::default();
        if let Some(host) = var("GUNDEM_HOST") {
            config
                .addr
                .set_ip(host.parse().map_err(|_| "GUNDEM_HOST geçersiz")?);
        }
        if let Some(port) = var("GUNDEM_PORT") {
            config
                .addr
                .set_port(port.parse().map_err(|_| "GUNDEM_PORT geçersiz")?);
        }
        if let Some(origins) = var("GUNDEM_CORS_ORIGINS") {
            config.cors_origins = origins.split(',').map(|o| o.trim().to_owned()).collect();
        }
        if let Some(agent) = var("GUNDEM_USER_AGENT") {
            config.user_agent = agent;
        }
        if let Some(secs) = var("GUNDEM_HTTP_TIMEOUT_SECS") {
            let secs = secs
                .parse()
                .map_err(|_| "GUNDEM_HTTP_TIMEOUT_SECS geçersiz")?;
            config.http_timeout = Duration::from_secs(secs);
        }
        config.x_token = var("X_BEARER_TOKEN");
        Ok(config)
    }
}

fn var(name: &str) -> Option<String> {
    env::var(name).ok().filter(|v| !v.trim().is_empty())
}
