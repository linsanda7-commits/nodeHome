//routes/index.js
const express = require('express');
const router = express.Router();

// Import your authentication middleware
const { isAuthenticated } = require('../middleware/authMiddleware');
// --- Public Routes (no authentication required) ---
router.use('/', require('./authRoutes'));// This typically includes /login, /authenticate

router.use('/attendance', isAuthenticated, require('./attendanceRoutes1'));
router.use('/delivery', isAuthenticated,require('./delivery.routes'));
router.use('/plain-sheet', isAuthenticated, require('./plainSheetManagementRoutes'));
router.use('/customerOrders', require('./customerOrderRoutes'));
router.use('/productionOrders', require('./productionOrderRoutes'));
router.use('/', require('./productRoutes'));
router.use('/', require('./customerOrderByItemRoutes'));
router.use('/', require('./customerOrderProductionStatusRoutes'));
router.use('/', require('./customerOrderInventoryStatusRoutes'));
router.use('/', require('./customerOrderFulfillmentRoutes'));
router.use('/', require('./stockRoutes'));

router.use('/tab', require('./tabRoutes'));

router.use('/deliveryInventory', require('./deliveryRoutes/deliveryRoutes'));
module.exports = router;