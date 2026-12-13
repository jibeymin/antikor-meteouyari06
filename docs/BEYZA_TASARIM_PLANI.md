# Antikor MeteoUyarı 06 — Frontend & Tasarım Planı (Beyza İçin)

> Bu doküman, **Antikor MeteoUyarı 06** projesinin Vercel üzerinde yayınlanacak web arayüzünü kodlayacak olan **Beyza** için hazırlanmıştır. Backend (MGM veri botu, GitHub Actions otomasyonu, veri arşivi ve Vercel REST API uçları) hazır hale getirilmiştir. Frontend klasörleri boş iskelet olarak oluşturulmuştur; tasarım ve arayüz kodlaması tamamen sana aittir.

---

## 1. Proje Klasör Yapısı

```text
Antikor-Meteouyarı-06/
├── .github/workflows/
│   └── daily-fetch.yml          # [BACKEND] MGM verilerini günlük otomatik çeken GitHub botu
├── api/                         # [BACKEND] Vercel Serverless API uçları (App & Site buradan beslenir)
│   ├── _lib/data-loader.mjs
│   ├── ankara.mjs               # GET /api/ankara
│   ├── warnings.mjs             # GET /api/warnings
│   ├── history.mjs              # GET /api/history
│   └── health.mjs               # GET /api/health
├── data/                        # [VERİ ARŞİVİ] Botun güncellediği JSON & SVG dosyaları
│   ├── latest/
│   │   ├── ankara.json          # Ankara (06) 25 ilçe + bugün/yarın uyarı özetleri
│   │   ├── turkey.json          # Tüm Türkiye (81 il) aktif uyarıları ve özetleri
│   │   ├── towns.json           # Tüm il/ilçe koordinat ve plaka kataloğu
│   │   └── meta.json            # Son çekim zamanı, durum ve istatistikler
│   ├── history/
│   │   ├── index.json           # Arşivlenen tarihlerin listesi
│   │   └── YYYY-MM-DD.json      # Günlük tarihsel uyarı kayıtları
│   └── maps/
│       └── 90601.svg            # MGM'den alınan resmi Ankara (25 ilçe) SVG haritası
├── public/
│   ├── data/                    # [CDN] Vercel statik JSON/SVG kopyaları (/data/ankara.json vb.)
│   └── assets/                  # [BEYZA] İkon, logo, görsel ve statik medya dosyaları
│       ├── icons/
│       └── images/
├── src/
│   ├── backend/                 # [BACKEND] Scraper, normalizer ve bot scriptleri
│   └── frontend/                # [BEYZA] Senin tasarım ve arayüz kodlarını yazacağın alan
│       ├── layouts/             # Ortak sayfa şablonları (Header, Footer, Sidebar)
│       ├── pages/               # Ana sayfa, ilçe detay, Türkiye geneli, geçmiş arşiv
│       ├── components/          # Harita, uyarı kartları, gün seçici, filtreler, rozetler
│       ├── styles/              # CSS / Tailwind / SCSS tema ve renk tokenları
│       └── scripts/             # API fetch, harita etkileşimi, tema/durum yönetimi
├── docs/
│   └── BEYZA_TASARIM_PLANI.md   # Bu plan dokümanı
├── vercel.json                  # Vercel yönlendirme ve CORS ayarları
└── package.json
```

> **Not:** Eğer projeyi **Next.js** veya **Vite + React** ile geliştirmek istersen, `package.json` ve `vercel.json` yapılarını bozmadan `src/frontend` içinde ya da kök dizinde build adımını ekleyebilirsin; `/api/*` ve `/data/*` rotaları hem web sitesine hem de mobil/masaüstü uygulamalara açık kalmaya devam edecektir. Statik HTML/CSS/JS kullanacaksan dosyalarını `public/` (veya build çıktısı olarak `public/`) altına bağlayabilirsin.

---

## 2. Backend & API Sözleşmesi (Nereden Veri Çekeceksin?)

Frontend tasarımında hem **statik hızlı CDN JSON** dosyalarını hem de **filtreli Vercel API** uçlarını kullanabilirsin. CORS tüm uçlarda açıktır (`Access-Control-Allow-Origin: *`).

### A. Ankara Odaklı Endpoint (Ana Sayfa İçin Önerilen)
- **URL:** `GET /api/ankara` (veya statik: `GET /data/ankara.json`)
- **Opsiyonel Query Parametreleri:**
  - `?gun=1` (sadece Bugün), `?gun=2` (sadece Yarın), varsayılan: her ikisi
  - `?ilce=90614` veya `?ilce=Çankaya` (tek ilçe detayı döner)
  - `?live=1` (GitHub cache'i yerine doğrudan MGM'den anlık taze veri çeker)

**Örnek Yanıt Yapısı (`/api/ankara`):**
```json
{
  "generatedAt": "2026-12-13T21:55:00.000Z",
  "province": {
    "ilPlaka": 6,
    "il": "Ankara",
    "merkezId": 90601,
    "districtCount": 25
  },
  "today": {
    "day": 1,
    "label": "Bugün",
    "maxLevel": "green",
    "maxLevelCode": 0,
    "activeAlertCount": 0,
    "summaryByLevel": { "green": 25, "yellow": 0, "orange": 0, "red": 0 },
    "alerts": [],
    "districts": [
      {
        "merkezId": 90601,
        "il": "Ankara",
        "ilce": "Keçiören",
        "enlem": 39.9727,
        "boylam": 32.8637,
        "level": "green",
        "levelCode": 0,
        "levelLabel": "Tehlike Yok",
        "colorHex": "#1DCE7D",
        "weathers": [],
        "alerts": []
      }
    ]
  },
  "tomorrow": { "..." : "today ile aynı şema" }
}
```

### B. Türkiye Geneli & Filtreli Uyarı Endpoint'i
- **URL:** `GET /api/warnings` (veya statik: `GET /data/turkey.json`)
- **Query Parametreleri:**
  - `?gun=1` veya `?gun=2`
  - `?ilPlaka=6` veya `?il=Ankara`
  - `?merkezId=90601`
  - `?level=yellow` | `orange` | `red`
  - `?live=1`

### C. Geçmiş Tarih Arşivi
- **Liste:** `GET /api/history` -> mevcut tarihlerin listesi (`["2026-12-13", ...]`)
- **Belirli Gün:** `GET /api/history?date=2026-12-13` -> o güne ait tüm snapshot

### D. Sağlık / Son Güncelleme Bilgisi
- **URL:** `GET /api/health` -> botun en son ne zaman çalıştığı, aktif uyarı sayıları.

### E. Ankara SVG Haritası
- **URL:** `GET /data/maps/90601.svg`
- SVG içerisindeki her `<path>` / `<polygon>` elemanının `id` niteliği ilçenin `merkezId` değeridir (`90601` Keçiören, `90614` Çankaya, `90625` Gölbaşı vb.).
- JavaScript ile `document.getElementById(district.merkezId)` seçilerek `district.colorHex` ile boyanabilir, üzerine gelince `tooltip` açılabilir, tıklanınca ilçe detay kartı gösterilebilir.

---

## 3. MGM Resmi Renk Kodları & Uyarı Seviyeleri

Tasarım dilinde MGM'nin resmi renk kodlarıyla tutarlı ama modern/okunabilir bir palet (örneğin koyu/açık mod uyumlu kart vurguları) kullanman önerilir:

| Kod (`levelCode`) | Anahtar (`level`) | Türkçe Başlık (`levelLabel`) | Resmi Hex Rengi | Anlamı |
|---|---|---|---|---|
| `0` | `green` | Tehlike Yok | `#1DCE7D` | Meteorolojik uyarı yapılmamıştır |
| `1` | `yellow` | Az Tehlikeli | `#F7F739` | Hava durumu potansiyel tehlikelidir |
| `2` | `orange` | Tehlikeli | `#FFC757` | Hava durumu tehlikelidir (hasar/kayıp riski) |
| `3` | `red` | Çok Tehlikeli | `#F94B65` | Çok kuvvetli meteorolojik hadise beklenmektedir |

> **Kontrast İpucu:** Sarı (`#F7F739`) ve Turuncu (`#FFC757`) üzerinde beyaz metin okunmaz; koyu metin (`#111827`) kullanılmalıdır. Kırmızı ve Yeşil üzerinde kontrast testi yapılmalıdır.

---

## 4. Hadise (Hava Olayı) Kodları Sözlüğü

Backend tarafından dönen `weather` / `weathers` dizisindeki olası değerler:

| Kod | Türkçe Adı | Önerilen İkon Teması |
|---|---|---|
| `cold` | Soğuk | Termometre (düşük) / Buz kristali |
| `hot` | Sıcak | Güneş / Yüksek termometre |
| `fog` | Sis | Sis çizgileri |
| `agricultural` | Zirai Don | Yaprak + don |
| `ice` | Buzlanma ve Don | Buz küpü / kaygan yol |
| `dust` | Toz Taşınımı | Rüzgar + toz parçacıkları |
| `snowmelt` | Kar Erimesi | Eriyen kar / su damlası |
| `avalanche` | Çığ | Dağ + düşen kar |
| `snow` | Kar | Kar tanesi |
| `thunderstorm` | Gökgürültülü Sağanak Yağış | Bulut + şimşek + yağmur |
| `wind` | Rüzgar | Rüzgar dalgası |
| `rain` | Yağmur | Yağmur bulutu |

---

## 5. Önerilen Sayfalar & UI Bileşenleri

### 1. Ana Dashboard (Ankara 06 Odaklı)
- **Üst Durum Barı (Hero Banner):**
  - Ankara genelindeki en yüksek uyarı seviyesini gösteren canlı durum rozeti ("Ankara Genel Durumu: Tehlike Yok / Sarı / Turuncu / Kırmızı").
  - **Bugün (Gün 1)** / **Yarın (Gün 2)** geçiş sekmeleri.
  - Son güncelleme zamanı (`generatedAt` -> TR saatiyle formatlı) ve "Canlı Yenile (`?live=1`)" butonu.
- **İnteraktif Ankara İlçe Haritası:**
  - `90601.svg` haritasının ilçelere göre dinamik renklendirilmesi.
  - Hover'da ilçe adı + uyarı rengi + hadise ikonları tooltip'i.
  - Tıklamada ilçe detay paneli / drawer açılması.
- **Özet Sayaç Kartları (KPI):**
  - 25 ilçe dağılımı: Kaç ilçe Yeşil, Sarı, Turuncu, Kırmızı.
  - Aktif uyarı metinleri listesi (uyarı varsa `text`, `begin` - `end` saat aralığı, etkilenen ilçeler listesi).
- **25 İlçe Grid / Arama & Filtre Listesi:**
  - İlçe adına göre hızlı arama (Keçiören, Çankaya, Yenimahalle, Mamak, Etimesgut, Sincan, Gölbaşı...).
  - Seviyeye göre filtreleme (Tümü / Uyarı Olanlar).

### 2. İlçe Detay Görünümü (Modal veya `/ilce/[id]`)
- Seçilen ilçenin adı, koordinatları (`enlem`, `boylam`), aktif uyarı seviyesi.
- Başlangıç (`begin`) ve bitiş (`end`) zamanları (TR saat dilimi `Europe/Istanbul`).
- MGM resmi uyarı metni (`text`) ve hadise ikonları.
- Bugün ve Yarın karşılaştırması.

### 3. Türkiye Geneli Görünümü (Opsiyonel Sekme / Sayfa)
- `/api/warnings` üzerinden Türkiye'de o gün aktif uyarısı bulunan tüm illeri ve ilçeleri listeleyen tablo/kart görünümü.
- "Şu an Türkiye'de aktif uyarı bulunan iller" özeti (ör. sadece uyarı olan iller öne çıkarılır).

### 4. Geçmiş Uyarı Arşivi (Timeline)
- `/api/history` üzerinden geçmiş günlerde Ankara'da veya Türkiye'de hangi uyarıların verildiğini gösteren takvim/liste görünümü.

### 5. Geliştirici / Mobil App API Bilgi Kartı (Footer veya Modal)
- Diğer uygulamaların ("applerin") bağlanabilmesi için JSON uçlarının (`/api/ankara`, `/api/warnings`, `/data/ankara.json`) kısa dokümantasyonu / kopyalanabilir endpoint butonları.

---

## 6. Tasarım & UX İlkeleri (Checklist)

- [ ] **Mobil Öncelikli (Responsive):** Mobilde harita dokunmatik uyumlu olmalı, haritanın hemen altında ilçe listesi kolayca taranabilmeli.
- [ ] **Empty State (Uyarı Yok Durumu):** Ankara'da uyarı yoksa boş ekran yerine güven veren bir "Tehlike Yok — Tüm 25 ilçede aktif meteorolojik uyarı bulunmuyor" durumu tasarlanmalı.
- [ ] **Loading & Error State:** Veri yüklenirken skeleton loader; MGM/API erişilemezse kullanıcı dostu hata/yeniden dene kartı.
- [ ] **Saat Dilimi:** API tarihleri ISO-8601 UTC (`...Z`) formatındadır; arayüzde mutlaka `Europe/Istanbul` (`tr-TR`) olarak gösterilmelidir.
- [ ] **Erişilebilirlik (a11y):** Renk körlüğü için uyarı seviyeleri sadece renkle değil, mutlaka **etiket + ikon** ile birlikte gösterilmelidir.

---

## 7. Ankara (06) 25 İlçe Referans Listesi

`90601` Keçiören, `90602` Mamak, `90603` Sincan, `90604` Kahramankazan, `90605` Akyurt, `90606` Etimesgut, `90607` Evren, `90608` Pursaklar, `90609` Altındağ, `90610` Ayaş, `90611` Bala, `90612` Beypazarı, `90613` Çamlıdere, `90614` Çankaya, `90615` Çubuk, `90616` Elmadağ, `90617` Güdül, `90618` Haymana, `90619` Kalecik, `90620` Kızılcahamam, `90621` Nallıhan, `90622` Polatlı, `90623` Şereflikoçhisar, `90624` Yenimahalle, `90625` Gölbaşı.
