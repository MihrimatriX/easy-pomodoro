# Easy Productivity

Odaklan, alışkanlık kazan, ilerlemeni gör.

![Easy Productivity ana sayfa](image.png)

Canlı sürüm: https://mihrimatrix.github.io/easy-pomodoro/

Pomodoro zamanlayıcı, görev listesi ve alışkanlık takibini tek ekranda toplayan küçük bir üretkenlik uygulaması. Odak seansı başlatırsın, görevlere kaç pomodoro süreceğini yazarsın, günlük rutinlerini işaretlersin ve istatistik ekranından nasıl gittiğine bakarsın.

Hesap, bulut ya da reklam yok. Her şey cihazında kalıyor.

Uygulama web, masaüstü ve mobilde "Easy Productivity" adıyla görünüyor. Repo, npm paketleri ve depolama anahtarları teknik nedenlerle `easy-pomodoro` adını koruyor.

Varsayılan görünüm mavi-beyaz bir neomorphism (soft UI) teması. Ayarlardan başka yüzey stillerine ve karanlık moda geçebilirsin.

| | |
|---|---|
| Odak | Klasik pomodoro döngüsü: odak, kısa mola, uzun mola |
| Plan | Görevlere tahmini pomodoro hedefi |
| Alışkanlık | Günlük işaretleme, seri takibi, heatmap |
| Gizlilik | Hesap yok, bulut yok, reklam yok |

## Teknoloji

Proje bir npm workspaces monoreposu. Ortak iş mantığı `packages/shared` altında duruyor.

| Katman | Teknoloji |
|--------|-----------|
| Web / PWA | Next.js 16 + React 19, `apps/web` |
| Mobil | Flutter, `mobile/` (npm workspace'in dışında) |
| Masaüstü | Electron, `apps/desktop` (web'i `localhost:3000` üzerinden açar) |
| Ortak mantık | TypeScript, `packages/shared` |

`packages/shared` web ve masaüstünün ortak TypeScript mantığı (zamanlayıcı, alışkanlık ve tarih hesapları). Flutter uygulaması aynı veri modelini Dart'ta ayrıca uyguluyor.

Masaüstü için Tauri yerine Electron seçildi, çünkü geliştirme makinesinde Rust/`cargo` kurulu değildi. İstenirse ileride `apps/desktop` yerine Tauri eklenebilir.

```
easy-pomodoro/
├── apps/web/         Next.js 16, React 19, Tailwind 4
├── apps/desktop/     Electron kabuğu
├── mobile/           Flutter uygulaması
├── packages/shared/  Platformdan bağımsız TypeScript mantık
└── package.json      npm workspaces
```

## Kurulum

Node.js 26 LTS öneriliyor (CI ve Docker bu sürümü kullanıyor), en az Node.js 22 ve npm 10 gerekiyor. Mobil için Flutter 3.50+ ile Android Studio ya da Xcode lazım.

```powershell
git clone https://github.com/MihrimatriX/easy-pomodoro.git
cd easy-pomodoro
npm install
```

### Web

```powershell
npm run dev
```

Tarayıcıda http://localhost:3000 adresini aç.

Production build ve sunucu:

```powershell
npm run build
npm start
```

### Web (Docker)

Docker imajı sadece Next.js web uygulamasını çalıştırıyor:

```powershell
docker compose up --build
```

Uygulama http://localhost:4523 adresinde açılır (compose `4523:3000` eşlemesini kullanıyor). Durdurmak için `docker compose down`.

Canlı alan adı için `.env` dosyasına `NEXT_PUBLIC_SITE_URL=https://ornek.com` yaz. Open Graph, sitemap ve JSON-LD bu adresi kullanıyor. Docker imajı değeri build sırasında içine gömüyor, o yüzden build argümanı olarak da ver: `docker compose build --build-arg NEXT_PUBLIC_SITE_URL=...`

### GitHub Pages

`main` dalına her push'ta `.github/workflows/pages.yml` çalışıyor. Web uygulamasını statik HTML olarak export ediyor (`apps/web/out`) ve GitHub Pages'e yüklüyor.

İlk kurulumda bir kere yapman gereken şey: repo ayarlarında Settings → Pages → Source kısmını **GitHub Actions** yap.

Workflow iki ortam değişkenini `actions/configure-pages` çıktısından alıyor:

| Değişken | github.io'da | Özel alan adında |
|----------|--------------|------------------|
| `NEXT_PUBLIC_BASE_PATH` | `/easy-pomodoro` | boş |
| `NEXT_PUBLIC_SITE_URL` | `https://mihrimatrix.github.io/easy-pomodoro` | alan adı |

Statik build'i yerelde denemek için:

```bash
STATIC_EXPORT=1 npm run build
npx serve apps/web/out
```

`public/` altındaki bir dosyaya kodda elle yol yazıyorsan başına `BASE_PATH` ekle (`apps/web/src/lib/seo.ts`). Eklemezsen github.io'da o dosya 404 verir.

### Mobil (Flutter)

```bash
cd mobile
flutter pub get
flutter run
```

Ayrıntılar, geliştirme bayrakları ve testler `mobile/README.md` içinde.

### Masaüstü (Electron)

```powershell
npm run desktop
```

Web sunucusu çalışmıyorsa script onu da başlatıyor.

Service worker sadece web production build'inde (GitHub Pages dahil) açık. Electron'da kapalı.

## Özellikler

| Özellik | Web | Mobil |
|---------|:---:|:-----:|
| Pomodoro zamanlayıcı (3 faz) | ✅ | ✅ |
| Arka planda da doğru kalan sayaç (`endTime`) | ✅ | ✅ |
| Görev ekleme, düzenleme, silme | ✅ | ✅ |
| Alışkanlık takibi | ✅ | ✅ |
| Görevi alışkanlığa bağlama | — | ✅ |
| İstatistikler / geçmiş | ✅ | ✅ |
| Yüzey stilleri + karanlık mod | 6 stil | 3 stil + palet |
| TR / EN | ✅ | sadece TR |
| Ses + bildirim | ✅ | ✅ |
| PWA / offline cache | ✅ | — |
| Veri dışa/içe aktarma ve sıfırlama | ✅ | — |

Mobil sütunu Flutter uygulamasını (`mobile/`) gösteriyor.

## Tasarım

Varsayılan tema açık modda neomorphism ve mavi-beyaz palet.

| Token | Değer | Kullanım |
|-------|-------|----------|
| Arka plan | `#e8eef8` | Ana canvas |
| Vurgu | `#2563eb` | Butonlar, aktif durumlar |
| Metin | `#1e3a5f` | Başlıklar, gövde |
| Kısa mola | `#14b8a6` | Faz rengi |
| Uzun mola | `#6366f1` | Faz rengi |

Web CSS'i `apps/web/src/app/globals.css` dosyasında, stil token'ları `apps/web/src/app/ui-styles.css` içinde.

### Tema geçişleri (web)

Tema, `<html>` üzerindeki CSS değişkenleri ile `data-ui-style` ve `data-theme` özniteliklerinden oluşuyor (`apps/web/src/lib/theme.ts`).

Son seçilen tema `localStorage`'a yazılıyor. `<head>` içindeki küçük boot script (`lib/theme-boot.ts`) onu ilk boyamadan önce uyguluyor. Böylece sayfa yenilenince varsayılan neo tema bir anlığına görünüp kaybolmuyor.

Stil, mod ya da palet değişince `runThemeSwitch()` hepsini tek adımda uyguluyor. Geçiş boyunca öğe animasyonları donduruluyor, çünkü gradyan, iç gölge ve `backdrop-filter` ara değerlenemiyor ve yüzeyler yarım kalmış gibi görünüyordu. Tarayıcı View Transitions destekliyorsa tıklanan noktadan dairesel bir geçiş yapılıyor. `prefers-reduced-motion` açıksa tema anında değişiyor.

Flutter tarafındaki karşılığı `mobile/README.md` içindeki "Yüzey stilleri" bölümünde.

## Komutlar

| Komut | Ne yapar |
|-------|----------|
| `npm run dev` | Web geliştirme sunucusu |
| `npm run build` | Web production build |
| `npm run start` | Web production sunucusu |
| `npm run lint` | ESLint (web) |
| `npm test` | Ortak veri kuralı testleri (Vitest) |
| `npm run desktop` | Electron, gerekirse Next.js ile birlikte |
| `npm run docker:up` | Web'i Docker Compose ile ayağa kaldırır |
| `npm run docker:down` | Compose'u durdurur |

## SEO

Kanonik adres `NEXT_PUBLIC_SITE_URL` (sonunda `/` olmadan). Tanımlı değilse `http://localhost:3000` kullanılıyor.

| Yol | İçerik |
|-----|--------|
| `/` | `title`, description, canonical, Open Graph, Twitter card, JSON-LD |
| `/opengraph-image` | 1200×630 paylaşım görseli |
| `/twitter-image` | Twitter kart görseli |
| `/robots.txt` | Tarama kuralları ve sitemap |
| `/sitemap.xml` | Ana URL |

## PWA olarak yükleme

Chrome'da siteyi aç (canlı sürüm ya da `npm run build && npm start`), menüden **Yükle** veya **Ana ekrana ekle**'yi seç. iOS Safari'de Paylaş → **Ana Ekrana Ekle**.

## Geliştirici notları

İş mantığı `packages/shared` altına gidiyor. Web arayüzü `apps/web/src`, mobil uygulama `mobile/` (Flutter) içinde. Web'de neomorphism için hazır sınıfları kullan (`neo-surface`, `neo-inset` vb.).

### Veri modeli

Saklanan her kayıt (ayarlar, görevler, alışkanlıklar, seanslar, zamanlayıcı) [DATA_MODEL.md](DATA_MODEL.md) içinde tablo olarak anlatılıyor. Web (TypeScript) ve mobil (Dart) aynı anahtarları ve aynı JSON şeklini kullanıyor.

İki tarafın aynı kurallara uyduğunu `contract/fixtures/` altındaki örnekler kontrol ediyor. Aynı dosyaları iki test birden okuyor:

```bash
npm test                     # packages/shared/contract.test.ts
cd mobile && flutter test    # mobile/test/contract_test.dart
```

Modeli değiştirirken DATA_MODEL.md sonundaki adımları izle. CI (`.github/workflows/ci.yml`) her PR'da web için lint, test ve build, mobil için analyze ve test çalıştırıyor.

## Gizlilik

Uygulama tamamen yerel çalışıyor. Hesap ya da kayıt yok, veriler hiçbir sunucuya gitmiyor, analitik veya izleme SDK'sı ve üçüncü taraf API çağrısı yok.

Web verileri `localStorage`'da, mobil veriler `SharedPreferences`'ta tutuluyor. Tarayıcı ya da uygulama verilerini temizlersen kayıtlar da silinir.
