// routes/customerOrderProductionStatusRoutes.js
const express = require('express');
const router = express.Router();
const customerOrderProductionStatusController = require('../controllers/customerOrderProductionStatusController');

router.get('/customerOrderProductionStatus', customerOrderProductionStatusController.displayOrderProductionStatus);

module.exports = router;