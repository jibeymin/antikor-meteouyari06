import { MGM_ENDPOINTS, MGM_HEADERS } from './constants.mjs';

function formatFetchError(error) {
  const message = error?.message ?? String(error);
  const cause = error?.cause;
  if (!cause) return message;
  const detail = [cause.code, cause.message].filter(Boolean).join(': ');
  return detail ? `${message} (${detail})` : message;
}

/**
 * Verilen URL'den zaman aşımı ve tekrar deneme (retry) desteğiyle veri çeker.
 * @param {string} url
 * @param {{ responseType?: 'json' | 'text', retries?: number, timeoutMs?: number, fetchImpl?: typeof fetch }} [options]
 */
export async function fetchWithRetry(url, options = {}) {
  const {
    responseType = 'json',
    retries = 3,
    timeoutMs = 15000,
    fetchImpl = fetch
  } = options;
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url, {
        headers: MGM_HEADERS,
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} (${response.statusText}) -> ${url}`);
      }

      const data = responseType === 'text' ? await response.text() : await response.json();
      clearTimeout(timer);
      return data;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 600));
      }
    }
  }

  throw new Error(`MGM isteği başarısız oldu (${url}): ${formatFetchError(lastError)}`);
}

/**
 * Statik il SVG haritaları için kısa zaman aşımıyla best-effort istek atar.
 * Başarısız olursa null döner; çağıran taraf yerel önbelleğe düşebilir.
 */
async function fetchOptionalSvg(url, options = {}) {
  const { label = url, retries = 1, timeoutMs = 5000, fetchImpl = fetch } = options;
  try {
    const text = await fetchWithRetry(url, {
      responseType: 'text',
      retries,
      timeoutMs,
      fetchImpl
    });
    const trimmed = typeof text === 'string' ? text.trim() : '';
    if (!trimmed || !trimmed.includes('<svg')) {
      console.warn(`[Antikor Bot] Geçersiz SVG yanıtı (${label}), yerel önbellek kullanılacak.`);
      return null;
    }
    return text;
  } catch (error) {
    console.warn(
      `[Antikor Bot] Opsiyonel harita alınamadı (${label}), yerel önbellek kullanılacak: ${error.message}`
    );
    return null;
  }
}

/**
 * MGM MeteoUyarı servisinden bugün, yarın, tüm ilçe kataloğu ve (mümkünse) il SVG haritalarını çeker.
 */
export async function fetchAllMgmData(options = {}) {
  const { fetchImpl = fetch } = options;
  const [todayRaw, tomorrowRaw, townsRaw, ankaraSvg, adiyamanSvg] = await Promise.all([
    fetchWithRetry(MGM_ENDPOINTS.today, { responseType: 'json', fetchImpl }),
    fetchWithRetry(MGM_ENDPOINTS.tomorrow, { responseType: 'json', fetchImpl }),
    fetchWithRetry(MGM_ENDPOINTS.towns, { responseType: 'json', fetchImpl }),
    fetchOptionalSvg(MGM_ENDPOINTS.ankaraSvg, { label: 'Ankara SVG', fetchImpl }),
    fetchOptionalSvg(MGM_ENDPOINTS.adiyamanSvg, { label: 'Adıyaman SVG', fetchImpl })
  ]);

  return {
    fetchedAt: new Date().toISOString(),
    todayRaw: Array.isArray(todayRaw) ? todayRaw : [],
    tomorrowRaw: Array.isArray(tomorrowRaw) ? tomorrowRaw : [],
    townsRaw: Array.isArray(townsRaw) ? townsRaw : [],
    ankaraSvg: typeof ankaraSvg === 'string' ? ankaraSvg : null,
    adiyamanSvg: typeof adiyamanSvg === 'string' ? adiyamanSvg : null
  };
}

/**
 * Canlı API istekleri için sadece bugün/yarın uyarılarını çeker.
 */
export async function fetchLiveAlertsOnly() {
  const [todayRaw, tomorrowRaw] = await Promise.all([
    fetchWithRetry(MGM_ENDPOINTS.today, { responseType: 'json' }),
    fetchWithRetry(MGM_ENDPOINTS.tomorrow, { responseType: 'json' })
  ]);

  return {
    fetchedAt: new Date().toISOString(),
    todayRaw: Array.isArray(todayRaw) ? todayRaw : [],
    tomorrowRaw: Array.isArray(tomorrowRaw) ? tomorrowRaw : []
  };
}
