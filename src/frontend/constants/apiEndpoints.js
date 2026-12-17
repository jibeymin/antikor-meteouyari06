export const API_ENDPOINTS = [
  {
    id: "adiyaman",
    method: "GET",
    title: "Adıyaman Meteorolojik Uyarıları",
    path: "/api/adiyaman",
    description:
      "Adıyaman'ın 9 ilçesine ait bugün ve yarın meteorolojik uyarı bilgilerini döndürür.",

    params: [
      {
        name: "gun",
        type: "number",
        description: "1: Bugün, 2: Yarın",
        values: ["1", "2"],
      },
      {
        name: "ilce",
        type: "string",
        description: "İlçe adı veya MGM merkez kimliği",
        placeholder: "Kahta",
      },
      {
        name: "live",
        type: "number",
        description: "1: MGM üzerinden canlı veri iste",
        values: ["1"],
      },
    ],

    example: "/api/adiyaman?gun=1&ilce=90210",
  },
  {
    id: "ankara",
    method: "GET",
    title: "Ankara Meteorolojik Uyarıları",
    path: "/api/ankara",
    description:
      "Ankara'nın 25 ilçesine ait bugün ve yarın meteorolojik uyarı bilgilerini döndürür.",

    params: [
      {
        name: "gun",
        type: "number",
        description: "1: Bugün, 2: Yarın",
        values: ["1", "2"],
      },
      {
        name: "ilce",
        type: "string",
        description: "İlçe adı veya merkez kimliği",
        placeholder: "Çankaya",
      },
      {
        name: "live",
        type: "number",
        description: "1: MGM üzerinden canlı veri iste",
        values: ["1"],
      },
    ],

    example: "/api/ankara?gun=1&ilce=90614",
  },

  {
    id: "warnings",
    method: "GET",
    title: "Türkiye Geneli Uyarılar",
    path: "/api/warnings",
    description:
      "Türkiye genelindeki meteorolojik uyarıları il, merkez ve tehlike seviyesine göre filtreler.",

    params: [
      {
        name: "gun",
        type: "number",
        description: "1: Bugün, 2: Yarın",
        values: ["1", "2"],
      },
      {
        name: "ilPlaka",
        type: "number",
        description: "İl plaka kodu",
        placeholder: "6",
      },
      {
        name: "il",
        type: "string",
        description: "İl adı",
        placeholder: "Ankara",
      },
      {
        name: "merkezId",
        type: "number",
        description: "MGM merkez kimliği",
        placeholder: "90601",
      },
      {
        name: "level",
        type: "string",
        description: "Meteorolojik uyarı seviyesi",
        values: ["yellow", "orange", "red"],
      },
      {
        name: "live",
        type: "number",
        description: "1: Canlı veri iste",
        values: ["1"],
      },
    ],

    example: "/api/warnings?ilPlaka=6&level=yellow",
  },

  {
    id: "history",
    method: "GET",
    title: "Geçmiş Uyarı Arşivi",
    path: "/api/history",
    description:
      "Arşivlenen tarihlerin listesini veya seçilen tarihe ait meteorolojik veri kaydını döndürür.",

    params: [
      {
        name: "date",
        type: "date",
        description: "Arşiv tarihi (YYYY-MM-DD)",
        placeholder: "2026-12-14",
      },
    ],

    example: "/api/history?date=2026-12-14",
  },

  {
    id: "health",
    method: "GET",
    title: "Sistem Durumu",
    path: "/api/health",
    description:
      "Sistemin sağlık durumunu ve son veri senkronizasyon bilgilerini döndürür.",

    params: [],

    example: "/api/health",
  },
];

export const STATIC_ENDPOINTS = [
  {
    title: "Adıyaman JSON",
    path: "/data/adiyaman.json",
    description: "Adıyaman'ın 9 ilçesine ait meteorolojik uyarılar",
  },
  {
    title: "Adıyaman SVG Haritası",
    path: "/data/maps/90201.svg",
    description: "MGM Adıyaman ilçe haritası",
  },
  {
    title: "Ankara JSON",
    path: "/data/ankara.json",
    description: "Ankara ilçe uyarıları",
  },
  {
    title: "Türkiye JSON",
    path: "/data/turkey.json",
    description: "Türkiye geneli meteorolojik veriler",
  },
  {
    title: "İl ve İlçe Kataloğu",
    path: "/data/towns.json",
    description: "İl ve ilçe referans bilgileri",
  },
  {
    title: "Metadata",
    path: "/data/meta.json",
    description: "Veri güncelleme bilgileri",
  },
  {
    title: "Ankara SVG Haritası",
    path: "/data/maps/90601.svg",
    description: "MGM Ankara ilçe haritası",
  },
];

const configuredBase = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/+$/,
  "",
);

export function getApiBaseUrl() {
  return configuredBase || window.location.origin;
}

export function getEndpointUrl(path) {
  const base = path.startsWith("/api/")
    ? getApiBaseUrl()
    : window.location.origin;

  return `${base}${path}`;
}
