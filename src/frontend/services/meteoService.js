const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/+$/,
  "",
);

export const ENDPOINTS = Object.freeze({
  ankara: "/api/ankara",
  adiyaman: "/api/adiyaman",
  warnings: "/api/warnings",
  history: "/api/history",
  health: "/api/health",

  ankaraData: "/data/ankara.json",
  adiyamanData: "/data/adiyaman.json",
  turkeyData: "/data/turkey.json",
  townsData: "/data/towns.json",
  metaData: "/data/meta.json",

  ankaraMap: "/data/maps/90601.svg",
  adiyamanMap: "/data/maps/90201.svg",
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
/* =========================================================
   PROVINCE DATA VALIDATION
   ========================================================= */

const ADIYAMAN_DISTRICT_IDS = new Set([
  "90201",
  "90202",
  "90203",
  "90204",
  "90206",
  "90207",
  "90208",
  "90209",
  "90210",
]);

function validateProvinceData(
  data,
  { ilPlaka, districtCount, label, expectedDistrictIds = null },
) {
  const validLevels = ["green", "yellow", "orange", "red"];

  if (
    !data ||
    !data.province ||
    Number(data.province.ilPlaka) !== ilPlaka ||
    !data.generatedAt ||
    Number.isNaN(Date.parse(data.generatedAt))
  ) {
    throw new MeteoApiError(`${label} veri yapısı geçersiz.`);
  }

  for (const day of [data.today, data.tomorrow]) {
    if (
      !day ||
      !validLevels.includes(day.maxLevel) ||
      !Array.isArray(day.districts) ||
      day.districts.length !== districtCount ||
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

      const districtId = String(district.merkezId);

      if (expectedDistrictIds && !expectedDistrictIds.has(districtId)) {
        throw new MeteoApiError(
          `${label} için geçersiz ilçe kimliği: ${districtId}`,
        );
      }

      districtIds.add(districtId);
    }

    if (districtIds.size !== districtCount) {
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
      throw new MeteoApiError(`${label} genel uyarı seviyesi tutarsız.`);
    }
  }

  return data;
}

/* =========================================================
   ANKARA VALIDATION
   ========================================================= */

function validateAnkaraData(data) {
  return validateProvinceData(data, {
    ilPlaka: 6,
    districtCount: 25,
    label: "Ankara",
  });
}

/* =========================================================
   ADIYAMAN VALIDATION
   ========================================================= */

function validateAdiyamanData(data) {
  return validateProvinceData(data, {
    ilPlaka: 2,
    districtCount: 9,
    label: "Adıyaman",
    expectedDistrictIds: ADIYAMAN_DISTRICT_IDS,
  });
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
   ADIYAMAN
   ========================================================= */

export async function getAdiyamanWarnings({
  gun,
  ilce,
  live = false,
  signal,
} = {}) {
  const hasFilters = [gun, ilce].some(
    (value) => value !== undefined && value !== null && value !== "",
  );

  if (hasFilters) {
    return fetchJson(
      ENDPOINTS.adiyaman,
      {
        gun,
        ilce,
        live: live ? 1 : undefined,
      },
      { signal },
    );
  }

  const data = live
    ? await fetchJson(ENDPOINTS.adiyaman, { live: 1 }, { signal })
    : await fetchJson(ENDPOINTS.adiyamanData, {}, { signal });

  return validateAdiyamanData(data);
}

/* =========================================================
   ADIYAMAN DISTRICT DETAILS
   ========================================================= */

export async function getAdiyamanDistrictWarnings(
  district,
  { gun, live = false, signal } = {},
) {
  return getAdiyamanWarnings({
    ilce: district,
    gun,
    live,
    signal,
  });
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
      : "/data/history-index.json";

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
/* =========================================================
   ADIYAMAN SVG MAP
   ========================================================= */

export async function getAdiyamanMapSvg({ signal } = {}) {
  const response = await fetch(ENDPOINTS.adiyamanMap, { signal });

  if (!response.ok) {
    throw new MeteoApiError("Adıyaman haritası yüklenemedi.", response.status);
  }

  const svg = await response.text();

  if (!svg.includes("<svg")) {
    throw new MeteoApiError("Adıyaman harita dosyası geçersiz.");
  }

  return svg;
}
