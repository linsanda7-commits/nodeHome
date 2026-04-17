// routes/delivery.routes.js

const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');

// Route to display the data entry form
router.get('/', deliveryController.showCreateForm);

// New route to get sale invoices by date
router.get('/sale-invoices/:date?', deliveryController.getSaleInvoices); // Date is optional

// Route to handle the submission of the data entry form
router.post('/create', deliveryController.processCreateForm);

// Route to display the details of a specific delivery
router.get('/view/:id', deliveryController.showDeliveryDetails);

router.get('/daily/:date?', deliveryController.showDailyDeliveries);
router.get('/edit/:id', deliveryController.showEditForm); // New route for editing form
router.post('/update/:id', deliveryController.processUpdateForm); // New route for updating

router.post('/sync-sale-invoices/:date', deliveryController.syncSaleInvoices);

module.exports = router;