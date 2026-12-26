use std::{
    collections::HashMap,
    net::IpAddr,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

use reqwest::{
    StatusCode, Url,
    dns::{Addrs, Name, Resolve, Resolving},
    header::RETRY_AFTER,
    redirect::Policy,
};
use serde::de::DeserializeOwned;
use tokio::sync::Semaphore;

use crate::{config::Config, errors::ProviderError};

const MAX_BODY: usize = 5 * 1024 * 1024;
const MAX_CONCURRENT_PER_HOST: usize = 4;
const DEFAULT_RETRY_AFTER: Duration = Duration::from_secs(60);
const MAX_RETRY_AFTER: Duration = Duration::from_secs(60 * 60);

/// Yalnızca bağlantı hiç kurulamadığında; anahtarlı (ücretli) istekler yeniden denenmez.
const CONNECTION_RETRIES: usize = 2;
const MAX_REDIRECTS: usize = 5;
const RETRY_DELAY: Duration = Duration::from_millis(300);

struct Host {
    permits: Arc<Semaphore>,
    blocked_until: Option<Instant>,
}

/// Ortak HTTP istemcisi: timeout, boyut sınırı, sunucu başına eşzamanlılık ve 429 beklemesi.
pub struct Http {
    client: reqwest::Client,
    /// Kullanıcının verdiği adresler için; yerel ağa bağlanmaz.
    public_client: reqwest::Client,
    allow_private: bool,
    hosts: Mutex<HashMap<String, Host>>,
}

impl Http {
    pub fn new(config: &Config) -> Result<Self, reqwest::Error> {
        let builder = || {
            reqwest::Client::builder()
                .user_agent(&config.user_agent)
                .timeout(config.http_timeout)
                .redirect(Policy::limited(MAX_REDIRECTS))
        };
        let public_client = if config.allow_private_feeds {
            builder().build()?
        } else {
            let policy = Policy::custom(|attempt| {
                if attempt.previous().len() > MAX_REDIRECTS {
                    attempt.error("çok fazla yönlendirme")
                } else if has_private_ip(attempt.url()) {
                    attempt.error("yerel ağ adresi")
                } else {
                    attempt.follow()
                }
            });
            builder()
                .redirect(policy)
                .dns_resolver(PublicResolver)
                .build()?
        };
        Ok(Self {
            client: builder().build()?,
            public_client,
            allow_private: config.allow_private_feeds,
            hosts: Mutex::new(HashMap::new()),
        })
    }

    fn permits(&self, host: &str) -> Result<Arc<Semaphore>, ProviderError> {
        let mut hosts = self.hosts.lock().expect("host kilidi");
        let entry = hosts.entry(host.to_owned()).or_insert_with(|| Host {
            permits: Arc::new(Semaphore::new(MAX_CONCURRENT_PER_HOST)),
            blocked_until: None,
        });
        if let Some(until) = entry.blocked_until {
            let left = until.saturating_duration_since(Instant::now());
            if !left.is_zero() {
                return Err(ProviderError::RateLimited(left));
            }
        }
        Ok(entry.permits.clone())
    }

    pub async fn bytes(&self, url: &str, query: &[(&str, &str)]) -> Result<Vec<u8>, ProviderError> {
        let (_, body) = self.retrying(&self.client, url, query).await?;
        Ok(body)
    }

    /// Kullanıcının verdiği adresi okur; yönlendirmeler sonrası adresi de döndürür.
    pub async fn public_bytes(&self, url: &str) -> Result<(Url, Vec<u8>), ProviderError> {
        if !self.allow_private && has_private_ip(&build_url(url, &[])?) {
            return Err(ProviderError::Connection);
        }
        self.retrying(&self.public_client, url, &[]).await
    }

    async fn retrying(
        &self,
        client: &reqwest::Client,
        url: &str,
        query: &[(&str, &str)],
    ) -> Result<(Url, Vec<u8>), ProviderError> {
        let mut result = self.send(client, url, query, None).await;
        for _ in 0..CONNECTION_RETRIES {
            if result != Err(ProviderError::Connection) {
                break;
            }
            tokio::time::sleep(RETRY_DELAY).await;
            result = self.send(client, url, query, None).await;
        }
        result
    }

    async fn send(
        &self,
        client: &reqwest::Client,
        url: &str,
        query: &[(&str, &str)],
        token: Option<&str>,
    ) -> Result<(Url, Vec<u8>), ProviderError> {
        let url = build_url(url, query)?;
        let host = url.authority().to_owned();
        let _permit = self
            .permits(&host)?
            .acquire_owned()
            .await
            .expect("semaphore kapatılmaz");
        // Sırada beklerken başka bir istek 429 almış olabilir.
        self.permits(&host)?;

        let mut request = client.get(url);
        if let Some(token) = token {
            request = request.bearer_auth(token);
        }
        let mut response = request.send().await.map_err(map_error)?;
        let status = response.status();
        if status == StatusCode::TOO_MANY_REQUESTS {
            let wait = response
                .headers()
                .get(RETRY_AFTER)
                .and_then(|v| v.to_str().ok()?.parse().ok())
                .map_or(DEFAULT_RETRY_AFTER, Duration::from_secs)
                .min(MAX_RETRY_AFTER);
            if let Some(entry) = self.hosts.lock().expect("host kilidi").get_mut(&host) {
                entry.blocked_until = Some(Instant::now() + wait);
            }
            return Err(ProviderError::RateLimited(wait));
        }
        if !status.is_success() {
            return Err(ProviderError::Status(status.as_u16()));
        }
        let final_url = response.url().clone();
        let mut body = Vec::new();
        while let Some(chunk) = response.chunk().await.map_err(map_error)? {
            if body.len() + chunk.len() > MAX_BODY {
                return Err(ProviderError::TooLarge);
            }
            body.extend_from_slice(&chunk);
        }
        Ok((final_url, body))
    }

    pub async fn json<T: DeserializeOwned>(
        &self,
        url: &str,
        query: &[(&str, &str)],
    ) -> Result<T, ProviderError> {
        parse_json(&self.bytes(url, query).await?)
    }

    pub async fn json_with_token<T: DeserializeOwned>(
        &self,
        url: &str,
        query: &[(&str, &str)],
        token: &str,
    ) -> Result<T, ProviderError> {
        let (_, body) = self.send(&self.client, url, query, Some(token)).await?;
        parse_json(&body)
    }
}

/// Alan adını çözer, yerel ağa düşen adresleri eler.
struct PublicResolver;

impl Resolve for PublicResolver {
    fn resolve(&self, name: Name) -> Resolving {
        Box::pin(async move {
            let public: Vec<_> = tokio::net::lookup_host((name.as_str(), 0))
                .await?
                .filter(|address| is_public(address.ip()))
                .collect();
            if public.is_empty() {
                return Err("genel ağda adresi yok".into());
            }
            Ok(Box::new(public.into_iter()) as Addrs)
        })
    }
}

/// Doğrudan IP yazılmış adresler alan adı çözücüye uğramaz, ayrıca denetlenir.
fn has_private_ip(url: &Url) -> bool {
    url.host_str()
        .and_then(|host| host.trim_matches(['[', ']']).parse().ok())
        .is_some_and(|ip| !is_public(ip))
}

fn is_public(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => {
            let [a, b, c, _] = ip.octets();
            !(a == 0
                || ip.is_loopback()
                || ip.is_private()
                || ip.is_link_local()
                || (a == 100 && (64..128).contains(&b))
                || (a == 192 && b == 0 && c == 0)
                || (a == 198 && (b == 18 || b == 19))
                || a >= 224)
        }
        IpAddr::V6(ip) => match ip.to_ipv4_mapped() {
            Some(ip) => is_public(IpAddr::V4(ip)),
            // Genel ağ adresleri 2000::/3 içindedir; 2002::/16 içine IPv4 gömülebilir.
            None => ip.segments()[0] & 0xe000 == 0x2000 && ip.segments()[0] != 0x2002,
        },
    }
}

/// Parametre yoksa sona `?` eklenmez; TRT Haber böyle adreslere 404 döner.
fn build_url(url: &str, query: &[(&str, &str)]) -> Result<reqwest::Url, ProviderError> {
    let url = if query.is_empty() {
        reqwest::Url::parse(url)
    } else {
        reqwest::Url::parse_with_params(url, query)
    };
    url.map_err(|e| ProviderError::Parse(e.to_string()))
}

pub fn parse_json<T: DeserializeOwned>(bytes: &[u8]) -> Result<T, ProviderError> {
    serde_json::from_slice(bytes).map_err(|e| ProviderError::Parse(e.to_string()))
}

fn map_error(error: reqwest::Error) -> ProviderError {
    tracing::debug!(?error, "harici istek hatası");
    if error.is_timeout() {
        ProviderError::Timeout
    } else {
        ProviderError::Connection
    }
}

#[cfg(test)]
mod tests {
    use super::{build_url, has_private_ip};

    #[test]
    fn recognises_private_addresses() {
        let private = |url: &str| has_private_ip(&url.parse().unwrap());
        for url in [
            "http://127.0.0.1:8080/",
            "http://2130706433/",
            "http://10.1.2.3/",
            "http://192.168.1.1/",
            "http://169.254.169.254/",
            "http://[::1]/",
            "http://[::ffff:127.0.0.1]/",
            "http://[fd00::1]/",
        ] {
            assert!(private(url), "{url}");
        }
        assert!(!private("https://8.8.8.8/"));
        assert!(!private("https://[2606:4700::1]/"));
        assert!(!private("https://a.tr/"));
    }

    #[test]
    fn adds_query_only_when_needed() {
        let plain = build_url("https://a.tr/x.rss", &[]).unwrap();
        assert_eq!(plain.as_str(), "https://a.tr/x.rss");
        let with_query = build_url("https://a.tr/x", &[("q", "a b")]).unwrap();
        assert_eq!(with_query.as_str(), "https://a.tr/x?q=a+b");
    }
}
