// controllers/customerOrderFulfillmentController.js

const db = require('../models/db'); // Adjust path as per your project structure

exports.getCustomerOrderFulfillments = async (req, res) => {
    let selectedDate = req.query.selectedDate;
    let fulfillments = [];
    let errorMessage = '';

    // If no date is selected, default to today's date
    if (!selectedDate) {
        const today = new Date();
        selectedDate = today.toISOString().split('T')[0]; // Format as YYYY-MM-DD
    }

    try {
        const sqlQuery = `
            SELECT
                cof.fulfillment_id,
                cof.customer_order_id,
                cof.fulfillment_type,
                cof.fulfillment_qty,
                cof.status,
                cof.notes,
                cof.fulfillment_date,
                co.order_serial,
                co.partner_name,
                co.product_name AS order_product_name,
                co.qty AS order_qty,
                co.price AS order_price,
                bd.invoice_num,
                bd.product_id AS build_product_id,
                bd.qty AS build_qty,
                bd.deliver AS build_deliver_date,
                bd.run_serial
            FROM
                customer_order_fulfillment AS cof
            LEFT JOIN
                customer_order AS co ON cof.customer_order_id = co.customer_order_id
            LEFT JOIN
                build_detail AS bd ON cof.customer_order_id = bd.customer_order_id
            WHERE
                DATE(cof.fulfillment_date) = ?
            ORDER BY
                cof.fulfillment_date DESC;
        `;

        // Call your custom query function from db.js
        // The mariadb package's conn.query returns an array of rows directly for SELECT statements,
        // so no need for destructuring like [rows].
        fulfillments = await db.query(sqlQuery, [selectedDate]);

        //const [rows] = await pool.query(query, [selectedDate]);
        //fulfillments = rows;

    } catch (error) {
        console.error('Error fetching customer order fulfillments:', error);
        errorMessage = 'Failed to retrieve fulfillment data. Please try again later.';
    }

    res.render('customerOrderFulfillment', {
        fulfillments: fulfillments,
        selectedDate: selectedDate,
        errorMessage: errorMessage
    });
};