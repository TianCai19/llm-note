const { filterNotes, getCatalog, sendJson } = require('./_lib/catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true });
  if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'Method not allowed' });

  const catalog = await getCatalog();
  const notes = filterNotes(catalog.notes, req.query || {});

  return sendJson(res, 200, {
    ok: true,
    count: notes.length,
    filters: req.query || {},
    data: notes,
  });
};
