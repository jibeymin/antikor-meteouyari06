# Antikor MeteoUyarı 06

MGM ([mgm.gov.tr/meteouyari](https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90601&Gun=1)) üzerinden Ankara (`06` / `90601`) ve tüm Türkiye'nin günlük meteorolojik uyarı durumlarını (Bugün & Yarın) otomatik çeken GitHub botu, tarihsel JSON arşivi ve Vercel API/Web altyapısı.

## Mimari

- **GitHub Actions Botu (`.github/workflows/daily-fetch.yml`):** Günde 3 kez (07:00, 13:00, 19:00 TR) `npm run fetch` çalıştırır; `data/` ve `public/data/` klasörlerini güncelleyip commit eder.
- **Backend Bot (`src/backend/`):** `servis.mgm.gov.tr/web/meteoalarm/{today,tomorrow,towns}` ve Ankara SVG haritasını (`90601.txt`) çekip normalize eder.
- **Vercel API (`api/`):** Mobil/masaüstü uygulamalar ve web arayüzü için CORS açık REST JSON uçları sunar:
  - `GET /api/ankara` (`?gun=1|2`, `?ilce=90614|Çankaya`, `?live=1`)
  - `GET /api/warnings` (`?gun=1|2`, `?ilPlaka=6`, `?il=Ankara`, `?merkezId=90601`, `?level=yellow|orange|red`, `?live=1`)
  - `GET /api/history` (`?date=YYYY-MM-DD`)
  - 
  - `GET /api/health`
- **Statik CDN JSON:** `/data/ankara.json`, `/data/turkey.json`, `/data/towns.json`, `/data/meta.json`, `/data/maps/90601.svg`.
- **Frontend Tasarımı (`src/frontend/`):** Beyza tarafından kodlanacaktır. Detaylı tasarım ve entegrasyon rehberi için [docs/BEYZA_TASARIM_PLANI.md](docs/BEYZA_TASARIM_PLANI.md) dosyasına bakın.

## Komutlar

```bash
npm run fetch   # MGM verilerini anlık çeker ve data/ + public/data/ klasörlerini günceller
npm test        # Backend birim testlerini çalıştırır
```
