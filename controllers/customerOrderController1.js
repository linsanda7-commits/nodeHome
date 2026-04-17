// Controller (customerOrderController.js)
const orderModel = require('../models/orderModel');

async function displayOrderSummary(req, res) {
  try {
    const orderData = await orderModel.getOrderData();
    console.log('orderData:', orderData);

    if (!Array.isArray(orderData)) {
      console.error('Error: orderData is not an array:', orderData);
      return res.status(500).send('Error fetching data, customer order');
    }

    const partnerSummary = {};

    orderData.forEach(item => {
      const partnerId = item.partner_id;

      if (!partnerSummary[partnerId]) {
        partnerSummary[partnerId] = {
          partnerId,
          totalTon: 0,  // Initialize as a number
          products: []
        };
      }

      // Convert 'ton' field properly to a number
      const tonValue = parseFloat(item.ton); // Ensure it's a number

      if (!isNaN(tonValue)) {
        partnerSummary[partnerId].totalTon += tonValue; // Sum as a number
      } else {
        console.error(`Invalid ton value for product ${item.product_id}: ${item.ton}`);
      }

      partnerSummary[partnerId].products.push({
        productName: item.product_id,
        qty: Math.round(item.qty), // Include qty
        ton: tonValue, // Store as a number
        orderDate: item.order_date // Include order_date
      });
    });

    // Convert object to an array
    const partnerSummaryArray = Object.values(partnerSummary);

    partnerSummaryArray.forEach(partner => {
      console.log(`partner.totalTon: ${partner.totalTon}, type: ${typeof partner.totalTon}`); 
    });

    res.render('customerOrder1', { partnerSummary: partnerSummaryArray });

  } catch (error) {
    console.error('Error fetching data, customer order controller:', error);
    res.status(500).send('Error fetching data, customer order');
  }
}

module.exports = { displayOrderSummary };