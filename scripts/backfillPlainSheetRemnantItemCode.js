const db = require('../models/db');

const APPLY_FLAG = '--apply';
const SAMPLE_LIMIT = 20;
const SYSTEM_USER = 'migration_backfill_product_group';

function isDuplicateEntryError(error) {
    return Number(error && error.errno) === 1062;
}

async function fetchCandidates() {
    const rows = await db.query(
        `
        SELECT
            r.remnant_id,
            r.source_type,
            r.source_id,
            r.item_code AS old_item_code,
            r.length_ft,
            LPAD(CAST(pi.product_group AS CHAR), 8, '0') AS new_item_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 1, 2) AS new_shape_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 3, 2) AS new_color_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 5, 4) AS new_type_code,
            SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 1, 4) AS new_remnant_group_code
        FROM plain_sheet_remnant r
        JOIN product_invoice_f pi ON pi.product_id = r.item_code
        WHERE r.item_code IS NOT NULL
          AND r.item_code NOT REGEXP '^[0-9]{8}$'
          AND pi.product_group IS NOT NULL
        ORDER BY r.remnant_id
        `
    );

    return Array.isArray(rows) ? rows : [];
}

async function fetchUnmatchedCount() {
    const rows = await db.query(
        `
        SELECT COUNT(*) AS unmatched_count
        FROM plain_sheet_remnant r
        LEFT JOIN product_invoice_f pi ON pi.product_id = r.item_code
        WHERE r.item_code IS NOT NULL
          AND r.item_code NOT REGEXP '^[0-9]{8}$'
          AND (pi.product_id IS NULL OR pi.product_group IS NULL)
        `
    );

    return Number(rows[0] && rows[0].unmatched_count ? rows[0].unmatched_count : 0);
}

async function applyUpdates(candidates) {
    let updated = 0;
    let skippedDuplicate = 0;
    let failed = 0;

    for (const row of candidates) {
        try {
            await db.query(
                `
                UPDATE plain_sheet_remnant
                SET item_code = ?,
                    shape_code = ?,
                    color_code = ?,
                    type_code = ?,
                    remnant_group_code = ?,
                    updated_by = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE remnant_id = ?
                `,
                [
                    row.new_item_code,
                    row.new_shape_code,
                    row.new_color_code,
                    row.new_type_code,
                    row.new_remnant_group_code,
                    SYSTEM_USER,
                    row.remnant_id
                ]
            );
            updated += 1;
        } catch (error) {
            if (isDuplicateEntryError(error)) {
                skippedDuplicate += 1;
                continue;
            }

            failed += 1;
            console.error(`Failed remnant_id=${row.remnant_id}:`, error.message || error);
        }
    }

    return { updated, skippedDuplicate, failed };
}

async function run() {
    const apply = process.argv.includes(APPLY_FLAG);

    try {
        const [candidates, unmatchedCount] = await Promise.all([
            fetchCandidates(),
            fetchUnmatchedCount()
        ]);

        console.log('Plain Sheet Remnant Item Code Backfill');
        console.log('---------------------------------------');
        console.log(`Mode: ${apply ? 'APPLY' : 'DRY RUN'}`);
        console.log(`Candidates (mappable): ${candidates.length}`);
        console.log(`Unmatched (cannot map): ${unmatchedCount}`);

        if (candidates.length > 0) {
            console.log(`\nSample (first ${Math.min(SAMPLE_LIMIT, candidates.length)} rows):`);
            console.table(
                candidates.slice(0, SAMPLE_LIMIT).map((row) => ({
                    remnant_id: row.remnant_id,
                    old_item_code: row.old_item_code,
                    new_item_code: row.new_item_code,
                    source_type: row.source_type,
                    source_id: row.source_id,
                    length_ft: row.length_ft
                }))
            );
        }

        if (!apply) {
            console.log('\nDry run complete. Re-run with --apply to execute updates.');
            return;
        }

        const result = await applyUpdates(candidates);
        console.log('\nApply complete.');
        console.log(`Updated: ${result.updated}`);
        console.log(`Skipped duplicate-key conflicts: ${result.skippedDuplicate}`);
        console.log(`Failed (other errors): ${result.failed}`);
    } catch (error) {
        console.error('Migration failed:', error.message || error);
        process.exitCode = 1;
    }
}

run();
