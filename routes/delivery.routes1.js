// routes/delivery.routes.js

const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');

// Route to display the data entry form
router.get('/', deliveryController.showCreateForm);

// Route to handle the submission of the data entry form
router.post('/create', deliveryController.processCreateForm);

// Route to display the details of a specific delivery
router.get('/view/:id', deliveryController.showDeliveryDetails);

router.get('/daily', deliveryController.showDailyDeliveries); // Add this new route
router.get('/edit/:id', deliveryController.showEditForm); // New route for editing form
router.post('/update/:id', deliveryController.processUpdateForm); // New route for updating

module.exports = router;