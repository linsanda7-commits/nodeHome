// routes/customerOrderByItemRoutes.js
const express = require('express');
const router = express.Router();
//const productController = require('../controllers/customerOrderByItemController');
const customerOrderByItemController = require('../controllers/customerOrderByItemController');

//router.get('/customerOrderByItem', productController.getProductsNotUsed);
router.get('/customerOrderByItem', customerOrderByItemController.getProductsNotUsed);

module.exports = router;
