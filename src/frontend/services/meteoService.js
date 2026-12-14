const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/+$/,
  "",
);

export const ENDPOINTS = Object.freeze({
  ankara: "/api/ankara",
  warnings: "/api/warnings",
  history: "/api/history",
  health: "/api/health",

  ankaraData: "/data/ankara.json",
  turkeyData: "/data/turkey.json",
  townsData: "/data/towns.json",
  metaData: "/data/meta.json",

  ankaraMap: "/data/maps/90601.svg",
});

export class MeteoApiError extends Error {
  constructor(message, status = null) {
    super(message);

    this.name = "MeteoApiError";
    this.status = status;
  }
}

function createUrl(path, params = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  const baseUrl = path.startsWith("/api/") ? API_BASE_URL : "";

  return `${baseUrl}${path}${query ? `?${query}` : ""}`;
}

async function fetchJson(path, params = {}, { signal } = {}) {
  const url = createUrl(path, params);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal,
    });

    if (!response.ok) {
      throw new MeteoApiError(
        `Veri alınamadı. HTTP ${response.status}`,
        response.status,
      );
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("json")) {
      throw new MeteoApiError("Sunucudan geçerli JSON yanıtı alınamadı.");
    }

    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    if (error instanceof MeteoApiError) {
      throw error;
    }

    throw new MeteoApiError(
      "Veri sunucusuna erişilemedi veya yanıt okunamadı.",
    );
  }
}

/* =========================================================
   ANKARA DATA VALIDATION
   ========================================================= */

function validateAnkaraData(data) {
  const validLevels = ["green", "yellow", "orange", "red"];

  if (
    !data ||
    !data.province ||
    Number(data.province.ilPlaka) !== 6 ||
    !data.generatedAt ||
    Number.isNaN(Date.parse(data.generatedAt))
  ) {
    throw new MeteoApiError("Ankara veri yapısı geçersiz.");
  }

  for (const day of [data.today, data.tomorrow]) {
    if (
      !day ||
      !validLevels.includes(day.maxLevel) ||
      !Array.isArray(day.districts) ||
      day.districts.length !== 25 ||
      !day.summaryByLevel ||
      !Array.isArray(day.alerts)
    ) {
      throw new MeteoApiError("Günlük meteorolojik uyarı verileri eksik.");
    }

    const districtIds = new Set();

    for (const district of day.districts) {
      if (
        district.merkezId == null ||
        !district.ilce ||
        !validLevels.includes(district.level)
      ) {
        throw new MeteoApiError("İlçe uyarı bilgileri geçersiz.");
      }

      districtIds.add(String(district.merkezId));
    }

    if (districtIds.size !== 25) {
      throw new MeteoApiError("Tekrarlanan veya eksik ilçe kayıtları bulundu.");
    }

    for (const level of validLevels) {
      const actualCount = day.districts.filter(
        (district) => district.level === level,
      ).length;

      if (day.summaryByLevel[level] !== actualCount) {
        throw new MeteoApiError("İlçe uyarı sayıları birbiriyle uyuşmuyor.");
      }
    }

    const highestLevel = validLevels
      .slice()
      .reverse()
      .find((level) => day.summaryByLevel[level] > 0);

    if (highestLevel !== day.maxLevel) {
      throw new MeteoApiError("Ankara genel uyarı seviyesi tutarsız.");
    }
  }

  return data;
}

/* =========================================================
   ANKARA
   ========================================================= */

export async function getAnkaraWarnings({ live = false, signal } = {}) {
  const data = live
    ? await fetchJson(ENDPOINTS.ankara, { live: 1 }, { signal })
    : await fetchJson(ENDPOINTS.ankaraData, {}, { signal });

  return validateAnkaraData(data);
}

/* =========================================================
   DISTRICT DETAILS
   ========================================================= */

export async function getDistrictWarnings(
  district,
  { gun, live = false, signal } = {},
) {
  return fetchJson(
    ENDPOINTS.ankara,
    {
      ilce: district,
      gun,
      live: live ? 1 : undefined,
    },
    { signal },
  );
}

/* =========================================================
   TURKEY
   ========================================================= */

export async function getTurkeyWarnings({
  gun,
  ilPlaka,
  il,
  merkezId,
  level,
  live = false,
  signal,
} = {}) {
  const hasFilters = [gun, ilPlaka, il, merkezId, level].some(
    (value) => value !== undefined && value !== null && value !== "",
  );

  if (!hasFilters && !live) {
    return fetchJson(ENDPOINTS.turkeyData, {}, { signal });
  }

  return fetchJson(
    ENDPOINTS.warnings,
    {
      gun,
      ilPlaka,
      il,
      merkezId,
      level,
      live: live ? 1 : undefined,
    },
    { signal },
  );
}

/* =========================================================
   HISTORY
   ========================================================= */
export async function getHistory({ date, signal } = {}) {
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new MeteoApiError("Geçersiz arşiv tarihi.");
  }

  /*
   * Yerel Vite geliştirme ortamı:
   * Önce repository içindeki statik arşiv denenir.
   */

  if (import.meta.env.DEV && !API_BASE_URL) {
    const path = date
      ? `/data/history/${date}.json`
      : "/data/history/index.json";

    return fetchJson(path, {}, { signal });
  }

  /*
   * Vercel production API
   */

  return fetchJson(ENDPOINTS.history, { date }, { signal });
}

/* =========================================================
   TOWNS
   ========================================================= */

export async function getTowns({ signal } = {}) {
  return fetchJson(ENDPOINTS.townsData, {}, { signal });
}

/* =========================================================
   METADATA
   ========================================================= */

export async function getMetadata({ signal } = {}) {
  return fetchJson(ENDPOINTS.metaData, {}, { signal });
}

/* =========================================================
   HEALTH
   ========================================================= */

export async function getHealth({ signal } = {}) {
  return fetchJson(ENDPOINTS.health, {}, { signal });
}

/* =========================================================
   ANKARA SVG MAP
   ========================================================= */

export async function getAnkaraMap({ signal } = {}) {
  const response = await fetch(ENDPOINTS.ankaraMap, { signal });

  if (!response.ok) {
    throw new MeteoApiError("Ankara haritası yüklenemedi.", response.status);
  }

  const svg = await response.text();

  if (!svg.includes("<svg")) {
    throw new MeteoApiError("Ankara harita dosyası geçersiz.");
  }

  return svg;
}
