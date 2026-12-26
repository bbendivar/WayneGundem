//! Haber akışlarının listesi. Kaynak notları: docs/API_SOURCES.md

use super::Provider;
use crate::models::{Category, Topic};

#[derive(Debug, Clone)]
pub struct Feed {
    pub id: String,
    pub publisher: Provider,
    pub label: &'static str,
    pub url: String,
    pub category: Category,
    pub topic: Option<Topic>,
    pub language: &'static str,
}

macro_rules! publishers {
    ($($konst:ident = $id:literal, $name:literal, $url:literal;)*) => {
        $(const $konst: Provider = Provider { id: $id, name: $name, url: $url };)*
    };
}

publishers! {
    AA = "aa", "Anadolu Ajansı", "https://www.aa.com.tr";
    TRT = "trt", "TRT Haber", "https://www.trthaber.com";
    NTV = "ntv", "NTV", "https://www.ntv.com.tr";
    BBC = "bbc", "BBC Türkçe", "https://www.bbc.com/turkce";
    DW = "dw", "DW Türkçe", "https://www.dw.com/tr";
    WEBRAZZI = "webrazzi", "Webrazzi", "https://webrazzi.com";
    DONANIMHABER = "donanimhaber", "DonanımHaber", "https://www.donanimhaber.com";
    WEBTEKNO = "webtekno", "Webtekno", "https://www.webtekno.com";
    VERGE = "verge", "The Verge", "https://www.theverge.com";
    ARS = "ars", "Ars Technica", "https://arstechnica.com";
    THN = "thehackernews", "The Hacker News", "https://thehackernews.com";
    BLEEPING = "bleepingcomputer", "BleepingComputer", "https://www.bleepingcomputer.com";
    ATARITA = "atarita", "Atarita", "https://www.atarita.com";
    MERLIN = "merlininkazani", "Merlin'in Kazanı", "https://www.merlininkazani.com";
    SHIFTDELETE = "shiftdelete", "ShiftDelete.Net", "https://shiftdelete.net";
    PCGAMER = "pcgamer", "PC Gamer", "https://www.pcgamer.com";
    RPS = "rps", "Rock Paper Shotgun", "https://www.rockpapershotgun.com";
    EUROGAMER = "eurogamer", "Eurogamer", "https://www.eurogamer.net";
}

pub fn feeds() -> Vec<Feed> {
    use Category::*;
    let feed = |id: &str, publisher, label, url: &str, category, topic, language| Feed {
        id: id.into(),
        publisher,
        label,
        url: url.into(),
        category,
        topic,
        language,
    };
    let tr =
        |id, publisher, label, url, category| feed(id, publisher, label, url, category, None, "tr");
    let en =
        |id, publisher, label, url, category| feed(id, publisher, label, url, category, None, "en");
    let security = |id, publisher, label, url| {
        feed(
            id,
            publisher,
            label,
            url,
            Technology,
            Some(Topic::Security),
            "en",
        )
    };

    vec![
        tr(
            "aa-turkey",
            AA,
            "Güncel",
            "https://www.aa.com.tr/tr/rss/default?cat=guncel",
            Turkey,
        ),
        tr(
            "aa-world",
            AA,
            "Dünya",
            "https://www.aa.com.tr/tr/rss/default?cat=dunya",
            World,
        ),
        tr(
            "aa-economy",
            AA,
            "Ekonomi",
            "https://www.aa.com.tr/tr/rss/default?cat=ekonomi",
            Economy,
        ),
        tr(
            "aa-sports",
            AA,
            "Spor",
            "https://www.aa.com.tr/tr/rss/default?cat=spor",
            Sports,
        ),
        tr(
            "aa-culture",
            AA,
            "Kültür",
            "https://www.aa.com.tr/tr/rss/default?cat=kultur",
            Culture,
        ),
        tr(
            "aa-science",
            AA,
            "Bilim Teknoloji",
            "https://www.aa.com.tr/tr/rss/default?cat=bilim-teknoloji",
            Science,
        ),
        tr(
            "trt-turkey",
            TRT,
            "Gündem",
            "https://www.trthaber.com/gundem_articles.rss",
            Turkey,
        ),
        tr(
            "trt-world",
            TRT,
            "Dünya",
            "https://www.trthaber.com/dunya_articles.rss",
            World,
        ),
        tr(
            "trt-economy",
            TRT,
            "Ekonomi",
            "https://www.trthaber.com/ekonomi_articles.rss",
            Economy,
        ),
        tr(
            "trt-sports",
            TRT,
            "Spor",
            "https://www.trthaber.com/spor_articles.rss",
            Sports,
        ),
        tr(
            "trt-culture",
            TRT,
            "Kültür Sanat",
            "https://www.trthaber.com/kultur_sanat_articles.rss",
            Culture,
        ),
        tr(
            "trt-science",
            TRT,
            "Bilim Teknoloji",
            "https://www.trthaber.com/bilim_teknoloji_articles.rss",
            Science,
        ),
        tr(
            "trt-health",
            TRT,
            "Sağlık",
            "https://www.trthaber.com/saglik_articles.rss",
            Health,
        ),
        tr(
            "ntv-turkey",
            NTV,
            "Türkiye",
            "https://www.ntv.com.tr/turkiye.rss",
            Turkey,
        ),
        tr(
            "ntv-health",
            NTV,
            "Sağlık",
            "https://www.ntv.com.tr/saglik.rss",
            Health,
        ),
        // BBC ve DW tek karma akış verir, bölüm bilgisi yoktur; ikisi de Dünya altında gösterilir.
        tr(
            "bbc",
            BBC,
            "Türkçe",
            "https://feeds.bbci.co.uk/turkce/rss.xml",
            World,
        ),
        tr(
            "dw",
            DW,
            "Türkçe",
            "https://rss.dw.com/rdf/rss-tur-all",
            World,
        ),
        tr(
            "webrazzi",
            WEBRAZZI,
            "Tümü",
            "https://webrazzi.com/feed/",
            Technology,
        ),
        tr(
            "donanimhaber",
            DONANIMHABER,
            "Tümü",
            "https://www.donanimhaber.com/rss/tum/",
            Technology,
        ),
        tr(
            "webtekno",
            WEBTEKNO,
            "Tümü",
            "https://www.webtekno.com/rss.xml",
            Technology,
        ),
        en(
            "verge",
            VERGE,
            "Tümü",
            "https://www.theverge.com/rss/index.xml",
            Technology,
        ),
        en(
            "ars",
            ARS,
            "Tümü",
            "https://feeds.arstechnica.com/arstechnica/index",
            Technology,
        ),
        security(
            "thehackernews",
            THN,
            "Tümü",
            "https://feeds.feedburner.com/TheHackersNews",
        ),
        security(
            "bleepingcomputer",
            BLEEPING,
            "Tümü",
            "https://www.bleepingcomputer.com/feed/",
        ),
        tr(
            "atarita",
            ATARITA,
            "Tümü",
            "https://www.atarita.com/feed/",
            Gaming,
        ),
        tr(
            "merlininkazani",
            MERLIN,
            "Tümü",
            "https://www.merlininkazani.com/feed",
            Gaming,
        ),
        tr(
            "shiftdelete-gaming",
            SHIFTDELETE,
            "Oyun",
            "https://shiftdelete.net/rss?kategori=oyun",
            Gaming,
        ),
        en(
            "pcgamer",
            PCGAMER,
            "Tümü",
            "https://www.pcgamer.com/rss/",
            Gaming,
        ),
        en(
            "rps",
            RPS,
            "Tümü",
            "https://www.rockpapershotgun.com/feed",
            Gaming,
        ),
        en(
            "eurogamer",
            EUROGAMER,
            "Tümü",
            "https://www.eurogamer.net/feed",
            Gaming,
        ),
    ]
}
