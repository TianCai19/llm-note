const {
  assertAdminAccess,
  getCatalog,
  readJsonBody,
  sendJson,
  updateCatalogInEdgeConfig,
} = require('../_lib/catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true });

  if (!['POST', 'PATCH', 'DELETE'].includes(req.method)) {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  try {
    assertAdminAccess(req);
    const body = await readJsonBody(req);
    const catalog = await getCatalog();
    let nextNotes = [...catalog.notes];

    if (req.method === 'POST') {
      if (!body?.id || !body?.title || !body?.url) {
        return sendJson(res, 400, { ok: false, error: 'POST requires id, title, url' });
      }

      nextNotes.unshift({
        id: body.id,
        slug: body.slug || body.id,
        title: body.title,
        description: body.description || '',
        url: body.url,
        group: body.group || '未分组',
        tags: Array.isArray(body.tags) ? body.tags : [],
        featured: Boolean(body.featured),
        updatedAt: body.updatedAt || new Date().toISOString().slice(0, 10),
        source: body.source || 'manual-api',
      });
    }

    if (req.method === 'PATCH') {
      if (!body?.id) return sendJson(res, 400, { ok: false, error: 'PATCH requires id' });
      nextNotes = nextNotes.map((note) => (note.id === body.id ? { ...note, ...body } : note));
    }

    if (req.method === 'DELETE') {
      if (!body?.id) return sendJson(res, 400, { ok: false, error: 'DELETE requires id' });
      nextNotes = nextNotes.filter((note) => note.id !== body.id);
    }

    await updateCatalogInEdgeConfig({
      site: catalog.site,
      notes: nextNotes,
    });

    return sendJson(res, 200, {
      ok: true,
      message: 'Catalog updated in Edge Config',
    });
  } catch (error) {
    return sendJson(res, error.statusCode || 500, {
      ok: false,
      error: error.message,
    });
  }
};
