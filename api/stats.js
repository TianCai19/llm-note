const { getCatalog, sendJson } = require('./_lib/catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true });
  if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'Method not allowed' });

  const catalog = await getCatalog();
  const byGroup = catalog.notes.reduce((acc, note) => {
    acc[note.group] = (acc[note.group] || 0) + 1;
    return acc;
  }, {});
  const bySource = catalog.notes.reduce((acc, note) => {
    acc[note.source] = (acc[note.source] || 0) + 1;
    return acc;
  }, {});

  return sendJson(res, 200, {
    ok: true,
    data: {
      noteCount: catalog.notes.length,
      tagCount: catalog.tags.length,
      groupCount: catalog.groups.length,
      featuredCount: catalog.notes.filter((note) => note.featured).length,
      byGroup,
      bySource,
      updatedAt: catalog.site.updatedAt,
    },
  });
};
