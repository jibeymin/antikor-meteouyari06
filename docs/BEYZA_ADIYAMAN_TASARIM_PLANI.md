# Antikor MeteoUyarı — Adıyaman (02) Frontend & Tasarım Planı (Beyza İçin)

> Bu doküman, mevcut **Ankara (06)** sistemine ek olarak **Adıyaman (02)** ilinin MGM MeteoUyarı verilerini arayüze eklemesi için **Beyza** adına hazırlanmıştır.
> **Kritik Kural:** Ankara (`/api/ankara`, `/data/ankara.json`, `validateAnkaraData`, Ankara 25 ilçe yapısı) olduğu gibi korunmuştur ve dış uygulamalar aktif olarak buradan veri çekmektedir. Ankara akışına zarar verecek hiçbir kırıcı değişiklik yapılmamalıdır.

---

## 1. Backend Tarafında Hazır Olan Yeni Kaynaklar

Bot (`src/backend/bot.mjs`) artık hem **Ankara (06)** hem de **Adıyaman (02)** verilerini aynı anda çekip aşağıdaki uçlara yazar:

| Amaç | Dinamik API (Vercel) | Statik CDN Dosyası | Açıklama |
|---|---|---|---|
| Adıyaman Uyarıları | `GET /api/adiyaman` | `GET /data/adiyaman.json` | Adıyaman'ın 9 ilçesi + Bugün/Yarın uyarıları |
| Adıyaman Tek İlçe | `GET /api/adiyaman?gun=1&ilce=90210` | — | `ilce` için `90201`, `Kahta`, `Adıyaman Merkez` veya `Merkez` kabul eder |
| Canlı MGM Verisi | `GET /api/adiyaman?live=1` | — | Cache yerine doğrudan MGM servisinden anlık veri çeker |
| Adıyaman SVG Haritası | — | `GET /data/maps/90201.svg` | MGM'den alınan resmi 9 ilçeli Adıyaman SVG haritası |
| Sistem Özeti / Sağlık | `GET /api/health` | `GET /data/meta.json` | Mevcut `ankara` ve `turkey` yanına `adiyaman` özeti eklendi |
| Tarihsel Arşiv | `GET /api/history?date=YYYY-MM-DD` | `GET /data/history-index.json` | Günlük kayıtlarda `adiyaman` nesnesi + index özet alanları eklendi |
| Türkiye Filtresi | `GET /api/warnings?ilPlaka=2` | `GET /data/turkey.json` | Türkiye geneli uç noktasından da Adıyaman filtrelenebilir |

### Örnek `/api/adiyaman` Yanıt Şeması

Şema, `/api/ankara` ile **birebir aynıdır**; sadece il bilgileri ve ilçe sayısı (`9`) farklıdır:

```json
{
  "generatedAt": "2026-12-15T23:55:00.000Z",
  "date": "2026-12-16",
  "mode": "cached",
  "sourceUrl": "https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90201&Gun=1",
  "province": {
    "ilPlaka": 2,
    "il": "Adıyaman",
    "merkezId": 90201,
    "districtCount": 9
  },
  "today": {
    "day": 1,
    "label": "Bugün",
    "maxLevel": "green",
    "maxLevelCode": 0,
    "maxLevelLabel": "Tehlike Yok",
    "colorHex": "#1DCE7D",
    "activeAlertCount": 0,
    "affectedDistrictCount": 0,
    "summaryByLevel": { "green": 9, "yellow": 0, "orange": 0, "red": 0 },
    "alerts": [],
    "districts": [
      {
        "merkezId": 90201,
        "ilPlaka": 2,
        "il": "Adıyaman",
        "ilce": "Adıyaman Merkez",
        "enlem": 37.7365,
        "boylam": 38.4732,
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

---

## 2. Adıyaman (02) — 9 İlçe Referans Tablosu & Dikkat Edilecek Noktalar

| `merkezId` | API İlçe Adı (`ilce`) | SVG `name` Özelliği (`90201.svg`) |
|---|---|---|
| `90201` | Adıyaman Merkez | `Merkez` |
| `90202` | Samsat | `Samsat` |
| `90203` | Sincik | `Sincik` |
| `90204` | Tut | `Tut` |
| `90206` | Besni | `Besni` |
| `90207` | Çelikhan | `Çelikhan` |
| `90208` | Gerger | `Gerger` |
| `90209` | Gölbaşı | `Gölbaşı` |
| `90210` | Kahta | `Kahta` |

> **Önemli Teknik Notlar:**
> 1. **9 İlçe Sayısı ve Atlanan ID:** MGM sisteminde `90205` kodu yoktur; toplam **9 ilçe** bulunur. Veri doğrulama fonksiyonunda Ankara için `25`, Adıyaman için `9` kontrolü yapılmalıdır.
> 2. **Gölbaşı Çakışması:** Hem Ankara'da (`90625`) hem Adıyaman'da (`90209`) **Gölbaşı** ilçesi vardır. React `key`, URL parametresi veya state anahtarlarında ilçe adı yerine mutlaka **`merkezId`** kullanılmalıdır.
> 3. **Merkez İsim Farkı:** `90201.svg` içindeki `<path id="90201" name="Merkez">` etiketi `"Merkez"`, JSON verisinde ise `"Adıyaman Merkez"` geçer. Harita eşleştirmesi her zaman `id` (`merkezId` = `"90201"`) üzerinden yapılmalıdır.

---

## 3. Mevcut Frontend Dosyalarına Göre Uygulama Planı

### Adım 1 — Endpoint & Sabitlerin Eklenmesi
- **`src/frontend/constants/apiEndpoints.js`:**
  - `API_ENDPOINTS` dizisine `adiyaman` (`/api/adiyaman`, örnek: `/api/adiyaman?gun=1&ilce=90201`) kartını ekle.
  - `STATIC_ENDPOINTS` listesine `Adıyaman JSON` (`/data/adiyaman.json`) ve `Adıyaman Harita SVG` (`/data/maps/90201.svg`) ekle.
- **`src/frontend/services/meteoService.js`:**
  - `ENDPOINTS` nesnesine `adiyaman: "/api/adiyaman"`, `adiyamanData: "/data/adiyaman.json"`, `adiyamanMap: "/data/maps/90201.svg"` ekle.
  - Mevcut `validateAnkaraData` davranışını bozmadan ortak bir `validateProvinceData(data, { ilPlaka, districtCount, label })` yardımcısı yaz; Ankara (`ilPlaka: 6`, `districtCount: 25`) ve Adıyaman (`ilPlaka: 2`, `districtCount: 9`) buradan doğrulansın.
  - `getAdiyamanWarnings({ gun, ilce, live })` ve `getAdiyamanMapSvg()` fonksiyonlarını dışa aktar.

### Adım 2 — Hook & Veri Yönetimi
- **`src/frontend/hooks/useAdiyamanWarnings.js`** (veya parametre alan ortak `useProvinceWarnings`):
  - `useAnkaraWarnings.js` yapısını koruyarak Adıyaman verisini (`today` / `tomorrow`, loading, error, `live` yenileme) yöneten hook'u oluştur.

### Adım 3 — İnteraktif Harita (`90201.svg`)
- **`src/frontend/components/AnkaraMap.jsx` -> Ortak Harita Desteği veya `AdiyamanMap.jsx`:**
  - `AnkaraMap.jsx` içinde bulunan SVG fetch, `DOMPurify` temizliği, `merkezId` bazlı `<path>` renklendirme, hover tooltip ve tıklayınca `DistrictDetailModal` açma mantığını Adıyaman (`90201.svg`, prefix `902`) için de çalışacak şekilde genelleştir (veya `AdiyamanMap.jsx` bileşenini çıkar).
  - Görünüm kutusu (`viewBox`) `90201.svg` oranına göre ortalanmalı ve mobilde rahat dokunulabilir olmalıdır.

### Adım 4 — Navigasyon ve Sayfa Tasarımı (UI/UX Seçenekleri)
İki temiz kullanıcı deneyimi seçeneğinden birini (veya birlikte) uygulayabilirsin:
1. **Önerilen — Üst Menü / Dashboard İl Seçici (`Ankara 06` | `Adıyaman 02`):**
   - `Navbar.jsx` veya `Dashboard.jsx` başlığında hızlı il geçişi (`06 Ankara` / `02 Adıyaman` pill switch).
   - Seçilen ile göre aynı Dashboard düzeni (`WarningOverview`, `WarningLevelCards`, `Harita`, `DistrictGrid`, `DistrictDetailModal`) sorunsuz şekilde Adıyaman'ın 9 ilçesini ve SVG haritasını gösterir.
   - Marka başlığı / alt başlık aktif ile göre güncellenir (ör. *"Ankara (06) & Adıyaman (02) Anlık Meteorolojik Uyarı Takibi"*).
2. **Ayrı Sekme / Sayfa (`AdiyamanPage.jsx`):**
   - `App.jsx` ve `Navbar.jsx` içine `"Adıyaman"` sekmesi eklenip Ankara sayfası tamamen ayrı tutulabilir.

### Adım 5 — Arşiv (`HistoryPage.jsx`) & API Playground (`ApiPage.jsx`)
- **`src/frontend/utils/HistoryAdapter.js` ve `src/frontend/pages/HistoryPage.jsx`:**
  - `history-index.json` artık `adiyamanTodayMaxLevel` ve `adiyamanTodayAlertCount` alanlarını içeriyor; günlük arşiv detayında da `snapshot.adiyaman` bulunuyor.
  - Tarihsel arşiv sayfasındaki kapsam filtresine (`Ankara` / `Türkiye`) **`Adıyaman`** seçeneğini ekle.
- **`src/frontend/components/ApiPlayground.jsx` ve `src/frontend/pages/ApiPage.jsx`:**
  - Geliştiricilerin ve uygulamaların `/api/adiyaman` ucunu tarayıcıdan deneyebilmesi için endpoint listesine Adıyaman örneklerini ekle.

---

## 4. Teslim Öncesi Kontrol Listesi (Beyza)

- [ ] `/api/ankara` ve `Dashboard` Ankara görünümü eskisi gibi hatasız çalışıyor mu?
- [ ] Adıyaman haritasında (`90201.svg`) tüm 9 ilçe (`90201`–`90210`, `90205` hariç) doğru boyanıyor ve hover/click çalışıyor mu?
- [ ] `Adıyaman Merkez` (`90201`) haritada `"Merkez"` ile doğru eşleşiyor mu?
- [ ] `Gölbaşı` (`90209` Adıyaman vs `90625` Ankara) listelerde ve modallarda karışmıyor mu?
- [ ] Uyarı yokken (`green`) 9 ilçe için temiz "Tehlike Yok" durumu görünüyor mu?
- [ ] `npm run build` (büyük/küçük harf dahil Linux uyumlu importlar) hatasız tamamlanıyor mu?
