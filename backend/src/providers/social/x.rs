//! X (Twitter) Türkiye trendleri. Resmî API ücretlidir; yalnızca kullanıcı anahtar girerse çağrılır.

use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::SocialTrend,
    providers::{X, http::Http},
    services::text,
};

const TURKEY_WOEID: u32 = 23_424_969;

#[derive(Deserialize)]
struct Root {
    #[serde(default)]
    data: Vec<Raw>,
}

#[derive(Deserialize)]
struct Raw {
    trend_name: String,
    tweet_count: Option<u64>,
}

pub async fn trends(
    http: &Http,
    base: &str,
    token: &str,
) -> Result<Vec<SocialTrend>, ProviderError> {
    let root = http
        .json_with_token(
            &format!("{base}/2/trends/by/woeid/{TURKEY_WOEID}"),
            &[
                ("max_trends", "20"),
                ("trend.fields", "trend_name,tweet_count"),
            ],
            token,
        )
        .await?;
    Ok(convert(root))
}

fn convert(root: Root) -> Vec<SocialTrend> {
    root.data
        .into_iter()
        .filter_map(|raw| {
            let mut url = reqwest::Url::parse("https://x.com/search").ok()?;
            url.query_pairs_mut().append_pair("q", &raw.trend_name);
            Some(SocialTrend {
                id: format!("x:{}", text::stable_hash(&raw.trend_name)),
                title: raw.trend_name,
                description: None,
                url: url.into(),
                image_url: None,
                volume_text: raw.tweet_count.map(|n| format!("{n} gönderi")),
                started_at: None,
                language: "tr",
                articles: vec![],
                source: X.source(),
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_search_links() {
        let root = serde_json::from_str(
            r##"{"data":[{"trend_name":"#Gündem","tweet_count":1200},{"trend_name":"Uludağ"}]}"##,
        )
        .unwrap();
        let trends = convert(root);
        assert_eq!(trends[0].url, "https://x.com/search?q=%23G%C3%BCndem");
        assert_eq!(trends[0].volume_text.as_deref(), Some("1200 gönderi"));
        assert_eq!(trends[1].volume_text, None);
    }
}
