# Veri kaynakları

Son canlı kontrol: 26.12.2026. X, TMDB ve Claude dışında hiçbiri API anahtarı istemiyor; bu üçü isteğe bağlıdır.

| Kaynak | Kullanım | Koşul ve sınırlar |
|---|---|---|
| Anadolu Ajansı RSS | Türkiye, dünya, ekonomi, spor, kültür, bilim | Kullanım şartı doğrulanamadı. Sağlık akışı eski göründüğü için kullanılmıyor |
| TRT Haber RSS | Aynı bölümler + sağlık | RSS şartı sayfada yazmıyor |
| NTV RSS | Türkiye, sağlık | **Yalnızca ticari olmayan kişisel kullanım** |
| BBC Türkçe, DW Türkçe | Dünya | Tek karma akış; bölüm bilgisi olmadığından hepsi "Dünya" altında |
| Webrazzi, DonanımHaber, Webtekno, The Verge, Ars Technica | Teknoloji | Şartlar incelenmedi |
| The Hacker News, BleepingComputer | Siber güvenlik | Şartlar incelenmedi |
| ShiftDelete.Net (oyun akışı) | Türkçe oyun haberi | Kaynak adı ve aktif bağlantı ile alıntıya izin veriyor |
| Atarita, Merlin'in Kazanı | Türkçe oyun haberi | RSS için özel şart bulunamadı. Merlin'in Kazanı akışında görsel yok |
| PC Gamer, Rock Paper Shotgun, Eurogamer | İngilizce oyun haberi | Şartlar incelenmedi. **Arayüzde varsayılan olarak kapalı** |
| Steam Store | Yeni, çok satan, yakında, indirim, arama | Resmî belgesi olmayan uç noktalar; Türkiye fiyatı USD |
| Epic Games Store | Ücretsiz oyunlar | Resmî belgesi olmayan uç nokta |
| GamerPower | Ücretsiz oyunlar | Ticari kullanım dahil ücretsiz; **aktif bağlantı zorunlu**, saniyede en çok 10 istek |
| CheapShark | Mağaza fiyatları (USD) | Açıklayıcı User-Agent zorunlu, **toplu tarama yasak**; yönlendirme bağlantısı kullanılıyor |
| Nager.Date | Resmî tatiller | "Tentative" kayıtlar atılıyor |
| Diyanet | 2027 dinî günleri | `backend/data/calendar.json`; **her yıl elle güncellenmeli** |
| Google Trends RSS | Türkiye'de yükselen aramalar | Resmî RSS çıktısı; kullanım şartı ayrıca incelenmedi |
| Bluesky | Dünya trendleri | Anahtarsız genel API |
| Mastodon (mastodon.social) | En çok paylaşılan bağlantılar | Anahtarsız genel API |
| X (Twitter) | Türkiye trendleri | **İsteğe bağlı, ücretli resmî API** (Aralık 2026: istek başına 0,010 $). `X_BEARER_TOKEN` yoksa çağrılmaz |
| Arena (LMArena) | Yapay zekâ sıralamaları | Hugging Face'teki resmî veri seti, **CC BY 4.0: atıf zorunlu** |
| OpenRouter | Yeni modeller, fiyat, zekâ endeksi | Tarih kataloğa eklenme günüdür; endeks Artificial Analysis'e aittir |
| Hugging Face | İlgi gören açık modeller | Anahtarsız genel API |
| TCMB | Döviz kurları | Kaynak gösterilerek yayımlanabilir; **ticari kullanım TCMB'nin yazılı iznine bağlı**. Hafta sonu ve tatilde bülten çıkmaz |
| Gold API (gold-api.com) | Altın ve gümüş ons fiyatı | Anahtarsız; ticari kullanım serbest, doğruluk garantisi yok |
| Frankfurter | Kur, altın ve gümüş geçmişi (grafik) | Anahtarsız; merkez bankası referans fiyatları. Anlık fiyattan farklı olabilir, arayüzde yazıyor |
| Open-Meteo | Hava durumu ve şehir arama | **Yalnızca ticari olmayan kullanım**; CC BY 4.0, **atıf zorunlu** (arayüzde gizlenemez). Bazı ilçeler aramada çıkmıyor (ör. Kadıköy) |
| Confs.tech | Türkiye'deki ve çevrim içi teknoloji konferansları | GitHub'daki açık veri, MIT |
| İzmir Büyükşehir Belediyesi açık verisi | İzmir kültür sanat etkinlikleri | Sunucusu sık sık 8 sn sınırını aşıyor; denemede tek kayıt vardı |
| Kültür AŞ (kultur.istanbul) RSS | İstanbul kültür sanat duyuruları | Etkinlik tarihi vermez, duyuru olarak gösterilir. Şartlar incelenmedi |
| TheSportsDB | Fikstür ve sonuçlar | Ortak ücretsiz anahtar `123`; belgede dakikada 30 istek. **Ölçümde ~10 istekten sonra ~2 dk engelledi**, bu yüzden istekler 7 sn arayla gider. `eventsround.php` belgede görülmedi, çalışıyor. Kullanım şartları sayfası incelenmedi |
| Jolpica F1 | Formula 1 takvimi, sonuçlar, sıralama | Anahtarsız; saatte 500 istek. 2027 takvimi 26.12.2026'da boştu |
| AFAD | Son depremler | Anahtarsız resmî uç nokta; sayfada kullanım şartı bulunamadı. İlk değerler sonradan düzeltilebilir |
| TVmaze | Türk televizyonundaki diziler | **CC BY-SA: atıf ve bağlantı zorunlu**; 10 saniyede en az 20 istek hakkı |
| iTunes (Apple) RSS | Türkiye mağazasında en çok satan filmler | Dijital satış listesidir, vizyon listesi değildir. Şartlar incelenmedi |
| TMDB | Türkiye'de vizyondaki filmler | **İsteğe bağlı**, kişisel kullanımda ücretsiz `TMDB_READ_TOKEN`; uyarı metni zorunlu (sayfada yazıyor). Anahtarla canlı denenmedi |
| Wikidata | Dizilerin resmî YouTube kanalı | CC0, anahtarsız. 26.12.2026'da o haftanın 11 dizisinden 3'ünde kanal yazıyordu (Uzak Şehir, Daha 17, Anne Yarısı); ötekilerde bağlantı gösterilmez. Filmlerde yalnızca YouTube kiralama sayfaları çıktığı için kullanılmıyor |
| Claude (Anthropic) | Günün özeti | **İsteğe bağlı, ücretli** `ANTHROPIC_API_KEY`; Opus 5.6 milyon girdi/çıktı belirteci 4/20 $. Haber başlıkları Anthropic'e gider, 30 gün saklanır. Anahtarla canlı denenmedi |
| YouTube kanal akışları | Seçilen kanalların videoları | Kanalın herkese açık RSS akışı, `/feed` ile okunur |
| MEB, BM | Millî günler ve dünya günleri | `backend/data/calendar.json` |

Uygulama herkese açılmadan veya ticari kullanılmadan önce bütün haber kaynaklarının şartları yeniden incelenmelidir.

## Lig yayıncıları (2026-27)

Liste `backend/src/providers/sports/thesportsdb.rs` içindedir, 30.06.2027'den sonra gösterilmez; **her sezon başında elle güncellenmelidir**.

| Lig | Yayıncı | Dayanak |
|---|---|---|
| Süper Lig, Premier League | beIN SPORTS | [Teknoblog](https://www.teknoblog.com/2026-2027-futbol-sezonu-hangi-lig-hangi-kanalda/), [CNBC-e](https://www.cnbce.com/spor-ekonomisi/2026-2027-futbol-sezonu-yayin-rehberi-hangi-lig-hangi-kanalda-h33883) |
| Şampiyonlar Ligi | TRT, tabii Spor | [Teknoblog](https://www.teknoblog.com/2026-2027-futbol-sezonu-hangi-lig-hangi-kanalda/), [DonanımHaber](https://www.donanimhaber.com/2026-2027-futbol-sezonunda-hangi-lig-hangi-kanalda--208868) |
| La Liga | S Sport, S Sport Plus | Aynı |
| Basketbol Süper Ligi | beIN SPORTS | [beIN SPORTS duyurusu](https://beinsports.com.tr/haber/turk-basketbolunun-kalbi-4-sezon-daha-bein-sportsta-atacak) |
| EuroLeague | S Sport, S Sport Plus | [Eurohoops](https://www.eurohoops.net/tr/euroleague-tr/1796569/euroleague-4-yil-daha-s-sportta/) |
| Efeler Ligi | TRT Spor, TRT Spor Yıldız | **Yalnızca [forum derlemesi](https://forum.donanimhaber.com/2026-27-sezonunda-hangi-lig-hangi-kanalda--163827757)**; resmî duyuru bulunamadı |

## Kullanılmayan kaynaklar

- **Maç bazında kanal:** TRT yayın akışının şartları kopyalamayı yasaklıyor. Spor Ekranı veri kullanımı için izin ya da API yayımlamıyor; yalnızca bağlantı veriliyor. TheSportsDB'nin kanal ucu Süper Lig'de boş, Premier League'de yalnızca Yeni Zelanda kanallarını döndü.
- **Sultanlar Ligi:** TheSportsDB'nin Türkiye lig listesinde yok.

- **Boxoffice Türkiye:** kullanım şartları yazılı izin olmadan kullanmayı yasaklıyor; anahtarsız vizyon listesi bu yüzden yok.
- **ESPN:** resmî olmayan uç nokta; uygulamada yok, yalnızca puan tablosunu elle karşılaştırmak için bakıldı.
- **TheSportsDB puan tablosu:** ücretsiz katman ilk beş sırayı verir; gerisi maçlardan hesaplanır. Basketbol, voleybol ve Şampiyonlar Ligi'nde boş.
- **Milliyet ve Hürriyet burç yorumları:** ikisi de içeriğin kaynak gösterilerek bile alıntılanmasını yasaklıyor; Milliyet'in akışı açık olsa da metin alınmaz, yalnızca burç sayfalarına bağlantı verilir. Sabah ve Takvim akışlarında yorum metni yok.
- **Anahtarsız burç API'leri:** bulunanlar İngilizce, yıllık yorum vermiyor ve kullanım şartı belirsiz.
- **Threads:** robots.txt izinsiz otomatik toplamayı yasaklıyor. Resmî trend API'si, arama sonuçlarında görülen Meta belgelerine göre Türkiye'yi kapsamıyor ve tüketici uygulamalarına kapalı.
- **trends24.in** (X trendlerini gösteren site): şartları veri kazımayı açıkça yasaklıyor.
- **Konser ve tiyatro:** Ticketmaster ve etkinlik.io anahtar istiyor; Biletinial ve İKSV'de herkese açık akış bulunamadı; İBB açık verisinde yalnızca istatistik var.
- **Reddit:** anahtarsız istekleri 403/404 ile reddediyor.

## Bilinen sorun

The Hacker News akışı FeedBurner üzerinden gelir. Geliştirme ağında bu adresin TLS bağlantısı zaman zaman bozuluyor (OpenSSL ve rustls ile de görüldü), sonra kendiliğinden düzeliyor. Kesin nedeni bulunmadı. O sırada kaynak "ulaşılamıyor" görünür, diğerleri etkilenmez. Google Trends'te de aynı türden kopma görüldü; bağlantı hataları bu yüzden kısa aralıkla en çok iki kez daha denenir.

