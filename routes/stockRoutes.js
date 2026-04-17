// routes/stock.js
const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');
const stockLineController = require('../controllers/stockLineController');
const sampleController = require('../controllers/sampleController');

router.get('/chart', stockController.showChart);
router.get('/lineChart', stockLineController.showChart);
router.get('/chart_form', stockLineController.getAddStockForm);
router.post('/add-stock', stockLineController.addStockPrice);
router.get('/ygn-gold', stockLineController.listYgnGoldPrices);

// Route to display the edit form for a specific YGN_GOLD stock price by date
router.get('/ygn-gold/edit/:date', stockLineController.getEditYgnGoldForm);

// Route to handle the submission of edited YGN_GOLD stock data by date
router.post('/ygn-gold/edit/:date', stockLineController.updateYgnGoldPrice);

router.get('/sampleChart', sampleController.showChart);


module.exports = router;