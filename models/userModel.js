// models/userModel.js
const db = require('./db');

async function getUserByUsernameAndPassword(username, password) {
    try {
        const results = await db.query('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
        return results;
    } catch (error) {
        console.error('Database error in userModel:', error);
        throw error; // Re-throw the error for the controller to handle
    }
}

module.exports = { getUserByUsernameAndPassword };