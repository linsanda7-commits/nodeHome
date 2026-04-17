// Routes (customerOrderRoutes.js)
const express = require('express');
const router = express.Router();
const customerOrderController = require('../controllers/customerOrderController');
const customerOrderByItemController = require('../controllers/customerOrderByItemController');

router.get('/', customerOrderController.displayOrderSummary);
router.get('/Item', customerOrderController.getProductsNotUsed);

module.exports = router;