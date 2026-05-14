const { getCatalog, sendJson } = require('./_lib/catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true });
  const catalog = await getCatalog();
  return sendJson(res, 200, { ok: true, data: catalog });
};
