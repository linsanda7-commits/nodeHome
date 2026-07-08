const db = require('./db');

function normalizeRows(rows) {
    return Array.isArray(rows) ? rows : [];
}

async function hasRelation(queryRunner, relationName) {
    const rows = await queryRunner.query(
        `
        SELECT COUNT(*) AS cnt
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
        `,
        [relationName]
    );

    return Number(rows[0]?.cnt || 0) > 0;
}

async function fetchCandidates(queryRunner, productionDate) {
    const hasInventoryDetail = await hasRelation(queryRunner, 'inventory_detail_f');
    const hasProductInvoice = await hasRelation(queryRunner, 'product_invoice_f');
    if (!hasInventoryDetail || !hasProductInvoice) {
        throw new Error('Required tables inventory_detail_f and product_invoice_f must exist in current schema.');
    }

    const rows = await queryRunner.query(
        `
        SELECT
            DATE(i.deliver) AS production_date,
            i.other_ref AS source_id,
            i.inventory_detail_id AS inventory_detail_f_id,
            i.product_id AS source_product_id,
            LPAD(CAST(pi.product_group AS CHAR), 8, '0') AS matching_item_code,
            LPAD(CAST(pi.product_group AS CHAR), 8, '0') AS item_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 1, 2) AS shape_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 3, 2) AS color_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 5, 4) AS type_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 1, 4) AS remnant_group_code,
            NULL AS width_ft,
            CAST(i.running AS DECIMAL(10,2)) AS length_ft,
            COALESCE(i.qty, 1) AS qty_sheet,
            NULL AS qty_weight_kg
        FROM inventory_detail_f i
        JOIN product_invoice_f pi ON pi.product_id = i.product_id
        WHERE DATE(i.deliver) = ?
          AND i.in_out = 1
          AND pi.product_group IS NOT NULL
          AND CAST(pi.product_group AS CHAR) LIKE '11%'
          AND i.running IS NOT NULL
          AND i.running <> 100
        ORDER BY i.product_id, i.other_ref
        `,
        [productionDate]
    );

    return normalizeRows(rows);
}

async function resolveMatchingItemCode(queryRunner, remnantItemCode) {
    const inputCode = String(remnantItemCode || '').trim();
    if (/^\d{8}$/.test(inputCode)) {
        return inputCode;
    }

    const rows = await queryRunner.query(
        `
        SELECT LPAD(CAST(product_group AS CHAR), 8, '0') AS matching_item_code
        FROM product_invoice_f
        WHERE product_id = ?
          AND product_group IS NOT NULL
        LIMIT 1
        `,
        [inputCode]
    );

    if (!rows.length) {
        return inputCode;
    }

    return String(rows[0].matching_item_code);
}

const PlainSheetManagementModel = {
    async getRemnantCandidates(productionDate) {
        const rows = await fetchCandidates(db, productionDate);
        return rows;
    },

    async getRemnantsByDate(productionDate) {
        const query = `
            SELECT
                r.remnant_id,
                r.production_date,
                r.source_id,
                r.inventory_detail_f_id,
                r.item_code,
                i.product_id AS source_product_id,
                r.length_ft,
                r.qty_sheet,
                r.status,
                r.remark,
                q.worthiness AS latest_worthiness,
                q.checked_at AS latest_checked_at,
                COALESCE(a.allocated_qty, 0) AS allocated_qty
            FROM plain_sheet_remnant r
            LEFT JOIN inventory_detail_f i ON i.inventory_detail_id = r.inventory_detail_f_id
            LEFT JOIN (
                SELECT q1.remnant_id, q1.worthiness, q1.checked_at
                FROM plain_sheet_remnant_qc q1
                INNER JOIN (
                    SELECT remnant_id, MAX(checked_at) AS max_checked_at
                    FROM plain_sheet_remnant_qc
                    GROUP BY remnant_id
                ) q2 ON q1.remnant_id = q2.remnant_id AND q1.checked_at = q2.max_checked_at
            ) q ON q.remnant_id = r.remnant_id
            LEFT JOIN (
                SELECT remnant_id, SUM(allocated_qty_sheet) AS allocated_qty
                FROM plain_sheet_remnant_allocation
                WHERE allocation_status IN ('ALLOCATED', 'CONSUMED')
                GROUP BY remnant_id
            ) a ON a.remnant_id = r.remnant_id
            WHERE r.production_date = ?
            ORDER BY r.item_code, r.remnant_id DESC
        `;

        const rows = await db.query(query, [productionDate]);
        return normalizeRows(rows);
    },

    async getRemnantItemCodeGroups() {
        const query = `
            SELECT
                r.item_code,
                COUNT(*) AS remnant_count,
                SUM(COALESCE(r.qty_sheet, 0)) AS total_qty_sheet,
                SUM(COALESCE(a.allocated_qty, 0)) AS allocated_qty_sheet,
                SUM(COALESCE(r.qty_sheet, 0) - COALESCE(a.allocated_qty, 0)) AS available_qty_sheet,
                MIN(r.production_date) AS first_production_date,
                MAX(r.production_date) AS last_production_date
            FROM plain_sheet_remnant r
            LEFT JOIN (
                SELECT remnant_id, SUM(allocated_qty_sheet) AS allocated_qty
                FROM plain_sheet_remnant_allocation
                WHERE allocation_status IN ('ALLOCATED', 'CONSUMED')
                GROUP BY remnant_id
            ) a ON a.remnant_id = r.remnant_id
            GROUP BY r.item_code
            ORDER BY r.item_code
        `;

        const rows = await db.query(query);
        return normalizeRows(rows);
    },

    async getRemnantsByItemCode(itemCode) {
        const query = `
            SELECT
                r.remnant_id,
                r.production_date,
                r.inventory_detail_f_id,
                r.item_code,
                i.product_id AS source_product_id,
                r.length_ft,
                r.qty_sheet,
                r.status,
                r.remark,
                COALESCE(a.allocated_qty, 0) AS allocated_qty,
                (COALESCE(r.qty_sheet, 0) - COALESCE(a.allocated_qty, 0)) AS available_qty
            FROM plain_sheet_remnant r
            LEFT JOIN inventory_detail_f i ON i.inventory_detail_id = r.inventory_detail_f_id
            LEFT JOIN (
                SELECT remnant_id, SUM(allocated_qty_sheet) AS allocated_qty
                FROM plain_sheet_remnant_allocation
                WHERE allocation_status IN ('ALLOCATED', 'CONSUMED')
                GROUP BY remnant_id
            ) a ON a.remnant_id = r.remnant_id
            WHERE r.item_code = ?
            ORDER BY r.production_date DESC, r.remnant_id DESC
        `;

        const rows = await db.query(query, [itemCode]);
        return normalizeRows(rows);
    },

    async getSummaryByDate(productionDate) {
        const query = `
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'REGISTERED' THEN 1 ELSE 0 END) AS registered_count,
                SUM(CASE WHEN status = 'CHECKED' THEN 1 ELSE 0 END) AS checked_count,
                SUM(CASE WHEN status = 'ALLOCATED' THEN 1 ELSE 0 END) AS allocated_count,
                SUM(CASE WHEN status = 'SCRAP' THEN 1 ELSE 0 END) AS scrap_count
            FROM plain_sheet_remnant
            WHERE production_date = ?
        `;

        const rows = await db.query(query, [productionDate]);
        return rows[0] || {
            total: 0,
            registered_count: 0,
            checked_count: 0,
            allocated_count: 0,
            scrap_count: 0
        };
    },

    async registerCandidates({ productionDate, scanScope, runBy, selectedInventoryIds }) {
        const conn = await db.getConnection();

        try {
            await conn.beginTransaction();

            const allCandidates = await fetchCandidates(conn, productionDate);
            const selectedSet = new Set((selectedInventoryIds || []).map((id) => Number(id)));
            const targetCandidates = selectedSet.size
                ? allCandidates.filter((row) => selectedSet.has(Number(row.inventory_detail_f_id)))
                : allCandidates;

            let insertedCount = 0;

            for (const candidate of targetCandidates) {
                if (!String(candidate.matching_item_code || candidate.item_code || '').startsWith('11')) {
                    continue;
                }

                const lengthFt = Number(candidate.length_ft);
                if (!Number.isFinite(lengthFt) || lengthFt === 100) {
                    continue;
                }

                const invRows = normalizeRows(
                    await conn.query(
                        'SELECT inventory_detail_id FROM inventory_detail_f WHERE inventory_detail_id = ? LIMIT 1',
                        [candidate.inventory_detail_f_id]
                    )
                );

                if (!invRows.length) {
                    continue;
                }

                const insertResult = await conn.query(
                    `
                    INSERT INTO plain_sheet_remnant (
                        production_date,
                        source_type,
                        source_id,
                        inventory_detail_f_id,
                        item_code,
                        shape_code,
                        color_code,
                        type_code,
                        remnant_group_code,
                        width_ft,
                        length_ft,
                        qty_sheet,
                        qty_weight_kg,
                        status,
                        created_by,
                        updated_by
                    ) VALUES (?, 'PRODUCTION_ORDER', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REGISTERED', ?, ?)
                    ON DUPLICATE KEY UPDATE
                        qty_sheet = VALUES(qty_sheet),
                        qty_weight_kg = VALUES(qty_weight_kg),
                        width_ft = VALUES(width_ft),
                        updated_by = VALUES(updated_by),
                        updated_at = CURRENT_TIMESTAMP
                    `,
                    [
                        candidate.production_date,
                        candidate.source_id || null,
                        candidate.inventory_detail_f_id,
                        candidate.matching_item_code || candidate.item_code,
                        candidate.shape_code,
                        candidate.color_code,
                        candidate.type_code,
                        candidate.remnant_group_code,
                        candidate.width_ft || null,
                        candidate.length_ft,
                        candidate.qty_sheet || 1,
                        candidate.qty_weight_kg || null,
                        runBy,
                        runBy
                    ]
                );

                if (insertResult.affectedRows > 0) {
                    insertedCount += 1;
                }
            }

            const status = insertedCount === targetCandidates.length ? 'SUCCESS' : (insertedCount > 0 ? 'PARTIAL' : 'FAILED');
            const errorMessage = targetCandidates.length === 0 ? 'No candidates selected or found.' : null;

            await conn.query(
                `
                INSERT INTO plain_sheet_remnant_scan_log (
                    scan_date,
                    scan_scope,
                    detected_count,
                    registered_count,
                    run_by,
                    status,
                    error_message
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                `,
                [
                    productionDate,
                    scanScope || null,
                    allCandidates.length,
                    insertedCount,
                    runBy,
                    status,
                    errorMessage
                ]
            );

            await conn.commit();
            return {
                detectedCount: allCandidates.length,
                registeredCount: insertedCount,
                selectedCount: targetCandidates.length
            };
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    },

    async getRemnantById(remnantId) {
        const rows = await db.query(
            `
            SELECT
                r.*,
                i.product_id AS source_product_id,
                COALESCE(a.allocated_qty, 0) AS allocated_qty,
                (r.qty_sheet - COALESCE(a.allocated_qty, 0)) AS available_qty
            FROM plain_sheet_remnant r
            LEFT JOIN inventory_detail_f i ON i.inventory_detail_id = r.inventory_detail_f_id
            LEFT JOIN (
                SELECT remnant_id, SUM(allocated_qty_sheet) AS allocated_qty
                FROM plain_sheet_remnant_allocation
                WHERE allocation_status IN ('ALLOCATED', 'CONSUMED')
                GROUP BY remnant_id
            ) a ON a.remnant_id = r.remnant_id
            WHERE r.remnant_id = ?
            LIMIT 1
            `,
            [remnantId]
        );

        return rows[0] || null;
    },

    async getQcHistory(remnantId) {
        const rows = await db.query(
            `
            SELECT qc_id, remnant_id, worthiness, remark, checked_by, checked_at
            FROM plain_sheet_remnant_qc
            WHERE remnant_id = ?
            ORDER BY checked_at DESC, qc_id DESC
            `,
            [remnantId]
        );

        return normalizeRows(rows);
    },

    async saveQcCheck({ remnantId, worthiness, remark, checkedBy }) {
        if (['REWORK', 'SCRAP', 'HOLD'].includes(worthiness) && !String(remark || '').trim()) {
            throw new Error('Remark is required for REWORK, SCRAP, or HOLD.');
        }

        const conn = await db.getConnection();

        try {
            await conn.beginTransaction();

            await conn.query(
                `
                INSERT INTO plain_sheet_remnant_qc (remnant_id, worthiness, remark, checked_by)
                VALUES (?, ?, ?, ?)
                `,
                [remnantId, worthiness, remark || null, checkedBy]
            );

            const nextStatus = worthiness === 'SCRAP' ? 'SCRAP' : 'CHECKED';
            await conn.query(
                `
                UPDATE plain_sheet_remnant
                SET status = ?,
                    remark = ?,
                    updated_by = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE remnant_id = ?
                `,
                [nextStatus, remark || null, checkedBy, remnantId]
            );

            await conn.commit();
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    },

    async getMatchingCustomerOrders(remnantItemCode) {
        const matchingItemCode = await resolveMatchingItemCode(db, remnantItemCode);
        const rows = await db.query(
            `
            SELECT
                co.customer_order_id,
                co.customer_order_id AS customer_order_line_id,
                LPAD(CAST(pi.product_group AS CHAR), 8, '0') AS item_code,
                co.product_id AS source_product_id,
                COALESCE(co.qty, 0) AS qty_ordered,
                0 AS qty_fulfilled,
                co.order_date AS due_date,
                co.partner_id,
                co.partner_name
            FROM customer_order co
            JOIN product_invoice_f pi ON pi.product_id = co.product_id
            WHERE LPAD(CAST(pi.product_group AS CHAR), 8, '0') = ?
            ORDER BY co.order_date, co.customer_order_id
            `,
            [matchingItemCode]
        );

        return normalizeRows(rows);
    },

    async getAllocationsForRemnant(remnantId) {
        const rows = await db.query(
            `
            SELECT
                a.allocation_id,
                a.customer_order_id,
                a.customer_order_line_id,
                a.allocated_qty_sheet,
                a.allocated_weight_kg,
                a.allocation_status,
                a.remark,
                a.allocated_by,
                a.allocated_at
            FROM plain_sheet_remnant_allocation a
            WHERE a.remnant_id = ?
            ORDER BY a.allocated_at DESC, a.allocation_id DESC
            `,
            [remnantId]
        );

        return normalizeRows(rows);
    },

    async allocateRemnant({ remnantId, customerOrderId, customerOrderLineId, allocatedQtySheet, allocatedWeightKg, remark, allocatedBy }) {
        const conn = await db.getConnection();

        try {
            await conn.beginTransaction();

            const remnantRows = normalizeRows(
                await conn.query(
                    'SELECT remnant_id, qty_sheet, status FROM plain_sheet_remnant WHERE remnant_id = ? FOR UPDATE',
                    [remnantId]
                )
            );

            if (!remnantRows.length) {
                throw new Error('Remnant not found.');
            }

            const remnant = remnantRows[0];
            const allocatedRows = normalizeRows(
                await conn.query(
                    `
                    SELECT COALESCE(SUM(allocated_qty_sheet), 0) AS already_allocated
                    FROM plain_sheet_remnant_allocation
                    WHERE remnant_id = ?
                      AND allocation_status IN ('ALLOCATED', 'CONSUMED')
                    `,
                    [remnantId]
                )
            );

            const alreadyAllocated = Number(allocatedRows[0]?.already_allocated || 0);
            const totalQty = Number(remnant.qty_sheet || 0);
            const requestQty = Number(allocatedQtySheet || 0);
            const availableQty = totalQty - alreadyAllocated;

            if (!Number.isFinite(requestQty) || requestQty <= 0) {
                throw new Error('Allocated quantity must be a positive number.');
            }

            if (requestQty > availableQty) {
                throw new Error('Allocation exceeds available remnant quantity.');
            }

            await conn.query(
                `
                INSERT INTO plain_sheet_remnant_allocation (
                    remnant_id,
                    customer_order_id,
                    customer_order_line_id,
                    allocated_qty_sheet,
                    allocated_weight_kg,
                    allocation_status,
                    remark,
                    allocated_by
                ) VALUES (?, ?, ?, ?, ?, 'ALLOCATED', ?, ?)
                `,
                [
                    remnantId,
                    customerOrderId,
                    customerOrderLineId || customerOrderId,
                    requestQty,
                    allocatedWeightKg || null,
                    remark || null,
                    allocatedBy
                ]
            );

            await conn.query(
                `
                UPDATE plain_sheet_remnant
                SET status = 'ALLOCATED',
                    updated_by = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE remnant_id = ?
                `,
                [allocatedBy, remnantId]
            );

            await conn.commit();
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    }
};

module.exports = PlainSheetManagementModel;
