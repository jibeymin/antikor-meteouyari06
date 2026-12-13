import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSnapshots, getTrDateString } from '../src/backend/normalizer.mjs';
import ankaraHandler from '../api/ankara.mjs';
import warningsHandler from '../api/warnings.mjs';
import healthHandler from '../api/health.mjs';
import historyHandler from '../api/history.mjs';

const SAMPLE_TOWNS = [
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
    towns: { yellow: [90614, 93301], orange: [90614], red: [] },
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

test('buildSnapshots resolves max severity and preserves Ankara green districts', () => {
  const result = buildSnapshots({
    todayRaw: SAMPLE_TODAY,
    tomorrowRaw: [],
    townsRaw: SAMPLE_TOWNS,
    fetchedAt: '2026-12-14T08:00:00.000Z'
  });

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
  assert.equal(result.turkey.today.activeProvinces.length, 2);
});

test('getTrDateString formats Europe/Istanbul calendar date', () => {
  // 2026-12-13T21:30:00Z is 2026-12-14T00:30:00+03:00 in Istanbul
  const trDate = getTrDateString(new Date('2026-12-13T21:30:00.000Z'));
  assert.equal(trDate, '2026-12-14');
});

test('API handlers return expected CORS headers and data', async () => {
  const healthRes = createMockRes();
  await healthHandler({ method: 'GET', url: '/api/health' }, healthRes);
  assert.equal(healthRes.statusCode, 200);
  assert.equal(healthRes.body.ok, true);
  assert.equal(healthRes.headers['Access-Control-Allow-Origin'], '*');

  const ankaraRes = createMockRes();
  await ankaraHandler({ method: 'GET', url: '/api/ankara?ilce=Çankaya' }, ankaraRes);
  assert.equal(ankaraRes.statusCode, 200);
  assert.equal(ankaraRes.body.today.district.merkezId, 90614);

  const warningsRes = createMockRes();
  await warningsHandler({ method: 'GET', url: '/api/warnings?gun=1' }, warningsRes);
  assert.equal(warningsRes.statusCode, 200);
  assert.equal(warningsRes.body.today.day, 1);

  const historyRes = createMockRes();
  await historyHandler({ method: 'GET', url: '/api/history' }, historyRes);
  assert.equal(historyRes.statusCode, 200);
  assert.ok(Array.isArray(historyRes.body.dates));
});
