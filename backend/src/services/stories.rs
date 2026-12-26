//! Aynı olayı anlatan haberleri başlık benzerliğiyle birleştirir.

use std::collections::{HashMap, HashSet};

use chrono::{DateTime, Duration, Utc};

use super::text;
use crate::models::{NewsItem, RelatedArticle};

/// Türkçe ekler kelimenin sonuna gelir; baştaki harfler kök yerine geçer.
const STEM: usize = 5;
const MIN_SHARED: usize = 3;
/// Ortak köklerin kısa başlığa oranı.
const MIN_OVERLAP: f64 = 0.6;
const WINDOW_HOURS: i64 = 24;

/// Çok geçen, olayı ayırt etmeyen kelimeler.
const STOPWORDS: &[&str] = &[
    "aciklama",
    "aciklandi",
    "aciklamasi",
    "ama",
    "and",
    "are",
    "bakan",
    "bakani",
    "belli",
    "bir",
    "biri",
    "bu",
    "but",
    "cok",
    "daha",
    "for",
    "from",
    "gibi",
    "gore",
    "has",
    "her",
    "icin",
    "ile",
    "its",
    "kadar",
    "new",
    "not",
    "oldu",
    "olan",
    "ona",
    "onun",
    "son",
    "sonra",
    "that",
    "the",
    "this",
    "var",
    "ve",
    "veya",
    "was",
    "will",
    "with",
    "yapay",
    "yeni",
    "you",
    "your",
    "zeka",
];

fn stems(title: &str) -> HashSet<String> {
    let folded = text::fold(title);
    folded
        .split(|c: char| !c.is_alphanumeric() && c != '\'')
        .filter_map(|word| {
            let word = word.trim_start_matches('\'').split('\'').next()?;
            // Rakamlar kısa olsa da ayırt edicidir: "4,2 büyüklüğünde deprem".
            let is_number = word.starts_with(|c: char| c.is_ascii_digit());
            let valid = (word.chars().count() >= 3 || is_number && !word.is_empty())
                && !STOPWORDS.contains(&word);
            valid.then(|| word.chars().take(STEM).collect())
        })
        .collect()
}

struct Story {
    lead: NewsItem,
    stems: HashSet<String>,
}

/// "1 tanker" ile "2 tanker" aynı haber değildir.
fn numbers_conflict(a: &HashSet<String>, b: &HashSet<String>) -> bool {
    let numbers = |stems: &HashSet<String>| -> HashSet<String> {
        let is_number = |s: &&String| s.starts_with(|c: char| c.is_ascii_digit());
        stems.iter().filter(is_number).cloned().collect()
    };
    let (a, b) = (numbers(a), numbers(b));
    !a.is_empty() && !b.is_empty() && a.is_disjoint(&b)
}

/// Sıra korunur: her hikâyeyi en yeni haberi temsil eder. Bir yayıncı hikâyede bir kez yer alır.
pub fn group(news: Vec<NewsItem>) -> Vec<NewsItem> {
    let mut stories: Vec<Story> = Vec::new();
    let mut index: HashMap<String, Vec<usize>> = HashMap::new();

    for item in news {
        let stems = stems(&item.title);
        let mut shared: HashMap<usize, usize> = HashMap::new();
        for story in stems.iter().filter_map(|stem| index.get(stem)).flatten() {
            *shared.entry(*story).or_default() += 1;
        }
        let best = shared
            .into_iter()
            .filter(|(story, count)| {
                let story = &stories[*story];
                *count >= MIN_SHARED
                    && *count as f64 >= stems.len().min(story.stems.len()) as f64 * MIN_OVERLAP
                    && !numbers_conflict(&story.stems, &stems)
                    && can_join(&story.lead, &item)
            })
            .max_by_key(|(story, count)| (*count, std::cmp::Reverse(*story)));
        if let Some((story, _)) = best {
            stories[story].lead.related.push(RelatedArticle {
                title: item.title,
                url: item.url,
                source: item.source,
            });
            continue;
        }
        for stem in &stems {
            index.entry(stem.clone()).or_default().push(stories.len());
        }
        stories.push(Story { stems, lead: item });
    }
    stories.into_iter().map(|story| story.lead).collect()
}

fn can_join(lead: &NewsItem, item: &NewsItem) -> bool {
    let (Some(a), Some(b)) = (lead.published_at, item.published_at) else {
        return false;
    };
    lead.language == item.language
        && (a - b).abs() <= Duration::hours(WINDOW_HOURS)
        && lead.source.id != item.source.id
        && lead.related.iter().all(|r| r.source.id != item.source.id)
}

/// Son 24 saatte en çok yayıncının yazdığı olaylar.
pub fn top(stories: &[NewsItem], now: DateTime<Utc>, limit: usize) -> Vec<NewsItem> {
    let since = now - Duration::hours(24);
    let mut top: Vec<&NewsItem> = stories
        .iter()
        .filter(|i| !i.related.is_empty() && i.language == "tr")
        .filter(|i| i.published_at.is_some_and(|date| date >= since))
        .collect();
    // Kararlı sıralama: eşitlikte yeni olan önde kalır.
    top.sort_by_key(|i| std::cmp::Reverse(i.related.len()));
    top.into_iter().take(limit).cloned().collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{Category, SourceRef};

    fn item(source: &str, title: &str, hours_ago: i64) -> NewsItem {
        NewsItem {
            id: format!("{source}{title}"),
            title: title.into(),
            summary: None,
            url: format!("https://{source}/{title}"),
            image_url: None,
            category: Category::Turkey,
            topics: vec![],
            language: "tr",
            published_at: Some(Utc::now() - Duration::hours(hours_ago)),
            source: SourceRef {
                id: source.into(),
                name: source.into(),
                url: String::new(),
            },
            related: vec![],
        }
    }

    #[test]
    fn joins_the_same_story_from_different_publishers() {
        let grouped = group(vec![
            item("aa", "Datça açıklarında 4,2 büyüklüğünde deprem", 0),
            item(
                "trt",
                "Datça açıklarında deprem: 4,2 büyüklüğünde sarsıntı",
                1,
            ),
            item("ntv", "Ankara'da kar yağışı başladı", 1),
            item("aa", "Datça açıklarında 4,2 büyüklüğünde deprem oldu", 2),
            item("dw", "Datça açıklarında 4,2 büyüklüğünde deprem", 30),
        ]);
        assert_eq!(grouped.len(), 4);
        assert_eq!(grouped[0].related.len(), 1);
        assert_eq!(grouped[0].related[0].source.id, "trt");
        assert_eq!(top(&grouped, Utc::now(), 5).len(), 1);
    }

    #[test]
    fn keeps_similar_but_different_events_apart() {
        let grouped = group(vec![
            item("aa", "İzmir'de 3,1 büyüklüğünde deprem", 0),
            item("trt", "Van'da 4,6 büyüklüğünde deprem", 1),
            item("ntv", "Galatasaray Fenerbahçe derbisi bugün", 1),
            item("dw", "Galatasaray yeni transferini açıkladı", 1),
            item(
                "aa",
                "Hürmüz Boğazı'nda mayına çarpan 1 tankerde patlama",
                1,
            ),
            item(
                "trt",
                "Hürmüz Boğazı'nda mayına çarpan 2 tankerde patlama",
                2,
            ),
            item("aa", "Yapay zeka modeli QR koduna sığdırıldı", 2),
            item("trt", "BİLGE'den yeni yapay zeka modelleri doğacak", 2),
        ]);
        assert_eq!(grouped.len(), 8);
    }
}
