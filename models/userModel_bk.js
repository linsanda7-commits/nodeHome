// models/userModel.js
const db = require('./db');
const bcrypt = require('bcrypt');

async function findUserByUsername(username) {
    try {
        const results = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        return results[0]; // Returns the first matching user or undefined
    } catch (error) {
        console.error('Error finding user:', error);
        throw error;
    }
}

async function comparePassword(password, hashedPassword) {
    try {
        return await bcrypt.compare(password, hashedPassword);
    } catch (error) {
        console.error('Error comparing passwords:', error);
        throw error;
    }
}

module.exports = { findUserByUsername, comparePassword };