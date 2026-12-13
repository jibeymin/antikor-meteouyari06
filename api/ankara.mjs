import {
  applyCors,
  getQueryParams,
  loadDataset,
  normalizeTrText
} from './_lib/data-loader.mjs';

function filterDistrict(dayPayload, ilceQuery) {
  if (!ilceQuery) return dayPayload;
  const queryNorm = normalizeTrText(ilceQuery);
  const numericId = Number(ilceQuery);

  const match = dayPayload.districts.find(
    (d) =>
      (Number.isFinite(numericId) && d.merkezId === numericId) ||
      normalizeTrText(d.ilce) === queryNorm
  );

  return {
    day: dayPayload.day,
    label: dayPayload.label,
    district: match ?? null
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
    const ilce = params.get('ilce');

    const data = await loadDataset('ankara', { live });

    const response = {
      generatedAt: data.generatedAt,
      date: data.date,
      mode: live ? 'live' : 'cached',
      sourceUrl: data.sourceUrl,
      province: data.province
    };

    if (gun === '1') {
      response.today = filterDistrict(data.today, ilce);
    } else if (gun === '2') {
      response.tomorrow = filterDistrict(data.tomorrow, ilce);
    } else {
      response.today = filterDistrict(data.today, ilce);
      response.tomorrow = filterDistrict(data.tomorrow, ilce);
    }

    if (ilce && !response.today?.district && !response.tomorrow?.district) {
      return res.status(404).json({
        error: `Ankara ilçesi bulunamadı: ${ilce}`,
        availableDistricts: data.today.districts.map((d) => ({
          merkezId: d.merkezId,
          ilce: d.ilce
        }))
      });
    }

    return res.status(200).json(response);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
