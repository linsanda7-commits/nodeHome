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
  let startDate = formatDateInput(query.start_date) || formatDateInput(addDays(today, -2));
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

async function getVehicleOptions() {
  try {
    const rows = await db.query(`
      SELECT
        vehicle_id,
        plate_number
      FROM vehicle_master
      ORDER BY vehicle_id ASC
      LIMIT 1000
    `);

    return (rows || []).map(sanitizeRow);
  } catch (err) {
    if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.errno === 1146)) {
      return [];
    }
    throw err;
  }
}

async function getVehicleOperatorOptions() {
  try {
    const rows = await db.query(`
      SELECT
        driver_id,
        name,
        license_number
      FROM vehicle_operator
      ORDER BY driver_id ASC
      LIMIT 1000
    `);

    return (rows || []).map(sanitizeRow);
  } catch (err) {
    if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.errno === 1146)) {
      return [];
    }
    throw err;
  }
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

async function persistTransportPlan(reqBody, transportPlanId = null, currentUsername = null) {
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
  const normalizedCreatedBy = String(currentUsername || '').trim() || String(created_by || '').trim() || null;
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
          normalizedCreatedBy,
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
          normalizedCreatedBy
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
// explain following function
// This function builds a snapshot of coil receipt matches for transport plan jobs within a specified date range. 
// It retrieves relevant data from the database, including transport plans, jobs, and their associated product IDs. 
// It also fetches receipt rows and manual matches, then combines this information to determine 
// which products have been matched via receipts or manually. The final output is an array of job objects 
// containing details about the transport plan, job status, product IDs, receipt options, and matched products.
// this function is called from buildCoilReceiptMatchSnapshot
// coil receipt matches for transport plan jobs, which can be useful for reporting, auditing, or further processing within the application.

async function getReceiptRowsForDateRange(startDate, endDate, productIds = []) {
  const trimmedProducts = Array.from(new Set((productIds || []).map(productId => String(productId || '').trim()).filter(Boolean)));
  const params = [startDate, endDate, startDate, endDate];
  let productFilterSql = '';

  if (trimmedProducts.length) {
    const placeholders = trimmedProducts.map(() => '?').join(',');
    productFilterSql = `
      AND TRIM(COALESCE(po2.product_id, '')) IN (${placeholders})
    `;
    params.push(...trimmedProducts);
  }

  const rows = await db.query(
    `
      SELECT
        receipt_refs.receipt_source AS receipt_source,
        receipt_refs.receipt_detail_id AS receipt_detail_id,
        TRIM(COALESCE(po2.product_id, '')) AS product_id,
        TRIM(COALESCE(receipt_refs.name_id, '')) AS item_id,
        TRIM(COALESCE(receipt_refs.invoice_num, '')) AS reference_no,
        receipt_refs.deliver AS receipt_date
      FROM (
        SELECT
          'coil_move_detail' AS receipt_source,
          coil_move_detail_id AS receipt_detail_id,
          po2_id,
          name_id,
          invoice_num,
          deliver
        FROM coil_move_detail
        WHERE po2_id IS NOT NULL
          AND deliver >= ?
          AND deliver < DATE_ADD(?, INTERVAL 1 DAY)

        UNION ALL

        SELECT
          'coil_move_detail_f' AS receipt_source,
          coil_move_detail_id AS receipt_detail_id,
          po2_id,
          name_id,
          invoice_num,
          deliver
        FROM coil_move_detail_f
        WHERE po2_id IS NOT NULL
          AND deliver >= ?
          AND deliver < DATE_ADD(?, INTERVAL 1 DAY)
      ) AS receipt_refs
      INNER JOIN po2
        ON po2.po2_id = receipt_refs.po2_id
      WHERE TRIM(COALESCE(po2.product_id, '')) <> ''
      ${productFilterSql}
      ORDER BY receipt_refs.deliver, receipt_refs.receipt_source, receipt_refs.receipt_detail_id
    `,
    params
  );

  return (rows || []).map(sanitizeRow);
}
// explain following function
// This function retrieves manual coil receipt matches for a given set of transport plan job IDs. It normalizes the input IDs, constructs a SQL query to fetch relevant matches from the `coil_receipt_match` table, and returns the results as an array of sanitized objects. If the specified table does not exist, it gracefully handles the error by returning an empty array. This function is useful for identifying which transport plan jobs have been manually matched with coil receipts, aiding in tracking and managing delivery statuses.
// it uses table coil_receipt_match to get manual matches for transport plan jobs. 
// It is called from buildCoilReceiptMatchSnapshot
async function getManualCoilReceiptMatches(transportPlanJobIds = []) {
  const normalizedIds = (transportPlanJobIds || [])
    .map(value => Number(value))
    .filter(Number.isFinite);

  if (!normalizedIds.length) return [];

  const placeholders = normalizedIds.map(() => '?').join(',');
  try {
    const rows = await db.query(
      `
        SELECT
          transport_plan_job_id,
          receipt_source,
          receipt_detail_id,
          product_id,
          match_note,
          matched_by,
          matched_at
        FROM coil_receipt_match
        WHERE transport_plan_job_id IN (${placeholders})
      `,
      normalizedIds
    );

    return (rows || []).map(sanitizeRow);
  } catch (err) {
    if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.errno === 1146)) {
      return [];
    }
    throw err;
  }
}

async function addManualCoilReceiptMatch(transportPlanJobId, selectedReceiptRefs = [], options = {}) {
  const normalizedJobId = Number(transportPlanJobId);
  if (!Number.isFinite(normalizedJobId)) {
    return { inserted: false, reason: 'invalid-input' };
  }

  const jobRows = await db.query(
    `
      SELECT
        tpj.transport_plan_job_id,
        sj.job_type
      FROM transport_plan_job AS tpj
      INNER JOIN scm_job AS sj
        ON sj.scm_job_id = tpj.scm_job_id
      WHERE tpj.transport_plan_job_id = ?
      LIMIT 1
    `,
    [normalizedJobId]
  );

  const job = sanitizeRow((jobRows && jobRows[0]) || {});
  if (!job.transport_plan_job_id) {
    return { inserted: false, reason: 'job-not-found' };
  }

  const normalizedJobType = String(job.job_type || '').trim().toUpperCase();
  if (!['PURCHASE_TRANSPORT', 'FACTORY_TRANSPORT'].includes(normalizedJobType)) {
    return { inserted: false, reason: 'job-type-not-supported' };
  }

  const assignedRows = await db.query(
    `
      SELECT DISTINCT TRIM(COALESCE(sjd.product_id, '')) AS product_id
      FROM transport_plan_job_detail AS tpjd
      INNER JOIN scm_job_detail AS sjd
        ON sjd.scm_job_detail_id = tpjd.scm_job_detail_id
      WHERE tpjd.transport_plan_job_id = ?
        AND TRIM(COALESCE(sjd.product_id, '')) <> ''
    `,
    [normalizedJobId]
  );

  const assignedProducts = Array.from(new Set((assignedRows || []).map(sanitizeRow).map(row => String(row.product_id || '').trim()).filter(Boolean)));
  if (!assignedProducts.length) {
    return { inserted: false, reason: 'no-assigned-items' };
  }

  const normalizedRefs = Array.isArray(selectedReceiptRefs)
    ? selectedReceiptRefs.map(ref => String(ref || '').trim()).filter(Boolean)
    : [String(selectedReceiptRefs || '').trim()].filter(Boolean);

  const parsedSelections = normalizedRefs.map(ref => {
    const parts = String(ref || '').split(':');
    const source = String(parts[0] || '').trim().toLowerCase();
    const id = Number(parts[1]);
    return {
      receipt_source: source === 'coil_move_detail_f' ? 'coil_move_detail_f' : source === 'coil_move_detail' ? 'coil_move_detail' : null,
      receipt_detail_id: Number.isFinite(id) ? id : null,
      original_ref: ref
    };
  }).filter(ref => ref.receipt_source && Number.isFinite(ref.receipt_detail_id));

  const receiptDetails = [];
  const receiptDetailIdsBySource = {
    coil_move_detail: [],
    coil_move_detail_f: []
  };

  parsedSelections.forEach(selection => {
    if (selection.receipt_source === 'coil_move_detail') {
      receiptDetailIdsBySource.coil_move_detail.push(selection.receipt_detail_id);
    } else if (selection.receipt_source === 'coil_move_detail_f') {
      receiptDetailIdsBySource.coil_move_detail_f.push(selection.receipt_detail_id);
    }
  });

  if (receiptDetailIdsBySource.coil_move_detail.length) {
    const placeholders = receiptDetailIdsBySource.coil_move_detail.map(() => '?').join(',');
    const rows = await db.query(
      `
        SELECT
          'coil_move_detail' AS receipt_source,
          coil_move_detail_id AS receipt_detail_id,
          TRIM(COALESCE(coil_move_detail.invoice_num, '')) AS reference_no,
          TRIM(COALESCE(po2.product_id, '')) AS product_id
        FROM coil_move_detail
        INNER JOIN po2
          ON po2.po2_id = coil_move_detail.po2_id
        WHERE coil_move_detail_id IN (${placeholders})
          AND coil_move_detail.deliver >= ?
          AND coil_move_detail.deliver < DATE_ADD(?, INTERVAL 1 DAY)
      `,
      [...receiptDetailIdsBySource.coil_move_detail, options.startDate, options.endDate]
    );
    receiptDetails.push(...(rows || []).map(sanitizeRow));
  }

  if (receiptDetailIdsBySource.coil_move_detail_f.length) {
    const placeholders = receiptDetailIdsBySource.coil_move_detail_f.map(() => '?').join(',');
    const rows = await db.query(
      `
        SELECT
          'coil_move_detail_f' AS receipt_source,
          coil_move_detail_id AS receipt_detail_id,
          TRIM(COALESCE(coil_move_detail_f.invoice_num, '')) AS reference_no,
          TRIM(COALESCE(po2.product_id, '')) AS product_id
        FROM coil_move_detail_f
        INNER JOIN po2
          ON po2.po2_id = coil_move_detail_f.po2_id
        WHERE coil_move_detail_f.coil_move_detail_id IN (${placeholders})
          AND coil_move_detail_f.deliver >= ?
          AND coil_move_detail_f.deliver < DATE_ADD(?, INTERVAL 1 DAY)
      `,
      [...receiptDetailIdsBySource.coil_move_detail_f, options.startDate, options.endDate]
    );
    receiptDetails.push(...(rows || []).map(sanitizeRow));
  }

  const validReceiptRows = receiptDetails.filter(row => assignedProducts.includes(String(row.product_id || '').trim()));
  const validRefs = new Set(validReceiptRows.map(row => `${row.receipt_source}:${row.receipt_detail_id}`));
  const selectedValidRows = receiptDetails.filter(row => validRefs.has(`${row.receipt_source}:${row.receipt_detail_id}`));
  const selectedRowByRef = new Map(
    selectedValidRows.map(row => [
      `${row.receipt_source}:${row.receipt_detail_id}`,
      row
    ])
  );

  const note = options.note ? String(options.note).trim() : null;
  const matchedBy = options.matchedBy ? String(options.matchedBy).trim() : null;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    if (selectedValidRows.length) {
      const duplicateWhere = selectedValidRows.map(() => '(receipt_source = ? AND receipt_detail_id = ?)').join(' OR ');
      const duplicateParams = selectedValidRows.flatMap(row => [row.receipt_source, Number(row.receipt_detail_id)]);
      const existingRows = await conn.query(
        `
          SELECT
            transport_plan_job_id,
            receipt_source,
            receipt_detail_id
          FROM coil_receipt_match
          WHERE ${duplicateWhere}
          FOR UPDATE
        `,
        duplicateParams
      );

      const blockingDuplicates = (existingRows || [])
        .map(sanitizeRow)
        .filter(row => Number(row.transport_plan_job_id) !== normalizedJobId)
        .map(row => {
          const refKey = `${row.receipt_source}:${row.receipt_detail_id}`;
          const selected = selectedRowByRef.get(refKey) || {};
          return {
            receipt_source: row.receipt_source,
            receipt_detail_id: row.receipt_detail_id,
            reference_no: selected.reference_no || ''
          };
        });

      if (blockingDuplicates.length) {
        await conn.rollback();
        return {
          inserted: false,
          reason: 'duplicate-receipt-detail',
          duplicates: blockingDuplicates
        };
      }
    }

    await conn.query(
      `
        DELETE FROM coil_receipt_match
        WHERE transport_plan_job_id = ?
      `,
      [normalizedJobId]
    );

    for (const receiptRow of selectedValidRows) {
      await conn.query(
        `
          INSERT INTO coil_receipt_match
            (transport_plan_job_id, receipt_source, receipt_detail_id, product_id, match_source, match_note, matched_by, matched_at)
          VALUES (?, ?, ?, ?, 'MANUAL', ?, ?, NOW())
        `,
        [normalizedJobId, receiptRow.receipt_source, receiptRow.receipt_detail_id, receiptRow.product_id, note, matchedBy]
      );
    }

    await conn.commit();
    return { inserted: true, reason: 'ok' };
  } catch (err) {
    await conn.rollback();
    if (err && (err.code === 'ER_DUP_ENTRY' || err.errno === 1062)) {
      return {
        inserted: false,
        reason: 'duplicate-receipt-detail',
        duplicates: []
      };
    }
    throw err;
  } finally {
    conn.release();
  }
}
// explain following function
// This function applies the coil receipt status synchronization for transport plan jobs within a specified date range.
// It builds a snapshot of coil receipt matches, identifies jobs that are fully delivered based on receipt matches, 
// and updates the status of those jobs in the database to 'DELIVERED'. 'DELIVERED' was updated to table transport_plan_job and scm_job. 
// The function returns the count of jobs that were updated to reflect their delivered status.
// this function call getReceiptRowsForDateRange and getManualCoilReceiptMatches
// manual action column of coilReceiptForm was filled with receiptOptions 
// and manual matched products. If all items are matched, the job is marked as delivered.
async function buildCoilReceiptMatchSnapshot(startDate, endDate) {
  const rows = await db.query(
    `
      SELECT
        tp.transport_plan_id,
        tp.plan_no,
        tp.plan_date,
        tpj.transport_plan_job_id,
        tpj.status AS transport_job_status,
        sj.scm_job_id,
        sj.job_no,
        sj.job_type,
        sj.source_type,
        sj.source_id,
        tpjd.scm_job_detail_id,
        sjd.product_id
      FROM transport_plan AS tp
      INNER JOIN transport_plan_job AS tpj
        ON tpj.transport_plan_id = tp.transport_plan_id
      INNER JOIN scm_job AS sj
        ON sj.scm_job_id = tpj.scm_job_id
      LEFT JOIN transport_plan_job_detail AS tpjd
        ON tpjd.transport_plan_job_id = tpj.transport_plan_job_id
      LEFT JOIN scm_job_detail AS sjd
        ON sjd.scm_job_detail_id = tpjd.scm_job_detail_id
      WHERE tp.plan_date BETWEEN ? AND ?
        AND UPPER(COALESCE(sj.job_type, '')) IN ('PURCHASE_TRANSPORT', 'FACTORY_TRANSPORT')
      ORDER BY tp.plan_date, tp.transport_plan_id, tpj.sequence_no, tpj.transport_plan_job_id, tpjd.scm_job_detail_id
    `,
    [startDate, endDate]
  );

  const jobsByTransportJobId = new Map();
  const allProductIds = new Set();

  (rows || []).map(sanitizeRow).forEach(row => {
    const jobId = String(row.transport_plan_job_id || '');
    if (!jobId) return;

    if (!jobsByTransportJobId.has(jobId)) {
      jobsByTransportJobId.set(jobId, {
        transport_plan_id: row.transport_plan_id,
        plan_no: row.plan_no,
        plan_date: row.plan_date,
        transport_plan_job_id: row.transport_plan_job_id,
        transport_job_status: row.transport_job_status,
        scm_job_id: row.scm_job_id,
        job_no: row.job_no,
        job_type: row.job_type,
        source_type: row.source_type,
        source_id: row.source_id,
        item_product_ids: []
      });
    }

    const entry = jobsByTransportJobId.get(jobId);
    const productId = String(row.product_id || '').trim();
    if (productId && !entry.item_product_ids.includes(productId)) {
      entry.item_product_ids.push(productId);
      allProductIds.add(productId);
    }
  });

  const receiptRows = await getReceiptRowsForDateRange(startDate, endDate, Array.from(allProductIds));
  const manualRows = await getManualCoilReceiptMatches(Array.from(jobsByTransportJobId.keys()));

  const manualRefsByJob = new Map();
  const manualProductsByJob = new Map();

  (manualRows || []).forEach(row => {
    const jobKey = String(row.transport_plan_job_id || '');
    const productId = String(row.product_id || '').trim();
    if (!jobKey || !productId) return;
    const ref = `${String(row.receipt_source || '')}:${String(row.receipt_detail_id || '')}`;
    if (!manualRefsByJob.has(jobKey)) manualRefsByJob.set(jobKey, new Set());
    manualRefsByJob.get(jobKey).add(ref);
    if (!manualProductsByJob.has(jobKey)) manualProductsByJob.set(jobKey, new Set());
    manualProductsByJob.get(jobKey).add(productId);
  });

  const jobs = Array.from(jobsByTransportJobId.values()).map(job => {
    const jobKey = String(job.transport_plan_job_id || '');
    const manualRefs = manualRefsByJob.get(jobKey) || new Set();
    const manualProducts = manualProductsByJob.get(jobKey) || new Set();

    const receiptOptions = (receiptRows || []).filter(row => job.item_product_ids.includes(String(row.product_id || '').trim()));
    const manualMatchedProducts = job.item_product_ids.filter(productId => manualProducts.has(productId));
    const totalItems = job.item_product_ids.length;
    const isDeliveredByReceipt = totalItems > 0 && manualMatchedProducts.length === totalItems;

    return {
      ...job,
      receipt_options: receiptOptions,
      manual_matched_refs: Array.from(manualRefs),
      manual_matched_product_ids: manualMatchedProducts,
      receipt_item_count: totalItems,
      is_delivered_by_receipt: isDeliveredByReceipt,
      effective_status: isDeliveredByReceipt ? 'DELIVERED' : (job.transport_job_status || 'PLANNED')
    };
  });

  return {
    jobs,
    startDate,
    endDate
  };
}

async function applyCoilReceiptStatusSync(startDate, endDate) {
  const snapshot = await buildCoilReceiptMatchSnapshot(startDate, endDate);
  const deliveredJobs = snapshot.jobs
    .filter(job => job.is_delivered_by_receipt)
    .map(job => ({
      transport_plan_job_id: Number(job.transport_plan_job_id),
      scm_job_id: Number(job.scm_job_id)
    }))
    .filter(job => Number.isFinite(job.transport_plan_job_id));

  const deliveredJobIds = Array.from(new Set(deliveredJobs.map(job => job.transport_plan_job_id)));
  const deliveredScmJobIds = Array.from(new Set(deliveredJobs.map(job => job.scm_job_id).filter(Number.isFinite)));
  const snapshotTransportPlanIds = Array.from(new Set(
    snapshot.jobs
      .map(job => Number(job.transport_plan_id))
      .filter(Number.isFinite)
  ));

  let updatedCount = 0;
  let updatedDetailCount = 0;
  let updatedScmCount = 0;
  let updatedPlanCount = 0;
  if (deliveredJobIds.length) {
    const placeholders = deliveredJobIds.map(() => '?').join(',');
    const result = await db.query(
      `
        UPDATE transport_plan_job
        SET status = 'DELIVERED'
        WHERE transport_plan_job_id IN (${placeholders})
          AND COALESCE(status, '') <> 'DELIVERED'
      `,
      deliveredJobIds
    );

    updatedCount = Number((result && (result.affectedRows || result.affected_rows)) || 0);
  }

  if (deliveredJobIds.length) {
    const placeholders = deliveredJobIds.map(() => '?').join(',');
    const detailTotals = await db.query(
      `
        SELECT
          tpjd.scm_job_detail_id,
          SUM(COALESCE(tpjd.qty_assigned, 0)) AS qty_received
        FROM transport_plan_job_detail AS tpjd
        INNER JOIN transport_plan_job AS tpj
          ON tpj.transport_plan_job_id = tpjd.transport_plan_job_id
        INNER JOIN transport_plan AS tp
          ON tp.transport_plan_id = tpj.transport_plan_id
        WHERE tpj.transport_plan_job_id IN (${placeholders})
          AND COALESCE(tp.status, '') <> 'CANCELLED'
          AND COALESCE(tpj.status, '') = 'DELIVERED'
        GROUP BY tpjd.scm_job_detail_id
      `,
      deliveredJobIds
    );

    for (const row of (detailTotals || []).map(sanitizeRow)) {
      const scmJobDetailId = Number(row.scm_job_detail_id);
      const qtyReceived = Number(row.qty_received || 0);
      if (!Number.isFinite(scmJobDetailId) || !Number.isFinite(qtyReceived) || qtyReceived <= 0) continue;

      const result = await db.query(
        `
          UPDATE scm_job_detail
          SET qty_completed = LEAST(
            COALESCE(qty_required, 0),
            GREATEST(COALESCE(qty_completed, 0), ?)
          )
          WHERE scm_job_detail_id = ?
        `,
        [qtyReceived, scmJobDetailId]
      );

      updatedDetailCount += Number((result && (result.affectedRows || result.affected_rows)) || 0);
    }
  }

  if (deliveredScmJobIds.length) {
    if (deliveredJobIds.length) {
      const deliveredJobPlaceholders = deliveredJobIds.map(() => '?').join(',');
      const deliveredQtyRows = await db.query(
        `
          SELECT
            tpj.scm_job_id,
            SUM(COALESCE(tpj.qty_assigned, 0)) AS qty_received
          FROM transport_plan_job AS tpj
          INNER JOIN transport_plan AS tp
            ON tp.transport_plan_id = tpj.transport_plan_id
          WHERE tpj.transport_plan_job_id IN (${deliveredJobPlaceholders})
            AND COALESCE(tp.status, '') <> 'CANCELLED'
            AND COALESCE(tpj.status, '') = 'DELIVERED'
          GROUP BY tpj.scm_job_id
        `,
        deliveredJobIds
      );

      const deliveredQtyByJob = new Map(
        (deliveredQtyRows || []).map(sanitizeRow).map(row => [
          String(row.scm_job_id),
          Number(row.qty_received || 0)
        ])
      );

      const deliveredScmPlaceholders = deliveredScmJobIds.map(() => '?').join(',');
      const jobDetailRows = await db.query(
        `
          SELECT
            scm_job_detail_id,
            scm_job_id,
            qty_required,
            qty_completed
          FROM scm_job_detail
          WHERE scm_job_id IN (${deliveredScmPlaceholders})
          ORDER BY scm_job_id, scm_job_detail_id
        `,
        deliveredScmJobIds
      );

      const detailsByJob = new Map();
      (jobDetailRows || []).map(sanitizeRow).forEach(row => {
        const jobKey = String(row.scm_job_id);
        if (!detailsByJob.has(jobKey)) detailsByJob.set(jobKey, []);
        detailsByJob.get(jobKey).push(row);
      });

      for (const [jobKey, detailRows] of detailsByJob.entries()) {
        const receivedTotal = Number(deliveredQtyByJob.get(jobKey) || 0);
        if (!Number.isFinite(receivedTotal) || receivedTotal <= 0) continue;

        const requiredTotal = detailRows.reduce((sum, row) => sum + Number(row.qty_required || 0), 0);
        const currentCompletedTotal = detailRows.reduce((sum, row) => sum + Number(row.qty_completed || 0), 0);
        const targetCompletedTotal = Math.min(requiredTotal, receivedTotal);

        if (targetCompletedTotal <= currentCompletedTotal) continue;

        let qtyToAdd = targetCompletedTotal - currentCompletedTotal;
        for (const detail of detailRows) {
          if (qtyToAdd <= 0) break;

          const detailId = Number(detail.scm_job_detail_id);
          const required = Number(detail.qty_required || 0);
          const completed = Number(detail.qty_completed || 0);
          if (!Number.isFinite(detailId) || required <= completed) continue;

          const remainingCapacity = required - completed;
          const addQty = Math.min(remainingCapacity, qtyToAdd);
          if (addQty <= 0) continue;

          const result = await db.query(
            `
              UPDATE scm_job_detail
              SET qty_completed = LEAST(COALESCE(qty_required, 0), COALESCE(qty_completed, 0) + ?)
              WHERE scm_job_detail_id = ?
            `,
            [addQty, detailId]
          );

          updatedDetailCount += Number((result && (result.affectedRows || result.affected_rows)) || 0);
          qtyToAdd -= addQty;
        }
      }
    }

    const placeholders = deliveredScmJobIds.map(() => '?').join(',');
    const jobSummaryRows = await db.query(
      `
        SELECT
          sj.scm_job_id,
          COALESCE(SUM(COALESCE(sjd.qty_required, 0)), 0) AS qty_required_total,
          COALESCE(SUM(COALESCE(sjd.qty_completed, 0)), 0) AS qty_completed_total
        FROM scm_job AS sj
        LEFT JOIN scm_job_detail AS sjd
          ON sjd.scm_job_id = sj.scm_job_id
        WHERE sj.scm_job_id IN (${placeholders})
        GROUP BY sj.scm_job_id
      `,
      deliveredScmJobIds
    );

    for (const row of (jobSummaryRows || []).map(sanitizeRow)) {
      const scmJobId = Number(row.scm_job_id);
      const qtyRequiredTotal = Number(row.qty_required_total || 0);
      const qtyCompletedTotal = Number(row.qty_completed_total || 0);
      if (!Number.isFinite(scmJobId)) continue;

      const completionPercent = qtyRequiredTotal > 0
        ? Math.min(100, Number(((qtyCompletedTotal / qtyRequiredTotal) * 100).toFixed(2)))
        : 0;

      let nextStatus = 'OPEN';
      if (qtyRequiredTotal > 0 && qtyCompletedTotal >= qtyRequiredTotal) {
        nextStatus = 'COMPLETED';
      } else if (qtyCompletedTotal > 0) {
        nextStatus = 'PARTIAL';
      }

      const result = await db.query(
        `
          UPDATE scm_job
          SET completion_percent = ?,
              status = ?,
              completed_at = CASE
                WHEN ? = 'COMPLETED' THEN COALESCE(completed_at, NOW())
                ELSE NULL
              END
          WHERE scm_job_id = ?
            AND COALESCE(status, '') <> 'CANCELLED'
        `,
        [completionPercent, nextStatus, nextStatus, scmJobId]
      );

      updatedScmCount += Number((result && (result.affectedRows || result.affected_rows)) || 0);
    }
  }

  if (snapshotTransportPlanIds.length) {
    const placeholders = snapshotTransportPlanIds.map(() => '?').join(',');
    const planSummaryRows = await db.query(
      `
        SELECT
          tp.transport_plan_id,
          COUNT(tpj.transport_plan_job_id) AS total_jobs,
          SUM(CASE WHEN COALESCE(tpj.status, '') = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered_jobs
        FROM transport_plan AS tp
        LEFT JOIN transport_plan_job AS tpj
          ON tpj.transport_plan_id = tp.transport_plan_id
        WHERE tp.transport_plan_id IN (${placeholders})
          AND COALESCE(tp.status, '') <> 'CANCELLED'
        GROUP BY tp.transport_plan_id
      `,
      snapshotTransportPlanIds
    );

    const completedPlanIds = (planSummaryRows || [])
      .map(sanitizeRow)
      .filter(row => Number(row.total_jobs || 0) > 0 && Number(row.delivered_jobs || 0) === Number(row.total_jobs || 0))
      .map(row => Number(row.transport_plan_id))
      .filter(Number.isFinite);

    if (completedPlanIds.length) {
      const completedPlaceholders = completedPlanIds.map(() => '?').join(',');
      const result = await db.query(
        `
          UPDATE transport_plan
          SET status = 'COMPLETED'
          WHERE transport_plan_id IN (${completedPlaceholders})
            AND COALESCE(status, '') NOT IN ('COMPLETED', 'CANCELLED')
        `,
        completedPlanIds
      );

      updatedPlanCount = Number((result && (result.affectedRows || result.affected_rows)) || 0);
    }
  }

  return {
    ...snapshot,
    updatedCount,
    updatedDetailCount,
    updatedScmCount,
    updatedPlanCount,
    deliveredCount: deliveredJobIds.length
  };
}

function getCoilMovementRange(query = {}) {
  const endDate = normalizeDateOnlyInput(query.end_date) || getRelativeDateString(0);
  const defaultStart = getRelativeDateString(-6);
  const startDate = normalizeDateOnlyInput(query.start_date) || defaultStart;

  if (startDate <= endDate) {
    return { startDate, endDate };
  }

  return { startDate: endDate, endDate: startDate };
}

async function getCoilMovementHistoryByPo2(startDate, endDate) {
  const rows = await db.query(
    `
      SELECT
        po2.po2_id,
        po2.OurRef,
        po2.product_id,
        po2.Date AS po2_date,
        movement_rows.source_site,
        movement_rows.source_table,
        movement_rows.coil_move_detail_id,
        movement_rows.name_id,
        movement_rows.invoice_num,
        movement_rows.deliver AS movement_date
      FROM po2
      LEFT JOIN (
        SELECT
          'HQ' AS source_site,
          'coil_move_detail' AS source_table,
          coil_move_detail_id,
          po2_id,
          name_id,
          invoice_num,
          deliver
        FROM coil_move_detail

        UNION ALL

        SELECT
          'FACTORY' AS source_site,
          'coil_move_detail_f' AS source_table,
          coil_move_detail_id,
          po2_id,
          name_id,
          invoice_num,
          deliver
        FROM coil_move_detail_f
      ) AS movement_rows
        ON movement_rows.po2_id = po2.po2_id
      WHERE po2.Date >= ?
        AND po2.Date < DATE_ADD(?, INTERVAL 1 DAY)
      ORDER BY po2.po2_id ASC, movement_rows.deliver ASC, movement_rows.coil_move_detail_id ASC
    `,
    [startDate, endDate]
  );

  const grouped = new Map();
  (rows || []).map(sanitizeRow).forEach(row => {
    const po2Key = String(row.po2_id || '');
    if (!po2Key) return;

    if (!grouped.has(po2Key)) {
      grouped.set(po2Key, {
        po2_id: row.po2_id,
        ourRef: row.OurRef || '',
        product_id: row.product_id || '',
        po2_date: row.po2_date || null,
        movement_history: []
      });
    }

    if (row.coil_move_detail_id) {
      grouped.get(po2Key).movement_history.push({
        source_site: row.source_site,
        source_table: row.source_table,
        coil_move_detail_id: row.coil_move_detail_id,
        name_id: row.name_id,
        invoice_num: row.invoice_num,
        movement_date: row.movement_date
      });
    }
  });

  return Array.from(grouped.values());
}

async function getCoilMovementsInDateRange(startDate, endDate) {
  const rows = await db.query(
    `
      SELECT
        movement_rows.source_site,
        movement_rows.source_table,
        movement_rows.coil_move_detail_id,
        movement_rows.po2_id,
        po2.OurRef,
        po2.product_id,
        movement_rows.name_id,
        movement_rows.invoice_num,
        movement_rows.deliver AS movement_date,
        po2.Date AS po2_date
      FROM (
        SELECT
          'HQ' AS source_site,
          'coil_move_detail' AS source_table,
          coil_move_detail_id,
          po2_id,
          name_id,
          invoice_num,
          deliver
        FROM coil_move_detail

        UNION ALL

        SELECT
          'FACTORY' AS source_site,
          'coil_move_detail_f' AS source_table,
          coil_move_detail_id,
          po2_id,
          name_id,
          invoice_num,
          deliver
        FROM coil_move_detail_f
      ) AS movement_rows
      INNER JOIN po2
        ON po2.po2_id = movement_rows.po2_id
      WHERE movement_rows.deliver >= ?
        AND movement_rows.deliver < DATE_ADD(?, INTERVAL 1 DAY)
      ORDER BY movement_rows.deliver ASC, movement_rows.coil_move_detail_id ASC
    `,
    [startDate, endDate]
  );

  return (rows || []).map(sanitizeRow);
}

module.exports = {
  displayProductionOrders: async (req, res) => {
    try {
      let startDate = normalizeDateOnlyInput(req.query.start_date) || getRelativeDateString(-30);
      let endDate = normalizeDateOnlyInput(req.query.end_date) || getRelativeDateString(0);

      if (startDate > endDate) {
        const swapped = startDate;
        startDate = endDate;
        endDate = swapped;
      }

      const ordersRaw = await productionOrderModel.getAllOrders({ startDate, endDate });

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

      res.render('productionOrder/productionOrder', {
        orders,
        detailsByOrder,
        filter: {
          start_date: startDate,
          end_date: endDate
        }
      });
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

        const marker = `DETAIL_COMPLETE:${detailId}`;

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
      const vehicleOptions = await getVehicleOptions();
      const operatorOptions = await getVehicleOperatorOptions();

      res.render('productionOrder/transportPlanForm', {
        statuses,
        jobStatuses,
        planNo,
        defaultPlanDate: formatDateInput(today),
        scmJobs,
        scmJobDetailsByJob,
        vendorOptions,
        vehicleOptions,
        operatorOptions,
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
      const vehicleOptions = await getVehicleOptions();
      const operatorOptions = await getVehicleOperatorOptions();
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
        vehicleOptions,
        operatorOptions,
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
      const currentUsername = req.session && req.session.username ? req.session.username : null;
      await persistTransportPlan(req.body, null, currentUsername);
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

      const currentUsername = req.session && req.session.username ? req.session.username : null;
      await persistTransportPlan(req.body, transportPlanId, currentUsername);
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
          tp.transport_plan_id,
          tp.plan_no,
          tp.truck_id,
          tp.driver_id,
          tp.plan_date,
          tp.start_location,
          from_vendor.partner_id AS start_location_partner_id,
          tp.end_location,
          to_vendor.partner_id AS end_location_partner_id,
          tp.departure_time,
          tp.estimated_return_time,
          tp.status,
          tp.remark,
          tp.created_by,
          tp.created_at
        FROM transport_plan AS tp
        LEFT JOIN vendor1 AS from_vendor
          ON from_vendor.vendor1_id = tp.start_location
        LEFT JOIN vendor1 AS to_vendor
          ON to_vendor.vendor1_id = tp.end_location
        WHERE tp.plan_date BETWEEN ? AND ?
        ORDER BY tp.created_at DESC, tp.transport_plan_id DESC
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
      let jobItemDetailsRaw = [];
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

        try {
          jobItemDetailsRaw = await db.query(`
            SELECT
              tpj.transport_plan_job_id,
              tpj.transport_plan_id,
              tpjd.scm_job_detail_id,
              sjd.product_id,
              tpjd.qty_assigned,
              sjd.qty_required,
              sjd.qty_completed
            FROM transport_plan_job AS tpj
            LEFT JOIN transport_plan_job_detail AS tpjd
              ON tpjd.transport_plan_job_id = tpj.transport_plan_job_id
            LEFT JOIN scm_job_detail AS sjd
              ON sjd.scm_job_detail_id = tpjd.scm_job_detail_id
            WHERE tpj.transport_plan_id IN (${placeholders})
            ORDER BY tpj.transport_plan_id, tpj.transport_plan_job_id, tpjd.scm_job_detail_id
          `, planIds);
        } catch (err) {
          if (!(err && (err.code === 'ER_NO_SUCH_TABLE' || err.errno === 1146))) {
            throw err;
          }
          jobItemDetailsRaw = [];
        }
      }

      const itemDetailsByTransportPlanJob = {};
      (jobItemDetailsRaw || []).map(sanitizeRow).forEach(detail => {
        const jobKey = String(detail.transport_plan_job_id);
        if (!itemDetailsByTransportPlanJob[jobKey]) itemDetailsByTransportPlanJob[jobKey] = [];
        itemDetailsByTransportPlanJob[jobKey].push(detail);
      });

      const normalizedJobRows = (jobsRaw || []).map(sanitizeRow);
      const coilPurchaseProductIds = new Set();

      normalizedJobRows.forEach(job => {
        const jobKey = String(job.transport_plan_job_id);
        const itemDetails = itemDetailsByTransportPlanJob[jobKey] || [];
        const uniqueProductIds = Array.from(new Set(itemDetails
          .map(detail => String(detail.product_id || '').trim())
          .filter(Boolean)));

        job.item_details = itemDetails;
        job.item_product_ids = uniqueProductIds;

        const sourceType = String(job.source_type || '').trim().toUpperCase();
        if (sourceType === 'COIL_PURCHASE') {
          uniqueProductIds.forEach(productId => coilPurchaseProductIds.add(productId));
        }
      });

      const coilReceiptProductSet = new Set();
      const lookupProductIds = Array.from(coilPurchaseProductIds);
      if (lookupProductIds.length) {
        const productPlaceholders = lookupProductIds.map(() => '?').join(',');
        const receiptRows = await db.query(
          `
            SELECT DISTINCT receipt_rows.product_id
            FROM (
              SELECT TRIM(product_id) AS product_id
              FROM coil_move_detail
              WHERE product_id IS NOT NULL
                AND product_id <> ''
                AND deliver >= ?
                AND deliver < DATE_ADD(?, INTERVAL 1 DAY)

              UNION ALL

              SELECT TRIM(product_id) AS product_id
              FROM coil_move_detail_f
              WHERE product_id IS NOT NULL
                AND product_id <> ''
                AND deliver >= ?
                AND deliver < DATE_ADD(?, INTERVAL 1 DAY)
            ) AS receipt_rows
            WHERE receipt_rows.product_id IN (${productPlaceholders})
          `,
          [
            filter.startDate,
            filter.endDate,
            filter.startDate,
            filter.endDate,
            ...lookupProductIds
          ]
        );

        (receiptRows || []).map(sanitizeRow).forEach(row => {
          const productId = String(row.product_id || '').trim();
          if (productId) coilReceiptProductSet.add(productId);
        });
      }

      const planJobsByPlan = {};
      normalizedJobRows.forEach(job => {
        const sourceType = String(job.source_type || '').trim().toUpperCase();
        const jobProductIds = Array.isArray(job.item_product_ids) ? job.item_product_ids : [];

        job.receipt_match_count = 0;
        job.receipt_item_count = jobProductIds.length;
        job.receipt_matched_product_ids = [];
        job.effective_status = job.status || 'PLANNED';

        if (sourceType === 'COIL_PURCHASE') {
          const matchedProducts = jobProductIds.filter(productId => coilReceiptProductSet.has(productId));
          job.receipt_match_count = matchedProducts.length;
          job.receipt_matched_product_ids = matchedProducts;
        }

        const key = String(job.transport_plan_id);
        if (!planJobsByPlan[key]) planJobsByPlan[key] = [];
        planJobsByPlan[key].push(job);
      });

      res.render('productionOrder/transportPlan', { plans, planJobsByPlan, filter });
    } catch (err) {
      console.error('productionOrderController displayTransportPlans error:', err);
      res.status(500).send('Error fetching transport plans');
    }
  },

  showCoilReceiptForm: async (req, res) => {
    try {
      const filter = getTransportPlanRange(req.query);
      const snapshot = await buildCoilReceiptMatchSnapshot(filter.startDate, filter.endDate);

      const notice = req.query && req.query.notice ? String(req.query.notice) : '';
      const errorMessage = req.query && req.query.error ? String(req.query.error) : '';

      res.render('productionOrder/coilReceiptForm', {
        coilReceiptHeading: 'Coil Receipt Match Check',
        coilReceiptDescription: 'Match PURCHASE_TRANSPORT and FACTORY_TRANSPORT item product IDs against coil_move_detail and coil_move_detail_f within date range before delivered status is applied.',
        filter,
        jobs: snapshot.jobs,
        notice,
        errorMessage,
        syncResult: {
          updatedCount: Number(req.query.updated_count || 0),
          deliveredCount: Number(req.query.delivered_count || 0)
        }
      });
    } catch (err) {
      console.error('productionOrderController showCoilReceiptForm error:', err);
      res.status(500).send('Error loading coil receipt match form');
    }
  },

  showCoilMovementHistory: async (req, res) => {
    try {
      const filter = getCoilMovementRange(req.query || {});
      const historyByPo2 = await getCoilMovementHistoryByPo2(filter.startDate, filter.endDate);
      const movementsInRange = await getCoilMovementsInDateRange(filter.startDate, filter.endDate);

      res.render('productionOrder/coilMovementHistory', {
        filter,
        historyByPo2,
        movementsInRange,
        pageTitle: 'SCM Coil Movement History'
      });
    } catch (err) {
      console.error('productionOrderController showCoilMovementHistory error:', err);
      res.status(500).send('Error loading coil movement history');
    }
  },

  syncCoilReceiptMatches: async (req, res) => {
    try {
      const rawStartDate = req.body && req.body.start_date ? req.body.start_date : null;
      const rawEndDate = req.body && req.body.end_date ? req.body.end_date : null;

      let startDate = normalizeDateOnlyInput(rawStartDate);
      let endDate = normalizeDateOnlyInput(rawEndDate);

      if (!startDate || !endDate) {
        const range = getTransportPlanRange({});
        startDate = startDate || range.startDate;
        endDate = endDate || range.endDate;
      }

      if (startDate > endDate) {
        const swapped = startDate;
        startDate = endDate;
        endDate = swapped;
      }

      const syncResult = await applyCoilReceiptStatusSync(startDate, endDate);

      const query = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        notice: `Delivered sync completed. Updated ${String(syncResult.updatedCount || 0)} transport-job row(s), ${String(syncResult.updatedDetailCount || 0)} SCM detail row(s), ${String(syncResult.updatedScmCount || 0)} SCM job row(s), and ${String(syncResult.updatedPlanCount || 0)} transport-plan row(s).`,
        updated_count: String(syncResult.updatedCount || 0),
        delivered_count: String(syncResult.deliveredCount || 0)
      });

      res.redirect(`/productionOrders/coil-receipt?${query.toString()}`);
    } catch (err) {
      console.error('productionOrderController syncCoilReceiptMatches error:', err);
      res.status(500).send('Error syncing delivered status from coil receipts');
    }
  },

  addManualCoilReceiptMatch: async (req, res) => {
    try {
      const rawStartDate = req.body && req.body.start_date ? req.body.start_date : null;
      const rawEndDate = req.body && req.body.end_date ? req.body.end_date : null;
      let startDate = normalizeDateOnlyInput(rawStartDate);
      let endDate = normalizeDateOnlyInput(rawEndDate);

      if (!startDate || !endDate) {
        const range = getTransportPlanRange({});
        startDate = startDate || range.startDate;
        endDate = endDate || range.endDate;
      }

      if (startDate > endDate) {
        const swapped = startDate;
        startDate = endDate;
        endDate = swapped;
      }

      const transportPlanJobId = req.body ? Number(req.body.transport_plan_job_id) : NaN;
      const selectedReceiptRefsRaw = req.body && req.body.selected_receipt_refs
        ? (Array.isArray(req.body.selected_receipt_refs) ? req.body.selected_receipt_refs : [req.body.selected_receipt_refs])
        : [];
      const note = req.body ? req.body.match_note : null;
      const matchedBy = req.session && req.session.username ? req.session.username : null;

      if (!Number.isFinite(transportPlanJobId)) {
        const invalidQuery = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          error: 'Manual match failed: invalid transport plan job id.'
        });
        return res.redirect(`/productionOrders/coil-receipt?${invalidQuery.toString()}`);
      }

      const jobRows = await db.query(
        `
          SELECT
            tpj.transport_plan_job_id,
            sj.job_type
          FROM transport_plan_job AS tpj
          INNER JOIN scm_job AS sj
            ON sj.scm_job_id = tpj.scm_job_id
          WHERE tpj.transport_plan_job_id = ?
          LIMIT 1
        `,
        [transportPlanJobId]
      );

      const job = sanitizeRow((jobRows && jobRows[0]) || {});
      if (!job.transport_plan_job_id) {
        const missingQuery = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          error: 'Manual match failed: transport job not found.'
        });
        return res.redirect(`/productionOrders/coil-receipt?${missingQuery.toString()}`);
      }

      const normalizedJobType = String(job.job_type || '').trim().toUpperCase();
      if (!['PURCHASE_TRANSPORT', 'FACTORY_TRANSPORT'].includes(normalizedJobType)) {
        const sourceQuery = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          error: 'Manual match failed: only PURCHASE_TRANSPORT or FACTORY_TRANSPORT is supported.'
        });
        return res.redirect(`/productionOrders/coil-receipt?${sourceQuery.toString()}`);
      }

      const addManualOptions = {
        startDate,
        endDate,
        note,
        matchedBy
      };

      const insertResult = await addManualCoilReceiptMatch(transportPlanJobId, selectedReceiptRefsRaw, addManualOptions);
      if (!insertResult.inserted) {
        let errorMessage = `Manual match failed: ${insertResult.reason}`;
        if (insertResult.reason === 'duplicate-receipt-detail') {
          const duplicateList = Array.isArray(insertResult.duplicates) ? insertResult.duplicates : [];
          const duplicateText = duplicateList.length
            ? duplicateList.map(item => {
                const refBase = `${String(item.receipt_source || '').trim()}:${String(item.receipt_detail_id || '').trim()}`;
                const invoicePart = item.reference_no ? ` (reference_no: ${String(item.reference_no).trim()})` : '';
                return refBase + invoicePart;
              }).join(', ')
            : 'selected receipt detail';
          errorMessage = `Manual match failed: duplicate receipt already entered for ${duplicateText}. Save cancelled.`;
        }

        const errorQuery = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          error: errorMessage
        });
        return res.redirect(`/productionOrders/coil-receipt?${errorQuery.toString()}`);
      }

      const syncResult = await applyCoilReceiptStatusSync(startDate, endDate);

      const query = new URLSearchParams({
        start_date: startDate,
        end_date: endDate
      });

      query.set('notice', `Manual receipt matches saved (${selectedReceiptRefsRaw.length} row(s) selected). Status sync updated ${String(syncResult.updatedCount || 0)} transport-job row(s), ${String(syncResult.updatedDetailCount || 0)} SCM detail row(s), ${String(syncResult.updatedScmCount || 0)} SCM job row(s), and ${String(syncResult.updatedPlanCount || 0)} transport-plan row(s).`);
      query.set('updated_count', String(syncResult.updatedCount || 0));
      query.set('delivered_count', String(syncResult.deliveredCount || 0));

      res.redirect(`/productionOrders/coil-receipt?${query.toString()}`);
    } catch (err) {
      console.error('productionOrderController addManualCoilReceiptMatch error:', err);
      res.status(500).send('Error saving manual coil receipt match');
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
