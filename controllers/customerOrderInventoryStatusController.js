// controllers/customerOrderInventoryStatusController.js
const orderModel = require('../models/customerOrderInventoryStatusModel');
const customerOrderInventoryStatusController = {
    displayOrderInventoryStatus: async (req, res) => {
        try {
            const orderData = await orderModel.getOrderData();
            console.log("Controller: Order data fetched:", orderData);
            // You can process or format the data here if needed
            const viewModel = {
                orders: orderData,
            };
            res.render('customerOrderInventoryStatusView', viewModel); // Render the EJS view
        } catch (error) {
            console.error('Controller: Error fetching order data:', error);
            res.status(500).send('Error fetching order data');
        }
    }
};
module.exports = customerOrderInventoryStatusController;