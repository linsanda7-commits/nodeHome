//db.js
const mariadb = require('mariadb');

const pool = mariadb.createPool({
    host: '192.168.99.199',
    user: 'Aung_Oo',
    password: 'Cpl100-1b122',
    database: 'lin_materials',
    connectionLimit: 5
});


async function query(sql, params) {
    let conn;
    try {
        conn = await pool.getConnection();
        const results = await conn.query(sql, params);
        return results;
    } catch (err) {
        console.error("DB ERROR:", err);
        throw err;
    } finally {
        if (conn) conn.release();
    }
}
async function getConnection() {
    return await pool.getConnection();
}

module.exports = { 
    query,
    getConnection
};