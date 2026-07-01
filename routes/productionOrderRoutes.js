const express = require('express');
const router = express.Router();
const productionOrderController = require('../controllers/productionOrderController');

router.get('/', productionOrderController.displayProductionOrders);
router.get('/scm', productionOrderController.displayScmJobs);
router.get('/scm/form', productionOrderController.showScmJobForm);
router.post('/scm/form', productionOrderController.saveScmJob);
router.get('/transport-plan', productionOrderController.displayTransportPlans);
router.get('/transport-plan/form', productionOrderController.showTransportPlanForm);
router.post('/transport-plan/form', productionOrderController.saveTransportPlan);
router.get('/coil-receipt', productionOrderController.showCoilReceiptForm);
router.get('/coil-movements', productionOrderController.showCoilMovementHistory);
router.post('/coil-receipt/sync', productionOrderController.syncCoilReceiptMatches);
router.post('/coil-receipt/manual-match', productionOrderController.addManualCoilReceiptMatch);
router.get('/transport-plan/:transportPlanId/edit', productionOrderController.showEditTransportPlanForm);
router.post('/transport-plan/:transportPlanId/edit', productionOrderController.updateTransportPlan);
router.get('/create', productionOrderController.showCreateForm);
router.get('/products/search', productionOrderController.searchProductIds);
router.post('/create', productionOrderController.processCreateForm);
router.post('/:orderId/details/:detailId/progress', productionOrderController.updateDetailProgress);
router.post('/:orderId/details/:detailId/complete', productionOrderController.completeDetailAndCreateScmJob);

module.exports = router;
