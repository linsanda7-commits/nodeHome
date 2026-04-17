// controllers/customerOrderByItemController.js
const customerOrderByItemModel = require('../models/customerOrderByItemModel');

const productController = {
    getProductsNotUsed: async (req, res) => {
        try {
            const products = await customerOrderByItemModel.getProductsNotUsed();
            console.log("Debug: Products data from model:", products);
//            res.render('productsNotUsed', { products: products }); // Render the view
            res.render('customerOrderByItem', { products: products }); // Render the view
        } catch (error) {
            console.error("Controller: Error fetching products:", error);
            res.status(500).send("Internal Server Error");
        }
    }
};
module.exports = productController;