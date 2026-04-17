// models/customerOrderProductionStatusModel.js
const db = require('./db');

async function getOrderData() {
  try {
    const results = await db.query(`
      SELECT 
        c.partner_id, 
        c.product_id, 
        c.product_name, 
        c.qty, 
        COALESCE(SUM(i.qty), 0) AS produced_qty,
        c.valid,
        c.order_date 
      FROM customer_order AS c 
		LEFT JOIN inventory_in_detail_f AS i
    	ON c.order_serial = i.order_serial
		WHERE c.valid = 0
		GROUP BY c.partner_id, c.product_id, c.product_name, c.qty, c.valid, c.order_date
		ORDER BY c.partner_id, c.order_date
      `);
    console.log('Rows from db.query:', results); // Add this line
    return results;
  } catch (error) {
    console.error('Database query error in orderModel:', error); // Log the error object
    throw error;
  }
}

module.exports = { getOrderData };