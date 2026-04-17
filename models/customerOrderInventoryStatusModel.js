// models/customerOrderInventoryStatusModel.js
const db = require('./db');
async function getOrderData() {
  try {
    const results = await db.query(`
      SELECT 
        c.product_id, 
        sum(c.qty) as order_qty
      FROM customer_order AS c 
      WHERE c.valid = 0
      Group BY c.product_id
      Order By c.product_id
      `);
    console.log('Rows from db.query:', results); // Add this line
    return results;
  } catch (error) {
    console.error('Database query error in orderModel:', error); // Log the error object
    throw error;
  }
}
module.exports = { getOrderData };