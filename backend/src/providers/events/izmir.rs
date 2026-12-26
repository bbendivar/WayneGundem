//! İzmir Büyükşehir Belediyesi açık veri: kültür sanat etkinlikleri.

use chrono::NaiveDateTime;
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{Happening, HappeningKind},
    providers::{IZMIR, http::Http, safe_url},
    services::text,
};

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct Event {
    id: u64,
    adi: String,
    // Saatler Türkiye saatidir.
    etkinlik_baslama_tarihi: NaiveDateTime,
    etkinlik_bitis_tarihi: NaiveDateTime,
    etkinlik_merkezi: Option<String>,
    ucretsiz_mi: Option<bool>,
    resim: Option<String>,
    bilet_satis_linki: Option<String>,
}

pub async fn happenings(http: &Http, base: &str) -> Result<Vec<Happening>, ProviderError> {
    let events: Vec<Event> = http
        .json(&format!("{base}/api/ibb/kultursanat/etkinlikler"), &[])
        .await?;
    Ok(events.into_iter().map(convert).collect())
}

fn convert(event: Event) -> Happening {
    Happening {
        id: format!("izmir:{}", event.id),
        title: text::plain(&event.adi),
        kind: HappeningKind::Culture,
        starts_on: event.etkinlik_baslama_tarihi.date(),
        ends_on: event.etkinlik_bitis_tarihi.date(),
        city: Some("İzmir".into()),
        venue: event.etkinlik_merkezi.filter(|v| !v.trim().is_empty()),
        online: false,
        is_free: event.ucretsiz_mi,
        // Kaynak etkinlik sayfasının adresini vermiyor.
        url: event
            .bilet_satis_linki
            .as_deref()
            .and_then(safe_url)
            .unwrap_or_else(|| IZMIR.url.into()),
        image_url: event.resim.as_deref().and_then(safe_url),
        source: IZMIR.source(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_an_event() {
        let raw = r#"{"Tur":"SERGİ","Id":6835,"Adi":"Tanıtım  Sergisi","EtkinlikBitisTarihi":"2026-12-31T17:00:00","EtkinlikMerkezi":"Göl Gazinosu","BiletSatisLinki":null,"UcretsizMi":true,"Resim":"https://kultursanat.izmir.bel.tr/a.jpg","EtkinlikBaslamaTarihi":"2026-04-02T08:00:00"}"#;
        let item = convert(serde_json::from_str(raw).unwrap());
        assert_eq!(item.title, "Tanıtım Sergisi");
        assert_eq!(item.ends_on.to_string(), "2026-12-31");
        assert_eq!((item.is_free, item.url.as_str()), (Some(true), IZMIR.url));
    }
}
