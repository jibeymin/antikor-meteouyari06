import { applyCors, getQueryParams, loadDataset } from './_lib/data-loader.mjs';

export default async function handler(req, res) {
  if (applyCors(req, res, 60)) return;
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const params = getQueryParams(req);
    const live = params.get('live') === '1' || params.get('live') === 'true';
    const meta = await loadDataset('meta', { live });

    return res.status(200).json({
      ok: true,
      service: 'Antikor MeteoUyarı 06 API',
      mode: live ? 'live' : 'cached',
      ...meta
    });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}
