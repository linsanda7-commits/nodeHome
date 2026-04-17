// routes/productRoutes.js
const express = require('express');
const router = express.Router();
const customerOrderFulfillmentController = require('../controllers/customerOrderFulfillmentController');

router.get('/fulfillments', customerOrderFulfillmentController.getCustomerOrderFulfillments);

module.exports = router;
