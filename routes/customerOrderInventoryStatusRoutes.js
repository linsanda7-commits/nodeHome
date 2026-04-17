//Routes (routes.js)
const express = require('express');
const router = express.Router();
const customerOrderInventoryStatusController = require('../controllers/customerOrderInventoryStatusController');

router.get('/customerOrderInventoryStatus', customerOrderInventoryStatusController.displayOrderInventoryStatus);

module.exports = router;