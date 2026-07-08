const express = require('express');
const router = express.Router();
const plainSheetManagementController = require('../controllers/plainSheetManagementController');

router.get('/', plainSheetManagementController.showScanRegistrationPage);
router.get('/item-codes', plainSheetManagementController.showRemnantByItemCodePage);
router.get('/item-codes/:itemCode', plainSheetManagementController.showRemnantItemCodeDetailsPage);
router.post('/register', plainSheetManagementController.registerRemnants);

router.get('/qc/:remnantId', plainSheetManagementController.showQcPage);
router.post('/qc/:remnantId', plainSheetManagementController.submitQc);

router.get('/match/:remnantId', plainSheetManagementController.showMatchingPage);
router.post('/allocate/:remnantId', plainSheetManagementController.allocate);

// JSON API endpoints for frontend/mobile integration
router.get('/api/candidates', plainSheetManagementController.apiGetCandidates);
router.get('/api/remnants', plainSheetManagementController.apiGetRemnants);
router.get('/api/summary', plainSheetManagementController.apiGetSummary);
router.post('/api/register', plainSheetManagementController.apiRegisterRemnants);

router.get('/api/qc/:remnantId', plainSheetManagementController.apiGetQc);
router.post('/api/qc/:remnantId', plainSheetManagementController.apiSubmitQc);

router.get('/api/match/:remnantId', plainSheetManagementController.apiGetMatching);
router.post('/api/allocate/:remnantId', plainSheetManagementController.apiAllocate);

module.exports = router;
