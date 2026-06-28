const db = require('./db');

function normalizeLimit(limit, defaultLimit = 200, maxLimit = 1000) {
  const parsed = Number(limit);
  if (!Number.isFinite(parsed)) return defaultLimit;
  return Math.min(Math.max(Math.floor(parsed), 1), maxLimit);
}

async function getVendorPartnerOptions(rawQuery = '', options = {}) {
  const query = String(rawQuery || '').trim();
  const limit = normalizeLimit(options.limit, 200, 1000);

  const params = [];
  let sql = `
    SELECT
      vendor1_id,
      partner_id,
      name1,
      name2
    FROM vendor1
    WHERE partner_id IS NOT NULL
      AND partner_id <> ''
  `;

  if (query) {
    sql += ' AND partner_id LIKE ?';
    params.push(`${query}%`);
  }

  sql += ' ORDER BY partner_id LIMIT ?';
  params.push(limit);

  const rows = await db.query(sql, params);

  return (rows || []).map(row => ({
    vendor1_id: typeof row.vendor1_id === 'bigint' ? row.vendor1_id.toString() : row.vendor1_id,
    partner_id: typeof row.partner_id === 'bigint' ? row.partner_id.toString() : row.partner_id,
    name1: typeof row.name1 === 'bigint' ? row.name1.toString() : row.name1,
    name2: typeof row.name2 === 'bigint' ? row.name2.toString() : row.name2
  }));
}

module.exports = {
  getVendorPartnerOptions,
  normalizeLimit
};
