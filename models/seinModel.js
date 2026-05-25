const db = require('./db');

exports.insertMain = async (data) => {
    const sql = `
        INSERT INTO xl_copy
        (excel_file_id, entry_date, part, qty, whole, loose, stack, remark)
        VALUES (?, NOW(), ?, ?, ?, ?, ?, ?)
    `;

    const result = await db.query(sql, [
        data.excelid,
        data.customer,
        data.qty,
        data.whole,
        data.loose,
        data.stack,
        data.remark
    ]);

    return result.insertId;
};

exports.insertSecond = async (data) => {
    const sql = `
        INSERT INTO xl_copy2
        (xl_copy_f_fk, qty2, whole2, loose2, stack2)
        VALUES (?, ?, ?, ?, ?)
    `;

    await db.query(sql, [
        data.fk,
        data.qty2,
        data.whole2 || null,
        data.loose2 || null,
        data.stack2 || null
    ]);
};

exports.getRecent = async (excelid) => {
    const sql = `
        SELECT *
        FROM (
            SELECT *
            FROM xl_copy_view
            WHERE excel_id = ?
            ORDER BY id DESC
            LIMIT 10
        ) x
        ORDER BY id ASC
    `;

    const rows = await db.query(sql, [excelid]);
    return rows;
};