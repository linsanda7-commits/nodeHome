// ../routes/attendanceRoutes1.js
const express = require('express');
const router = express.Router();
const path = require('path');
const attendanceController = require('../controllers/attendanceController1');

router.get('/', attendanceController.getAttendancePage);
router.get('/api/users', attendanceController.getUsersJson);
router.get('/api/attendance-data', attendanceController.getAttendanceData); //Added line.
router.post('/api/update-attendance', attendanceController.updateAttendance);

module.exports = router;
//router