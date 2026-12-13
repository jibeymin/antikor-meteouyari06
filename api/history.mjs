import {
  applyCors,
  getQueryParams,
  loadHistoryByDate,
  loadHistoryIndex
} from './_lib/data-loader.mjs';

export default async function handler(req, res) {
  if (applyCors(req, res, 300)) return;
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const params = getQueryParams(req);
    const date = params.get('date');

    if (!date) {
      const index = await loadHistoryIndex();
      return res.status(200).json(index);
    }

    const entry = await loadHistoryByDate(date);
    if (!entry) {
      return res.status(404).json({ error: `Tarih arşivi bulunamadı: ${date}` });
    }

    return res.status(200).json(entry);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
