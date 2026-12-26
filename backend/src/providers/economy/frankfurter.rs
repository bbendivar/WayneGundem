//! Frankfurter: merkez bankalarından derlenen günlük kur ve değerli maden geçmişi.

use chrono::NaiveDate;
use serde::Deserialize;

use crate::{errors::ProviderError, models::PricePoint, providers::http::Http};

#[derive(Deserialize)]
struct Rate {
    date: NaiveDate,
    rate: f64,
}

/// `factor`, kaynağın birimini (1 yen, 1 ons) arayüzdeki birime (100 yen, 1 gram) çevirir.
pub async fn history(
    http: &Http,
    base: &str,
    code: &str,
    from: NaiveDate,
    factor: f64,
) -> Result<Vec<PricePoint>, ProviderError> {
    let query = [
        ("from", &*from.to_string()),
        ("base", code),
        ("quotes", "TRY"),
    ];
    let rates: Vec<Rate> = http.json(&format!("{base}/v2/rates"), &query).await?;
    let mut points: Vec<_> = rates
        .into_iter()
        .filter(|r| r.rate > 0.0)
        .map(|r| PricePoint {
            date: r.date,
            value: (r.rate * factor * 10_000.0).round() / 10_000.0,
        })
        .collect();
    points.sort_by_key(|p| p.date);
    Ok(points)
}
