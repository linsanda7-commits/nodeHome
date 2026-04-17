// controllers/customerOrderProductionStatusController.js
const customerOrderProductionStatusModel = require('../models/customerOrderProductionStatusModel');

async function displayOrderProductionStatus(req, res) {
  try {
    const orders = await customerOrderProductionStatusModel.getOrderData();

    // Group orders by partnerId
    const ordersByPartner = orders.reduce((acc, order) => {
      if (!acc[order.partner_id]) {
        acc[order.partner_id] = [];
      }
      acc[order.partner_id].push(order);
      return acc;
    }, {});

    // Log the grouped orders for debugging
    console.log('Grouped orders by partner:', ordersByPartner);

    // Render the view with the grouped order data
    res.render('customerOrderProductionStatusView', { ordersByPartner });

  } catch (error) {
    console.error('Error fetching or processing order data:', error);
    res.status(500).send('Error fetching order data');
  }
}

module.exports = { displayOrderProductionStatus };