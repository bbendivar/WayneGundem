# GÜNDEM

Haberleri, döviz ve altını, maçları, ücretsiz oyunları, hava durumunu, depremleri, dizileri ve daha fazlasını tek sayfada toplayan, Türkçe ve kişisel bir gündem uygulaması. Windows'ta kendi bilgisayarınızda çalışır, tarayıcıda açılır. Üyelik, reklam ve zorunlu API anahtarı yoktur.

## İndir

### [⬇ GÜNDEM'i indir (zip)](https://github.com/bbendivar/WayneGundem/releases/latest/download/GUNDEM-Kurulum.zip)

64 bit Windows 10 veya 11 ve internet bağlantısı yeterlidir. Zip istemezseniz [exe dosyasını doğrudan indirebilirsiniz](https://github.com/bbendivar/WayneGundem/releases/latest/download/GUNDEM-Kurulum.exe). [Bütün sürümler](https://github.com/bbendivar/WayneGundem/releases)

1. Zip dosyasını indirip açın, içindeki `GUNDEM-Kurulum.exe` dosyasına çift tıklayın.
2. Windows **"Bilgisayarınızı korudu"** uyarısı gösterebilir, çünkü dosyanın ücretli bir imza sertifikası yok. Devam etmek isterseniz **Ek bilgi → Yine de çalıştır** deyin. İsterseniz kurulum dosyasını [kaynak koddan kendiniz derleyin](docs/DEVELOPMENT.md#kurulum-dosyasını-derlemek).
3. Kurulum bitince GÜNDEM tarayıcıda açılır ve masaüstüne **GUNDEM** simgesi gelir.

Yönetici izni istemez. Dosyalar `%LOCALAPPDATA%\Programs\GUNDEM` klasörüne kurulur.

![Depremler sayfası](docs/images/depremler.png)

## Neler var

| Sayfa | İçerik |
|---|---|
| **Ana sayfa** | Seçtiğiniz bölümler, istediğiniz sırada ve görünümde |
| **Günün özeti** | Günün öne çıkanları tek ekranda |
| **Haberler** | Türkiye, dünya, ekonomi, spor, sağlık, kültür, bilim, teknoloji ve oyun haberleri. Aynı olayı anlatan haberler birleştirilebilir |
| **Keşfet, Sosyal medya** | Birden çok kaynakta geçen konular, Türkiye'de yükselen aramalar, Bluesky ve Mastodon trendleri |
| **Yapay zekâ** | Model sıralamaları, yeni çıkan modeller ve fiyatları |
| **Oyunlar** | Ücretsiz oyunlar, indirimler, yeni çıkanlar ve mağaza fiyatları |
| **Ekonomi** | TCMB kurları, gram altın ve gümüş, fiyat grafiği |
| **Spor** | Futbol, basketbol ve voleybol fikstürü, sonuçlar, yayıncı kanallar, puan durumu, Formula 1 |
| **Film ve dizi** | Türk televizyonunda haftanın dizileri ve filmler. YouTube bağlantısı yalnızca resmî kanal ya da resmî fragman bilindiğinde çıkar |
| **YouTube** | Eklediğiniz kanalların son videoları |
| **Depremler** | AFAD'ın son üç gündeki kayıtları zaman çizgisinde, büyüklüğe göre süzülebilir |
| **Astroloji** | Burcunuz için günlük, haftalık ve yıllık yorum, gezegenlerin şu anki yeri. Eğlence içindir |
| **Takvim, Etkinlikler** | Tatiller, dinî ve özel günler, konferanslar, kültür sanat duyuruları |
| **Kaydedilenler, Arama** | Sonra oku listesi ve bütün bölümlerde arama |

![Formula 1 sayfası](docs/images/formula-1.png)

## Nasıl kullanılır

**Açmak:** Masaüstündeki GUNDEM simgesine çift tıklayın. Tarayıcıda `http://127.0.0.1:5173` açılır. Tarayıcı sekmesini kapatmak uygulamayı durdurmaz; arka planda çalışmayı sürdürür.

**Ana sayfayı düzenlemek:** **Özelleştir** düğmesine basın.

- Bölümleri gizleyin, gösterin, sırasını değiştirin.
- Bir bölüme tıklayıp genişliğini, liste/kart/slider görünümünü, resimlerini ve öğe sayısını seçin.
- Dövizde yalnızca istediğiniz kurları, maçlarda yalnızca istediğiniz lig ve takımları gösterin.
- Herhangi bir sitenin RSS akışını ekleyin.
- Hazır düzenlerden biriyle başlayın: Genel, Sabah, Oyun, Spor.

**Ayarlar sayfası:** Sol menüdeki sayfaları, haber kategorilerini ve kaynakları tek tek açıp kapatın.

![Ayarlar sayfası](docs/images/ayarlar.png)

**Kurulum klasöründeki dosyalar** (`Win + R` ile `%LOCALAPPDATA%\Programs\GUNDEM` yazıp açabilirsiniz):

| Dosya | Ne yapar |
|---|---|
| `GUNDEM.exe` | Uygulamayı açar |
| `Gündem'i kapat.cmd` | Arka plandaki uygulamayı kapatır |
| `Açılışta başlat.cmd` | Bilgisayar açılınca başlamayı açar; yeniden çalıştırınca kapatır |
| `Telefon erişimi.cmd` | Evdeki Wi-Fi'dan telefonla açmayı sağlar; yeniden çalıştırınca kapatır |
| `GÜNDEM'i kaldır.cmd` | Uygulamayı bilgisayardan kaldırır |

**Telefondan açmak:** `Telefon erişimi.cmd` yönetici izni ister ve bağlı olduğunuz ağı Windows'ta "Özel ağ" yapar. Bunu yalnızca güvendiğiniz ev ağında kullanın: aynı ağdaki cihazlar uygulamayı parolasız açabilir. İnternetten erişilmez, bilgisayarın açık kalması gerekir.

**Güncellemek:** Yeni zip dosyasını indirip içindeki `GUNDEM-Kurulum.exe` dosyasını çalıştırın. Ayarlarınız ve `.env` dosyanız korunur. Uygulama kendi kendine güncellenmez.

## İsteğe bağlı anahtarlar

Uygulama anahtarsız çalışır. Üç ek özellik için kendi anahtarınızı kullanabilirsiniz:

| Özellik | Ayar | Ücret |
|---|---|---|
| Vizyondaki filmler ve resmî fragmanları | `TMDB_READ_TOKEN` | Kişisel kullanımda ücretsiz |
| Yapay zekâ ile günün özeti | `ANTHROPIC_API_KEY` | Kullandıkça ödenir |
| X (Twitter) Türkiye trendleri | `X_BEARER_TOKEN` | Kullandıkça ödenir |

Kurulum klasöründeki `.env.example` dosyasını `.env` adıyla kopyalayın, anahtarı ilgili satıra yazın, GÜNDEM'i kapatıp açın. Anahtarların nereden alınacağı dosyanın içinde yazar. `.env` dosyanızı kimseyle paylaşmayın. Bu üç özellik gerçek anahtarla henüz denenmedi.

## Gizlilik

- Uygulamanın hesabı, sunucusu, reklamı ve kullanım takibi yoktur.
- Ayarlarınız ve kaydettikleriniz tarayıcınızda durur. Ayarlardan dosyaya yedekleyebilirsiniz. Tarayıcı verilerini silerseniz yedeğiniz yoksa kaybolurlar.
- Veriler kaynakların kendi sunucularından, sizin internet bağlantınızla alınır; bu siteler IP adresinizi görebilir. Hava durumu için seçtiğiniz şehrin konumu Open-Meteo'ya, aradığınız oyunun adı Steam ve CheapShark'a gider.
- Yapay zekâ özetini açarsanız haber başlıkları Anthropic'e gönderilir.

## Bilmeniz gerekenler

- Bir kaynak yanıt vermezse yalnızca o bölüm etkilenir ve bu ekranda yazar. Uygulama eksik veriyi uydurmaz.
- Maçlar ilk açılışta 3-4 dakikada, puan durumu 5-10 dakikada tamamlanır; ücretsiz kaynak hızlı isteğe izin vermiyor.
- Kanal bilgisi ligin yayıncısıdır, tek tek maçın kanalı değildir.
- Steam ve mağaza fiyatları dolar cinsindendir.
- Kur alarmı ve bildirimler yalnızca GÜNDEM bir sekmede açıkken çalışır.
- Kurlar ve fiyatlar bilgi içindir, yatırım tavsiyesi değildir.

**Açılmıyorsa:** 5173 numaralı bağlantı noktasını başka bir program kullanıyor olabilir. O programı kapatıp yeniden deneyin. Ayrıntı kurulum klasöründeki `gundem-hata.log` dosyasındadır.

## Veri kaynakları

Haberlerin, görsellerin ve verilerin hakları kaynaklarına aittir; her öğe özgün sayfasına bağlanır. Bazı kaynaklar yalnızca **kişisel ve ticari olmayan** kullanıma izin verir (örneğin NTV ve Open-Meteo). Uygulamayı herkese açık bir site olarak yayımlamadan önce [kaynak listesini ve koşullarını](docs/API_SOURCES.md) okuyun.

## Geliştiriciler için

Backend Rust (Axum), arayüz React ve TypeScript ile yazılmıştır; veritabanı yoktur.

- [Derleme ve geliştirme](docs/DEVELOPMENT.md)
- [Mimari](docs/ARCHITECTURE.md)
- [API](docs/API_DOCUMENTATION.md)
- [Yol haritası](docs/ROADMAP.md)
- [Son durum](SESSION.md)
