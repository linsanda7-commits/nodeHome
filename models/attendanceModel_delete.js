const db = require('./db');

const AttendanceModel ={
    getAllUsers: () => {
        return new Promise((resolve, reject) => {
            db.query('SELECT id, name FROM employee', (error, results) => {
            console.log("test");
                if (error) {
                    reject(error);
                } else {
                    resolve(results);
                }
            });
        });
    },
};

module.exports=AttendanceModel