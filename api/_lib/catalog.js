const { get } = require('@vercel/edge-config');
const { defaultCatalog } = require('./defaultCatalog');

const CATALOG_KEY = process.env.CATALOG_KEY || 'notesCatalog';

function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(b.featured) !== Boolean(a.featured)) return Number(b.featured) - Number(a.featured);
    return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
  });
}

function buildCatalogShape(raw) {
  const notes = Array.isArray(raw?.notes) ? raw.notes : defaultCatalog.notes;
  const safeNotes = sortNotes(notes).map((note) => ({
    id: note.id,
    slug: note.slug,
    title: note.title,
    description: note.description,
    url: note.url,
    group: note.group || '未分组',
    tags: Array.isArray(note.tags) ? note.tags : [],
    featured: Boolean(note.featured),
    updatedAt: note.updatedAt || null,
    source: note.source || 'unknown',
  }));

  const tags = [...new Set(safeNotes.flatMap((note) => note.tags))].sort((a, b) => a.localeCompare(b));
  const groups = [...new Set(safeNotes.map((note) => note.group))].sort((a, b) => a.localeCompare(b));

  return {
    site: {
      ...defaultCatalog.site,
      ...(raw?.site || {}),
      noteCount: safeNotes.length,
      tagCount: tags.length,
      groupCount: groups.length,
      updatedAt: raw?.site?.updatedAt || new Date().toISOString(),
    },
    groups,
    tags,
    notes: safeNotes,
  };
}

async function getCatalog() {
  try {
    const remote = await get(CATALOG_KEY);
    if (remote && typeof remote === 'object') {
      return buildCatalogShape(remote);
    }
  } catch (error) {
    console.warn('Edge Config unavailable, falling back to bundled catalog:', error?.message || error);
  }

  return buildCatalogShape(defaultCatalog);
}

function filterNotes(notes, query = {}) {
  const q = String(query.q || '').trim().toLowerCase();
  const tag = String(query.tag || '').trim().toLowerCase();
  const group = String(query.group || '').trim().toLowerCase();
  const featured = String(query.featured || '').trim().toLowerCase();
  const slug = String(query.slug || '').trim().toLowerCase();
  const source = String(query.source || '').trim().toLowerCase();

  return notes.filter((note) => {
    if (slug && note.slug.toLowerCase() !== slug) return false;
    if (tag && !note.tags.some((item) => item.toLowerCase() === tag)) return false;
    if (group && note.group.toLowerCase() !== group) return false;
    if (source && note.source.toLowerCase() !== source) return false;
    if (featured && String(Boolean(note.featured)) !== featured) return false;
    if (!q) return true;

    const haystack = [note.title, note.description, note.group, note.source, ...note.tags]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.end(JSON.stringify(payload, null, 2));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function assertAdminAccess(req) {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected) return;

  const provided = req.headers['x-admin-key'] || req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (provided !== expected) {
    const error = new Error('Unauthorized');
    error.statusCode = 401;
    throw error;
  }
}

async function updateCatalogInEdgeConfig(nextCatalog) {
  const edgeConfigId = process.env.EDGE_CONFIG_ID;
  const teamId = process.env.VERCEL_TEAM_ID;
  const token = process.env.VERCEL_ACCESS_TOKEN;

  if (!edgeConfigId || !teamId || !token) {
    const error = new Error('Missing EDGE_CONFIG_ID / VERCEL_TEAM_ID / VERCEL_ACCESS_TOKEN for write operations.');
    error.statusCode = 501;
    throw error;
  }

  const response = await fetch(`https://api.vercel.com/v1/edge-config/${edgeConfigId}/items?teamId=${teamId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [
        {
          operation: 'upsert',
          key: CATALOG_KEY,
          value: {
            ...nextCatalog,
            site: {
              ...(nextCatalog.site || {}),
              updatedAt: new Date().toISOString(),
            },
          },
          description: 'LLM note navigator catalog',
        },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    const error = new Error(`Edge Config write failed: ${response.status} ${text}`);
    error.statusCode = response.status;
    throw error;
  }
}

module.exports = {
  CATALOG_KEY,
  defaultCatalog,
  filterNotes,
  getCatalog,
  readJsonBody,
  sendJson,
  assertAdminAccess,
  updateCatalogInEdgeConfig,
};
