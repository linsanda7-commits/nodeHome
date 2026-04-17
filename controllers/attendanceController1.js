// attendanceController1.js
const attendanceModel = require('../models/attendanceModel2');

const attendanceController = {
    getAttendancePage: async (req, res) => {
        try {
            const users = await attendanceModel.getUsers();
            console.log("Debug: Users data from model:", users); //add this line.
            res.render('attendance', { users: users }); // Render the EJS view
        } catch (error) {
            console.error("Controller: Error rendering attendance page:", error);
            res.status(500).send("Internal Server Error");
        }
    },
    getUsersJson: async (req, res) => {
        try {
            const users = await attendanceModel.getUsers();
            res.json(users);
        } catch (error) {
            console.error("Controller: Error fetching users:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    },
    getAttendanceData: async (req, res) => {
        try {
            const selectedMonth = req.query.month;
            if (!selectedMonth) {
                return res.status(400).json({ error: "Month parameter is required" });
            }

            const attendanceData = await attendanceModel.getAttendanceByMonth(selectedMonth);
            res.json(attendanceData);
        } catch (error) {
            console.error("Controller: Error fetching attendance data:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    },
    updateAttendance: async (req, res) => {
        try {
            const { employeeId, date, status } = req.body; // Get full date
            await attendanceModel.updateAttendance(employeeId, date, status);
            res.json({ message: "Attendance updated successfully" });
        } catch (error) {
            console.error("Controller: Error updating attendance:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

};

module.exports = attendanceController;