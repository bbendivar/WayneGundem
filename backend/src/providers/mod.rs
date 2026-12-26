//! Harici kaynaklar. Her modül bir kaynağın yanıtını ortak modellere çevirir.

pub mod ai;
pub mod calendar;
pub mod economy;
pub mod events;
pub mod feed;
pub mod games;
pub mod http;
pub mod news;
pub mod prices;
pub mod quakes;
pub mod rss;
pub mod screen;
pub mod social;
pub mod sports;
pub mod weather;
pub mod xml;

use crate::models::SourceRef;

/// Bir kaynağın kimliği ve arayüzde gösterilecek bilgisi.
#[derive(Debug, Clone, Copy)]
pub struct Provider {
    pub id: &'static str,
    pub name: &'static str,
    pub url: &'static str,
}

impl Provider {
    pub fn source(&self) -> SourceRef {
        SourceRef {
            id: self.id.into(),
            name: self.name.into(),
            url: self.url.into(),
        }
    }
}

pub const STEAM: Provider = Provider {
    id: "steam",
    name: "Steam",
    url: "https://store.steampowered.com",
};
pub const EPIC: Provider = Provider {
    id: "epic",
    name: "Epic Games Store",
    url: "https://store.epicgames.com/tr/free-games",
};
pub const GAMERPOWER: Provider = Provider {
    id: "gamerpower",
    name: "GamerPower",
    url: "https://www.gamerpower.com",
};
pub const CHEAPSHARK: Provider = Provider {
    id: "cheapshark",
    name: "CheapShark",
    url: "https://www.cheapshark.com",
};
pub const NAGER: Provider = Provider {
    id: "nager",
    name: "Nager.Date",
    url: "https://date.nager.at",
};

pub const GOOGLE_TRENDS: Provider = Provider {
    id: "google_trends",
    name: "Google Trends",
    url: "https://trends.google.com/trending?geo=TR",
};
pub const X: Provider = Provider {
    id: "x",
    name: "X (Twitter)",
    url: "https://x.com",
};
pub const BLUESKY: Provider = Provider {
    id: "bluesky",
    name: "Bluesky",
    url: "https://bsky.app",
};
pub const MASTODON: Provider = Provider {
    id: "mastodon",
    name: "Mastodon",
    url: "https://mastodon.social/explore",
};
pub const ARENA: Provider = Provider {
    id: "arena",
    name: "Arena (LMArena)",
    url: "https://arena.ai/leaderboard",
};
pub const OPENROUTER: Provider = Provider {
    id: "openrouter",
    name: "OpenRouter",
    url: "https://openrouter.ai",
};
pub const HUGGINGFACE: Provider = Provider {
    id: "huggingface",
    name: "Hugging Face",
    url: "https://huggingface.co",
};

pub const TCMB: Provider = Provider {
    id: "tcmb",
    name: "TCMB",
    url: "https://www.tcmb.gov.tr/kurlar/kurlar_tr.html",
};
pub const GOLD_API: Provider = Provider {
    id: "gold_api",
    name: "Gold API",
    url: "https://gold-api.com",
};
pub const THESPORTSDB: Provider = Provider {
    id: "thesportsdb",
    name: "TheSportsDB",
    url: "https://www.thesportsdb.com",
};

pub const FRANKFURTER: Provider = Provider {
    id: "frankfurter",
    name: "Frankfurter",
    url: "https://frankfurter.dev",
};
pub const OPEN_METEO: Provider = Provider {
    id: "open_meteo",
    name: "Open-Meteo",
    url: "https://open-meteo.com",
};
pub const CONFS_TECH: Provider = Provider {
    id: "confs_tech",
    name: "Confs.tech",
    url: "https://confs.tech",
};
pub const IZMIR: Provider = Provider {
    id: "izmir",
    name: "İzmir Büyükşehir Belediyesi",
    url: "https://kultursanat.izmir.bel.tr",
};

pub const JOLPICA: Provider = Provider {
    id: "jolpica",
    name: "Jolpica F1",
    url: "https://github.com/jolpica/jolpica-f1",
};
pub const AFAD: Provider = Provider {
    id: "afad",
    name: "AFAD",
    url: "https://deprem.afad.gov.tr/last-earthquakes.html",
};
pub const TVMAZE: Provider = Provider {
    id: "tvmaze",
    name: "TVmaze",
    url: "https://www.tvmaze.com",
};
pub const ITUNES: Provider = Provider {
    id: "itunes",
    name: "Apple TV mağazası",
    url: "https://tv.apple.com/tr",
};
pub const TMDB: Provider = Provider {
    id: "tmdb",
    name: "TMDB",
    url: "https://www.themoviedb.org",
};
pub const WIKIDATA: Provider = Provider {
    id: "wikidata",
    name: "Wikidata",
    url: "https://www.wikidata.org",
};

/// Harici adresler; testler yerel sunucuya yönlendirebilsin diye tek yerde.
#[derive(Debug, Clone)]
pub struct Endpoints {
    pub steam: String,
    pub epic: String,
    pub gamerpower: String,
    pub cheapshark: String,
    pub nager: String,
    pub google_trends: String,
    pub x: String,
    pub bluesky: String,
    pub mastodon: String,
    pub arena: String,
    pub openrouter: String,
    pub huggingface: String,
    pub tcmb: String,
    pub gold_api: String,
    pub thesportsdb: String,
    pub frankfurter: String,
    pub open_meteo: String,
    pub geocoding: String,
    pub confs_tech: String,
    pub izmir: String,
    pub jolpica: String,
    pub afad: String,
    pub tvmaze: String,
    pub itunes: String,
    pub tmdb: String,
    pub wikidata: String,
}

impl Default for Endpoints {
    fn default() -> Self {
        Self {
            steam: "https://store.steampowered.com".into(),
            epic: "https://store-site-backend-static.ak.epicgames.com".into(),
            gamerpower: "https://www.gamerpower.com".into(),
            cheapshark: "https://www.cheapshark.com".into(),
            nager: "https://date.nager.at".into(),
            google_trends: "https://trends.google.com".into(),
            x: "https://api.x.com".into(),
            bluesky: "https://public.api.bsky.app".into(),
            mastodon: "https://mastodon.social".into(),
            arena: "https://datasets-server.huggingface.co".into(),
            openrouter: "https://openrouter.ai".into(),
            huggingface: "https://huggingface.co".into(),
            tcmb: "https://www.tcmb.gov.tr".into(),
            gold_api: "https://api.gold-api.com".into(),
            thesportsdb: "https://www.thesportsdb.com".into(),
            frankfurter: "https://api.frankfurter.dev".into(),
            open_meteo: "https://api.open-meteo.com".into(),
            geocoding: "https://geocoding-api.open-meteo.com".into(),
            confs_tech: "https://raw.githubusercontent.com/tech-conferences/conference-data/main"
                .into(),
            izmir: "https://openapi.izmir.bel.tr".into(),
            jolpica: "https://api.jolpi.ca".into(),
            afad: "https://deprem.afad.gov.tr".into(),
            tvmaze: "https://api.tvmaze.com".into(),
            itunes: "https://itunes.apple.com".into(),
            tmdb: "https://api.themoviedb.org".into(),
            wikidata: "https://query.wikidata.org".into(),
        }
    }
}

/// Yalnızca http/https adreslerini kabul eder, ASCII olmayan karakterleri kodlar.
pub fn safe_url(raw: &str) -> Option<String> {
    let url = reqwest::Url::parse(raw.trim()).ok()?;
    matches!(url.scheme(), "http" | "https").then(|| url.to_string())
}

#[cfg(test)]
mod tests {
    use super::safe_url;

    #[test]
    fn rejects_non_http_urls() {
        assert_eq!(safe_url("javascript:alert(1)"), None);
        assert_eq!(safe_url("/goreli"), None);
        assert_eq!(
            safe_url("https://a.tr/kıbrıs").as_deref(),
            Some("https://a.tr/k%C4%B1br%C4%B1s")
        );
    }
}
