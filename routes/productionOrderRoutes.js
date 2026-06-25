const express = require('express');
const router = express.Router();
const productionOrderController = require('../controllers/productionOrderController');

router.get('/', productionOrderController.displayProductionOrders);
router.get('/create', productionOrderController.showCreateForm);
router.post('/create', productionOrderController.processCreateForm);

module.exports = router;
