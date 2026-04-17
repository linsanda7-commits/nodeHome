//customerOrderByItemModel
const db = require('./db'); // Import your database module

const productModel = {
    getProductsNotUsed: async () => {
        try {
            const query = `
      SELECT 
        c.partner_id, 
        c.product_id, 
        c.product_name, 
        c.qty, 
        c.valid,
        c.order_date
      FROM customer_order AS c 
      LEFT JOIN product_invoice_f AS p ON c.product_id = p.product_id
      WHERE c.valid = 0 order by c.product_id, order_date
            `;
            const results = await db.query(query);
            console.log("Debug: Products data from model:", results); //add this line.
            return results; // Return the results from the database query
        } catch (error) {
            console.error('Error fetching products from database:', error);
            throw error; // Propagate the error to the controller
        }
    }
};
module.exports = productModel;