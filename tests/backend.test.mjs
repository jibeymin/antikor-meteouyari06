import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSnapshots, getTrDateString } from '../src/backend/normalizer.mjs';
import { fetchAllMgmData, fetchWithRetry } from '../src/backend/mgm-client.mjs';
import ankaraHandler from '../api/ankara.mjs';
import adiyamanHandler from '../api/adiyaman.mjs';
import warningsHandler from '../api/warnings.mjs';
import healthHandler from '../api/health.mjs';
import historyHandler from '../api/history.mjs';

const SAMPLE_TOWNS = [
  { merkezId: 90201, ilPlaka: 2, il: 'Adıyaman', ilce: 'Adıyaman Merkez', enlem: 37.73, boylam: 38.47 },
  { merkezId: 90210, ilPlaka: 2, il: 'Adıyaman', ilce: 'Kahta', enlem: 37.79, boylam: 38.61 },
  { merkezId: 90601, ilPlaka: 6, il: 'Ankara', ilce: 'Keçiören', enlem: 39.97, boylam: 32.86 },
  { merkezId: 90614, ilPlaka: 6, il: 'Ankara', ilce: 'Çankaya', enlem: 39.91, boylam: 32.86 },
  { merkezId: 93301, ilPlaka: 33, il: 'Mersin', ilce: 'Akdeniz', enlem: 36.8, boylam: 34.63 }
];

const SAMPLE_TODAY = [
  {
    _id: 'alert-1',
    alertNo: 2026121401,
    begin: '2026-12-14T06:00:00.000Z',
    end: '2026-12-14T18:00:00.000Z',
    towns: { yellow: [90614, 93301, 90210], orange: [90614], red: [] },
    weather: { yellow: ['rain'], orange: ['thunderstorm'], red: [] },
    text: {
      yellow: 'Kuvvetli yağış bekleniyor.',
      orange: 'Çok kuvvetli gökgürültülü sağanak bekleniyor.'
    }
  }
];

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    }
  };
}

test('buildSnapshots resolves max severity and preserves Ankara and Adiyaman districts', () => {
  const result = buildSnapshots({
    todayRaw: SAMPLE_TODAY,
    tomorrowRaw: [],
    townsRaw: SAMPLE_TOWNS,
    fetchedAt: '2026-12-14T08:00:00.000Z'
  });

  // Ankara sözleşmesi korunur
  assert.equal(result.ankara.province.ilPlaka, 6);
  assert.equal(result.ankara.province.districtCount, 2);
  assert.equal(result.ankara.today.maxLevel, 'orange');
  assert.equal(result.ankara.today.summaryByLevel.green, 1);
  assert.equal(result.ankara.today.summaryByLevel.orange, 1);

  const kecioren = result.ankara.today.districts.find((d) => d.merkezId === 90601);
  assert.equal(kecioren.level, 'green');
  assert.equal(kecioren.colorHex, '#1DCE7D');

  const cankaya = result.ankara.today.districts.find((d) => d.merkezId === 90614);
  assert.equal(cankaya.level, 'orange');
  assert.equal(cankaya.alerts.length, 2);
  assert.deepEqual(
    cankaya.weathers.map((w) => w.code),
    ['rain', 'thunderstorm']
  );

  assert.equal(result.ankara.tomorrow.maxLevel, 'green');
  assert.equal(result.ankara.tomorrow.activeAlertCount, 0);

  // Adıyaman snapshot
  assert.equal(result.adiyaman.province.ilPlaka, 2);
  assert.equal(result.adiyaman.province.il, 'Adıyaman');
  assert.equal(result.adiyaman.province.districtCount, 2);
  assert.equal(result.adiyaman.today.maxLevel, 'yellow');
  assert.equal(result.adiyaman.today.summaryByLevel.green, 1);
  assert.equal(result.adiyaman.today.summaryByLevel.yellow, 1);

  const kahta = result.adiyaman.today.districts.find((d) => d.merkezId === 90210);
  assert.equal(kahta.level, 'yellow');
  assert.equal(kahta.alerts.length, 1);

  assert.equal(result.meta.adiyaman.todayMaxLevel, 'yellow');
  assert.equal(result.historyEntry.adiyaman.today.maxLevel, 'yellow');
  assert.equal(result.turkey.today.activeProvinces.length, 3);
});

test('getTrDateString formats Europe/Istanbul calendar date', () => {
  // 2026-12-13T21:30:00Z is 2026-12-14T00:30:00+03:00 in Istanbul
  const trDate = getTrDateString(new Date('2026-12-13T21:30:00.000Z'));
  assert.equal(trDate, '2026-12-14');
});

test('API handlers return expected CORS headers and data for Ankara and Adiyaman', async () => {
  const healthRes = createMockRes();
  await healthHandler({ method: 'GET', url: '/api/health' }, healthRes);
  assert.equal(healthRes.statusCode, 200);
  assert.equal(healthRes.body.ok, true);
  assert.equal(healthRes.headers['Access-Control-Allow-Origin'], '*');
  assert.ok(healthRes.body.ankara);
  assert.ok(healthRes.body.adiyaman);

  const ankaraRes = createMockRes();
  await ankaraHandler({ method: 'GET', url: '/api/ankara?ilce=Çankaya' }, ankaraRes);
  assert.equal(ankaraRes.statusCode, 200);
  assert.equal(ankaraRes.body.province.ilPlaka, 6);
  assert.equal(ankaraRes.body.today.district.merkezId, 90614);

  const adiyamanRes = createMockRes();
  await adiyamanHandler({ method: 'GET', url: '/api/adiyaman?ilce=Kahta' }, adiyamanRes);
  assert.equal(adiyamanRes.statusCode, 200);
  assert.equal(adiyamanRes.body.province.ilPlaka, 2);
  assert.equal(adiyamanRes.body.today.district.merkezId, 90210);

  const adiyamanMerkezRes = createMockRes();
  await adiyamanHandler({ method: 'GET', url: '/api/adiyaman?ilce=Merkez' }, adiyamanMerkezRes);
  assert.equal(adiyamanMerkezRes.statusCode, 200);
  assert.equal(adiyamanMerkezRes.body.today.district.merkezId, 90201);

  const warningsRes = createMockRes();
  await warningsHandler({ method: 'GET', url: '/api/warnings?gun=1' }, warningsRes);
  assert.equal(warningsRes.statusCode, 200);
  assert.equal(warningsRes.body.today.day, 1);

  const historyRes = createMockRes();
  await historyHandler({ method: 'GET', url: '/api/history' }, historyRes);
  assert.equal(historyRes.statusCode, 200);
  assert.ok(Array.isArray(historyRes.body.dates));
});

test('fetchWithRetry includes underlying cause details on network failure', async () => {
  const failingFetch = async () => {
    const err = new TypeError('fetch failed');
    err.cause = { code: 'UND_ERR_CONNECT_TIMEOUT', message: 'Connect Timeout Error' };
    throw err;
  };

  await assert.rejects(
    () => fetchWithRetry('https://example.test/data', { retries: 1, fetchImpl: failingFetch }),
    /UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error/
  );
});

test('fetchAllMgmData falls back gracefully when static SVG map endpoints fail', async () => {
  const mockFetch = async (url) => {
    if (url.includes('/SVG/')) {
      const err = new TypeError('fetch failed');
      err.cause = { code: 'UND_ERR_CONNECT_TIMEOUT', message: 'Connect Timeout Error' };
      throw err;
    }
    if (url.endsWith('/today')) {
      return new Response(JSON.stringify(SAMPLE_TODAY), { status: 200 });
    }
    if (url.endsWith('/tomorrow')) {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    if (url.endsWith('/towns')) {
      return new Response(JSON.stringify(SAMPLE_TOWNS), { status: 200 });
    }
    return new Response('Not found', { status: 404 });
  };

  const result = await fetchAllMgmData({ fetchImpl: mockFetch });
  assert.equal(result.todayRaw.length, 1);
  assert.equal(result.tomorrowRaw.length, 0);
  assert.equal(result.townsRaw.length, SAMPLE_TOWNS.length);
  assert.equal(result.ankaraSvg, null);
  assert.equal(result.adiyamanSvg, null);
});
