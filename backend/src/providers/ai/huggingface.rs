//! Hugging Face üzerinde şu anda ilgi gören açık modeller.

use chrono::{DateTime, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::OpenModel,
    providers::{HUGGINGFACE, http::Http},
};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Raw {
    id: String,
    created_at: Option<DateTime<Utc>>,
    #[serde(default)]
    downloads: u64,
    #[serde(default)]
    likes: u64,
    #[serde(rename = "pipeline_tag")]
    task: Option<String>,
}

pub async fn trending(http: &Http, base: &str) -> Result<Vec<OpenModel>, ProviderError> {
    let raw = http
        .json(
            &format!("{base}/api/models"),
            &[
                ("sort", "trendingScore"),
                ("direction", "-1"),
                ("limit", "12"),
            ],
        )
        .await?;
    Ok(convert(raw))
}

fn convert(raw: Vec<Raw>) -> Vec<OpenModel> {
    raw.into_iter()
        .filter_map(|m| {
            let (author, name) = m.id.split_once('/')?;
            Some(OpenModel {
                name: name.to_owned(),
                author: author.to_owned(),
                url: format!("{}/{}", HUGGINGFACE.url, m.id),
                image_url: format!(
                    "https://cdn-thumbnails.huggingface.co/social-thumbnails/models/{}.png",
                    m.id
                ),
                created_at: m.created_at,
                downloads: m.downloads,
                likes: m.likes,
                task: m.task,
                source: HUGGINGFACE.source(),
                id: m.id,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_trending_models() {
        let raw = parse_json(include_bytes!("../../../tests/fixtures/hf_models.json")).unwrap();
        let models = convert(raw);
        assert_eq!(models.len(), 5);
        assert!(models.iter().all(|m| !m.author.is_empty() && m.likes > 0));
    }
}
