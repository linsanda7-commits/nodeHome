// controllers/customerOrderByItemController.js
const customerOrderByItemModel = require('../models/customerOrderByItemModel');

const productController = {
    getProductsNotUsed: async (req, res) => {
        try {
            const products = await customerOrderByItemModel.getProductsNotUsed();
            console.log("Debug: Products data from model:", products);

            // Group products by product_id and calculate total quantity
            const groupedProducts = products.reduce((acc, current) => {
                const productId = current.product_id;
                const orderDate = new Date(current.order_date);
                const formattedDate = `${String(orderDate.getDate()).padStart(2, '0')}/${String(orderDate.getMonth() + 1).padStart(2, '0')}/${orderDate.getFullYear()}`;

                const productWithFormattedDate = {
                    ...current,
                    order_date: formattedDate,
                };

                if (!acc[productId]) {
                    acc[productId] = {
                        items: [],
                        totalQuantity: 0,
                    };
                }
                acc[productId].items.push(productWithFormattedDate);
                // Ensure current.qty is treated as a number before adding
                acc[productId].totalQuantity += parseFloat(current.qty);
                return acc;
            }, {});

            // Format the total quantity to have no decimal places
            for (const productId in groupedProducts) {
                groupedProducts[productId].totalQuantity = Math.round(groupedProducts[productId].totalQuantity);
            }

            console.log("Debug: Grouped products with total quantity:", groupedProducts);

            res.render('customerOrderByItem', { groupedProducts: groupedProducts }); // Render the view with grouped data
        } catch (error) {
            console.error("Controller: Error fetching products:", error);
            res.status(500).send("Internal Server Error");
        }
    }
};
module.exports = productController;