// routes/productRoutes.js
const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

router.get('/product', productController.getProductsNotUsed);

module.exports = router;
