// models/productionOrderModel.js
const db = require('./db');

// Use existing `po2` table as production orders and `po2_detail` as details
async function getAllOrders(filter = {}) {
  const startDate = filter.startDate || null;
  const endDate = filter.endDate || null;

  const sql = `
    SELECT
      po.production_order_id AS id,
      po.production_no,
      po.factory_id,
      factory_vendor.partner_id AS factory_partner_id,
      po.planned_start_date AS production_date,
      po.status,
      po.completed_detail_count,
      COALESCE(po.total_detail_count, COUNT(pod.production_order_detail_id)) AS total_detail_count,
      po.remark,
      GROUP_CONCAT(DISTINCT pod.product_id ORDER BY pod.product_id SEPARATOR ', ') AS product_ids,
      COALESCE(SUM(pod.qty_ordered), 0) AS total_qty
    FROM production_order AS po
    LEFT JOIN vendor1 AS factory_vendor
      ON CAST(factory_vendor.vendor1_id AS CHAR) = CAST(po.factory_id AS CHAR)
    LEFT JOIN production_order_detail AS pod
      ON po.production_order_id = pod.production_order_id
    WHERE (? IS NULL OR po.planned_start_date >= ?)
      AND (? IS NULL OR po.planned_start_date < DATE_ADD(?, INTERVAL 1 DAY))
    GROUP BY po.production_order_id, po.production_no, po.factory_id, factory_vendor.partner_id, po.planned_start_date, po.status, po.completed_detail_count, po.total_detail_count, po.remark
    ORDER BY po.production_order_id DESC
  `;
  return await db.query(sql, [startDate, startDate, endDate, endDate]);
}

async function getDetailsByOrderIds(orderIds) {
  if (!orderIds || orderIds.length === 0) return [];
  const placeholders = orderIds.map(() => '?').join(',');
  const sql = `SELECT production_order_detail_id AS id, production_order_id, product_id AS product_id, product_id AS item_code, qty_ordered AS planned_qty, qty_completed AS produced_qty, marked_completed_at FROM production_order_detail WHERE production_order_id IN (${placeholders})`;
  return await db.query(sql, orderIds);
}

async function getNextProductionNo(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const datePrefix = `${yyyy}${mm}${dd}`;

  const sql = `
    SELECT COUNT(*) AS total
    FROM production_order
    WHERE production_no LIKE ?
  `;

  const rows = await db.query(sql, [`${datePrefix}%`]);
  const count = Number((rows && rows[0] && rows[0].total) || 0);
  return `${datePrefix}${count + 1}`;
}

async function createOrderWithDetails(orderData, detailRows) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const validDetails = (detailRows || []).filter(detail => detail && detail.product_id);
    const totalDetailCount = validDetails.length;

    const insertOrderSql = `
      INSERT INTO production_order
        (production_no, factory_id, planned_start_date, planned_finish_date, actual_finish_date, status, source_type, source_id, remark, completed_detail_count, total_detail_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const orderResult = await conn.query(insertOrderSql, [
      orderData.production_no,
      orderData.factory_id,
      orderData.planned_start_date || null,
      orderData.planned_finish_date || null,
      orderData.actual_finish_date || null,
      orderData.status || null,
      orderData.source_type || null,
      orderData.source_id || null,
      orderData.remark || null,
      0,
      totalDetailCount
    ]);

    const orderId = orderResult.insertId;

    const insertDetailSql = `
      INSERT INTO production_order_detail
        (production_order_id, product_id, qty_ordered, qty_completed)
      VALUES (?, ?, ?, ?)
    `;

    for (const detail of validDetails) {
      await conn.query(insertDetailSql, [
        orderId,
        detail.product_id,
        detail.qty_ordered || 0,
        detail.qty_completed || 0
      ]);
    }

    // Recalculate counters from persisted rows to avoid null/incorrect values when schema defaults differ.
    const countRows = await conn.query(
      `
        SELECT
          COUNT(*) AS total_lines,
          SUM(CASE WHEN marked_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS completed_lines
        FROM production_order_detail
        WHERE production_order_id = ?
      `,
      [orderId]
    );

    const countSummary = (countRows && countRows[0]) || {};
    const totalLines = Number(countSummary.total_lines || 0);
    const completedLines = Number(countSummary.completed_lines || 0);

    await conn.query(
      'UPDATE production_order SET total_detail_count = ?, completed_detail_count = ? WHERE production_order_id = ?',
      [totalLines, completedLines, orderId]
    );

    await conn.commit();
    return orderId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { getAllOrders, getDetailsByOrderIds, getNextProductionNo, createOrderWithDetails };
