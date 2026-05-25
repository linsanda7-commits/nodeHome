// routes/tabRoute.js
const express = require('express');
const router = express.Router();
const tabController = require('../controllers/tabController');
    
router.get('/', tabController.showTab);
router.get('/main', tabController.showMain);
router.get('/sein', tabController.showSein);
router.post('/sein/save', tabController.saveRecord);

module.exports = router;
