# Veri modeli

Uygulamanın sakladığı her şey bu dosyada. Web (`apps/web`, `packages/shared`) ve mobil (`mobile/`, Flutter) aynı anahtarları ve aynı JSON şeklini kullanıyor. Kurallar `contract/fixtures/` altındaki örneklerle iki tarafta da test ediliyor (bkz. [Sözleşme testleri](#sözleşme-testleri)).

Kaynak dosyalar:

| | TypeScript (web) | Dart (mobil) |
|---|---|---|
| Tipler | `packages/shared/types.ts` | `mobile/lib/features/*/domain/*.dart` |
| Okuma ve temizleme | `packages/shared/model.ts`, `settings.ts` | her modelin `tryFromJson` / `fromJson` metodu |
| Depolama | `apps/web/src/lib/storage.ts` (`localStorage`) | `mobile/lib/core/storage/app_storage.dart` (`SharedPreferences`) |

## Genel kurallar

- **Zaman damgaları** (`createdAt`, `completedAt`, `endsAt`) ISO 8601 biçiminde ve UTC olarak yazılır: `2026-11-28T06:25:00.000Z`. Okurken ofsetli (`+03:00`) ya da ofsetsiz eski değerler de kabul edilir. Ofsetsiz bir değer yerel saat sayılır.
- **Gün anahtarları** (`completions`) `YYYY-MM-DD` biçiminde ve cihazın **yerel** takvimine göre tutulur, UTC'ye göre değil. Gece 00:30'da yapılan bir alışkanlık o günün tarihine yazılır.
- **ID'ler** opak metinlerdir. Yeni kayıtlarda biçim `<epoch ms>-<7 karakter>` (`createId()`), ama okurken herhangi bir boş olmayan metin kabul edilir. Sayı olarak saklanmış eski ID'ler metne çevrilir.
- **Bozuk kayıtlar** tek tek atlanır. Bir listede tek bir bozuk kayıt olması listenin geri kalanını silmez. Aynı ID'yi taşıyan ikinci kayıt atlanır.
- **Sayılar** izin verilen aralığa kırpılır. Tipi yanlış olan bir alan varsayılan değerine döner.

## Depolama anahtarları

| Anahtar | İçerik |
|---|---|
| `easy-pomodoro:settings` | [Settings](#settings) nesnesi |
| `easy-pomodoro:tasks` | [Task](#task) dizisi |
| `easy-pomodoro:habits` | [Habit](#habit) dizisi |
| `easy-pomodoro:sessions` | [SessionLog](#sessionlog) dizisi, eskiden yeniye |
| `easy-pomodoro:timer` | [TimerState](#timerstate) nesnesi |
| `easy-pomodoro:active-task` | Seçili görevin ID'si, JSON metni olarak (`"abc"`) |
| `easy-pomodoro:schema-version` | Saklanan veri düzeninin sürümü (şu an `2`) |
| `easy-pomodoro:theme-cache` | Sadece web. Sayfa ilk boyanmadan temayı uygulamak için önbellek (`lib/theme-boot.ts`). Veri değil, silinebilir |

## Settings

Ortak alanlar iki platformda aynı ad, aralık ve varsayılanla tutulur.

| Alan | Tip | Aralık | Varsayılan | Not |
|---|---|---|---|---|
| `focusMin` | int | 1–120 | 25 | Odak süresi, dakika |
| `shortBreakMin` | int | 1–60 | 5 | Kısa mola, dakika |
| `longBreakMin` | int | 1–60 | 15 | Uzun mola, dakika |
| `longBreakInterval` | int | 1–12 | 4 | Kaç odaktan sonra uzun mola. Dart'ta eski adı `longBreakEvery` |
| `autoStart` | bool | | true | Bir faz bitince sonrakini kendiliğinden başlat |
| `sound` | bool | | true | Faz bitince ses çal |
| `notifications` | bool | | true | Faz bitince bildirim göster |
| `theme` | `"system"` \| `"light"` \| `"dark"` | | web `light`, mobil `system` | Dart'ta alan adı `themeMode`, eski JSON anahtarı `themeMode` |
| `uiStyle` | metin | | `neo` | Web: `neo` `glass` `clay` `skeuo` `liquid` `flat`. Mobil: `neo` `skeuo` `glass` |
| `colorTheme` | metin | | web `ocean`, mobil `tomato` | Değer listesi platforma özel. Dart'ta alan adı `paletteId` |

Sadece bir platformda olan alanlar:

| Alan | Platform | Not |
|---|---|---|
| `customAccent` | web | `colorTheme: "custom"` için hex renk |
| `locale` | web | `"tr"` \| `"en"`. Mobil şimdilik sadece Türkçe |
| `soundType` | web | `"chime"` \| `"digital"` \| `"bird"` \| `"gong"` |
| `wakelock` | mobil | Odak sırasında ekranı açık tut |

Görsel varsayılanlar (`theme`, `colorTheme`) bilerek farklı. Her platform kendi tasarımıyla açılıyor.

## Task

| Alan | Tip | Zorunlu | Kural |
|---|---|---|---|
| `id` | string | evet | Boşsa kayıt atlanır |
| `title` | string | evet | Baştaki ve sondaki boşluk kırpılır. Boşsa kayıt atlanır |
| `completed` | bool | evet | Sadece `true` tamamlandı sayılır |
| `createdAt` | ISO UTC | evet | Yoksa `1970-01-01T00:00:00.000Z` |
| `estimatedPomodoros` | int | hayır | 1–20. `0` ya da alanın olmaması "belirtilmedi" demek; yazarken atlanır |
| `linkedHabitId` | string | hayır | Bu görev için bir odak bitince bu alışkanlık bugün için işaretlenir. Alışkanlık silinince bağlantı kaldırılır (mobil). Bağlantı silinmiş bir alışkanlığı gösteriyorsa yok sayılır |

## Habit

| Alan | Tip | Zorunlu | Kural |
|---|---|---|---|
| `id` | string | evet | |
| `title` | string | evet | Kırpılır. Boşsa kayıt atlanır |
| `emoji` | string | evet | Yoksa `✅` |
| `completions` | `YYYY-MM-DD[]` | evet | Yapıldığı yerel günler. Geçersiz değerler atılır, tekrarlar silinir, sıralanır |
| `createdAt` | ISO UTC | evet | Yoksa epoch |
| `targetPerWeek` | int | evet | 1–7. Yoksa 7, yani her gün |

### Seri (streak) kuralı

Seri, yapılan gün sayısıdır.

- Haftalık hedefi **N** olan bir alışkanlık, her takvim haftasında (Pazartesi–Pazar) **7 − N** güne kadar boş geçebilir ve seri bozulmaz. Boş geçilen günler seriyi yaşatır ama ona eklenmez.
- Bir haftadaki boş gün sayısı bu sınırı aşınca seri sıfırlanır.
- N = 7 ise her boş gün seriyi bozar.
- Bugün henüz yapılmadıysa bu, seriyi bozmaz, çünkü gün bitmedi.
- Gelecek tarihli işaretler sayılmaz.
- "En iyi seri" aynı kuralla hesaplanan en uzun seridir.

Örnek: hedef haftada 3 gün. Pazartesi, Çarşamba ve Cuma yapıldı, aradaki günler boş. Seri 3 olur, bozulmaz.

Kod: `getHabitStreaks()` (`packages/shared/habits.ts`) ve `Habit.streaks()` (`mobile/lib/features/habits/domain/habit.dart`).

## SessionLog

Tamamlanan her odak seansı bir kayıttır. Molalar kaydedilmez.

| Alan | Tip | Zorunlu | Kural |
|---|---|---|---|
| `id` | string | evet | Sayı olarak saklanmışsa metne çevrilir |
| `phase` | `"focus"` \| `"shortBreak"` \| `"longBreak"` | evet | Bilinmeyen değer `focus` olur. Şu an sadece `focus` yazılıyor |
| `durationSec` | int | evet | Seansın tam süresi. 0 ya da negatifse kayıt atlanır |
| `taskId` | string | hayır | Seans bittiğinde seçili olan görev. Görev sonradan silinmiş olabilir |
| `completedAt` | ISO UTC | evet | Fazın **gerçekten bittiği** an, uygulamanın bunu fark ettiği an değil. Yoksa kayıt atlanır |

Liste eskiden yeniye saklanır ve en fazla **10.000** kayıt tutulur (günde 8 seansla yaklaşık 3 yıl). Sınır aşılırsa en eskiler silinir.

## TimerState

Sayfa yenilense ya da uygulama kapansa bile zamanlayıcının kaldığı yerden devam etmesini sağlar.

| Alan | Tip | Kural |
|---|---|---|
| `phase` | `"focus"` \| `"shortBreak"` \| `"longBreak"` | Bilinmeyen değer `focus` olur |
| `status` | `"idle"` \| `"running"` \| `"paused"` | Bilinmeyen değer `idle` olur |
| `durationSec` | int | Fazın tam süresi. Faz başladığındaki ayara göre belirlenir |
| `remainingSec` | int | Kalan süre. `idle` iken her zaman `durationSec`, `paused` iken kalan süre (en fazla `durationSec`). `running` iken bilgi amaçlıdır, gerçek değer `endsAt`'ten hesaplanır |
| `endsAt` | ISO UTC \| null | Sadece `running` iken dolu. `running` olup `endsAt` değeri yoksa zamanlayıcı `idle`'a döner |
| `pomodoroCount` | int | Şimdiye kadar tamamlanan odak sayısı |

### Faz geçiş kuralı

- Odak bitince `pomodoroCount` bir artar. Yeni sayı `longBreakInterval`'a tam bölünüyorsa uzun mola, bölünmüyorsa kısa mola gelir.
- Atlanan (skip) odak sayılmaz ve kısa molaya geçilir.
- Her moladan sonra odak gelir.
- Ekrandaki "tur" bilgisi `(pomodoroCount % longBreakInterval) + 1` olarak hesaplanır.

Kod: `getNextPhase()` (`packages/shared/pomodoro.ts`) ve `TimerSession.nextPhase()` (`mobile/lib/features/timer/domain/timer_session.dart`).

### Eski düzenler

Okurken iki eski düzen otomatik olarak çevrilir:

| Eski alan | Nereden | Yeni karşılığı |
|---|---|---|
| `endTime` (epoch ms) | web | `endsAt` |
| `remainingMs` | web | `remainingSec` (yukarı yuvarlanır) |
| `startedAt` + `duration` | Flutter | `endsAt` = `startedAt` + `duration`; `durationSec` = `duration` |
| `pausedRemaining` | Flutter | `remainingSec` |
| `focusCompletedInCycle` | Flutter | kaldırıldı; tur bilgisi `pomodoroCount`'tan hesaplanıyor |

## Şema sürümü ve geçiş

`SCHEMA_VERSION` (TS) ve `AppStorage.schemaVersion` (Dart) şu an `2`. Sürüm 1, bu dosyadan önceki düzendi.

Uygulama açılırken saklanan sürüm güncelden küçükse her anahtar okunup güncel düzende yeniden yazılır, ardından sürüm kaydedilir. Web bunu `storage.ts` modülü yüklenince, mobil `bootstrap.dart` içinde `storage.migrate()` ile yapar.

Web'in yedek dosyası (`exportBackup`) `version: 2` taşır. `importBackup` hem 1 hem 2 sürümlü dosyaları kabul eder ve içeriği yukarıdaki kurallarla temizler.

## Sözleşme testleri

`contract/fixtures/` altındaki JSON dosyaları kuralların örnekleridir:

| Dosya | Ne kontrol ediyor |
|---|---|
| `next-phase.json` | Faz geçişleri ve uzun mola sayımı |
| `habit-streaks.json` | Seri ve en iyi seri, haftalık hedefle birlikte |
| `records.json` | Task, Habit, SessionLog, Settings ve TimerState kayıtlarının nasıl okunduğu, eski düzenler dahil |

Aynı dosyaları iki test okur:

- `npm test`: `packages/shared/contract.test.ts` (Vitest)
- `cd mobile && flutter test`: `mobile/test/contract_test.dart`

Bir taraf kuraldan saparsa o tarafın testi kırılır. CI (`.github/workflows/ci.yml`) iki testi de her push ve PR'da çalıştırır.

## Modeli değiştirirken

1. Bu dosyadaki tabloyu güncelle.
2. `contract/fixtures/` altına yeni kuralı gösteren bir örnek ekle.
3. TS tarafını (`types.ts`, `model.ts`) ve Dart tarafını (`domain/*.dart`) güncelle.
4. Saklanan düzen değiştiyse `SCHEMA_VERSION` ile `AppStorage.schemaVersion` değerlerini birlikte artır, eski düzeni okuma kodunu da ekle.
5. `npm test` ve `flutter test` komutlarının ikisinin de geçtiğini kontrol et.
