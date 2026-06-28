// controllers/productionOrderController.js
const productionOrderModel = require('../models/productionOrderModel');
const productLookupModel = require('../models/productLookupModel');
const vendorLookupModel = require('../models/vendorLookupModel');
const db = require('../models/db');

function sanitizeRow(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      typeof value === 'bigint' ? value.toString() : value
    ])
  );
}

function formatDateInput(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateTimeInput(value) {
  if (!value) return '';

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function addDays(date, days) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

function getTransportPlanRange(query = {}) {
  const today = new Date();
  let startDate = formatDateInput(query.start_date) || formatDateInput(today);
  let endDate = formatDateInput(query.end_date) || formatDateInput(addDays(today, 3));

  if (startDate && endDate && startDate > endDate) {
    const swapped = startDate;
    startDate = endDate;
    endDate = swapped;
  }

  return { startDate, endDate };
}

function mergeTransportPlanJobs(activeJobs, linkedJobs) {
  const merged = new Map();

  (activeJobs || []).forEach(job => {
    const key = String(job.scm_job_id);
    if (!merged.has(key)) merged.set(key, job);
  });

  (linkedJobs || []).forEach(job => {
    const key = String(job.scm_job_id);
    if (!merged.has(key)) merged.set(key, job);
  });

  return Array.from(merged.values());
}

async function getTransportPlanById(transportPlanId) {
  const rows = await db.query(
    `
      SELECT
        transport_plan_id,
        plan_no,
        truck_id,
        driver_id,
        plan_date,
        start_location,
        end_location,
        departure_time,
        estimated_return_time,
        status,
        remark,
        created_by,
        created_at
      FROM transport_plan
      WHERE transport_plan_id = ?
      LIMIT 1
    `,
    [transportPlanId]
  );

  const row = sanitizeRow((rows && rows[0]) || {});
  if (!row.transport_plan_id) return null;

  return {
    ...row,
    plan_date: formatDateInput(row.plan_date),
    departure_time: formatDateTimeInput(row.departure_time),
    estimated_return_time: formatDateTimeInput(row.estimated_return_time),
    created_at: row.created_at ? new Date(row.created_at) : null
  };
}

async function getTransportPlanJobs(transportPlanId) {
  const rows = await db.query(
    `
      SELECT
        tpj.transport_plan_job_id,
        tpj.transport_plan_id,
        tpj.scm_job_id,
        tpj.sequence_no,
        tpj.qty_assigned,
        tpj.status,
        sj.job_no,
        sj.job_type,
        sj.source_type,
        sj.source_id,
        sj.status AS job_status
      FROM transport_plan_job AS tpj
      LEFT JOIN scm_job AS sj
        ON sj.scm_job_id = tpj.scm_job_id
      WHERE tpj.transport_plan_id = ?
      ORDER BY tpj.sequence_no, tpj.transport_plan_job_id
    `,
    [transportPlanId]
  );

  return (rows || []).map(sanitizeRow);
}

async function getTransportPlanJobDetailAssignments(transportPlanId) {
  try {
    const rows = await db.query(
      `
        SELECT
          tpjd.transport_plan_job_id,
          tpjd.scm_job_detail_id,
          tpjd.qty_assigned
        FROM transport_plan_job_detail AS tpjd
        INNER JOIN transport_plan_job AS tpj
          ON tpj.transport_plan_job_id = tpjd.transport_plan_job_id
        WHERE tpj.transport_plan_id = ?
        ORDER BY tpjd.transport_plan_job_id, tpjd.scm_job_detail_id
      `,
      [transportPlanId]
    );

    const lookup = {};
    (rows || []).map(sanitizeRow).forEach(row => {
      const jobKey = String(row.transport_plan_job_id);
      if (!lookup[jobKey]) lookup[jobKey] = {};
      lookup[jobKey][String(row.scm_job_detail_id)] = Number(row.qty_assigned || 0);
    });

    return lookup;
  } catch (err) {
    if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.errno === 1146)) {
      return {};
    }
    throw err;
  }
}

async function getTransportPlanJobOptions(linkedJobs = []) {
  const activeJobsRaw = await db.query(`
    SELECT
      scm_job_id,
      job_no,
      job_type,
      source_type,
      source_id,
      status
    FROM scm_job
    WHERE job_type IN ('PURCHASE_TRANSPORT', 'FACTORY_TRANSPORT', 'RETURN_TRANSPORT', 'DELIVERY', 'PRODUCTION')
      AND (
        status IN ('OPEN', 'PARTIAL')
        OR (job_type = 'PRODUCTION' AND status = 'COMPLETED')
      )
    ORDER BY scm_job_id DESC
    LIMIT 500
  `);

  const activeJobs = (activeJobsRaw || []).map(sanitizeRow);
  return mergeTransportPlanJobs(activeJobs, linkedJobs);
}

async function getTransportPlanJobDetailLookup(jobOptions = [], excludedTransportPlanId = null) {
  const jobIds = (jobOptions || []).map(job => Number(job.scm_job_id)).filter(Number.isFinite);
  if (!jobIds.length) return {};

  const placeholders = jobIds.map(() => '?').join(',');
  const detailsRaw = await db.query(
    `
      SELECT
        scm_job_detail_id,
        scm_job_id,
        product_id,
        qty_required,
        qty_completed
      FROM scm_job_detail
      WHERE scm_job_id IN (${placeholders})
      ORDER BY scm_job_id, scm_job_detail_id
    `,
    jobIds
  );

  const assignedByJob = new Map();
  const assignedByDetail = new Map();

  const assignedParams = [...jobIds];
  let assignedJobSql = `
    SELECT
      tpj.scm_job_id,
      SUM(COALESCE(tpj.qty_assigned, 0)) AS qty_assigned_total
    FROM transport_plan_job AS tpj
    INNER JOIN transport_plan AS tp
      ON tp.transport_plan_id = tpj.transport_plan_id
    WHERE tpj.scm_job_id IN (${placeholders})
      AND COALESCE(tp.status, 'PLANNED') <> 'CANCELLED'
  `;

  if (excludedTransportPlanId) {
    assignedJobSql += ' AND tpj.transport_plan_id <> ?';
    assignedParams.push(Number(excludedTransportPlanId));
  }

  assignedJobSql += ' GROUP BY tpj.scm_job_id';
  const assignedJobRaw = await db.query(assignedJobSql, assignedParams);
  (assignedJobRaw || []).map(sanitizeRow).forEach(row => {
    assignedByJob.set(String(row.scm_job_id), Number(row.qty_assigned_total || 0));
  });

  try {
    const detailParams = [...jobIds];
    let assignedDetailSql = `
      SELECT
        tpjd.scm_job_detail_id,
        SUM(COALESCE(tpjd.qty_assigned, 0)) AS qty_assigned_total
      FROM transport_plan_job_detail AS tpjd
      INNER JOIN transport_plan_job AS tpj
        ON tpj.transport_plan_job_id = tpjd.transport_plan_job_id
      INNER JOIN transport_plan AS tp
        ON tp.transport_plan_id = tpj.transport_plan_id
      WHERE tpj.scm_job_id IN (${placeholders})
        AND COALESCE(tp.status, 'PLANNED') <> 'CANCELLED'
    `;

    if (excludedTransportPlanId) {
      assignedDetailSql += ' AND tpj.transport_plan_id <> ?';
      detailParams.push(Number(excludedTransportPlanId));
    }

    assignedDetailSql += ' GROUP BY tpjd.scm_job_detail_id';
    const assignedDetailRaw = await db.query(assignedDetailSql, detailParams);
    (assignedDetailRaw || []).map(sanitizeRow).forEach(row => {
      assignedByDetail.set(String(row.scm_job_detail_id), Number(row.qty_assigned_total || 0));
    });
  } catch (err) {
    if (!(err && (err.code === 'ER_NO_SUCH_TABLE' || err.errno === 1146))) {
      throw err;
    }
  }

  const lookup = {};
  (detailsRaw || []).map(sanitizeRow).forEach(detail => {
    const jobKey = String(detail.scm_job_id);
    if (!lookup[jobKey]) {
      lookup[jobKey] = {
        details: [],
        totals: {
          qty_required: 0,
          qty_completed: 0,
          qty_assigned: 0,
          qty_remaining: 0
        }
      };
    }

    const qtyRequired = Number(detail.qty_required || 0);
    const qtyCompleted = Number(detail.qty_completed || 0);
    const qtyAssigned = Number(assignedByDetail.get(String(detail.scm_job_detail_id)) || 0);

    lookup[jobKey].details.push({
      scm_job_detail_id: detail.scm_job_detail_id,
      product_id: detail.product_id,
      qty_required: qtyRequired,
      qty_completed: qtyCompleted,
      qty_assigned: qtyAssigned,
      qty_remaining: Math.max(qtyRequired - qtyAssigned, 0)
    });

    lookup[jobKey].totals.qty_required += qtyRequired;
    lookup[jobKey].totals.qty_completed += qtyCompleted;
    lookup[jobKey].totals.qty_assigned += qtyAssigned;
  });

  Object.entries(lookup).forEach(([jobKey, entry]) => {
    const fallbackAssigned = Number(assignedByJob.get(jobKey) || 0);
    entry.totals.qty_assigned = Math.max(entry.totals.qty_assigned, fallbackAssigned);
    entry.totals.qty_remaining = Math.max(
      entry.totals.qty_required - entry.totals.qty_assigned,
      0
    );
  });

  return lookup;
}

async function persistTransportPlan(reqBody, transportPlanId = null) {
  const {
    plan_no,
    truck_id,
    driver_id,
    plan_date,
    start_location,
    end_location,
    departure_time,
    estimated_return_time,
    status,
    remark,
    created_by,
    scm_job_id,
    sequence_no,
    qty_assigned,
    job_status,
    detail_assignments_json
  } = reqBody;

  const normalizedPlanNo = plan_no || await getNextTransportPlanNo();
  const jobs = normalizeTransportPlanJobs(scm_job_id, sequence_no, qty_assigned, job_status, detail_assignments_json);

  const conn = await db.getConnection();
  try {
    try {
      await conn.query('SELECT 1 FROM transport_plan_job_detail LIMIT 1');
    } catch (err) {
      if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.errno === 1146)) {
        throw new Error('transport_plan_job_detail table is required. Apply the SCM schema update before saving transport plans.');
      }
      throw err;
    }

    await conn.beginTransaction();

    let savedTransportPlanId = transportPlanId;

    if (transportPlanId) {
      await conn.query(
        `
          UPDATE transport_plan
          SET plan_no = ?, truck_id = ?, driver_id = ?, plan_date = ?, start_location = ?, end_location = ?, departure_time = ?, estimated_return_time = ?, status = ?, remark = ?, created_by = ?
          WHERE transport_plan_id = ?
        `,
        [
          normalizedPlanNo,
          truck_id ? Number(truck_id) : null,
          driver_id ? Number(driver_id) : null,
          plan_date || null,
          start_location ? Number(start_location) : null,
          end_location ? Number(end_location) : null,
          normalizeDateTimeInput(departure_time),
          normalizeDateTimeInput(estimated_return_time),
          status || 'PLANNED',
          remark || null,
          created_by || null,
          transportPlanId
        ]
      );

      await conn.query('DELETE FROM transport_plan_job WHERE transport_plan_id = ?', [transportPlanId]);
    } else {
      const planResult = await conn.query(
        `
          INSERT INTO transport_plan
            (plan_no, truck_id, driver_id, plan_date, start_location, end_location, departure_time, estimated_return_time, status, remark, created_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `,
        [
          normalizedPlanNo,
          truck_id ? Number(truck_id) : null,
          driver_id ? Number(driver_id) : null,
          plan_date || null,
          start_location ? Number(start_location) : null,
          end_location ? Number(end_location) : null,
          normalizeDateTimeInput(departure_time),
          normalizeDateTimeInput(estimated_return_time),
          status || 'PLANNED',
          remark || null,
          created_by || null
        ]
      );

      savedTransportPlanId = planResult.insertId;
    }

    const insertJobSql = `
      INSERT INTO transport_plan_job
        (transport_plan_id, scm_job_id, sequence_no, qty_assigned, status)
      VALUES (?, ?, ?, ?, ?)
    `;

    const insertJobDetailSql = `
      INSERT INTO transport_plan_job_detail
        (transport_plan_job_id, scm_job_detail_id, qty_assigned)
      VALUES (?, ?, ?)
    `;

    for (const line of jobs) {
      if (!line.scm_job_id) continue;
      const totalAssignedFromDetails = (line.detail_assignments || []).reduce(
        (sum, detail) => sum + Number(detail.qty_assigned || 0),
        0
      );
      const lineQtyAssigned = (line.detail_assignments || []).length
        ? totalAssignedFromDetails
        : line.qty_assigned;

      const insertResult = await conn.query(insertJobSql, [
        savedTransportPlanId,
        Number(line.scm_job_id),
        line.sequence_no,
        lineQtyAssigned,
        line.status
      ]);

      const transportPlanJobId = insertResult && insertResult.insertId ? Number(insertResult.insertId) : null;
      if (!transportPlanJobId) continue;

      for (const detail of line.detail_assignments || []) {
        if (!detail.scm_job_detail_id) continue;
        const detailQtyAssigned = Number(detail.qty_assigned || 0);
        if (!Number.isFinite(detailQtyAssigned) || detailQtyAssigned <= 0) continue;

        await conn.query(insertJobDetailSql, [
          transportPlanJobId,
          Number(detail.scm_job_detail_id),
          detailQtyAssigned
        ]);
      }
    }

    await conn.commit();
    return savedTransportPlanId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  displayProductionOrders: async (req, res) => {
    try {
      const ordersRaw = await productionOrderModel.getAllOrders();

      const sanitizeRow = row => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          typeof value === 'bigint' ? value.toString() : value
        ])
      );

      const orders = (ordersRaw || []).map(raw => {
        const o = sanitizeRow(raw);
        return {
          ...o,
          production_date: o.production_date ? new Date(o.production_date) : null,
          quantity: o.total_qty
        };
      });

      const ids = orders.map(o => o.id).filter(Boolean);
      const rawDetails = ids.length ? await productionOrderModel.getDetailsByOrderIds(ids) : [];

      const detailsByOrder = {};
      (rawDetails || []).forEach(raw => {
        const d = sanitizeRow(raw);
        const key = d.production_order_id;
        if (!detailsByOrder[key]) detailsByOrder[key] = [];
        detailsByOrder[key].push(d);
      });

      // Fallback counts for legacy rows where counters may still be null.
      orders.forEach(order => {
        const orderDetails = detailsByOrder[order.id] || [];
        if (order.total_detail_count === null || order.total_detail_count === undefined || order.total_detail_count === '') {
          order.total_detail_count = orderDetails.length;
        }
        if (order.completed_detail_count === null || order.completed_detail_count === undefined || order.completed_detail_count === '') {
          order.completed_detail_count = orderDetails.filter(detail => detail.marked_completed_at).length;
        }
      });

      res.render('productionOrder/productionOrder', { orders, detailsByOrder });
    } catch (err) {
      console.error('productionOrderController error:', err);
      res.status(500).send('Error fetching production orders');
    }
  },

  showCreateForm: async (req, res) => {
    try {
      const statuses = ['OPEN', 'IN_PROGRESS', 'PARTIAL', 'COMPLETED', 'CANCELLED'];
      const productionNo = await productionOrderModel.getNextProductionNo();
      const productIdOptions = await productLookupModel.searchProductIds('', { limit: 100 });
      const vendorOptions = await vendorLookupModel.getVendorPartnerOptions('', { limit: 1000 });
      res.render('productionOrder/productionOrderForm', { statuses, productionNo, vendorOptions, productIdOptions });
    } catch (err) {
      console.error('productionOrderController showCreateForm error:', err);
      res.status(500).send('Error loading production order form');
    }
  },

  processCreateForm: async (req, res) => {
    try {
      const {
        production_no,
        factory_id,
        planned_start_date,
        planned_finish_date,
        actual_finish_date,
        status,
        source_type,
        source_id,
        remark,
        product_id,
        qty_ordered,
        qty_completed
      } = req.body;

      const generatedProductionNo = await productionOrderModel.getNextProductionNo();

      const orderData = {
        production_no: production_no || generatedProductionNo,
        factory_id,
        planned_start_date: planned_start_date || null,
        planned_finish_date: planned_finish_date || null,
        actual_finish_date: actual_finish_date || null,
        status: status || null,
        source_type: source_type || null,
        source_id: source_id ? Number(source_id) : null,
        remark: remark || null
      };

      const details = [];
      if (product_id) {
        const productIds = Array.isArray(product_id) ? product_id : [product_id];
        const orderedQtys = Array.isArray(qty_ordered) ? qty_ordered : [qty_ordered];
        const completedQtys = Array.isArray(qty_completed) ? qty_completed : [qty_completed];

        for (let i = 0; i < productIds.length; i++) {
          const productId = productIds[i];
          if (!productId) continue;
          details.push({
            product_id: productId,
            qty_ordered: orderedQtys[i] ? Number(orderedQtys[i]) : 0,
            qty_completed: completedQtys[i] ? Number(completedQtys[i]) : 0
          });
        }
      }

      await productionOrderModel.createOrderWithDetails(orderData, details);
      res.redirect('/productionOrders');
    } catch (err) {
      console.error('productionOrderController processCreateForm error:', err);
      res.status(500).send('Error saving production order');
    }
  },

  searchProductIds: async (req, res) => {
    try {
      const rawQuery = req.query && req.query.q ? String(req.query.q) : '';
      const query = rawQuery.trim();
      const rawLimit = req.query && req.query.limit ? req.query.limit : 50;
      const limit = productLookupModel.normalizeLimit(rawLimit, 50, 100);

      if (query.length < 2) {
        return res.json({ products: [] });
      }

      const products = await productLookupModel.searchProductIds(query, { limit });

      return res.json({ products });
    } catch (err) {
      console.error('productionOrderController searchProductIds error:', err);
      return res.status(500).json({ products: [], message: 'Error searching product ids.' });
    }
  },

  updateDetailProgress: async (req, res) => {
    try {
      const orderId = Number(req.params.orderId);
      const detailId = Number(req.params.detailId);
      const completedQty = Number(req.body.qty_completed);

      if (!Number.isInteger(orderId) || !Number.isInteger(detailId)) {
        return res.status(400).json({ success: false, message: 'Invalid order/detail id.' });
      }

      if (!Number.isFinite(completedQty) || completedQty < 0) {
        return res.status(400).json({ success: false, message: 'qty_completed must be a valid non-negative number.' });
      }

      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();

        const details = await conn.query(
          `
            SELECT production_order_detail_id, production_order_id, qty_ordered, qty_completed, marked_completed_at
            FROM production_order_detail
            WHERE production_order_detail_id = ? AND production_order_id = ?
            LIMIT 1
            FOR UPDATE
          `,
          [detailId, orderId]
        );

        if (!details || !details.length) {
          await conn.rollback();
          return res.status(404).json({ success: false, message: 'Production detail not found.' });
        }

        const currentDetail = sanitizeRow(details[0]);
        if (currentDetail.marked_completed_at) {
          await conn.rollback();
          return res.status(409).json({
            success: false,
            message: 'This detail line is already marked completed and cannot be edited.',
            detail_id: detailId,
            marked_completed_at: currentDetail.marked_completed_at
          });
        }

        await conn.query(
          `
            UPDATE production_order_detail
            SET qty_completed = ?
            WHERE production_order_detail_id = ? AND production_order_id = ?
          `,
          [completedQty, detailId, orderId]
        );

        const orderStatus = await syncProductionOrderStatus(conn, orderId);

        await conn.commit();
        return res.json({
          success: true,
          message: 'Qty completed saved.',
          detail_id: detailId,
          production_order_id: orderId,
          qty_completed: completedQty,
          order_status: orderStatus
        });
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error('productionOrderController updateDetailProgress error:', err);
      res.status(500).json({ success: false, message: 'Error saving completed qty.' });
    }
  },

  completeDetailAndCreateScmJob: async (req, res) => {
    try {
      const orderId = Number(req.params.orderId);
      const detailId = Number(req.params.detailId);
      const requestedCompletedQty = req.body.qty_completed !== undefined && req.body.qty_completed !== ''
        ? Number(req.body.qty_completed)
        : null;

      if (!Number.isInteger(orderId) || !Number.isInteger(detailId)) {
        return res.status(400).json({ success: false, message: 'Invalid order/detail id.' });
      }

      if (requestedCompletedQty !== null && (!Number.isFinite(requestedCompletedQty) || requestedCompletedQty < 0)) {
        return res.status(400).json({ success: false, message: 'qty_completed must be a valid non-negative number.' });
      }

      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();

        const rows = await conn.query(
          `
            SELECT
              po.production_order_id,
              po.production_no,
              po.factory_id,
              po.planned_start_date,
              pod.production_order_detail_id,
              pod.product_id,
              pod.qty_ordered,
              pod.qty_completed,
              pod.marked_completed_at
            FROM production_order AS po
            INNER JOIN production_order_detail AS pod
              ON pod.production_order_id = po.production_order_id
            WHERE po.production_order_id = ?
              AND pod.production_order_detail_id = ?
            LIMIT 1
            FOR UPDATE
          `,
          [orderId, detailId]
        );

        if (!rows || !rows.length) {
          await conn.rollback();
          return res.status(404).json({ success: false, message: 'Production detail not found.' });
        }

        const detail = sanitizeRow(rows[0]);
        if (detail.marked_completed_at) {
          await conn.rollback();
          return res.status(409).json({
            success: false,
            message: 'This detail line was already marked completed.',
            detail_id: detailId,
            marked_completed_at: detail.marked_completed_at
          });
        }

        const qtyOrdered = Number(detail.qty_ordered || 0);
        const finalCompletedQty = requestedCompletedQty !== null
          ? requestedCompletedQty
          : Number(detail.qty_completed || 0);

        await conn.query(
          `
            UPDATE production_order_detail
            SET qty_completed = ?, marked_completed_at = NOW()
            WHERE production_order_detail_id = ? AND production_order_id = ?
          `,
          [finalCompletedQty, detailId, orderId]
        );

        const markedRows = await conn.query(
          `
            SELECT marked_completed_at
            FROM production_order_detail
            WHERE production_order_detail_id = ? AND production_order_id = ?
            LIMIT 1
          `,
          [detailId, orderId]
        );
        const markedCompletedAt = markedRows && markedRows.length ? sanitizeRow(markedRows[0]).marked_completed_at : null;

        const marker = `AUTO_PO_DETAIL_COMPLETE:${detailId}`;

        const existingJobs = await conn.query(
          `
            SELECT scm_job_id
            FROM scm_job
            WHERE job_type = 'PRODUCTION'
              AND source_type = 'PRODUCTION_ORDER'
              AND source_id = ?
              AND remark LIKE ?
            ORDER BY scm_job_id DESC
            LIMIT 1
          `,
          [orderId, `%${marker}%`]
        );

        let scmJobId = existingJobs && existingJobs.length ? Number(existingJobs[0].scm_job_id) : null;
        let createdScmJob = false;

        if (!scmJobId) {
          const jobNo = await getNextScmJobNoFromQuery(conn, new Date());
          const plannedDate = detail.planned_start_date
            ? new Date(detail.planned_start_date).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10);

          const scmInsert = await conn.query(
            `
              INSERT INTO scm_job
                (job_no, job_type, source_type, source_id, planned_date, status, completion_percent, created_at, completed_at, remark)
              VALUES (?, 'PRODUCTION', 'PRODUCTION_ORDER', ?, ?, 'COMPLETED', 100, NOW(), NOW(), ?)
            `,
            [jobNo, orderId, plannedDate, `${marker}; production_no=${detail.production_no || ''}; product_id=${detail.product_id || ''}`]
          );

          scmJobId = Number(scmInsert.insertId);
          createdScmJob = true;
        }

        const existingJobDetails = await conn.query(
          `
            SELECT scm_job_detail_id
            FROM scm_job_detail
            WHERE scm_job_id = ? AND product_id = ?
            ORDER BY scm_job_detail_id DESC
            LIMIT 1
          `,
          [scmJobId, detail.product_id || null]
        );

        if (existingJobDetails && existingJobDetails.length) {
          await conn.query(
            `
              UPDATE scm_job_detail
              SET qty_required = ?, qty_completed = ?
              WHERE scm_job_detail_id = ?
            `,
            [qtyOrdered, finalCompletedQty, Number(existingJobDetails[0].scm_job_detail_id)]
          );
        } else {
          await conn.query(
            `
              INSERT INTO scm_job_detail
                (scm_job_id, product_id, qty_required, qty_completed)
              VALUES (?, ?, ?, ?)
            `,
            [scmJobId, detail.product_id || null, qtyOrdered, finalCompletedQty]
          );
        }

        const orderStatus = await syncProductionOrderStatus(conn, orderId);

        await conn.commit();
        return res.json({
          success: true,
          message: 'Detail marked completed and SCM job linked.',
          detail_id: detailId,
          production_order_id: orderId,
          qty_completed: finalCompletedQty,
          marked_completed_at: markedCompletedAt,
          scm_job_id: scmJobId,
          scm_job_created: createdScmJob,
          order_status: orderStatus
        });
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error('productionOrderController completeDetailAndCreateScmJob error:', err);
      res.status(500).json({ success: false, message: 'Error completing production detail.' });
    }
  },

  showScmJobForm: async (req, res) => {
    try {
      const jobTypes = [
        { value: 'PURCHASE_TRANSPORT', label: 'Transport - Purchase' },
        { value: 'FACTORY_TRANSPORT', label: 'Transport - Factory' },
        { value: 'PRODUCTION', label: 'Production Tracking' },
        { value: 'RETURN_TRANSPORT', label: 'Transport - Return' },
        { value: 'DELIVERY', label: 'Delivery' }
      ];
      const sourceTypes = ['COIL_PURCHASE', 'PURCHASE_INVOICE', 'PRODUCTION_ORDER', 'CUSTOMER_ORDER', 'WAREHOUSE', 'MANUAL'];
      const statuses = ['OPEN', 'PARTIAL', 'COMPLETED', 'CANCELLED'];
      const today = new Date();
      const jobNo = await getNextScmJobNo(today);
      const productIdOptions = await productLookupModel.searchProductIds('', { limit: 100 });
      const vendorOptions = await vendorLookupModel.getVendorPartnerOptions('', { limit: 1000 });

      res.render('productionOrder/scmJobForm', {
        jobTypes,
        sourceTypes,
        statuses,
        jobNo,
        defaultPlannedDate: today.toISOString().slice(0, 10),
        vendorOptions,
        productIdOptions
      });
    } catch (err) {
      console.error('productionOrderController showScmJobForm error:', err);
      res.status(500).send('Error loading SCM job form');
    }
  },

  saveScmJob: async (req, res) => {
    try {
      const {
        job_no,
        job_type,
        source_type,
        source_id,
        from_location_id,
        to_location_id,
        planned_date,
        due_date,
        status,
        completion_percent,
        completed_at,
        remark,
        product_id,
        qty_required,
        qty_completed
      } = req.body;

      const normalizedJobNo = job_no || await getNextScmJobNo();
      const details = normalizeScmDetails(product_id, qty_required, qty_completed);

      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();

        const insertJobSql = `
          INSERT INTO scm_job
            (job_no, job_type, source_type, source_id, from_location_id, to_location_id, planned_date, due_date, status, completion_percent, created_at, completed_at, remark)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?)
        `;

        const jobResult = await conn.query(insertJobSql, [
          normalizedJobNo,
          job_type || null,
          source_type || null,
          source_id ? Number(source_id) : null,
          from_location_id ? Number(from_location_id) : null,
          to_location_id ? Number(to_location_id) : null,
          planned_date || null,
          due_date || null,
          status || 'OPEN',
          completion_percent !== undefined && completion_percent !== '' ? Number(completion_percent) : null,
          completed_at || null,
          remark || null
        ]);

        const scmJobId = jobResult.insertId;

        const insertDetailSql = `
          INSERT INTO scm_job_detail
            (scm_job_id, product_id, qty_required, qty_completed)
          VALUES (?, ?, ?, ?)
        `;

        for (const detail of details) {
          if (!detail.product_id) continue;
          await conn.query(insertDetailSql, [
            scmJobId,
            detail.product_id,
            detail.qty_required,
            detail.qty_completed
          ]);
        }

        await conn.commit();
        res.redirect('/productionOrders/scm');
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error('productionOrderController saveScmJob error:', err);
      res.status(500).send('Error saving SCM job');
    }
  },

  displayScmJobs: async (req, res) => {
    try {
      const startDate = normalizeDateOnlyInput(req.query.start_date) || getRelativeDateString(-30);
      const endDate = normalizeDateOnlyInput(req.query.end_date) || getRelativeDateString(0);

      const jobsRaw = await db.query(`
        SELECT
          scm_job_id,
          job_no,
          job_type,
          source_type,
          source_id,
          from_location_id,
          from_vendor.partner_id AS from_location_partner_id,
          to_location_id,
          to_vendor.partner_id AS to_location_partner_id,
          planned_date,
          due_date,
          status,
          completion_percent,
          created_at,
          completed_at,
          remark
        FROM scm_job
        LEFT JOIN vendor1 AS from_vendor
          ON from_vendor.vendor1_id = scm_job.from_location_id
        LEFT JOIN vendor1 AS to_vendor
          ON to_vendor.vendor1_id = scm_job.to_location_id
        WHERE created_at >= ?
          AND created_at < DATE_ADD(?, INTERVAL 1 DAY)
        ORDER BY created_at DESC, scm_job_id DESC
      `, [startDate, endDate]);

      const jobs = (jobsRaw || []).map(sanitizeRow).map(job => ({
        ...job,
        planned_date: job.planned_date ? new Date(job.planned_date) : null,
        due_date: job.due_date ? new Date(job.due_date) : null,
        created_at: job.created_at ? new Date(job.created_at) : null,
        completed_at: job.completed_at ? new Date(job.completed_at) : null
      }));

      const jobIds = jobs.map(job => job.scm_job_id).filter(Boolean);
      let detailsRaw = [];

      if (jobIds.length) {
        const placeholders = jobIds.map(() => '?').join(',');
        detailsRaw = await db.query(`
          SELECT
            scm_job_detail_id,
            scm_job_id,
            product_id,
            qty_required,
            qty_completed
          FROM scm_job_detail
          WHERE scm_job_id IN (${placeholders})
          ORDER BY scm_job_id, scm_job_detail_id
        `, jobIds);
      }

      const scmJobDetailsByJob = {};
      (detailsRaw || []).map(sanitizeRow).forEach(detail => {
        const jobId = String(detail.scm_job_id);
        if (!scmJobDetailsByJob[jobId]) scmJobDetailsByJob[jobId] = [];
        scmJobDetailsByJob[jobId].push(detail);
      });

      res.render('productionOrder/scmJob', {
        scmJobs: jobs,
        scmJobDetailsByJob,
        filter: {
          start_date: startDate,
          end_date: endDate
        }
      });
    } catch (err) {
      console.error('productionOrderController displayScmJobs error:', err);
      res.status(500).send('Error fetching SCM jobs');
    }
  },

  showTransportPlanForm: async (req, res) => {
    try {
      const statuses = ['PLANNED', 'LOADING', 'ON_ROUTE', 'COMPLETED', 'CANCELLED'];
      const jobStatuses = ['PLANNED', 'LOADED', 'DELIVERED'];
      const today = new Date();
      const planNo = await getNextTransportPlanNo(today);
      const vendorOptions = await vendorLookupModel.getVendorPartnerOptions('', { limit: 1000 });
      const scmJobs = await getTransportPlanJobOptions();
      const scmJobDetailsByJob = await getTransportPlanJobDetailLookup(scmJobs);

      res.render('productionOrder/transportPlanForm', {
        statuses,
        jobStatuses,
        planNo,
        defaultPlanDate: formatDateInput(today),
        scmJobs,
        scmJobDetailsByJob,
        vendorOptions,
        formAction: '/productionOrders/transport-plan/form',
        submitLabel: 'Save Transport Plan',
        pageTitle: 'Transport Plan Form',
        heading: 'SCM Transport Plan Entry',
        description: 'Use transport_plan to sequence transport work against active SCM transport jobs.',
        formMode: 'create',
        editingPlan: null,
        planJobs: [],
        selectedStartLocationPartnerId: '',
        selectedEndLocationPartnerId: ''
      });
    } catch (err) {
      console.error('productionOrderController showTransportPlanForm error:', err);
      res.status(500).send('Error loading transport plan form');
    }
  },

  showEditTransportPlanForm: async (req, res) => {
    try {
      const statuses = ['PLANNED', 'LOADING', 'ON_ROUTE', 'COMPLETED', 'CANCELLED'];
      const jobStatuses = ['PLANNED', 'LOADED', 'DELIVERED'];
      const transportPlanId = Number(req.params.transportPlanId);

      const editingPlan = await getTransportPlanById(transportPlanId);
      if (!editingPlan) {
        return res.status(404).send('Transport plan not found');
      }

      const planJobs = await getTransportPlanJobs(transportPlanId);
      const detailAssignmentsByJobId = await getTransportPlanJobDetailAssignments(transportPlanId);
      const enrichedPlanJobs = planJobs.map(job => ({
        ...job,
        detail_assignments: detailAssignmentsByJobId[String(job.transport_plan_job_id)] || {}
      }));

      const scmJobs = await getTransportPlanJobOptions(enrichedPlanJobs);
      const scmJobDetailsByJob = await getTransportPlanJobDetailLookup(scmJobs, transportPlanId);
      const vendorOptions = await vendorLookupModel.getVendorPartnerOptions('', { limit: 1000 });
      const startVendor = vendorOptions.find(vendor => String(vendor.vendor1_id) === String(editingPlan.start_location || '')) || null;
      const endVendor = vendorOptions.find(vendor => String(vendor.vendor1_id) === String(editingPlan.end_location || '')) || null;

      res.render('productionOrder/transportPlanForm', {
        statuses,
        jobStatuses,
        planNo: editingPlan.plan_no || '',
        defaultPlanDate: editingPlan.plan_date || '',
        scmJobs,
        scmJobDetailsByJob,
        vendorOptions,
        formAction: `/productionOrders/transport-plan/${transportPlanId}/edit`,
        submitLabel: 'Update Transport Plan',
        pageTitle: `Edit Transport Plan ${editingPlan.plan_no || transportPlanId}`,
        heading: 'Edit SCM Transport Plan',
        description: 'Update the plan header, timing, route, and assigned jobs.',
        formMode: 'edit',
        editingPlan,
        planJobs: enrichedPlanJobs,
        selectedStartLocationPartnerId: startVendor ? startVendor.partner_id : '',
        selectedEndLocationPartnerId: endVendor ? endVendor.partner_id : ''
      });
    } catch (err) {
      console.error('productionOrderController showEditTransportPlanForm error:', err);
      res.status(500).send('Error loading transport plan edit form');
    }
  },

  saveTransportPlan: async (req, res) => {
    try {
      await persistTransportPlan(req.body);
        res.redirect('/productionOrders/transport-plan');
    } catch (err) {
      console.error('productionOrderController saveTransportPlan error:', err);
      res.status(500).send('Error saving transport plan');
    }
  },

  updateTransportPlan: async (req, res) => {
    try {
      const transportPlanId = Number(req.params.transportPlanId);
      const existingPlan = await getTransportPlanById(transportPlanId);
      if (!existingPlan) {
        return res.status(404).send('Transport plan not found');
      }

      await persistTransportPlan(req.body, transportPlanId);
      res.redirect('/productionOrders/transport-plan');
    } catch (err) {
      console.error('productionOrderController updateTransportPlan error:', err);
      res.status(500).send('Error updating transport plan');
    }
  },

  displayTransportPlans: async (req, res) => {
    try {
      const filter = getTransportPlanRange(req.query);
      const plansRaw = await db.query(`
        SELECT
          transport_plan_id,
          plan_no,
          truck_id,
          driver_id,
          plan_date,
          start_location,
          end_location,
          departure_time,
          estimated_return_time,
          status,
          remark,
          created_by,
          created_at
        FROM transport_plan
        WHERE plan_date BETWEEN ? AND ?
        ORDER BY created_at DESC, transport_plan_id DESC
      `, [filter.startDate, filter.endDate]);

      const plans = (plansRaw || []).map(sanitizeRow).map(plan => ({
        ...plan,
        plan_date: plan.plan_date ? new Date(plan.plan_date) : null,
        departure_time: plan.departure_time ? new Date(plan.departure_time) : null,
        estimated_return_time: plan.estimated_return_time ? new Date(plan.estimated_return_time) : null,
        created_at: plan.created_at ? new Date(plan.created_at) : null
      }));

      const planIds = plans.map(plan => plan.transport_plan_id).filter(Boolean);
      let jobsRaw = [];
      if (planIds.length) {
        const placeholders = planIds.map(() => '?').join(',');
        jobsRaw = await db.query(`
          SELECT
            tpj.transport_plan_job_id,
            tpj.transport_plan_id,
            tpj.scm_job_id,
            tpj.sequence_no,
            tpj.qty_assigned,
            tpj.status,
            sj.job_no,
            sj.job_type,
            sj.source_type,
            sj.source_id,
            sj.status AS job_status
          FROM transport_plan_job AS tpj
          LEFT JOIN scm_job AS sj
            ON sj.scm_job_id = tpj.scm_job_id
          WHERE tpj.transport_plan_id IN (${placeholders})
          ORDER BY tpj.transport_plan_id, tpj.sequence_no, tpj.transport_plan_job_id
        `, planIds);
      }

      const planJobsByPlan = {};
      (jobsRaw || []).map(sanitizeRow).forEach(job => {
        const key = String(job.transport_plan_id);
        if (!planJobsByPlan[key]) planJobsByPlan[key] = [];
        planJobsByPlan[key].push(job);
      });

      res.render('productionOrder/transportPlan', { plans, planJobsByPlan, filter });
    } catch (err) {
      console.error('productionOrderController displayTransportPlans error:', err);
      res.status(500).send('Error fetching transport plans');
    }
  }
};

async function getNextScmJobNo(date = new Date()) {
  return getNextScmJobNoFromQuery(db, date);
}

async function getNextScmJobNoFromQuery(queryExecutor, date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const prefix = `SCM${yyyy}${mm}${dd}`;

  const rows = await queryExecutor.query(
    'SELECT COUNT(*) AS total FROM scm_job WHERE job_no LIKE ?',
    [`${prefix}%`]
  );

  const count = Number((rows && rows[0] && rows[0].total) || 0);
  return `${prefix}${String(count + 1).padStart(3, '0')}`;
}

async function syncProductionOrderStatus(conn, orderId) {
  const totals = await conn.query(
    `
      SELECT
        COUNT(*) AS total_lines,
        SUM(CASE WHEN marked_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS marked_completed_lines,
        SUM(CASE WHEN COALESCE(qty_completed, 0) >= COALESCE(qty_ordered, 0) THEN 1 ELSE 0 END) AS completed_lines,
        SUM(CASE WHEN COALESCE(qty_completed, 0) > 0 THEN 1 ELSE 0 END) AS progressed_lines
      FROM production_order_detail
      WHERE production_order_id = ?
    `,
    [orderId]
  );

  const lineSummary = sanitizeRow((totals && totals[0]) || {});
  const totalLines = Number(lineSummary.total_lines || 0);
  const markedCompletedLines = Number(lineSummary.marked_completed_lines || 0);
  const completedLines = Number(lineSummary.completed_lines || 0);
  const progressedLines = Number(lineSummary.progressed_lines || 0);

  let nextStatus = 'OPEN';
  if (totalLines > 0 && completedLines >= totalLines) {
    nextStatus = 'COMPLETED';
  } else if (progressedLines > 0) {
    nextStatus = 'PARTIAL';
  }

  await conn.query(
    'UPDATE production_order SET status = ?, completed_detail_count = ?, total_detail_count = ? WHERE production_order_id = ?',
    [nextStatus, markedCompletedLines, totalLines, orderId]
  );

  return nextStatus;
}

function normalizeScmDetails(productId, qtyRequired, qtyCompleted) {
  if (!productId) return [];

  const products = Array.isArray(productId) ? productId : [productId];
  const requiredList = Array.isArray(qtyRequired) ? qtyRequired : [qtyRequired];
  const completedList = Array.isArray(qtyCompleted) ? qtyCompleted : [qtyCompleted];

  const details = [];
  for (let index = 0; index < products.length; index++) {
    const value = products[index];
    if (!value) continue;

    details.push({
      product_id: value,
      qty_required: requiredList[index] !== undefined && requiredList[index] !== '' ? Number(requiredList[index]) : 0,
      qty_completed: completedList[index] !== undefined && completedList[index] !== '' ? Number(completedList[index]) : 0
    });
  }

  return details;
}

async function getNextTransportPlanNo(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const prefix = `TP${yyyy}${mm}${dd}`;

  const rows = await db.query(
    'SELECT COUNT(*) AS total FROM transport_plan WHERE plan_no LIKE ?',
    [`${prefix}%`]
  );

  const count = Number((rows && rows[0] && rows[0].total) || 0);
  return `${prefix}${String(count + 1).padStart(3, '0')}`;
}

function normalizeTransportPlanJobs(scmJobId, sequenceNo, qtyAssigned, jobStatus, detailAssignmentsJson) {
  if (!scmJobId) return [];

  const jobIds = Array.isArray(scmJobId) ? scmJobId : [scmJobId];
  const sequences = Array.isArray(sequenceNo) ? sequenceNo : [sequenceNo];
  const qtys = Array.isArray(qtyAssigned) ? qtyAssigned : [qtyAssigned];
  const statuses = Array.isArray(jobStatus) ? jobStatus : [jobStatus];
  const detailAssignments = Array.isArray(detailAssignmentsJson) ? detailAssignmentsJson : [detailAssignmentsJson];

  const lines = [];
  for (let index = 0; index < jobIds.length; index++) {
    const currentJobId = jobIds[index];
    if (!currentJobId) continue;

    let parsedAssignments = {};
    try {
      const rawValue = detailAssignments[index];
      if (typeof rawValue === 'string' && rawValue.trim()) {
        parsedAssignments = JSON.parse(rawValue);
      } else if (rawValue && typeof rawValue === 'object') {
        parsedAssignments = rawValue;
      }
    } catch (err) {
      parsedAssignments = {};
    }

    const normalizedDetailAssignments = Object.entries(parsedAssignments || {})
      .map(([detailId, detailQty]) => ({
        scm_job_detail_id: Number(detailId),
        qty_assigned: detailQty !== undefined && detailQty !== '' ? Number(detailQty) : 0
      }))
      .filter(detail => Number.isFinite(detail.scm_job_detail_id) && detail.scm_job_detail_id > 0 && Number.isFinite(detail.qty_assigned) && detail.qty_assigned > 0);

    lines.push({
      scm_job_id: currentJobId,
      sequence_no: sequences[index] !== undefined && sequences[index] !== '' ? Number(sequences[index]) : null,
      qty_assigned: qtys[index] !== undefined && qtys[index] !== '' ? Number(qtys[index]) : null,
      status: statuses[index] || 'PLANNED',
      detail_assignments: normalizedDetailAssignments
    });
  }

  return lines;
}

function normalizeDateTimeInput(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;

  const replaced = trimmed.replace('T', ' ');
  return replaced.length === 16 ? `${replaced}:00` : replaced;
}

function normalizeDateOnlyInput(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  return trimmed;
}

function getRelativeDateString(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}
