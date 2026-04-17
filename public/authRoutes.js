// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/authenticate', authController.authenticate);
router.get('/menu', authController.serveMenu);
router.get('/login', authController.serveLogin);

// Add this endpoint
router.get('/api/username', (req, res) => {
    if (req.session.loggedIn) {
        res.json({ username: req.session.username });
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
});
module.exports = router;