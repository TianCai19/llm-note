const { sendJson } = require('./_lib/catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true });

  return sendJson(res, 200, {
    ok: true,
    data: {
      storage: process.env.EDGE_CONFIG ? 'edge-config' : 'bundled-fallback',
      canWrite: Boolean(process.env.EDGE_CONFIG_ID && process.env.VERCEL_TEAM_ID && process.env.VERCEL_ACCESS_TOKEN),
      apiVersion: '2026-05-14',
    },
  });
};
