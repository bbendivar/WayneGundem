use std::{future::Future, sync::Arc};

use serde::Serialize;

use super::{App, Sourced, ttl};
use crate::{
    errors::ProviderError,
    models::{SocialTrend, SourceStatus},
    providers::{
        BLUESKY, GOOGLE_TRENDS, MASTODON, Provider, X,
        social::{bluesky, google_trends, mastodon, x},
    },
};

#[derive(Debug, Serialize)]
pub struct Platform {
    pub id: &'static str,
    pub name: &'static str,
    pub region: &'static str,
    /// `false`: kaynak API anahtarı bekliyor, hiç çağrılmadı.
    pub configured: bool,
    pub items: Vec<SocialTrend>,
}

impl App {
    async fn trend_source<F, Fut>(&self, provider: Provider, fetch: F) -> Sourced<Vec<SocialTrend>>
    where
        F: FnOnce() -> Fut,
        Fut: Future<Output = Result<Vec<SocialTrend>, ProviderError>>,
    {
        let ttl = social_ttl(provider);
        self.load(provider, provider.id, &self.social, provider.id, ttl, fetch)
            .await
    }

    pub async fn social(&self) -> (Vec<Platform>, Vec<SourceStatus>) {
        let (http, urls) = (&self.http, &self.endpoints);
        let (google, x_trends, bluesky, mastodon) = tokio::join!(
            self.trend_source(GOOGLE_TRENDS, || google_trends::trends(
                http,
                &urls.google_trends
            )),
            async {
                match &self.x_token {
                    Some(token) => Some(
                        self.trend_source(X, || x::trends(http, &urls.x, token))
                            .await,
                    ),
                    None => None,
                }
            },
            self.trend_source(BLUESKY, || bluesky::trends(http, &urls.bluesky)),
            self.trend_source(MASTODON, || mastodon::trends(http, &urls.mastodon)),
        );
        let configured = x_trends.is_some();
        let mut statuses = Vec::new();
        let mut platform = |provider: Provider, region, configured, result: Option<Sourced<_>>| {
            let items = result.map_or_else(Vec::new, |r: Sourced<Vec<SocialTrend>>| {
                statuses.push(r.status);
                r.value.map(Arc::unwrap_or_clone).unwrap_or_default()
            });
            Platform {
                id: provider.id,
                name: provider.name,
                region,
                configured,
                items,
            }
        };
        let platforms = vec![
            platform(GOOGLE_TRENDS, "Türkiye", true, Some(google)),
            platform(X, "Türkiye", configured, x_trends),
            platform(BLUESKY, "Dünya", true, Some(bluesky)),
            platform(MASTODON, "Dünya", true, Some(mastodon)),
        ];
        (platforms, statuses)
    }
}

/// X her istekte ücret aldığı için saatte en çok bir kez çağrılır.
pub fn social_ttl(provider: Provider) -> std::time::Duration {
    if provider.id == X.id {
        ttl::PAID
    } else {
        ttl::SOCIAL
    }
}
