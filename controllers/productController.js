//controllers/productController.js
const prodctModel = require('../models/productModel');

const productController = {
    getProductsNotUsed: async (req, res) => {
        try {
            const products = await prodctModel.getProductsNotUsed();
            console.log("Debug: Products data from model:", products); //add this line.
            res.render('productsNotUsed', { products: products }); // Render the view
        } catch (error) {
            console.error("Controller: Error fetching products:", error);
            res.status(500).send("Internal Server Error");
        }
    }
};
module.exports = productController;