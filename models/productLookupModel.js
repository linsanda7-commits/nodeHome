const db = require('./db');

function normalizeLimit(limit, defaultLimit = 50, maxLimit = 200) {
  const parsed = Number(limit);
  if (!Number.isFinite(parsed)) return defaultLimit;
  return Math.min(Math.max(Math.floor(parsed), 1), maxLimit);
}

async function searchProductIds(rawQuery, options = {}) {
  const query = String(rawQuery || '').trim();
  const limit = normalizeLimit(options.limit, 50, 200);

  const params = [];
  let sql = `
    SELECT product_id
    FROM product_invoice_f
    WHERE product_id IS NOT NULL
      AND product_id <> ''
  `;

  // Prefix matching preserves index usage for large product master tables.
  if (query) {
    sql += ' AND product_id LIKE ?';
    params.push(`${query}%`);
  }

  sql += ' ORDER BY product_id LIMIT ?';
  params.push(limit);

  const rows = await db.query(sql, params);

  return (rows || [])
    .map(row => String((row && row.product_id) || '').trim())
    .filter(Boolean);
}

module.exports = {
  searchProductIds,
  normalizeLimit
};
