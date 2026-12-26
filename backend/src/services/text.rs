//! Metin temizleme, Türkçe duyarlı arama ve konu etiketleme.

use std::hash::{DefaultHasher, Hash, Hasher};

use crate::models::Topic;

/// HTML etiketlerini atar, karakter kodlarını çözer, boşlukları sadeleştirir.
pub fn plain(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut rest = html;
    while let Some(start) = rest.find('<') {
        out.push_str(&rest[..start]);
        let after = &rest[start + 1..];
        // "2 < 3" gibi düz metin etiket sayılmaz.
        let is_tag = after.starts_with(|c: char| c.is_ascii_alphabetic() || c == '/' || c == '!');
        match after.find('>') {
            Some(end) if is_tag => {
                out.push(' ');
                rest = &after[end + 1..];
            }
            _ if is_tag => {
                rest = "";
            }
            _ => {
                out.push('<');
                rest = after;
            }
        }
    }
    out.push_str(rest);
    html_escape::decode_html_entities(&out)
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

pub fn first_image(html: &str) -> Option<String> {
    let tag = &html[html.find("<img")?..];
    let tag = &tag[..tag.find('>')?];
    let src = &tag[tag.find("src=")? + 4..];
    let quote = src.chars().next().filter(|c| matches!(c, '"' | '\''))?;
    let value = src[1..].split(quote).next()?;
    Some(html_escape::decode_html_entities(value).into_owned())
}

pub fn truncate(text: &str, max: usize) -> String {
    if text.chars().count() <= max {
        return text.to_owned();
    }
    let cut: String = text.chars().take(max).collect();
    let cut = cut.rsplit_once(' ').map_or(cut.as_str(), |(head, _)| head);
    format!("{}…", cut.trim_end_matches([',', '.', ';', ':']))
}

/// Küçük harfe çevirir ve Türkçe karakterleri sadeleştirir: "IŞIK", "ışık" ve "isik" eşleşir.
pub fn fold(text: &str) -> String {
    text.chars()
        .flat_map(char::to_lowercase)
        .filter_map(|c| match c {
            '\u{307}' => None,
            'ı' | 'î' => Some('i'),
            'ş' => Some('s'),
            'ç' => Some('c'),
            'ğ' => Some('g'),
            'ö' => Some('o'),
            'ü' | 'û' => Some('u'),
            'â' => Some('a'),
            '’' => Some('\''),
            other => Some(other),
        })
        .collect()
}

/// Sorgudaki bütün kelimeler metinde bir kelimenin başında geçmelidir.
pub fn matches(haystack: &str, query: &str) -> bool {
    let haystack = fold(haystack);
    let words: Vec<&str> = words(&haystack).collect();
    let query = fold(query);
    let mut terms = self::words(&query).peekable();
    terms.peek().is_some() && terms.all(|t| words.iter().any(|w| w.starts_with(t)))
}

pub fn words(text: &str) -> impl Iterator<Item = &str> {
    text.split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
}

pub fn stable_hash(text: &str) -> String {
    // Kimlikler yalnızca süreç içinde benzersiz olmak zorundadır.
    let mut hasher = DefaultHasher::new();
    text.hash(&mut hasher);
    format!("{:016x}", hasher.finish())
}

const TOPIC_KEYWORDS: &[(Topic, &[&str])] = &[
    (
        Topic::Ai,
        &[
            "yapay zeka",
            "ai",
            "openai",
            "chatgpt",
            "gpt",
            "claude",
            "anthropic",
            "gemini",
            "copilot",
            "llm",
            "llms",
            "deepseek",
            "makine ogrenmesi",
            "machine learning",
        ],
    ),
    (
        Topic::Software,
        &[
            "yazilim",
            "software",
            "windows",
            "linux",
            "android",
            "ios",
            "macos",
            "uygulama",
            "uygulamasi",
            "app",
            "apps",
            "guncelleme",
            "guncellemesi",
            "tarayici",
            "browser",
            "chrome",
            "firefox",
            "github",
            "open source",
            "acik kaynak",
        ],
    ),
    (
        Topic::Hardware,
        &[
            "donanim",
            "hardware",
            "islemci",
            "islemcisi",
            "cpu",
            "gpu",
            "ekran karti",
            "nvidia",
            "amd",
            "intel",
            "snapdragon",
            "cip",
            "chip",
            "chips",
            "ssd",
            "ram",
            "laptop",
            "tablet",
            "telefon",
            "telefonu",
            "phone",
            "kulaklik",
            "monitor",
            "geforce",
            "ryzen",
            "radeon",
        ],
    ),
    (
        Topic::Security,
        &[
            "siber",
            "guvenlik acigi",
            "hacker",
            "hackers",
            "malware",
            "ransomware",
            "phishing",
            "veri sizintisi",
            "data breach",
            "vulnerability",
            "zero day",
            "fidye yazilimi",
            "oltalama",
            "botnet",
        ],
    ),
];

pub fn topics(title: &str, base: Option<Topic>) -> Vec<Topic> {
    let folded = fold(title);
    let padded = format!(" {} ", words(&folded).collect::<Vec<_>>().join(" "));
    TOPIC_KEYWORDS
        .iter()
        .filter(|(topic, keywords)| {
            Some(*topic) == base || keywords.iter().any(|k| padded.contains(&format!(" {k} ")))
        })
        .map(|(topic, _)| *topic)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_markup_and_entities() {
        assert_eq!(plain("<p>A &amp; B</p>\n<b>c</b>"), "A & B c");
        assert_eq!(plain("2 < 3"), "2 < 3");
        assert_eq!(plain("metin <img src=\"x"), "metin");
    }

    #[test]
    fn matches_turkish_case_and_prefixes() {
        assert!(matches("IŞIK Festivali İstanbul'da", "isik istanbul"));
        assert!(matches("Diyarbakır", "DİYARBAKIR"));
        assert!(!matches("Portakal", "portal"));
        assert!(!matches("herhangi", " ? "));
    }

    #[test]
    fn topics_use_whole_words() {
        assert_eq!(topics("Yapay zekâ modeli", None), [Topic::Ai]);
        assert!(topics("Paint said nothing", None).is_empty());
        assert_eq!(topics("Haber", Some(Topic::Security)), [Topic::Security]);
    }

    #[test]
    fn finds_image_and_truncates_on_words() {
        assert_eq!(
            first_image(r#"<img class="a" src="https://a/b?x=1&amp;y=2"/>"#).unwrap(),
            "https://a/b?x=1&y=2"
        );
        assert_eq!(truncate("bir iki üç", 8), "bir iki…");
    }
}
