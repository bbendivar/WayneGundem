//! Kullanıcının verdiği RSS adresi veya site adresi. Adres güvenilmez sayılır;
//! `Http::public_bytes` yerel ağa giden istekleri engeller.

use chrono::Utc;
use reqwest::Url;

use super::{http::Http, rss, safe_url};
use crate::{errors::ProviderError, models::CustomFeed};

/// Şemasız adresi (`ntv.com.tr`) tamamlar; http/https dışını ve kullanıcı adı içerenleri reddeder.
pub fn normalize(raw: &str) -> Option<Url> {
    let raw = raw.trim();
    let url = if raw.contains("://") {
        safe_url(raw)?
    } else {
        safe_url(&format!("https://{raw}"))?
    };
    let url = Url::parse(&url).ok()?;
    let host = url.host_str()?;
    let is_plausible = host.contains('.') || host.contains(':');
    (is_plausible && url.username().is_empty() && url.password().is_none()).then_some(url)
}

/// Adres akışın kendisi değilse sayfanın bildirdiği ilk akışa gider.
pub async fn fetch(http: &Http, url: &Url) -> Result<CustomFeed, ProviderError> {
    let (url, bytes) = http.public_bytes(url.as_str()).await?;
    if let Ok(feed) = rss::parse_custom(&url, &bytes, Utc::now()) {
        return Ok(feed);
    }
    let link = discover(&url, &String::from_utf8_lossy(&bytes)).ok_or(ProviderError::NoFeed)?;
    let (url, bytes) = http.public_bytes(link.as_str()).await?;
    rss::parse_custom(&url, &bytes, Utc::now())
}

fn discover(page: &Url, html: &str) -> Option<Url> {
    // ASCII küçültme bayt konumlarını değiştirmez.
    let lower = html.to_ascii_lowercase();
    lower.match_indices("<link").find_map(|(start, _)| {
        let end = start + lower[start..].find('>')?;
        let tag = &lower[start..end];
        if !tag.contains("application/rss+xml") && !tag.contains("application/atom+xml") {
            return None;
        }
        let value = start + tag.find("href=")? + "href=".len();
        let raw = &html[value..end];
        let href = match raw.chars().next()? {
            quote @ ('"' | '\'') => raw[1..].split(quote).next()?,
            _ => raw.split_whitespace().next()?,
        };
        let link = page.join(&html_escape::decode_html_entities(href)).ok()?;
        matches!(link.scheme(), "http" | "https").then_some(link)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn completes_and_rejects_addresses() {
        let url = |raw| normalize(raw).map(|u| u.to_string());
        assert_eq!(
            url(" ntv.com.tr/x.rss ").as_deref(),
            Some("https://ntv.com.tr/x.rss")
        );
        assert_eq!(url("http://a.tr").as_deref(), Some("http://a.tr/"));
        for raw in [
            "",
            "deneme",
            "file:///c:/x",
            "ftp://a.tr",
            "https://u:p@a.tr",
        ] {
            assert_eq!(url(raw), None, "{raw}");
        }
    }

    #[test]
    fn finds_the_feed_link_of_a_page() {
        let page = Url::parse("https://a.tr/haber/").unwrap();
        let html = r#"<LINK rel="stylesheet" href="x.css"><p>İĞ</p>
            <link rel="alternate" HREF='/Rss?a=1&amp;b=2' type="application/rss+xml">"#;
        assert_eq!(
            discover(&page, html).unwrap().as_str(),
            "https://a.tr/Rss?a=1&b=2"
        );
        assert_eq!(discover(&page, "<link href=\"/a.css\">"), None);
        assert_eq!(discover(&page, "<link application/rss+xml"), None);
    }
}
