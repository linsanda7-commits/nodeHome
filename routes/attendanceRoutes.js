const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');       
       // Route to serve the attendance.html file
console.log("Entering /attendance route"); // Log entry point
router.get('/attendance', attendanceController.showAttendancePage);

module.exports = router;