//! gold-api.com: altın ve gümüşün ons fiyatı (USD).

use chrono::{DateTime, Utc};
use serde::Deserialize;

use crate::{errors::ProviderError, providers::http::Http};

#[derive(Debug, Clone, Deserialize)]
pub struct Quote {
    #[serde(rename = "price")]
    pub usd_per_ounce: f64,
    #[serde(rename = "updatedAt")]
    pub updated_at: DateTime<Utc>,
}

pub async fn quote(http: &Http, base: &str, symbol: &str) -> Result<Quote, ProviderError> {
    let quote: Quote = http.json(&format!("{base}/price/{symbol}"), &[]).await?;
    if quote.usd_per_ounce > 0.0 {
        Ok(quote)
    } else {
        Err(ProviderError::Parse("fiyat sıfır".into()))
    }
}
