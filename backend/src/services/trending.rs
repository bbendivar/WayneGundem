//! Popüler konular: son 24 saatte en az iki farklı kaynağın başlığında geçen terimler.

use std::collections::{HashMap, HashSet};

use chrono::{DateTime, Duration, Utc};

use super::text;
use crate::models::{NewsItem, TopicTrend};

const MIN_LENGTH: usize = 4;
const MAX_ITEMS: usize = 3;

const STOPWORDS: &[&str] = &[
    "about",
    "acikladi",
    "after",
    "aciklama",
    "aciklamasi",
    "alan",
    "aldi",
    "altinda",
    "amid",
    "arasinda",
    "aralik",
    "artik",
    "ayni",
    "bakan",
    "bakani",
    "baskan",
    "baskani",
    "basladi",
    "basliyor",
    "been",
    "before",
    "best",
    "bile",
    "bircok",
    "boyunca",
    "bugun",
    "buyuk",
    "christmas",
    "cumhurbaskani",
    "cumhurbaskanligi",
    "could",
    "daha",
    "dakika",
    "deal",
    "deals",
    "degil",
    "devam",
    "diye",
    "dolar",
    "dunya",
    "dunyada",
    "dunyanin",
    "edildi",
    "eden",
    "ediyor",
    "etti",
    "every",
    "first",
    "from",
    "game",
    "games",
    "gece",
    "gelen",
    "geldi",
    "gibi",
    "gore",
    "gunu",
    "guncel",
    "haber",
    "hafta",
    "hakkinda",
    "have",
    "here",
    "icin",
    "ikinci",
    "ilgili",
    "into",
    "just",
    "kadar",
    "karsi",
    "kisi",
    "like",
    "make",
    "mart",
    "milyar",
    "milyon",
    "more",
    "most",
    "nasil",
    "neden",
    "nedir",
    "never",
    "oldu",
    "oldugu",
    "olan",
    "olarak",
    "ocak",
    "onemli",
    "only",
    "over",
    "ozel",
    "people",
    "release",
    "saat",
    "sadece",
    "says",
    "some",
    "sonra",
    "sonrasi",
    "still",
    "suren",
    "than",
    "that",
    "their",
    "them",
    "these",
    "they",
    "this",
    "through",
    "time",
    "turk",
    "turkler",
    "turkiye",
    "turkiyede",
    "uzerinde",
    "uzerinden",
    "want",
    "were",
    "what",
    "when",
    "where",
    "which",
    "while",
    "will",
    "with",
    "would",
    "yani",
    "yapilan",
    "yapti",
    "year",
    "years",
    "yeni",
    "yeniden",
    "yilbasi",
    "yilda",
    "yili",
    "yilin",
    "yillik",
    "your",
    "yuzde",
    "zaman",
];

#[derive(Default)]
struct Candidate {
    label: String,
    items: Vec<usize>,
    sources: HashSet<String>,
}

pub fn compute(news: &[NewsItem], now: DateTime<Utc>, limit: usize) -> Vec<TopicTrend> {
    let since = now - Duration::hours(24);
    let mut candidates: HashMap<String, Candidate> = HashMap::new();

    for (index, item) in news.iter().enumerate() {
        if item.published_at.is_none_or(|date| date < since) {
            continue;
        }
        let mut seen = HashSet::new();
        for (key, label) in terms(&item.title) {
            if !seen.insert(key.clone()) {
                continue;
            }
            let candidate = candidates.entry(key).or_default();
            if candidate.label.is_empty() {
                candidate.label = label;
            }
            candidate.items.push(index);
            candidate.sources.insert(item.source.id.clone());
        }
    }

    let mut ranked: Vec<(String, Candidate)> = candidates
        .into_iter()
        .filter(|(_, c)| c.sources.len() >= 2)
        .collect();
    ranked.sort_by(|(a_key, a), (b_key, b)| {
        (b.sources.len(), b.items.len(), b_key.len())
            .cmp(&(a.sources.len(), a.items.len(), a_key.len()))
            .then_with(|| a_key.cmp(b_key))
    });

    // Aynı haber kümesini anlatan ikinci terimi göstermeye gerek yok.
    let mut used: Vec<HashSet<usize>> = Vec::new();
    let mut trends = Vec::new();
    for (_, candidate) in ranked {
        let set: HashSet<usize> = candidate.items.iter().copied().collect();
        if used
            .iter()
            .any(|u| set.intersection(u).count() * 2 >= set.len())
        {
            continue;
        }
        trends.push(TopicTrend {
            term: candidate.label,
            count: candidate.items.len(),
            source_count: candidate.sources.len(),
            items: candidate
                .items
                .iter()
                .take(MAX_ITEMS)
                .map(|i| news[*i].clone())
                .collect(),
        });
        used.push(set);
        if trends.len() == limit {
            break;
        }
    }
    trends
}

/// Başlıktaki büyük harfle başlayan anlamlı kelimeler; kesme işaretinden sonraki ek atılır.
fn terms(title: &str) -> Vec<(String, String)> {
    // Tek başına "Yapay" anlamsızdır; kalıp tek terim sayılır.
    if text::fold(title).contains("yapay zeka") {
        let rest: Vec<&str> = title
            .split_whitespace()
            .filter(|w| !text::fold(w).starts_with("yapay"))
            .collect();
        let mut found = single_terms(&rest.join(" "));
        found.retain(|(key, _)| !key.starts_with("zeka"));
        found.push(("yapay zeka".into(), "Yapay zekâ".into()));
        return found;
    }
    single_terms(title)
}

fn single_terms(title: &str) -> Vec<(String, String)> {
    title
        .split(|c: char| c.is_whitespace() || matches!(c, '-' | '–' | '/' | ':' | ','))
        .filter_map(|word| {
            let word = word.trim_matches(|c: char| !c.is_alphanumeric());
            let word = word.split(['\'', '’']).next().unwrap_or_default();
            let key = text::fold(word);
            let valid = word.chars().next().is_some_and(char::is_uppercase)
                && key.chars().count() >= MIN_LENGTH
                && key.chars().all(char::is_alphanumeric)
                && !key.chars().all(char::is_numeric)
                && !STOPWORDS.contains(&key.as_str());
            valid.then(|| (key, word.to_owned()))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{Category, SourceRef};

    fn item(source: &str, title: &str, hours_ago: i64, now: DateTime<Utc>) -> NewsItem {
        NewsItem {
            id: title.into(),
            title: title.into(),
            summary: None,
            url: format!("https://{source}/{title}"),
            image_url: None,
            category: Category::Turkey,
            topics: vec![],
            language: "tr",
            published_at: Some(now - Duration::hours(hours_ago)),
            source: SourceRef {
                id: source.into(),
                name: source.into(),
                url: String::new(),
            },
            related: vec![],
        }
    }

    #[test]
    fn groups_yapay_zeka_as_one_term() {
        let found = terms("Yapay Zekâ yarışında Google");
        let keys: Vec<_> = found.into_iter().map(|t| t.0).collect();
        assert_eq!(keys, ["google", "yapay zeka"]);
    }

    #[test]
    fn needs_two_distinct_sources_within_a_day() {
        let now = Utc::now();
        let news = [
            item("a", "Uludağ'da arıza", 1, now),
            item("b", "Teleferik durdu: Uludağ", 2, now),
            item("a", "Galatasaray kazandı", 1, now),
            item("a", "Galatasaray turladı", 1, now),
            item("a", "Ankara soğuk", 1, now),
            item("b", "Ankara ılık", 30, now),
        ];
        let trends = compute(&news, now, 10);
        assert_eq!(trends.len(), 1);
        assert_eq!(trends[0].term, "Uludağ");
        assert_eq!((trends[0].count, trends[0].source_count), (2, 2));
    }
}
