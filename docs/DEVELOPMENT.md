# Geliştirme

Gerekenler: Node 22+, Rust (stable, MSVC) ve Windows'ta Visual Studio C++ Build Tools.

```powershell
# 1. terminal
cd backend
cargo run                 # http://127.0.0.1:8080

# 2. terminal
cd frontend
npm install
npm run dev               # http://127.0.0.1:5173
```

Ayarlar isteğe bağlıdır: `backend/.env.example` ve `frontend/.env.example` dosyalarını `.env` olarak kopyalayın.
Arayüzü `localhost` yerine `127.0.0.1` ile açın; `localhost:5173` başka bir Vite projesine gidebilir.

## X (Twitter) trendleri

X yalnızca ücretli resmî API ile veri veriyor. Anahtarınız varsa `backend/.env` içine `X_BEARER_TOKEN=...` yazıp backend'i yeniden başlatın. Anahtar yalnızca backend'de kalır ve loglanmaz.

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
