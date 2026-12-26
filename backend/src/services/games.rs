use std::sync::Arc;

use chrono::Utc;

use super::{App, Sourced, merge_statuses, text, ttl};
use crate::{
    models::{Game, GameDeal, GamePrice, Giveaway, GiveawayStatus, SourceStatus},
    providers::{
        CHEAPSHARK, EPIC, GAMERPOWER, STEAM,
        games::{epic, gamerpower, steam},
        prices::cheapshark,
    },
};

fn list<T: Clone>(value: Option<Arc<Vec<T>>>) -> Vec<T> {
    value.map(|v| v.to_vec()).unwrap_or_default()
}

impl App {
    pub async fn featured(&self) -> Sourced<steam::Featured> {
        self.load(
            STEAM,
            STEAM.id,
            &self.featured,
            "featured",
            ttl::PRICES,
            || steam::featured(&self.http, &self.endpoints.steam),
        )
        .await
    }

    pub async fn upcoming_games(&self) -> (Vec<Game>, Vec<SourceStatus>) {
        let result = self
            .load(
                STEAM,
                STEAM.id,
                &self.upcoming,
                "upcoming",
                ttl::UPCOMING,
                || async {
                    let base = &self.endpoints.steam;
                    let featured = steam::featured(&self.http, base).await?;
                    Ok(steam::with_release_dates(&self.http, base, featured.coming_soon).await)
                },
            )
            .await;
        (list(result.value), vec![result.status])
    }

    pub async fn giveaways(&self) -> (Vec<Giveaway>, Vec<SourceStatus>) {
        let (epic, gamerpower) = tokio::join!(
            self.load(
                EPIC,
                EPIC.id,
                &self.giveaways,
                EPIC.id,
                ttl::GIVEAWAYS,
                || { epic::giveaways(&self.http, &self.endpoints.epic) }
            ),
            self.load(
                GAMERPOWER,
                GAMERPOWER.id,
                &self.giveaways,
                GAMERPOWER.id,
                ttl::GIVEAWAYS,
                || gamerpower::giveaways(&self.http, &self.endpoints.gamerpower)
            ),
        );
        let items = merge_giveaways(list(epic.value), list(gamerpower.value));
        (items, vec![epic.status, gamerpower.status])
    }

    async fn stores(&self) -> Sourced<cheapshark::Stores> {
        self.load(
            CHEAPSHARK,
            CHEAPSHARK.id,
            &self.stores,
            "stores",
            ttl::DAILY,
            || cheapshark::stores(&self.http, &self.endpoints.cheapshark),
        )
        .await
    }

    pub async fn deals(&self) -> (Vec<GameDeal>, Vec<SourceStatus>) {
        let (steam, cheapshark) = tokio::join!(self.featured(), async {
            let stores = self.stores().await.value.unwrap_or_default();
            self.load(
                CHEAPSHARK,
                CHEAPSHARK.id,
                &self.deals,
                "deals",
                ttl::PRICES,
                || cheapshark::deals(&self.http, &self.endpoints.cheapshark, &stores),
            )
            .await
        });
        let mut items = steam.value.map(|f| f.deals.clone()).unwrap_or_default();
        items.retain(|d| d.ends_at.is_none_or(|end| end > Utc::now()));
        items.extend(list(cheapshark.value));
        (items, vec![steam.status, cheapshark.status])
    }

    pub async fn search_games(
        &self,
        query: &str,
    ) -> (Vec<Game>, Vec<GamePrice>, Vec<SourceStatus>) {
        let key = query.to_lowercase();
        let (steam, prices) = tokio::join!(
            self.load(
                STEAM,
                STEAM.id,
                &self.steam_search,
                &key,
                ttl::PRICES,
                || { steam::search(&self.http, &self.endpoints.steam, query) }
            ),
            async {
                let stores = self.stores().await.value.unwrap_or_default();
                self.load(
                    CHEAPSHARK,
                    CHEAPSHARK.id,
                    &self.price_search,
                    &key,
                    ttl::PRICES,
                    || cheapshark::search(&self.http, &self.endpoints.cheapshark, &stores, query),
                )
                .await
            }
        );
        let statuses = merge_statuses([steam.status, prices.status]);
        (list(steam.value), list(prices.value), statuses)
    }
}

impl App {
    /// İstek listesindeki oyunların fiyatları; `ids` CheapShark kimlikleridir.
    pub async fn game_prices(&self, ids: &[String]) -> (Vec<GamePrice>, SourceStatus) {
        let stores = self.stores().await.value.unwrap_or_default();
        let prices = self
            .load(
                CHEAPSHARK,
                CHEAPSHARK.id,
                &self.price_search,
                &format!("#{}", ids.join(",")),
                ttl::PRICES,
                || cheapshark::by_ids(&self.http, &self.endpoints.cheapshark, &stores, ids),
            )
            .await;
        (list(prices.value), prices.status)
    }
}

/// Epic'in kendi verisi önceliklidir; GamerPower'daki aynı oyun tekrar gösterilmez.
fn merge_giveaways(epic: Vec<Giveaway>, gamerpower: Vec<Giveaway>) -> Vec<Giveaway> {
    let now = Utc::now();
    let normalize = |title: &str| text::fold(title.split(" (").next().unwrap_or(title));
    let known: Vec<String> = epic.iter().map(|g| normalize(&g.title)).collect();
    let mut items = epic;
    items.extend(
        gamerpower
            .into_iter()
            .filter(|g| !(g.platform.contains("Epic") && known.contains(&normalize(&g.title)))),
    );
    items.retain(|g| g.ends_at.is_none_or(|end| end > now));
    for item in &mut items {
        // Cache süresi içinde başlayan kampanya "yakında" kalmasın.
        if item.starts_at.is_some_and(|start| start <= now) {
            item.status = GiveawayStatus::Active;
        }
    }
    items.sort_by_key(|g| g.status == GiveawayStatus::Upcoming);
    items
}

#[cfg(test)]
mod tests {
    use chrono::Duration;

    use super::*;
    use crate::providers::Provider;

    fn giveaway(provider: Provider, title: &str, ends_in: i64) -> Giveaway {
        Giveaway {
            id: format!("{}:{title}", provider.id),
            title: title.into(),
            url: String::new(),
            image_url: None,
            platform: "PC, Epic Games Store".into(),
            description: None,
            original_price_text: None,
            starts_at: None,
            ends_at: Some(Utc::now() + Duration::hours(ends_in)),
            status: GiveawayStatus::Active,
            source: provider.source(),
        }
    }

    #[test]
    fn merges_duplicates_and_drops_expired() {
        let items = merge_giveaways(
            vec![giveaway(EPIC, "DEATHLOOP", 5)],
            vec![
                giveaway(GAMERPOWER, "Deathloop (Epic Games)", 5),
                giveaway(GAMERPOWER, "Eski", -1),
                giveaway(GAMERPOWER, "Başka", 5),
            ],
        );
        let titles: Vec<_> = items.iter().map(|g| g.title.as_str()).collect();
        assert_eq!(titles, ["DEATHLOOP", "Başka"]);
    }
}
