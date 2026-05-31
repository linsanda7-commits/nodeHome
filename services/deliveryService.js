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

    console.log("👉 DEBUG TYPE:", type);
    console.log("👉 DEBUG DATE:", date);
    console.log("👉 DEBUG TABLE:", table);

    const sql = `
        SELECT * 
        FROM ${table} 
        WHERE DATE(invoice_date) = ?
    `;

    console.log("👉 SQL:", sql);
    console.log("👉 PARAMS:", [date]);

    const rows = await db.query(sql, [date]);

    console.log("👉 RESULT ROWS:", rows.length);
    console.log("👉 SAMPLE ROW:", rows[0]);

    return rows;
}

module.exports = {
    getSummary,
    getInvoiceList
};