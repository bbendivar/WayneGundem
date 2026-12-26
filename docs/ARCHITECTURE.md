# Mimari

```
Tarayıcı (React) ──► Axum API (/api/v1) ──► services ──► TtlCache ──► providers ──► harici kaynak
```

- **providers/**: Her kaynak tek bir modüldür; yanıtı ortak modele (`models/`) çevirir. RSS, Atom ve RDF akışları tek ayrıştırıcıyı (`rss/`) kullanır; akış listesi `news/` içindedir.
- **services/**: Kaynakları paralel çağırır, birleştirir, filtreler. `App::load` her isteğin tek geçiş noktasıdır: cache, durum kaydı ve loglama orada yapılır.
- **cache/**: RAM'de TTL cache.
- **handlers/**: Parametre doğrulama ve yanıt zarfı.

## Kararlar

| Konu | Karar | Neden |
|---|---|---|
| Cache | Kendi küçük `TtlCache` | Hatada eski veriyi döndürme ve başarısız kaynağı bekletme gerekiyordu |
| Eşzamanlı aynı istek | Anahtar başına tek async kilit | Dışarıya yalnızca bir istek gider |
| Başarısız kaynak | 30 sn, `429` için `Retry-After` kadar beklenir | Kaynağı yormamak |
| Dış istek sınırları | 8 sn timeout, 5 MB yanıt, sunucu başına 4 eşzamanlı istek | |
| Bağlantı hatası | Anahtarsız isteklerde 300 ms arayla en çok 2 ek deneme | Ağda aralıklı TLS kopmaları görüldü; ücretli istek asla tekrarlanmaz |
| Maçlar | Arka planda, 7 sn arayla yenilenir; biten hafta yeniden istenmez; sayfa eldekini gösterir | TheSportsDB dakikada ~10 istekten sonra engelliyor |
| Altın | Ons fiyatı × TCMB dolar satış kuru | Ücretsiz ve şartları uygun gram altın kaynağı bulunmadı; arayüzde hesaplandığı yazıyor |
| Ana sayfa düzenleri | LocalStorage: "Genel" `gundem-anasayfa`, Sabah/Oyun/Spor `gundem-duzenler` | Veritabanı ve hesap yok. Eklenen siteler bütün düzenlerde ortaktır, sıra ve görünüm düzene özeldir |
| Yedek | LocalStorage kayıtları tek JSON dosyasına yazılır; yüklerken yalnızca bilinen anahtarlar alınır | Hesap olmadan başka tarayıcıya taşımak için |
| Takip, takım, şehir, kaydedilenler, istek listesi, alarmlar | LocalStorage (`gundem-tercihler`) | Kişisel veri sunucuya kaydedilmez; kelimeler yalnızca istek parametresi olarak gider |
| Kur alarmı | Site açıkken 5 dakikada bir sorulur, sayfa üstünde gösterilir | Kapalıyken bildirim için sunucu ve abonelik gerekir |
| Bölüme katılan site | Listenin en çok yarısı, site başına 3 haber | Seyrek yazan site de görünsün, bölümü doldurmasın |
| Bölüm görünümü | Yalnızca varsayılandan farklı ayarlar aynı kayıtta (`style`) tutulur; API hep 12 öğe verir, sayıyı arayüz keser | Ayar değişince yeni istek gerekmez |
| Kapatılan yayıncılar ve seçilen kurlar | LocalStorage (`gundem-tercihler`); yayıncı bölüm bazında kapatılır, API'ye `exclude` ile gider | AA kategorisi haberin adresinden çıktığı için AA akışı okunur, haberleri sonradan süzülür |
| Kanal bilgisi | Lig düzeyinde, elle tutulan ve sezon sonunda kendiliğinden kapanan liste | Maç bazında açık kaynak yok; arayüzde lig yayıncısı olduğu yazıyor |
| Türk takımı süzgeci | Süper Lig, Basketbol Süper Ligi ve Efeler Ligi maçları ile `utils/teams.ts` içindeki kulüp adları | Kaynak maçlarda ülke vermiyor; Avrupa'ya yeni katılan kulüp listeye eklenmeli |
| Kullanıcının eklediği kaynak | RSS/Atom akışı; site adresinden otomatik bulunur | Kazıma yapılmıyor |
| X trendleri | Yalnızca kullanıcının anahtarıyla, en az 1 saat cache | Resmî API ücretli; kazıma yapılmıyor |
| Yapay zekâ sıralaması | Güven aralıklı nokta grafiği | Puanlar sıfırdan başlamaz; çubuk farkı abartır |
| Kısmi hata | `200` + `meta.sources[].status = "error"` | Bir kaynak diğerlerini etkilemesin |
| Tam hata | `502 upstream_unavailable` | Boş liste "haber yok" sanılmasın |
| Dinî günler | Kendi veri setimiz (Diyanet) | Nager.Date 2027 Ramazan Bayramı'nı 10 Mart gösteriyor, Diyanet 9 Mart |
| Fiyat geçmişi | Yalnızca en düşük fiyat ve tarihi | Veritabanı yok; CheapShark tam geçmiş vermiyor |
| Trendler | Başlıklarda en az iki farklı kaynakta geçen terimler | Ölçülebilir ve açıklanabilir |

## Cache süreleri

Haberler 5 dk · oyun haberleri 10 dk · ücretsiz oyunlar 15 dk · fiyat ve indirimler 15 dk · yaklaşan oyunlar 1 saat · sosyal trendler 10 dk · X ve yapay zekâ verisi 1 saat · kurlar 30 dk · altın 5 dk · maçlar 15 dk · hava durumu 30 dk · fiyat geçmişi 3 saat · İzmir etkinlikleri 1 saat · konferanslar, tatiller ve mağaza listesi 24 saat.

## Arayüz

Varsayılan tema açıktır; koyu tema ve sistem teması kenar çubuğundan seçilir. Renkler, cam panel (`glass`) ve kategori renkleri (`tone`) `frontend/src/index.css` içindedir. Yazı tipleri (Inter, Figtree) pakete dahildir, dışarıdan yüklenmez.

## Güvenlik

API varsayılan olarak yalnızca `127.0.0.1` üzerinde dinler ve CORS sadece frontend adresine açıktır. RSS metni düz metne çevrilir, yalnızca `http/https` bağlantılar kabul edilir. Kullanıcının eklediği adresler (`/feed`) ayrı bir HTTP istemcisiyle okunur; bu istemci alan adı çözümünde ve her yönlendirmede yerel ağ adreslerini reddeder. Gelen istek limiti Phase 6'dadır; o zamana kadar API internete açılmamalıdır.
