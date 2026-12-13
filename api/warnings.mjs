import {
  applyCors,
  getQueryParams,
  loadDataset,
  normalizeTrText
} from './_lib/data-loader.mjs';

function filterDay(dayPayload, { ilPlaka, il, merkezId, level }) {
  let districts = dayPayload.activeDistricts ?? [];

  if (ilPlaka !== null && Number.isFinite(ilPlaka)) {
    districts = districts.filter((d) => d.ilPlaka === ilPlaka);
  }
  if (il) {
    const ilNorm = normalizeTrText(il);
    districts = districts.filter((d) => normalizeTrText(d.il) === ilNorm);
  }
  if (merkezId !== null && Number.isFinite(merkezId)) {
    districts = districts.filter((d) => d.merkezId === merkezId);
  }
  if (level) {
    const levelNorm = normalizeTrText(level);
    districts = districts.filter((d) => d.level === levelNorm);
  }

  let provinces = dayPayload.activeProvinces ?? [];
  if (ilPlaka !== null && Number.isFinite(ilPlaka)) {
    provinces = provinces.filter((p) => p.ilPlaka === ilPlaka);
  }
  if (il) {
    const ilNorm = normalizeTrText(il);
    provinces = provinces.filter((p) => normalizeTrText(p.il) === ilNorm);
  }
  if (level) {
    const levelNorm = normalizeTrText(level);
    provinces = provinces.filter((p) => p.maxLevel === levelNorm);
  }

  return {
    day: dayPayload.day,
    label: dayPayload.label,
    maxLevel: dayPayload.maxLevel,
    maxLevelCode: dayPayload.maxLevelCode,
    maxLevelLabel: dayPayload.maxLevelLabel,
    colorHex: dayPayload.colorHex,
    activeAlertCount: dayPayload.activeAlertCount,
    affectedDistrictCount: districts.length,
    activeProvinces: provinces,
    activeDistricts: districts,
    alerts: dayPayload.alerts
  };
}

export default async function handler(req, res) {
  if (applyCors(req, res, 300)) return;
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const params = getQueryParams(req);
    const live = params.get('live') === '1' || params.get('live') === 'true';
    const gun = params.get('gun');
    const ilPlakaRaw = params.get('ilPlaka');
    const ilPlaka = ilPlakaRaw !== null ? Number(ilPlakaRaw) : null;
    const il = params.get('il');
    const merkezIdRaw = params.get('merkezId');
    const merkezId = merkezIdRaw !== null ? Number(merkezIdRaw) : null;
    const level = params.get('level');

    const data = await loadDataset('turkey', { live });
    const filters = { ilPlaka, il, merkezId, level };

    const response = {
      generatedAt: data.generatedAt,
      date: data.date,
      mode: live ? 'live' : 'cached',
      sourceUrl: data.sourceUrl,
      totalDistrictCount: data.totalDistrictCount
    };

    if (gun === '1') {
      response.today = filterDay(data.today, filters);
    } else if (gun === '2') {
      response.tomorrow = filterDay(data.tomorrow, filters);
    } else {
      response.today = filterDay(data.today, filters);
      response.tomorrow = filterDay(data.tomorrow, filters);
    }

    return res.status(200).json(response);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
