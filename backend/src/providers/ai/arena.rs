//! Arena (LMArena) sıralamaları: CC BY 4.0 lisanslı resmî veri seti, Hugging Face üzerinden.

use chrono::NaiveDate;
use serde::Deserialize;

use crate::{
    errors::ProviderError,
    models::{Leaderboard, LeaderboardEntry},
    providers::http::Http,
};

/// Veri setindeki ad ve arayüzdeki etiketi.
pub const BOARDS: [(&str, &str); 5] = [
    ("text", "Sohbet"),
    ("webdev", "Kodlama"),
    ("vision", "Görsel anlama"),
    ("text_to_image", "Görsel üretme"),
    ("text_to_video", "Video üretme"),
];

#[derive(Deserialize)]
struct Root {
    rows: Vec<Row>,
}
#[derive(Deserialize)]
struct Row {
    row: Raw,
}
#[derive(Deserialize)]
struct Raw {
    model_name: String,
    organization: Option<String>,
    license: Option<String>,
    rating: f64,
    rating_lower: f64,
    rating_upper: f64,
    vote_count: Option<f64>,
    rank: f64,
    leaderboard_publish_date: NaiveDate,
}

pub async fn leaderboard(
    http: &Http,
    base: &str,
    id: &'static str,
    label: &'static str,
) -> Result<Leaderboard, ProviderError> {
    let root = http
        .json(
            &format!("{base}/filter"),
            &[
                ("dataset", "lmarena-ai/leaderboard-dataset"),
                ("config", id),
                ("split", "latest"),
                ("where", "\"category\"='overall'"),
                ("orderby", "\"rank\""),
                ("length", "15"),
            ],
        )
        .await?;
    convert(root, id, label)
}

fn convert(
    root: Root,
    id: &'static str,
    label: &'static str,
) -> Result<Leaderboard, ProviderError> {
    let published = root
        .rows
        .iter()
        .map(|r| r.row.leaderboard_publish_date)
        .max()
        .ok_or_else(|| ProviderError::Parse("sıralama boş geldi".into()))?;
    let entries = root
        .rows
        .into_iter()
        .map(|Row { row }| LeaderboardEntry {
            rank: row.rank as u32,
            model: row.model_name,
            organization: row.organization.filter(|o| !o.is_empty()),
            open_license: row
                .license
                .is_some_and(|l| !l.is_empty() && !l.eq_ignore_ascii_case("proprietary")),
            rating: row.rating.round() as i64,
            margin: ((row.rating_upper - row.rating_lower) / 2.0).round() as i64,
            votes: row.vote_count.map(|v| v as u64),
        })
        .collect();
    Ok(Leaderboard {
        id,
        label,
        published,
        entries,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::providers::http::parse_json;

    #[test]
    fn converts_ranked_entries() {
        let root = parse_json(include_bytes!("../../../tests/fixtures/arena.json")).unwrap();
        let board = convert(root, "text", "Sohbet").unwrap();
        assert_eq!(board.entries.len(), 15);
        assert_eq!(board.entries[0].rank, 1);
        assert!(board.entries.is_sorted_by_key(|e| e.rank));
        assert!(!board.entries[0].open_license);
        assert!(convert(Root { rows: vec![] }, "text", "Sohbet").is_err());
    }
}
