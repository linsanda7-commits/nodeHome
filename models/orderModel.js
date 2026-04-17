// models/orderModel.js
const db = require('./db');

async function getOrderData() {
  try {
    const results = await db.query(`
      SELECT 
        c.partner_id, 
        c.product_id, 
        c.product_name, 
        c.qty, 
        c.valid,
        c.order_date, 
        (c.running / (p.running * p.divide)) AS ton 
      FROM customer_order AS c 
      LEFT JOIN product_invoice_f AS p ON c.product_id = p.product_id
      WHERE c.valid = 0 order by c.partner_id, order_date
      `);
    console.log('Rows from db.query:', results); // Add this line
    return results;
  } catch (error) {
    console.error('Database query error in orderModel:', error); // Log the error object
    throw error;
  }
}

module.exports = { getOrderData };