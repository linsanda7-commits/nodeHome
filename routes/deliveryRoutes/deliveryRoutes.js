const express = require('express');
const router = express.Router();
const deliveryController = require('../../controllers/deliveryControllers/deliveryController');

router.get('/', deliveryController.getSummary);
router.get('/invoice-list', deliveryController.getInvoiceList);
router.get('/invoice-detail', deliveryController.getInvoiceDetail);
router.post('/process-invoice', deliveryController.processInvoice);

module.exports = router;