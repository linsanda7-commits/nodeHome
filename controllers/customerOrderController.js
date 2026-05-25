// Controller (customerOrderController.js)
const orderModel = require('../models/orderModel');
const customerOrderByItemModel = require('../models/customerOrderByItemModel');

module.exports = { 
displayOrderSummary:async(req, res)=>  {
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
},
    getProductsNotUsed: async (req, res) => {
        try {
            const products = await customerOrderByItemModel.getProductsNotUsed();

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

            console.log("Debug: groupedProducts: line92");

            res.render('customerOrderByItem', { groupedProducts: groupedProducts }); // Render the view with grouped data
        } catch (error) {
            console.error("Controller: Error fetching products:", error);
            res.status(500).send("Internal Server Error");
        }
    }
};
