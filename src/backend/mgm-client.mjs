import { MGM_ENDPOINTS, MGM_HEADERS } from './constants.mjs';

/**
 * Verilen URL'den zaman aşımı ve tekrar deneme (retry) desteğiyle veri çeker.
 * @param {string} url
 * @param {{ responseType?: 'json' | 'text', retries?: number, timeoutMs?: number }} [options]
 */
export async function fetchWithRetry(url, options = {}) {
  const { responseType = 'json', retries = 3, timeoutMs = 15000 } = options;
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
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

  throw new Error(`MGM isteği başarısız oldu (${url}): ${lastError?.message ?? lastError}`);
}

/**
 * MGM MeteoUyarı servisinden bugün, yarın, tüm ilçe kataloğu ve il SVG haritalarını çeker.
 */
export async function fetchAllMgmData() {
  const [todayRaw, tomorrowRaw, townsRaw, ankaraSvg, adiyamanSvg] = await Promise.all([
    fetchWithRetry(MGM_ENDPOINTS.today, { responseType: 'json' }),
    fetchWithRetry(MGM_ENDPOINTS.tomorrow, { responseType: 'json' }),
    fetchWithRetry(MGM_ENDPOINTS.towns, { responseType: 'json' }),
    fetchWithRetry(MGM_ENDPOINTS.ankaraSvg, { responseType: 'text' }),
    fetchWithRetry(MGM_ENDPOINTS.adiyamanSvg, { responseType: 'text' })
  ]);

  return {
    fetchedAt: new Date().toISOString(),
    todayRaw: Array.isArray(todayRaw) ? todayRaw : [],
    tomorrowRaw: Array.isArray(tomorrowRaw) ? tomorrowRaw : [],
    townsRaw: Array.isArray(townsRaw) ? townsRaw : [],
    ankaraSvg: typeof ankaraSvg === 'string' ? ankaraSvg : '',
    adiyamanSvg: typeof adiyamanSvg === 'string' ? adiyamanSvg : ''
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
