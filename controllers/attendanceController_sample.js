// controllers/attendanceController.js
const path = require('path');

const showAttendancePage = (req, res) => {
        console.log("Entering /attendance route"); // Log entry point

        // Simulate fetching data (replace with your actual database query)
        const users = [
            { id: 1, username: 'user1' },
            { id: 2, username: 'user2' },
            { id: 3, username: 'user3' }
        ];
    
        console.log("Fetched users:", users); // Log fetched data
        res.sendFile(path.join(__dirname, '../public', 'attendance.html'));}
module.exports = {
       showAttendancePage
       };