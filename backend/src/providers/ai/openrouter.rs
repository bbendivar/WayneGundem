//! OpenRouter model kataloğu: yeni çıkan modeller, fiyatlar ve bağlam uzunlukları.

use chrono::{DateTime, Utc};
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::AiModel,
    providers::{OPENROUTER, http::Http},
    services::text,
};

const LIMIT: usize = 24;

#[derive(Deserialize)]
struct Root {
    data: Vec<Raw>,
}
#[derive(Deserialize)]
struct Raw {
    id: String,
    name: String,
    created: i64,
    description: Option<String>,
    context_length: Option<u64>,
    #[serde(default)]
    is_open_weight: bool,
    architecture: Option<Architecture>,
    pricing: Option<Pricing>,
    benchmarks: Option<Benchmarks>,
}
#[derive(Deserialize)]
struct Architecture {
    #[serde(default)]
    input_modalities: Vec<String>,
    #[serde(default)]
    output_modalities: Vec<String>,
}
#[derive(Deserialize)]
struct Pricing {
    prompt: Option<String>,
    completion: Option<String>,
}
#[derive(Deserialize)]
struct Benchmarks {
    artificial_analysis: Option<Analysis>,
}
#[derive(Deserialize)]
struct Analysis {
    intelligence_index: Option<f64>,
}

pub async fn models(http: &Http, base: &str) -> Result<Vec<AiModel>, ProviderError> {
    let root = http.json(&format!("{base}/api/v1/models"), &[]).await?;
    Ok(convert(root))
}

/// Token başına fiyatı milyon token başına çevirir. Değişken fiyat (-1) gösterilmez.
fn per_million(value: Option<String>) -> Option<f64> {
    let price: f64 = value?.parse().ok()?;
    (price >= 0.0).then(|| (price * 1e6 * 1e4).round() / 1e4)
}

fn convert(root: Root) -> Vec<AiModel> {
    let mut raw = root.data;
    // "model:batch" gibi adlar aynı modelin satış seçenekleridir.
    raw.retain(|m| {
        !m.id.contains(':') && !m.id.starts_with('~') && !m.id.starts_with("openrouter/")
    });
    raw.sort_by_key(|m| std::cmp::Reverse(m.created));
    raw.into_iter()
        .take(LIMIT)
        .filter_map(|m| {
            let (organization, name) = match m.name.split_once(": ") {
                Some((org, name)) => (org.to_owned(), name.to_owned()),
                None => (m.id.split('/').next()?.to_owned(), m.name),
            };
            let (input, output) = m
                .architecture
                .map(|a| (a.input_modalities, a.output_modalities))
                .unwrap_or_default();
            let (prompt, completion) = m
                .pricing
                .map(|p| (p.prompt, p.completion))
                .unwrap_or_default();
            Some(AiModel {
                url: format!("{}/{}", OPENROUTER.url, m.id),
                id: m.id,
                name,
                organization,
                released_at: DateTime::<Utc>::from_timestamp(m.created, 0)?,
                description: m
                    .description
                    .map(|d| text::truncate(&text::plain(&d), 200))
                    .filter(|d| !d.is_empty()),
                context_length: m.context_length.filter(|c| *c > 0),
                input_price: per_million(prompt),
                output_price: per_million(completion),
                open_weight: m.is_open_weight,
                input_modalities: input,
                output_modalities: output,
                intelligence_index: m
                    .benchmarks
                    .and_then(|b| b.artificial_analysis?.intelligence_index),
                source: OPENROUTER.source(),
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_newest_models_without_variants() {
        let root = parse_json(include_bytes!("../../../tests/fixtures/openrouter.json")).unwrap();
        let models = convert(root);
        assert!(!models.is_empty());
        assert!(models.iter().all(|m| !m.id.contains(':')));
        assert!(models.is_sorted_by_key(|m| std::cmp::Reverse(m.released_at)));
        let kimi = models
            .iter()
            .find(|m| m.id == "moonshotai/kimi-k3.2-flash")
            .unwrap();
        assert_eq!(
            (kimi.input_price, kimi.output_price),
            (Some(0.3), Some(1.2))
        );
        assert_eq!(kimi.organization, "MoonshotAI");
    }

    #[test]
    fn hides_variable_prices() {
        assert_eq!(per_million(Some("-1".into())), None);
    }
}
