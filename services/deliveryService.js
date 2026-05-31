const db = require('../models/db');

async function getSummary(date) {
    const rows = await db.query(`
        SELECT 'Goods In' AS label, COUNT(*) AS total
        FROM inventory_in
        WHERE invoice_date = ?

        UNION

        SELECT 'Build' AS label, COUNT(*) AS total
        FROM build
        WHERE invoice_date = ?

        UNION

        SELECT 'Invoice' AS label, COUNT(*) AS total
        FROM sale_invoice
        WHERE invoice_date = ?
    `, [date, date, date]);

    return rows;
}

async function getInvoiceList(date, type) {

    let table = '';

    if (type === 'Goods In') table = 'inventory_in';
    else if (type === 'Build') table = 'build';
    else if (type === 'Invoice') table = 'sale_invoice';

    //console.log("👉 DEBUG TYPE:", type);
    //console.log("👉 DEBUG DATE:", date);
    //console.log("👉 DEBUG TABLE:", table);

    const sql = `
    SELECT 
        si.sale_invoice_id,
        si.invoice_num,
        si.partner,
        si.invoice_date,
        EXISTS (
            SELECT 1 
            FROM inventory_detail id 
            WHERE id.invoice_num = si.invoice_num
        ) AS in_inventory
    FROM sale_invoice si
    WHERE DATE(si.invoice_date) = ?
    `;    

    //console.log("👉 SQL:", sql);
   // console.log("👉 PARAMS:", [date]);

    const rows = await db.query(sql, [date]);

    //console.log("👉 RESULT ROWS:", rows.length);
    //console.log("👉 SAMPLE ROW:", rows[0]);

    return rows;
}

async function getInvoiceDetail(invoice_num) {
    const sql = `
        SELECT 
            a.invoice_detail_id,
            a.invoice_num,
            a.product_id,
            a.particular,
            a.qty,
            a.running,
            a.price,
            a.remark,
            f.run_serial
        FROM sale_invoice_detail a
        LEFT JOIN (
            SELECT product_id, order_serial, run_serial 
            FROM inventory_detail 
            WHERE invoice_num = ?
        ) f ON a.order_serial = f.order_serial
        WHERE a.invoice_num = ?
    `;
    //console.log("👉 SQL:", sql);
    //console.log("👉 PARAMS:", [invoice_num]);

    const rows = await db.query(sql, [invoice_num, invoice_num]);
    //console.log("👉 SAMPLE ROW:", rows[0]);

    return rows;
}

module.exports = {
    getSummary,
    getInvoiceList,
    getInvoiceDetail
};