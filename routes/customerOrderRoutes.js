// Routes (routes.js)
const express = require('express');
const router = express.Router();
const customerOrderController = require('../controllers/customerOrderController1');

router.get('/customerOrders', customerOrderController.displayOrderSummary);

module.exports = router;