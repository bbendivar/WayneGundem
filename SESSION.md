# Son durum (26.12.2026)

Phase 1-3 ile açık cam tema, sosyal medya (`/sosyal`) ve yapay zekâ (`/yapay-zeka`) sayfaları tamamlandı. Phase 4 tamam; Phase 5'ten yalnızca arama geçmişi kaldı.

- Ana sayfa özelleştirilebilir: bölümler gizlenir, sıralanır; hazır yayıncı veya herhangi bir RSS sitesi eklenir. Düzen tarayıcıda saklanır.
- Özelleştir panelinde sekme yok: bölüme tıklanınca görünüm, kaynaklar (yalnızca o bölüm için), kurlar ve takım süzgeci açılır. Başlık ve kaynak satırı gizlenebilir. Varsayılan: İngilizce oyun siteleri kapalı, ana sayfada yalnızca gram altın.
- Her bölümün kendi ayarı var: genişlik, liste/kart/slider, resim açık/kapalı, resim şekli, 1-12 öğe. Döviz, maçlar, terimler, günler ve yapay zekâ sabit görünümlüdür; yalnızca genişlikleri (maçlarda logolar da) değişir.
- Hazır düzenler: Genel, Sabah, Oyun, Spor. Eklenen site ayrı kutuda ya da bir haber bölümünün içinde görünür. Ayarlar JSON dosyasına yedeklenir.
- Kişisel bölümler: takip edilen/gizlenen kelimeler, takım, hava durumu, sonra oku, oyun istek listesi (USD hedef), kur alarmı (yalnızca site açıkken).
- Yeni sayfalar: `/kesfet`, `/etkinlikler`, `/kaydedilenler`; `/ekonomi` içinde fiyat grafiği.
- Maçlar futbol, basketbol ve voleybola ayrılır (7 lig); ayrı Fikstür bölümü vardır. Branş, lig, kanal, sonuç ve maç sayısı seçilebilir. Kanal, ligin yayıncısıdır (2026-27 listesi, sezon başında güncellenmeli).
- Paketli uygulama `127.0.0.1:5173` adresinde tek süreçtir (`scripts/gundem.ps1`); Vite geliştirme sunucusu 5174'tedir.
- `GUNDEM.exe` uygulamayı açar (git'e girmez, `launcher/` içinden derlenir). Ayarlar sayfasından menü sayfaları, haber kategorileri ve kaynaklar kapatılır.
- Yeni sayfalar: `/ozet`, `/film-dizi`, `/videolar`, `/depremler`, `/formula-1`, `/ayarlar`; bunların ana sayfa bölümleri de var.
- Denenmeyenler: Claude özeti ve TMDB (anahtar yok), telefon erişimi betiği (yönetici izni gerekiyor), Windows'ta gerçek bildirim.
- Vizyon listesi için anahtarsız uygun kaynak yok. Puan durumu yalnızca Süper Lig, Premier League ve La Liga'da var; sunucu açılınca 5-10 dakikada tamamlanır.
- Backend: 85 test geçiyor (67 birim, 18 API). Frontend: 119 test geçiyor. Lint hatası yok, derleme temiz.
- Bilinen sorun: The Hacker News bu ağda aralıklı olarak alınamıyor (bkz. `docs/API_SOURCES.md`).
- X trendleri `X_BEARER_TOKEN` olmadan görünmez; anahtarla canlı denenmedi. Threads için kullanılabilir kaynak yok.
- Maçlar sunucu açıldıktan sonra yaklaşık 3,5 dakikada dolar; TheSportsDB hızlı istekleri engelliyor.
- Takvimde dinî günler yalnızca 2027 için var; 2028 listesi yayımlanınca eklenmeli.
- Konser ve tiyatro için anahtarsız kaynak bulunamadı; İzmir etkinlik sunucusu sık sık zaman aşımına uğruyor.
- `/astroloji` sayfası ve "Burcum" bölümü: günlük, haftalık, yıllık; konumlar yerelde hesaplanır. Depremler gün gün zaman çizgisindedir.
- Film ve dizide YouTube bağlantısı yalnızca resmî kanal (Wikidata) ya da resmî fragman (TMDB, anahtarla denenmedi) bilindiğinde çıkar.
- Depo: `github.com/bbendivar/WayneGundem`, dal `main`. `v*` etiketi kurulum dosyasını (`GUNDEM-Kurulum.exe`) derleyip yayımlar.
