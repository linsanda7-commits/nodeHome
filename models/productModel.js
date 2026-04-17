const db = require('./db'); // Import your database module

const productModel = {
    getProductsNotUsed: async () => {
        try {
            const query = `
                SELECT p.po2_id, p.ourref
                FROM po2 p limit 10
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