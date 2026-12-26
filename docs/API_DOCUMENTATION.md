# API sözleşmesi (v1)

Taban adres: `http://127.0.0.1:8080/api/v1`. Bütün uç noktalar `GET`, bütün zamanlar RFC 3339 (UTC).

## Zarf

```ts
{ data: T | null, meta: { generated_at: string, sources: SourceStatus[] }, error: { code: string, message: string } | null }
SourceStatus = { id, name, url: string, status: "ok" | "stale" | "error", fetched_at: string | null, stale: boolean, message: string | null }
```

- Kaynakların bir kısmı düşerse yanıt yine `200` olur; düşen kaynak `meta.sources` içinde `error` görünür.
- İstenen verinin **bütün** kaynakları düşerse `502` + `upstream_unavailable` döner (dashboard ve search hariç; onlar hep `200`).
- Hatalı parametre: `400` + `invalid_parameter`. Bilinmeyen yol: `404` + `not_found`.

## Modeller

```ts
SourceRef = { id: string, name: string, url: string }
Price     = { currency: string, current: number, original: number | null, discount_percent: number }   // 12.99 gibi, kuruş değil
NewsItem  = { id, title, summary: string | null, url, image_url: string | null, category: Category,
              topics: Topic[], language: "tr" | "en", published_at: string | null, source: SourceRef,
              related: { title, url, source: SourceRef }[] /* aynı olayı yazan öteki yayıncılar; yalnızca group=true ile dolar */ }
Category  = "turkey" | "world" | "economy" | "sports" | "science" | "technology" | "health" | "culture" | "gaming"
Topic     = "ai" | "software" | "hardware" | "security"      // güvenlik kaynakları ve başlık anahtar kelimelerinden
Game      = { id, title, url, image_url: string | null, store: string, release_date: string | null /* YYYY-MM-DD */,
              release_date_text: string | null, price: Price | null, source: SourceRef }
GameDeal  = { id, title, url, image_url: string | null, store: string, price: Price, ends_at: string | null, source: SourceRef }
GamePrice = { id, title, url, image_url: string | null, store: string, price: Price,
              all_time_low: { currency, amount: number, date: string | null } | null, source: SourceRef }
Giveaway  = { id, title, url, image_url: string | null, platform: string, description: string | null,
              original_price_text: string | null, starts_at: string | null, ends_at: string | null,
              status: "active" | "upcoming", source: SourceRef }
CalendarEvent = { id, date: "YYYY-MM-DD", end_date: "YYYY-MM-DD" | null, title, kind: Kind, note: string | null,
                  url: string | null, source: SourceRef }
Kind      = "public_holiday" | "national" | "religious" | "world" | "game_release"
TopicTrend = { term: string, count: number, source_count: number, items: NewsItem[] /* en çok 3 */ }
SocialTrend = { id, title, description: string | null, url, image_url: string | null, volume_text: string | null,
                started_at: string | null, language: "tr" | "en",
                articles: { title, url, publisher: string | null }[], source: SourceRef }
Leaderboard = { id: string, label: string, published: "YYYY-MM-DD",
                entries: { rank, model, organization: string | null, open_license: boolean, rating, margin, votes: number | null }[] }
AiModel   = { id, name, organization, url, released_at: string /* OpenRouter'a eklenme zamanı */, description: string | null,
              context_length: number | null, input_price: number | null, output_price: number | null /* USD, milyon token */,
              open_weight: boolean, input_modalities: string[], output_modalities: string[],
              intelligence_index: number | null, source: SourceRef }
ExchangeRate = { code, name, unit: number /* JPY 100 */, buying: number, selling: number, change_percent: number | null }
Metal     = { id: "XAU" | "XAG", name, usd_per_ounce: number, try_per_gram: number | null, updated_at: string }
Match     = { id, url, round: number | null, starts_at: string, status: "scheduled" | "live" | "finished" | "postponed",
              home: Team, away: Team, home_score: number | null, away_score: number | null, venue: string | null }
Team      = { name, badge_url: string | null }
PricePoint = { date: "YYYY-MM-DD", value: number /* TL; madenler gram, JPY 100 birim */ }
Place     = { id: number, name, region: string, latitude: number, longitude: number }
Happening = { id, title, kind: "technology" | "culture", starts_on: "YYYY-MM-DD", ends_on: "YYYY-MM-DD", city: string | null,
              venue: string | null, online: boolean, is_free: boolean | null, url, image_url: string | null, source: SourceRef }
TableRow  = { rank, team: Team, played, won, drawn, lost, goals_for, goals_against, points }   // hepsi number
Race      = { round: number, name, circuit, city, country, url: string | null, date: "YYYY-MM-DD",
              starts_at, qualifying_at, sprint_at: string | null }
Earthquake = { id, place, magnitude: number, depth_km: number, latitude: number, longitude: number, occurred_at: string }
Episode   = { id, show, title: string | null, season: number | null, number: number | null, airs_at: string,
              channel: string | null, url, image_url: string | null }
Movie     = { id, title, url, image_url: string | null, release_date: "YYYY-MM-DD" | null, note: string | null }
OpenModel = { id, name, author, url, image_url, created_at: string | null, downloads: number, likes: number,
              task: string | null, source: SourceRef }
```

## Uç noktalar

| Yol | Parametreler | `data` |
|---|---|---|
| `/dashboard` | `exclude, mute, group` | `{ latest: NewsItem[] /* en yeni 12 Türkçe */, top_stories: NewsItem[] /* 24 saatte en çok yayıncının yazdıkları */, sections: { category: Category, items: NewsItem[] /* en çok 12 */ }[], giveaways: Giveaway[] /* en çok 12 */, deals: GameDeal[] /* en çok 12 */, upcoming_events: CalendarEvent[] /* en çok 6 */, trending: TopicTrend[] }` |
| `/news` | `category, source, exclude, mute, any, group, q, from, to, limit (1-100, 30), offset` | `{ items: NewsItem[], total: number, available_sources: SourceRef[] }` |
| `/feed` | `url` (site veya RSS adresi, en çok 2000 karakter), `mute` | `{ title, url, site_url, language: string \| null, items: { id, title, url, image_url: string \| null, published_at: string \| null }[] /* en yeni 12 */ }` |
| `/news/sources` | | `{ publishers: { source: SourceRef, language: "tr" \| "en", categories: Category[] }[] }` |
| `/news/trending` | | `{ topics: TopicTrend[] }` |
| `/technology` | `topic, source, exclude, mute, q, from, to, limit, offset` | `/news` ile aynı |
| `/games` | `exclude, mute` | `{ news: NewsItem[], new_releases: Game[], top_sellers: Game[] }` |
| `/games/free` | | `{ items: Giveaway[] }` |
| `/games/upcoming` | | `{ items: Game[] }` |
| `/games/deals` | | `{ items: GameDeal[] }` |
| `/games/search` | `q` (2-100 karakter) | `{ games: Game[], prices: GamePrice[] }` |
| `/games/prices` | `ids` (CheapShark oyun kimlikleri, virgüllü, en çok 25) | `{ items: GamePrice[] }` |
| `/events` | | `{ items: Happening[] }` |
| `/calendar` | `from, to` (varsayılan bugün, +365 gün), `kind` | `{ items: CalendarEvent[] }` |
| `/search` | `q` (2-100), `type` (`news,games,deals,giveaways,calendar` virgüllü), `category, source, exclude, from, to` | `{ query: string, news: NewsItem[], games: Game[], prices: GamePrice[], deals: GameDeal[], giveaways: Giveaway[], calendar: CalendarEvent[] }` |
| `/economy` | | `{ rates: ExchangeRate[], rates_date, previous_date: "YYYY-MM-DD" \| null, metals: Metal[] }` |
| `/economy/history` | `code` (`XAU, XAG, USD, EUR, ...`), `days` (`30, 90, 365`) | `{ items: PricePoint[] }` |
| `/weather` | `lat, lon` | `{ temperature, feels_like, humidity, wind_kmh, code: number /* WMO */, is_day: boolean, days: { date, code, min, max, rain_percent: number \| null }[] }` |
| `/weather/places` | `q` (2-100 karakter) | `{ items: Place[] }` |
| `/sports` | | `{ pending: boolean, leagues: { id, name, sport: "football" \| "basketball" \| "volleyball", broadcasters: string[], upcoming: Match[], results: Match[], table: { is_complete: boolean, rows: TableRow[] } \| null }[] }` |
| `/sports/f1` | | `{ season: number, races: Race[], next_season: { season, races: Race[] } \| null, last_race: { name, date, results: { position, driver, team, outcome, points }[] } \| null, drivers: { position, driver, team, points, wins }[], teams: { position, team, points, wins }[] }` |
| `/earthquakes` | | `{ items: Earthquake[] /* son 3 gün, 2,0 ve üzeri */ }` |
| `/screen` | | `{ episodes: Episode[], digital: Movie[], cinema: Movie[] \| null /* null: TMDB anahtarı yok */ }` |
| `GET /summary` | | `{ configured: boolean, model, daily_limit, remaining_today, summary: { lines: string[], created_at, news_count } \| null }` |
| `POST /summary` | JSON: `{ exclude, mute }` | Aynısı. **Ücretlidir.** Anahtar yoksa ya da günlük hak dolduysa `409 unavailable` |
| `/network` | | `{ phone_url: string \| null }` |
| `/social` | | `{ platforms: { id: "google_trends" \| "x" \| "bluesky" \| "mastodon", name, region, configured: boolean, items: SocialTrend[] }[] }` |
| `/ai` | `exclude, mute` | `{ leaderboards: Leaderboard[], new_models: AiModel[], open_models: OpenModel[], news: NewsItem[] }` |
| `/health` | | `{ status: "ok", version: string, uptime_seconds: number }` |
| `/providers/status` | | `{ providers: { id, name, url, source: SourceRef, status: "ok" \| "stale" \| "error" \| "unknown", last_success_at: string \| null, last_attempt_at: string \| null, last_error: string \| null, ttl_seconds: number }[] }` |

`/screen` içinde `youtube_url`, dizinin resmî kanalı ya da filmin resmî fragmanıdır; bilinmiyorsa `null`.
`from` ve `to` `YYYY-MM-DD` biçimindedir ve ikisi de dahildir (Türkiye saati). `/news` içinde `category` verilmezse `gaming` dahil bütün kategoriler döner.
`/providers/status` her akışı ayrı listeler (`aa-world`); `source.id` haberlerdeki yayıncı kimliğidir (`aa`).
`/social` içinde `configured: false`, kaynağın anahtarı olmadığı için hiç çağrılmadığı anlamına gelir (yalnızca X).
Trend terimleri, son 24 saatte en az iki **farklı** kaynağın başlığında geçen kelimelerden hesaplanır.
`change_percent`, bir önceki TCMB bülteninin satış kuruna göredir; önceki bülten alınamazsa `null` olur. `try_per_gram`, ons fiyatı ile TCMB dolar satış kurundan hesaplanır.
`exclude`, gösterilmeyecek yayıncıların virgüllü listesidir: `pcgamer` her yerde, `sports:aa` yalnızca o kategoride geçerlidir, `sports:*` kategorinin bütününü kapatır.
`mute`, geçtiği haberin gizleneceği; `any`, en az biri geçen haberlerin döneceği kelimelerin virgüllü listesidir (her biri 2-100 karakter, en çok 50). Büyük küçük harf ve Türkçe karakter ayrımı yapılmaz.
`/economy/history` günlük referans fiyatıdır, `/economy` değerinden biraz farklı olabilir.
`/feed`, site adresi verilirse sayfanın bildirdiği ilk akışı bulur; `data.url` akışın kendi adresidir. Akış yoksa `502` döner, nedeni `meta.sources[0].message` içindedir.
`/sports` hiç beklemez: sunucu ligleri arka planda sırayla doldurur, liste tamamlanana kadar `pending: true` döner. `upcoming` içinde bulunulan ve bir sonraki haftayı kapsar. `broadcasters`, ligin Türkiye'deki yayıncılarıdır, tek tek maçların kanalı değildir; sezon bitince boş döner. `round` 100 ve üstündeyse eleme turu kodudur.
`table` Süper Lig, Premier League ve La Liga için dolar; önce resmî ilk beş (`is_complete: false`), sonra biten maçlardan hesaplanan tablo gelir. Hesap resmî ilk beşle tutmazsa ilk beş kalır.
`group=true`, aynı olayı anlatan haberleri tek kayıtta birleştirir; ötekiler `related` içindedir. `total` birleştirilmiş sayıdır.
`/summary` özeti saatte en çok bir kez yeniler; süre dolmadan gelen `POST` kayıtlı özeti ücretsiz döndürür.
