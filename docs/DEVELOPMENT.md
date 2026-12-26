# Kullanım ve geliştirme

## Günlük kullanım

| Dosya | Ne yapar |
|---|---|
| `GUNDEM.exe` (ya da masaüstündeki GUNDEM simgesi) | Sunucuyu arka planda başlatır, tarayıcıda `http://127.0.0.1:5173` adresini açar |
| `Gündem'i kapat.cmd` | Arka plandaki sunucuyu kapatır |
| `Telefon erişimi.cmd` | Evdeki Wi-Fi'dan erişimi açar ya da kapatır; yönetici izni ister |
| `Açılışta başlat.cmd` | Bilgisayar açılınca başlamayı açar ya da kapatır |

Hepsi `scripts/gundem.ps1` dosyasını çalıştırır. `GUNDEM.exe` proje klasöründe durmalıdır; başka bilgisayara kurmak için kurulum dosyasını kullanın. Kod değişince önce uygulamayı kapatıp yeniden derleyin:

```powershell
cd frontend; npm run build
cd ..\backend; cargo build --release

# Yalnızca launcher/ değişirse
cd ..\launcher; cargo build --release; copy target\release\GUNDEM.exe ..
```

Masaüstü simgesini yeniden oluşturmak için: `powershell -ExecutionPolicy Bypass -File scripts\gundem.ps1 shortcut`

## Kurulum dosyasını derlemek

```powershell
cd frontend; npm ci; cd ..
powershell -ExecutionPolicy Bypass -File scripts\paketle.ps1    # dist\GUNDEM-Kurulum.exe ve .zip
```

Yeni sürüm yayımlamak için `git tag v1.1.1` ve `git push origin v1.1.1` yeterlidir: `.github/workflows/release.yml` testleri çalıştırır, dosyayı derler ve Releases sayfasına koyar. README'deki indirme bağlantısı hep son sürümü verir.

Kurulu sürüm ile proje klasöründeki sürüm aynı adresi (5173) kullanır; aynı anda yalnızca biri çalışır.

## Geliştirme

Gerekenler: Node 22+, Rust (stable, MSVC) ve Windows'ta Visual Studio C++ Build Tools.

```powershell
# 1. terminal
cd backend
cargo run                 # http://127.0.0.1:8080

# 2. terminal
cd frontend
npm install
npm run dev               # http://127.0.0.1:5174
```

Ayarlar isteğe bağlıdır: `backend/.env.example` ve `frontend/.env.example` dosyalarını `.env` olarak kopyalayın.
Arayüzü `localhost` yerine `127.0.0.1` ile açın; `localhost` başka bir Vite projesine gidebilir.

## X (Twitter) trendleri

X yalnızca ücretli resmî API ile veri veriyor. Anahtarınız varsa `backend/.env` içine `X_BEARER_TOKEN=...` yazıp backend'i yeniden başlatın. Anahtar yalnızca backend'de kalır ve loglanmaz.

## İsteğe bağlı anahtarlar

Vizyondaki filmler için `TMDB_READ_TOKEN`, yapay zekâ özeti için `ANTHROPIC_API_KEY` satırını `backend/.env` içine yazıp uygulamayı kapatıp açın. Açıklamalar `backend/.env.example` içindedir.

## Kontroller

```powershell
cd backend;  cargo fmt --check; cargo clippy --all-targets -- -D warnings; cargo test
cd frontend; npm run lint; npm test; npm run build
```

Backend testleri internete çıkmaz; `backend/tests/fixtures` içindeki gerçek örnek yanıtları kullanır.

## Yeni haber akışı eklemek

`backend/src/providers/news/mod.rs` listesine bir satır ekleyin, kaynağı ve şartlarını `docs/API_SOURCES.md` dosyasına yazın.

## Takvimi güncellemek

Diyanet yeni yılın listesini yayımlayınca tarihleri `backend/data/calendar.json` içine ekleyin. Doğrulanmamış tarih eklemeyin.
