//! TCMB gösterge kurları. Hafta içi her gün bir bülten yayımlanır; hafta sonu ve tatilde son bülten geçerlidir.

use chrono::{Datelike, Duration, NaiveDate, Weekday};

use crate::{
    errors::ProviderError,
    models::ExchangeRate,
    providers::{TCMB, http::Http, xml::field},
};

pub const CURRENCIES: [(&str, &str); 8] = [
    ("USD", "ABD doları"),
    ("EUR", "Euro"),
    ("GBP", "İngiliz sterlini"),
    ("CHF", "İsviçre frangı"),
    ("SAR", "Suudi riyali"),
    ("JPY", "Japon yeni"),
    ("CAD", "Kanada doları"),
    ("AUD", "Avustralya doları"),
];
/// Dokuz günlük bayram tatilleri de aşılabilsin.
const MAX_DAYS_BACK: i64 = 12;

#[derive(Debug, Clone)]
pub struct Bulletin {
    pub date: NaiveDate,
    pub previous_date: Option<NaiveDate>,
    pub rates: Vec<ExchangeRate>,
}

pub async fn rates(http: &Http, base: &str) -> Result<Bulletin, ProviderError> {
    let bytes = http.bytes(&format!("{base}/kurlar/today.xml"), &[]).await?;
    let mut bulletin = parse(&String::from_utf8_lossy(&bytes))?;
    // Değişim bilgisi isteğe bağlıdır; önceki bülten alınamazsa kurlar yine gösterilir.
    if let Some(previous) = previous(http, base, bulletin.date).await {
        compare(&mut bulletin, &previous);
    }
    Ok(bulletin)
}

async fn previous(http: &Http, base: &str, date: NaiveDate) -> Option<Bulletin> {
    for back in 1..=MAX_DAYS_BACK {
        let day = date - Duration::days(back);
        if matches!(day.weekday(), Weekday::Sat | Weekday::Sun) {
            continue;
        }
        let url = format!("{base}/kurlar/{}.xml", day.format("%Y%m/%d%m%Y"));
        match http.bytes(&url, &[]).await {
            Ok(bytes) => {
                return parse(&String::from_utf8_lossy(&bytes))
                    .ok()
                    .filter(|b| b.date < date);
            }
            // Resmî tatilde bülten yoktur.
            Err(ProviderError::Status(404)) => {}
            Err(error) => {
                tracing::warn!(provider = TCMB.id, %error, "önceki bülten alınamadı");
                return None;
            }
        }
    }
    None
}

fn compare(current: &mut Bulletin, previous: &Bulletin) {
    current.previous_date = Some(previous.date);
    for rate in &mut current.rates {
        let before = previous.rates.iter().find(|r| r.code == rate.code);
        rate.change_percent =
            before.map(|b| ((rate.selling / b.selling - 1.0) * 10_000.0).round() / 100.0);
    }
}

fn parse(xml: &str) -> Result<Bulletin, ProviderError> {
    let date = xml
        .split_once("Tarih=\"")
        .and_then(|(_, rest)| rest.split_once('"'))
        .and_then(|(date, _)| NaiveDate::parse_from_str(date, "%d.%m.%Y").ok())
        .ok_or_else(|| ProviderError::Parse("kur bülteni bekleniyordu".into()))?;
    let rates: Vec<_> = CURRENCIES
        .iter()
        .filter_map(|(code, name)| {
            let (_, rest) = xml.split_once(&format!("CurrencyCode=\"{code}\""))?;
            let block = rest.split_once("</Currency>")?.0;
            let number = |tag| field(block, tag)?.parse::<f64>().ok().filter(|n| *n > 0.0);
            Some(ExchangeRate {
                code,
                name,
                unit: number("Unit")? as u32,
                buying: number("ForexBuying")?,
                selling: number("ForexSelling")?,
                change_percent: None,
            })
        })
        .collect();
    if rates.is_empty() {
        return Err(ProviderError::Parse("kur bulunamadı".into()));
    }
    Ok(Bulletin {
        date,
        previous_date: None,
        rates,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const XML: &str = include_str!("../../../tests/fixtures/tcmb.xml");

    #[test]
    fn parses_selected_currencies() {
        let bulletin = parse(XML).unwrap();
        assert_eq!(
            bulletin.date,
            NaiveDate::from_ymd_opt(2026, 12, 25).unwrap()
        );
        assert_eq!(bulletin.rates.len(), CURRENCIES.len());
        let usd = &bulletin.rates[0];
        assert_eq!((usd.buying, usd.selling, usd.unit), (51.4565, 51.5492, 1));
        let yen = bulletin.rates.iter().find(|r| r.code == "JPY").unwrap();
        assert_eq!(yen.unit, 100);
    }

    #[test]
    fn change_is_against_the_previous_bulletin() {
        let mut current = parse(XML).unwrap();
        let mut before = parse(XML).unwrap();
        before.date = NaiveDate::from_ymd_opt(2026, 12, 24).unwrap();
        before.rates[0].selling = 50.0;
        compare(&mut current, &before);
        assert_eq!(current.rates[0].change_percent, Some(3.1));
        assert_eq!(current.rates[1].change_percent, Some(0.0));
        assert_eq!(current.previous_date, Some(before.date));
    }

    #[test]
    fn html_page_is_an_error() {
        assert!(parse("<html></html>").is_err());
    }
}
