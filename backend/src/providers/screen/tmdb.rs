//! TMDB: Türkiye'de vizyondaki filmler. Ücretsiz ama kişisel erişim anahtarı ister;
//! anahtar yoksa hiç çağrılmaz.

use chrono::NaiveDate;
use futures::future::join_all;
use serde::Deserialize;

use crate::{errors::ProviderError, models::Movie, providers::http::Http};

#[derive(Deserialize)]
struct Raw {
    results: Vec<RawMovie>,
}
#[derive(Deserialize)]
struct RawMovie {
    id: u64,
    title: String,
    poster_path: Option<String>,
    release_date: Option<String>,
    #[serde(default)]
    vote_average: f64,
}

#[derive(Deserialize)]
struct Videos {
    results: Vec<Video>,
}
#[derive(Deserialize)]
struct Video {
    #[serde(rename = "iso_639_1")]
    language: Option<String>,
    key: String,
    site: String,
    #[serde(rename = "type")]
    kind: String,
    #[serde(default)]
    official: bool,
}

pub async fn now_playing(
    http: &Http,
    base: &str,
    token: &str,
) -> Result<Vec<Movie>, ProviderError> {
    let query = [("language", "tr-TR"), ("region", "TR")];
    let url = format!("{base}/3/movie/now_playing");
    let raw: Raw = http.json_with_token(&url, &query, token).await?;
    let movies = raw.results.into_iter().map(|movie| async move {
        let url = format!("{base}/3/movie/{}/videos", movie.id);
        let query = [
            ("language", "tr-TR"),
            ("include_video_language", "tr,en,null"),
        ];
        // Fragman ektir; alınamazsa film bağlantısız gösterilir.
        let videos: Option<Videos> = http.json_with_token(&url, &query, token).await.ok();
        Movie {
            youtube_url: videos.and_then(official_trailer),
            ..convert(movie)
        }
    });
    Ok(join_all(movies).await)
}

/// Yalnızca TMDB'nin "official" işaretlediği YouTube fragmanı; Türkçesi varsa o seçilir.
fn official_trailer(videos: Videos) -> Option<String> {
    videos
        .results
        .into_iter()
        .filter(|v| v.official && v.site == "YouTube" && v.kind == "Trailer")
        .filter(|v| {
            v.key.len() == 11
                && v.key
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
        })
        .min_by_key(|v| v.language.as_deref() != Some("tr"))
        .map(|v| format!("https://www.youtube.com/watch?v={}", v.key))
}

fn convert(raw: RawMovie) -> Movie {
    Movie {
        id: raw.id.to_string(),
        title: raw.title,
        url: format!("https://www.themoviedb.org/movie/{}?language=tr-TR", raw.id),
        image_url: raw
            .poster_path
            .map(|path| format!("https://image.tmdb.org/t/p/w342{path}")),
        release_date: raw
            .release_date
            .and_then(|d| NaiveDate::parse_from_str(&d, "%Y-%m-%d").ok()),
        note: (raw.vote_average > 0.0).then(|| format!("Puan {:.1}", raw.vote_average)),
        youtube_url: None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn links_only_official_youtube_trailers() {
        let pick = |json: &str| official_trailer(serde_json::from_str(json).unwrap());
        let video = |lang: &str, key: &str, site: &str, official: bool| {
            format!(
                r#"{{"iso_639_1":"{lang}","key":"{key}","site":"{site}","type":"Trailer","official":{official}}}"#
            )
        };
        let fan = video("tr", "aaaaaaaaaaa", "YouTube", false);
        let vimeo = video("tr", "bbbbbbbbbbb", "Vimeo", true);
        let english = video("en", "ccccccccccc", "YouTube", true);
        let turkish = video("tr", "ddddddddddd", "YouTube", true);
        assert_eq!(pick(&format!(r#"{{"results":[{fan},{vimeo}]}}"#)), None);
        assert_eq!(
            pick(&format!(r#"{{"results":[{fan},{english},{turkish}]}}"#)).as_deref(),
            Some("https://www.youtube.com/watch?v=ddddddddddd")
        );
    }
}
