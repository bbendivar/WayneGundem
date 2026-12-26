use chrono::{DateTime, Duration, NaiveDate, Utc};
use serde::Serialize;

use super::{App, Sourced, istanbul_date, merge_statuses, ttl};
use crate::{
    models::{ExchangeRate, PricePoint, SourceStatus},
    providers::{
        FRANKFURTER, GOLD_API, TCMB,
        economy::{frankfurter, gold, tcmb},
    },
};

const GRAMS_PER_OUNCE: f64 = 31.103_476_8;

#[derive(Debug, Serialize)]
pub struct Metal {
    pub id: &'static str,
    pub name: &'static str,
    pub usd_per_ounce: f64,
    /// Ons fiyatı ile TCMB dolar satış kurundan hesaplanır; kuyumcu fiyatı değildir.
    pub try_per_gram: Option<f64>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct Economy {
    pub rates: Vec<ExchangeRate>,
    pub rates_date: Option<NaiveDate>,
    pub previous_date: Option<NaiveDate>,
    pub metals: Vec<Metal>,
}

fn per_gram(usd_per_ounce: f64, usd_try: f64) -> f64 {
    (usd_per_ounce / GRAMS_PER_OUNCE * usd_try * 100.0).round() / 100.0
}

/// Geçmişi istenebilen kodların, kaynağın biriminden arayüzdeki birime çarpanı.
pub fn history_factor(code: &str) -> Option<f64> {
    match code {
        "XAU" | "XAG" => Some(1.0 / GRAMS_PER_OUNCE),
        // TCMB yeni 100 birim üzerinden yayımlar.
        "JPY" => Some(100.0),
        _ => tcmb::CURRENCIES
            .iter()
            .any(|(known, _)| *known == code)
            .then_some(1.0),
    }
}

impl App {
    pub async fn price_history(
        &self,
        code: &str,
        days: i64,
        factor: f64,
    ) -> Sourced<Vec<PricePoint>> {
        let from = istanbul_date(Utc::now()) - Duration::days(days);
        self.load(
            FRANKFURTER,
            FRANKFURTER.id,
            &self.history,
            &format!("{code}:{days}"),
            ttl::HISTORY,
            || frankfurter::history(&self.http, &self.endpoints.frankfurter, code, from, factor),
        )
        .await
    }

    pub async fn economy(&self) -> (Economy, Vec<SourceStatus>) {
        let (http, urls) = (&self.http, &self.endpoints);
        let metal = |symbol: &'static str| {
            self.load(
                GOLD_API,
                GOLD_API.id,
                &self.metals,
                symbol,
                ttl::METALS,
                move || gold::quote(http, &urls.gold_api, symbol),
            )
        };
        let (rates, gold, silver) = tokio::join!(
            self.load(TCMB, TCMB.id, &self.rates, "today", ttl::RATES, || {
                tcmb::rates(http, &urls.tcmb)
            }),
            metal("XAU"),
            metal("XAG"),
        );
        let usd_try = rates
            .value
            .as_ref()
            .and_then(|b| b.rates.iter().find(|r| r.code == "USD"))
            .map(|r| r.selling);
        let metals = [("XAU", "Gram altın", &gold), ("XAG", "Gram gümüş", &silver)]
            .into_iter()
            .filter_map(|(id, name, quote)| {
                let quote = quote.value.as_ref()?;
                Some(Metal {
                    id,
                    name,
                    usd_per_ounce: quote.usd_per_ounce,
                    try_per_gram: usd_try.map(|usd| per_gram(quote.usd_per_ounce, usd)),
                    updated_at: quote.updated_at,
                })
            })
            .collect();
        let economy = Economy {
            rates_date: rates.value.as_ref().map(|b| b.date),
            previous_date: rates.value.as_ref().and_then(|b| b.previous_date),
            rates: rates
                .value
                .as_ref()
                .map(|b| b.rates.clone())
                .unwrap_or_default(),
            metals,
        };
        (
            economy,
            merge_statuses([rates.status, gold.status, silver.status]),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::per_gram;

    #[test]
    fn converts_ounce_to_gram() {
        assert_eq!(per_gram(3_110.347_68, 50.0), 5000.0);
    }
}
