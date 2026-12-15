import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fetchLiveAlertsOnly, fetchWithRetry } from '../../src/backend/mgm-client.mjs';
import { MGM_ENDPOINTS } from '../../src/backend/constants.mjs';
import { buildSnapshots } from '../../src/backend/normalizer.mjs';

const DATA_DIR = path.join(process.cwd(), 'data');

export function getQueryParams(req) {
  if (req.query && typeof req.query === 'object') {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(req.query)) {
      if (Array.isArray(v)) {
        for (const item of v) params.append(k, String(item));
      } else if (v !== undefined) {
        params.set(k, String(v));
      }
    }
    return params;
  }
  const url = new URL(req.url ?? '/', 'http://localhost');
  return url.searchParams;
}

export function applyCors(req, res, cacheSeconds = 300) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 2}`
  );

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export function normalizeTrText(value) {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('tr-TR');
}

async function readJsonFile(filePath) {
  const raw = await readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * İstenen veri setini ('ankara' | 'adiyaman' | 'turkey' | 'towns' | 'meta') yükler.
 * live=true ise doğrudan MGM'den güncel veriyi çekip normalize eder.
 */
export async function loadDataset(name, { live = false } = {}) {
  if (!['ankara', 'adiyaman', 'turkey', 'towns', 'meta'].includes(name)) {
    throw new Error(`Geçersiz veri seti: ${name}`);
  }

  if (!live) {
    return readJsonFile(path.join(DATA_DIR, 'latest', `${name}.json`));
  }

  const [alerts, cachedTowns] = await Promise.all([
    fetchLiveAlertsOnly(),
    readJsonFile(path.join(DATA_DIR, 'latest', 'towns.json')).catch(() => null)
  ]);

  const townsRaw =
    cachedTowns?.items ?? (await fetchWithRetry(MGM_ENDPOINTS.towns, { responseType: 'json' }));

  const snapshots = buildSnapshots({
    todayRaw: alerts.todayRaw,
    tomorrowRaw: alerts.tomorrowRaw,
    townsRaw,
    fetchedAt: alerts.fetchedAt
  });

  return snapshots[name];
}

export async function loadHistoryIndex() {
  return readJsonFile(path.join(DATA_DIR, 'history', 'index.json'));
}

export async function loadHistoryByDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date ?? ''))) {
    return null;
  }
  try {
    return await readJsonFile(path.join(DATA_DIR, 'history', `${date}.json`));
  } catch {
    return null;
  }
}
