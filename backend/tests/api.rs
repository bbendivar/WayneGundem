//! Uç noktaları yerel bir sahte kaynak sunucusuna karşı sınar; internete çıkmaz.

use std::sync::{
    Arc,
    atomic::{AtomicUsize, Ordering},
};

use axum::{
    Router,
    body::Body,
    extract::Path,
    http::{Request, StatusCode, header},
    response::IntoResponse,
    routing::get,
};
use gundem_backend::{
    app,
    config::Config,
    providers::{Endpoints, news::feeds},
    services::App,
};
use serde_json::Value;
use tower::ServiceExt;

const AA: &[u8] = include_bytes!("fixtures/aa.xml");
const DW: &[u8] = include_bytes!("fixtures/dw.xml");

async fn serve(router: Router) -> String {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = listener.local_addr().unwrap();
    tokio::spawn(async move { axum::serve(listener, router).await.unwrap() });
    format!("http://{address}")
}

/// `aa` ve `dw` çalışır, diğer bütün yollar 500 döner.
fn partial_upstream() -> Router {
    Router::new().route(
        "/{*path}",
        get(|Path(path): Path<String>| async move {
            match path.as_str() {
                "aa" => AA.into_response(),
                "dw" => DW.into_response(),
                "site" => {
                    r#"<html><link type="application/rss+xml" href="/dw"></html>"#.into_response()
                }
                "akissiz" => "<html></html>".into_response(),
                "api/v3/PublicHolidays/2027/TR" => {
                    include_bytes!("fixtures/nager.json").into_response()
                }
                "trending/rss" => include_bytes!("fixtures/google_trends.xml").into_response(),
                "filter" => include_bytes!("fixtures/arena.json").into_response(),
                "kurlar/today.xml" => include_bytes!("fixtures/tcmb.xml").into_response(),
                "price/XAU" => {
                    r#"{"price":3110.34768,"updatedAt":"2026-12-26T12:00:00Z"}"#.into_response()
                }
                "v2/rates" => {
                    r#"[{"date":"2026-12-25","rate":311034.768},{"date":"2026-12-24","rate":155517.384}]"#
                        .into_response()
                }
                "v1/forecast" => r#"{"current":{"temperature_2m":7.7,"apparent_temperature":3.9,"relative_humidity_2m":85,"wind_speed_10m":17.9,"weather_code":61,"is_day":0},"daily":{"time":["2026-12-26"],"weather_code":[61],"temperature_2m_min":[6.8],"temperature_2m_max":[8.6],"precipitation_probability_max":[null]}}"#
                    .into_response(),
                "api/1.0/games" => {
                    let game = include_str!("fixtures/cheapshark_game.json");
                    format!("{{\"612\":{game}}}").into_response()
                }
                "ergast/f1/current/last/results.json" => {
                    include_bytes!("fixtures/f1_results.json").into_response()
                }
                "ergast/f1/current/driverstandings.json" => {
                    include_bytes!("fixtures/f1_drivers.json").into_response()
                }
                "ergast/f1/current/constructorstandings.json" => {
                    include_bytes!("fixtures/f1_teams.json").into_response()
                }
                path if path.starts_with("ergast/f1/") => {
                    include_bytes!("fixtures/f1_races.json").into_response()
                }
                "apiv2/event/filter" => include_bytes!("fixtures/afad.json").into_response(),
                "schedule" => include_bytes!("fixtures/tvmaze.json").into_response(),
                "sparql" => {
                    r#"{"results":{"bindings":[{"imdb":{"value":"tt34063491"},"channel":{"value":"UCBmIU28lqzGn_7ehXaJuzhA"}}]}}"#
                        .into_response()
                }
                path if path.ends_with("/java.json") => {
                    r#"[{"name":"Gelecek","url":"https://a.example","startDate":"2090-04-17","online":true},{"name":"Geçmiş","url":"https://a.example","startDate":"2020-04-17","online":true}]"#
                        .into_response()
                }
                path if path.starts_with("conferences/") => StatusCode::NOT_FOUND.into_response(),
                path if path.starts_with("api/v1/json/123/") => {
                    include_bytes!("fixtures/sportsdb_round.json").into_response()
                }
                _ => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
            }
        }),
    )
}

fn api(base: &str, feed_ids: &[(&str, &str)]) -> Router {
    let endpoints = Endpoints {
        steam: base.into(),
        epic: base.into(),
        gamerpower: base.into(),
        cheapshark: base.into(),
        nager: base.into(),
        google_trends: base.into(),
        x: base.into(),
        bluesky: base.into(),
        mastodon: base.into(),
        arena: base.into(),
        openrouter: base.into(),
        huggingface: base.into(),
        tcmb: base.into(),
        gold_api: base.into(),
        thesportsdb: base.into(),
        frankfurter: base.into(),
        open_meteo: base.into(),
        geocoding: base.into(),
        confs_tech: base.into(),
        izmir: base.into(),
        jolpica: base.into(),
        afad: base.into(),
        tvmaze: base.into(),
        itunes: base.into(),
        tmdb: base.into(),
        wikidata: base.into(),
    };
    let config = Config {
        sports_interval: std::time::Duration::ZERO,
        allow_private_feeds: true,
        ..Config::default()
    };
    api_with(config, endpoints, base, feed_ids)
}

fn api_with(config: Config, endpoints: Endpoints, base: &str, feed_ids: &[(&str, &str)]) -> Router {
    let feeds = feeds()
        .into_iter()
        .filter_map(|mut feed| {
            let (_, path) = feed_ids.iter().find(|(id, _)| *id == feed.id)?;
            feed.url = format!("{base}/{path}");
            Some(feed)
        })
        .collect();
    let state = Arc::new(App::new(&config, endpoints, feeds).unwrap());
    app::router(&config, state).unwrap()
}

async fn call(router: &Router, path: &str) -> (StatusCode, Value) {
    let request = Request::get(format!("/api/v1{path}"))
        .body(Body::empty())
        .unwrap();
    let response = router.clone().oneshot(request).await.unwrap();
    let status = response.status();
    let bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    (status, serde_json::from_slice(&bytes).unwrap())
}

fn source<'a>(body: &'a Value, id: &str) -> &'a Value {
    let sources = body["meta"]["sources"].as_array().unwrap();
    sources.iter().find(|s| s["id"] == id).unwrap()
}

#[tokio::test]
async fn one_failing_source_does_not_affect_others() {
    let base = serve(partial_upstream()).await;
    let api = api(
        &base,
        &[("aa-turkey", "aa"), ("dw", "dw"), ("bbc", "bozuk")],
    );

    let (status, body) = call(&api, "/news?limit=100").await;
    assert_eq!(status, StatusCode::OK);
    assert!(body["data"]["total"].as_u64().unwrap() > 30);
    assert_eq!(source(&body, "aa")["status"], "ok");
    assert_eq!(source(&body, "bbc")["status"], "error");
    assert!(
        source(&body, "bbc")["message"]
            .as_str()
            .unwrap()
            .contains("500")
    );

    // Oyun kaynakları tamamen kapalıyken dashboard haber ve takvimi göstermeyi sürdürür.
    let (status, body) = call(&api, "/dashboard").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["data"]["latest"].as_array().unwrap().len(), 12);
    let sections = body["data"]["sections"].as_array().unwrap();
    assert_eq!(sections[1]["category"], "world");
    let world = sections[1]["items"].as_array().unwrap();
    assert!(!world.is_empty() && world.len() <= 12);
    assert!(
        !body["data"]["upcoming_events"]
            .as_array()
            .unwrap()
            .is_empty()
    );
    assert_eq!(body["data"]["deals"].as_array().unwrap().len(), 0);
    assert_eq!(source(&body, "steam")["status"], "error");

    let (_, body) = call(&api, "/providers/status").await;
    let providers = body["data"]["providers"].as_array().unwrap();
    let by_id = |id: &str| providers.iter().find(|p| p["id"] == id).unwrap();
    assert_eq!(by_id("dw")["status"], "ok");
    assert_eq!(by_id("bbc")["status"], "error");
}

#[tokio::test]
async fn excluded_publishers_are_not_read() {
    let base = serve(partial_upstream()).await;
    let api = api(
        &base,
        &[
            ("aa-turkey", "aa"),
            ("aa-world", "aa"),
            ("dw", "dw"),
            ("bbc", "bozuk"),
        ],
    );

    let (_, body) = call(&api, "/news/sources").await;
    let publishers = body["data"]["publishers"].as_array().unwrap();
    assert_eq!(publishers.len(), 3);
    assert_eq!(publishers[0]["source"]["id"], "aa");
    assert_eq!(
        publishers[0]["categories"],
        serde_json::json!(["turkey", "world", "health"])
    );

    for path in ["/news", "/dashboard", "/search?q=bir"] {
        let separator = if path.contains('?') { '&' } else { '?' };
        let (status, body) = call(&api, &format!("{path}{separator}exclude=aa,bbc")).await;
        assert_eq!(status, StatusCode::OK, "{path}");
        let sources = body["meta"]["sources"].as_array().unwrap();
        assert!(sources.iter().any(|s| s["id"] == "dw"), "{path}");
        assert!(
            !sources.iter().any(|s| s["id"] == "aa" || s["id"] == "bbc"),
            "{path}"
        );
    }
}

#[tokio::test]
async fn publisher_can_be_excluded_from_one_category() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[("aa-turkey", "aa"), ("dw", "dw")]);
    let publishers_in = |body: &Value, category: &str| -> Vec<String> {
        let items = body["data"]["items"].as_array().unwrap();
        let mut ids: Vec<String> = items
            .iter()
            .filter(|i| i["category"] == category)
            .map(|i| i["source"]["id"].as_str().unwrap().to_owned())
            .collect();
        ids.sort();
        ids.dedup();
        ids
    };
    let (_, body) = call(&api, "/news?limit=100").await;
    assert_eq!(publishers_in(&body, "world"), ["aa", "dw"]);
    let (_, body) = call(&api, "/news?limit=100&exclude=world:aa").await;
    assert_eq!(publishers_in(&body, "world"), ["dw"]);
    assert_eq!(publishers_in(&body, "turkey"), ["aa"]);
    // Kategori bütünüyle kapatılınca öbürleri etkilenmez.
    let (_, body) = call(&api, "/news?limit=100&exclude=world:*").await;
    assert!(publishers_in(&body, "world").is_empty());
    assert_eq!(publishers_in(&body, "turkey"), ["aa"]);
    let (_, body) = call(&api, "/news?limit=100&exclude=world:dw").await;
    let sources = body["meta"]["sources"].as_array().unwrap();
    assert!(!sources.iter().any(|s| s["id"] == "dw"));
}

#[tokio::test]
async fn followed_and_muted_words_filter_news() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[("aa-turkey", "aa"), ("dw", "dw")]);
    let total = |body: &Value| body["data"]["total"].as_u64().unwrap();
    let (_, all) = call(&api, "/news").await;
    let (_, one) = call(&api, "/news?q=bir").await;
    let (_, followed) = call(&api, "/news?any=bir,yokboylebirkelime").await;
    assert!(total(&one) > 0);
    assert_eq!(total(&followed), total(&one));
    let (_, muted) = call(&api, "/news?mute=bir").await;
    assert_eq!(total(&muted), total(&all) - total(&one));
    let (_, both) = call(&api, "/news?any=bir&mute=bir").await;
    assert_eq!(total(&both), 0);
}

#[tokio::test]
async fn history_weather_prices_and_events() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[]);

    // Ons fiyatı grama çevrilir ve eskiden yeniye sıralanır.
    let (_, body) = call(&api, "/economy/history?code=XAU&days=90").await;
    assert_eq!(
        body["data"]["items"],
        serde_json::json!([{"date":"2026-12-24","value":5000.0},{"date":"2026-12-25","value":10000.0}])
    );

    let (status, body) = call(&api, "/weather?lat=41.01&lon=28.95").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["data"]["is_day"], false);
    assert_eq!(body["data"]["days"][0]["rain_percent"], Value::Null);

    let (_, body) = call(&api, "/games/prices?ids=612").await;
    assert_eq!(body["data"]["items"][0]["price"]["current"], 2.49);

    // İzmir kapalıyken konferanslar görünür; geçmiş olan elenir.
    let (status, body) = call(&api, "/events").await;
    assert_eq!(status, StatusCode::OK);
    let items = body["data"]["items"].as_array().unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0]["title"], "Gelecek");
    assert_eq!(source(&body, "izmir")["status"], "error");
}

#[tokio::test]
async fn custom_feeds_accept_feed_and_site_addresses() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[]);
    for path in ["dw", "site"] {
        let (status, body) = call(&api, &format!("/feed?url={base}/{path}")).await;
        assert_eq!(status, StatusCode::OK, "{path}");
        assert_eq!(body["data"]["url"], format!("{base}/dw"));
        assert_eq!(body["data"]["items"].as_array().unwrap().len(), 12);
        assert_eq!(body["meta"]["sources"][0]["name"], body["data"]["title"]);
    }
    let (status, body) = call(&api, &format!("/feed?url={base}/akissiz")).await;
    assert_eq!(status, StatusCode::BAD_GATEWAY);
    assert_eq!(
        body["meta"]["sources"][0]["message"],
        "Bu adreste RSS akışı bulunamadı"
    );
    let (status, _) = call(&api, "/feed?url=deneme").await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn custom_feeds_cannot_reach_the_local_network() {
    let base = serve(partial_upstream()).await;
    let state = App::new(&Config::default(), Endpoints::default(), vec![]).unwrap();
    let api = app::router(&Config::default(), Arc::new(state)).unwrap();
    let by_name = base.replace("127.0.0.1", "localhost.");
    for base in [&base, &by_name] {
        let (status, _) = call(&api, &format!("/feed?url={base}/dw")).await;
        assert_eq!(status, StatusCode::BAD_GATEWAY, "{base}");
    }
}

#[tokio::test]
async fn all_sources_down_is_an_upstream_error() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[("bbc", "bozuk")]);
    for path in [
        "/news",
        "/games/free",
        "/games/deals",
        "/games/search?q=portal",
    ] {
        let (status, body) = call(&api, path).await;
        assert_eq!(status, StatusCode::BAD_GATEWAY, "{path}");
        assert_eq!(body["error"]["code"], "upstream_unavailable");
        assert!(body["data"].is_null());
        assert!(!body["meta"]["sources"].as_array().unwrap().is_empty());
    }
}

#[tokio::test]
async fn invalid_parameters_use_the_error_envelope() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[("dw", "dw")]);
    for path in [
        "/news?category=yok",
        "/news?limit=0",
        "/news?from=2027-01-02&to=2027-01-01",
        "/news?from=dun",
        "/search",
        "/search?q=a",
        "/search?q=abc&type=film",
        "/games/search?q=%20",
        "/news?any=a",
        "/dashboard?mute=x",
        "/games/prices",
        "/games/prices?ids=1,abc",
        "/economy/history?code=ABC",
        "/economy/history?code=USD&days=7",
        "/weather?lat=91&lon=0",
        "/weather",
        "/calendar?from=2027-01-01&to=2099-01-01",
        "/calendar?from=2100-12-31",
    ] {
        let (status, body) = call(&api, path).await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{path}");
        assert_eq!(body["error"]["code"], "invalid_parameter", "{path}");
    }
    let (status, body) = call(&api, "/yok").await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    assert_eq!(body["error"]["code"], "not_found");
}

#[tokio::test]
async fn filters_news_and_calendar() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[("aa-turkey", "aa"), ("dw", "dw")]);

    let (_, body) = call(&api, "/news?source=dw&limit=100").await;
    let items = body["data"]["items"].as_array().unwrap();
    assert!(!items.is_empty() && items.iter().all(|i| i["source"]["id"] == "dw"));

    let (_, body) = call(&api, "/news?from=2030-01-01").await;
    assert_eq!(body["data"]["total"], 0);

    let (_, body) = call(
        &api,
        "/calendar?from=2027-01-01&to=2027-12-31&kind=public_holiday",
    )
    .await;
    let items = body["data"]["items"].as_array().unwrap();
    let on = |date: &str| items.iter().filter(|i| i["date"] == date).count();
    assert_eq!((on("2027-04-23"), on("2027-03-10")), (1, 0));

    let (_, body) = call(
        &api,
        "/search?q=ramazan&type=calendar&from=2027-01-01&to=2027-12-31",
    )
    .await;
    let titles = body["data"]["calendar"].as_array().unwrap();
    assert!(
        titles
            .iter()
            .any(|e| e["title"] == "Ramazan Bayramı" && e["date"] == "2027-03-09")
    );
}

#[tokio::test]
async fn social_and_ai_survive_partial_failures() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[]);

    let (status, body) = call(&api, "/social").await;
    assert_eq!(status, StatusCode::OK);
    let platforms = body["data"]["platforms"].as_array().unwrap();
    assert_eq!(platforms[0]["items"].as_array().unwrap().len(), 10);
    // Anahtar yokken X hiç çağrılmaz ve hata sayılmaz.
    assert_eq!(platforms[1]["id"], "x");
    assert_eq!(platforms[1]["configured"], false);
    let sources = body["meta"]["sources"].as_array().unwrap();
    assert!(sources.iter().all(|s| s["id"] != "x"));
    assert_eq!(source(&body, "bluesky")["status"], "error");

    let (status, body) = call(&api, "/ai").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["data"]["leaderboards"].as_array().unwrap().len(), 5);
    assert_eq!(source(&body, "openrouter")["status"], "error");
}

#[tokio::test]
async fn economy_and_sports_survive_partial_failures() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[]);

    let (status, body) = call(&api, "/economy").await;
    assert_eq!(status, StatusCode::OK);
    let data = &body["data"];
    assert_eq!(data["rates"][0]["code"], "USD");
    // Önceki bülten alınamadığında değişim uydurulmaz.
    assert!(data["rates"][0]["change_percent"].is_null());
    assert_eq!(data["rates_date"], "2026-12-25");
    // 100 USD/gram × 51,5492; gümüş kaynağı kapalı olduğu için listede yok.
    assert_eq!(data["metals"].as_array().unwrap().len(), 1);
    assert_eq!(data["metals"][0]["try_per_gram"], 5154.92);
    assert_eq!(source(&body, "gold_api")["status"], "error");

    // İlk yanıt beklemeden döner, arka plandaki yükleme bitince liste dolar.
    let (status, mut body) = call(&api, "/sports").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["data"]["pending"], true);
    for _ in 0..100 {
        if body["data"]["pending"] == false {
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(20)).await;
        body = call(&api, "/sports").await.1;
    }
    assert_eq!(body["data"]["pending"], false);
    let league = &body["data"]["leagues"][0];
    assert_eq!(league["name"], "Süper Lig");
    assert_eq!(league["sport"], "football");
    let results = league["results"].as_array().unwrap();
    assert_eq!(results.len(), 4);
    assert!(results[0]["starts_at"].as_str() >= results[3]["starts_at"].as_str());
}

#[tokio::test]
async fn rate_limited_host_is_not_called_again() {
    let calls = Arc::new(AtomicUsize::new(0));
    let counter = calls.clone();
    let base = serve(Router::new().fallback(move || {
        counter.fetch_add(1, Ordering::SeqCst);
        async {
            (
                StatusCode::TOO_MANY_REQUESTS,
                [(header::RETRY_AFTER, "120")],
            )
        }
    }))
    .await;
    let api = api(&base, &[("dw", "dw")]);
    assert_eq!(call(&api, "/news").await.0, StatusCode::BAD_GATEWAY);
    // Aynı sunucudaki farklı bir yol da bekleme süresi boyunca çağrılmaz.
    assert_eq!(call(&api, "/games/free").await.0, StatusCode::BAD_GATEWAY);
    assert_eq!(calls.load(Ordering::SeqCst), 1);
}

#[tokio::test]
async fn cors_allows_only_the_frontend() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[]);
    for (origin, allowed) in [
        ("http://127.0.0.1:5174", true),
        ("https://kotu.example", false),
    ] {
        let request = Request::get("/api/v1/health")
            .header(header::ORIGIN, origin)
            .body(Body::empty())
            .unwrap();
        let response = api.clone().oneshot(request).await.unwrap();
        let header = response.headers().get(header::ACCESS_CONTROL_ALLOW_ORIGIN);
        assert_eq!(header.is_some(), allowed, "{origin}");
    }
}

#[tokio::test]
async fn formula1_earthquakes_and_screen() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[]);

    let (status, body) = call(&api, "/sports/f1").await;
    assert_eq!(status, StatusCode::OK);
    let data = &body["data"];
    assert_eq!(data["races"][0]["city"], "Melbourne");
    assert_eq!(data["last_race"]["results"][0]["driver"], "Max Verstappen");
    assert_eq!(data["drivers"][0]["points"], 442.0);
    assert_eq!(data["teams"][0]["team"], "Mercedes");

    let (_, body) = call(&api, "/earthquakes").await;
    assert_eq!(body["data"]["items"][0]["magnitude"], 2.3);

    // Film mağazası kapalıyken dizi akışı görünür; TMDB anahtarsız çağrılmaz.
    let (status, body) = call(&api, "/screen").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["data"]["episodes"][0]["show"], "Uzak Şehir");
    assert_eq!(
        body["data"]["episodes"][0]["youtube_url"],
        "https://www.youtube.com/channel/UCBmIU28lqzGn_7ehXaJuzhA"
    );
    assert!(body["data"]["cinema"].is_null());
    assert_eq!(source(&body, "itunes")["status"], "error");
    let sources = body["meta"]["sources"].as_array().unwrap();
    assert!(sources.iter().all(|s| s["id"] != "tmdb"));
}

#[tokio::test]
async fn news_is_grouped_only_on_request() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[("aa-turkey", "aa"), ("dw", "dw"), ("bbc", "dw")]);
    let (_, plain) = call(&api, "/news?limit=100").await;
    let (_, grouped) = call(&api, "/news?limit=100&group=true").await;
    let total = |body: &Value| body["data"]["total"].as_u64().unwrap();
    assert!(total(&grouped) <= total(&plain));
    let items = plain["data"]["items"].as_array().unwrap();
    assert!(
        items
            .iter()
            .all(|i| i["related"].as_array().unwrap().is_empty())
    );
}

#[tokio::test]
async fn summary_needs_a_key_and_a_json_body() {
    let base = serve(partial_upstream()).await;
    let api = api(&base, &[("dw", "dw")]);
    let (status, body) = call(&api, "/summary").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["data"]["configured"], false);
    for (content_type, expected) in [
        ("application/json", StatusCode::CONFLICT),
        ("text/plain", StatusCode::BAD_REQUEST),
    ] {
        let request = Request::post("/api/v1/summary")
            .header(header::CONTENT_TYPE, content_type)
            .body(Body::from("{}"))
            .unwrap();
        let response = api.clone().oneshot(request).await.unwrap();
        assert_eq!(response.status(), expected, "{content_type}");
    }
}

#[tokio::test]
async fn serves_the_built_frontend_next_to_the_api() {
    let dir = std::env::temp_dir().join(format!("gundem-web-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("index.html"), "<title>GÜNDEM</title>").unwrap();
    std::fs::write(dir.join("icon.svg"), "<svg/>").unwrap();
    let config = Config {
        web_dir: Some(dir.clone()),
        ..Config::default()
    };
    let api = api_with(config, Endpoints::default(), "", &[]);
    for (path, expected) in [
        ("/", "<title>GÜNDEM</title>"),
        ("/haberler", "<title>GÜNDEM</title>"),
        ("/icon.svg", "<svg/>"),
    ] {
        let request = Request::get(path).body(Body::empty()).unwrap();
        let response = api.clone().oneshot(request).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK, "{path}");
        assert_eq!(response.headers()[header::CACHE_CONTROL], "no-cache");
        let bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap();
        assert_eq!(bytes, expected.as_bytes(), "{path}");
    }
    let (status, body) = call(&api, "/yok").await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    assert_eq!(body["error"]["code"], "not_found");
    let (_, body) = call(&api, "/network").await;
    assert!(body["data"]["phone_url"].is_null());
    std::fs::remove_dir_all(dir).unwrap();
}
