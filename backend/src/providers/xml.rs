//! Küçük ve sabit yapılı XML yanıtlarından alan okumak için yardımcılar.

use crate::services::text;

pub fn blocks<'a>(xml: &'a str, tag: &str) -> Vec<&'a str> {
    let (open, close) = (format!("<{tag}>"), format!("</{tag}>"));
    xml.split(open.as_str())
        .skip(1)
        .filter_map(|rest| rest.split_once(close.as_str()).map(|(inner, _)| inner))
        .collect()
}

pub fn field(xml: &str, tag: &str) -> Option<String> {
    let raw = *blocks(xml, tag).first()?;
    let raw = raw
        .trim()
        .strip_prefix("<![CDATA[")
        .and_then(|r| r.strip_suffix("]]>"))
        .unwrap_or(raw);
    Some(text::plain(raw)).filter(|v| !v.is_empty())
}
