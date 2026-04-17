// attendanceModel.js
const db = require('./db'); // Import your database module

const attendanceModel = {
    getUsers: async () => {
        try {
            const results = await db.query('SELECT id, name FROM employee WHERE employed = 1'); // Adjust query as needed
            console.log("Debug: Users data from model:", results); //add this line.
            return results; // Return the results from the database query
        } catch (error) {
            console.error('Error fetching users from database:', error);
            throw error; // Propagate the error to the controller
        }
    },
    getAttendanceByMonth: async (month) => {
        try {
            const query = `
                SELECT e.id, e.name, a.attendance_date, a.status
                FROM employee e
                LEFT JOIN employee_attendance a 
	                ON e.id = a.employee_id 
	                AND DATE_FORMAT(a.attendance_date, '%Y-%m') = ?
                WHERE e.employed = 1
                ORDER BY e.id, a.attendance_date
            `;
            const results = await db.query(query, [month]);
            console.log("Debug1: Users data from model:", results); //add this line.

            // Transform result into structured JSON
            const attendanceMap = {};
            results.forEach(row => {
                if (!attendanceMap[row.id]) {
                    attendanceMap[row.id] = { id: row.id, name: row.name, attendance: {} };
                }
                attendanceMap[row.id].attendance[new Date(row.attendance_date).getDate()] = row.status || 'A';
            });

            return Object.values(attendanceMap);
        } catch (error) {
            console.error('Error fetching attendance from database:', error);
            throw error;
        }
    },

    updateAttendance: async (employeeId, date, status) => {
        try {
            const query = `
                INSERT INTO employee_attendance (employee_id, attendance_date, status)
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE status = VALUES(status)
            `;
            await db.query(query, [employeeId, date, status]);
        } catch (error) {
            console.error('Error updating attendance:', error);
            throw error;
        }
    }   
};


module.exports = attendanceModel;