const db = require('./db');
const moment = require('moment-timezone');

const stockModel ={
	async getStockDataInRange(symbol, startDate, endDate) {
	    const rows = await db.query(
	        `SELECT price_date, open, high, low, close
	         FROM stock_prices
	         WHERE symbol = ? AND price_date BETWEEN ? AND ?
	         ORDER BY price_date`,
	        [symbol, startDate, endDate]
	    );
	    return rows;
	},
	
	async getAllTrendLines(symbol) {
	    const rows = await db.query(`
	        SELECT start_date, slope, base_price, label, color
	        FROM trend_lines
	        WHERE symbol = ?
	    `, [symbol]);
	    return rows; // returns array of trend lines
	},
	
	async insertStockPrice(stockData) {
        const query = `
            INSERT INTO stock_prices (symbol, price_date, open, high, low, close)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const result = await db.query(query, [
            stockData.symbol,
            stockData.price_date,
            stockData.open,
            stockData.high,
            stockData.low,
            stockData.close
        ]);
        console.log('Stock price inserted:', result);
        return result; // Contains insertId, affectedRows etc.
    },
    
    
	/**
	 * Retrieves all stock price records from the database.
	 * @returns {Promise<Array>} - A promise that resolves with an array of stock price objects.
	 */
	async getAllStockPrices() {
	    try {
	        const query = `SELECT id, symbol, price_date, open, high, low, close FROM stock_prices ORDER BY price_date DESC LIMIT 10`;
	        const rows = await db.query(query);
	        // Format date to YYYY-MM-DD for consistency with input type="date"
	        return rows.map(row => ({
	            ...row,
	            price_date: row.price_date ? row.price_date.toISOString().split('T')[0] : null // Format date
	        }));
	    } catch (err) {
	        console.error('Error fetching all stock prices:', err);
	        throw err;
	    }
	},
   
    /**
     * Retrieves all stock price records for 'YGN_GOLD' symbol.
     * @returns {Promise<Array>} - A promise that resolves with an array of 'YGN_GOLD' stock price objects.
     */
    async getAllYgnGoldPrices() {
        const query = `SELECT id, symbol, price_date, open, high, low, close FROM stock_prices WHERE symbol = 'Ygn_Gold' ORDER BY price_date DESC LIMIT 10`;
        const rows = await db.query(query);
        return rows.map(row => ({
            ...row,
            price_date: row.price_date ? moment(row.price_date).tz('Asia/Yangon').format('YYYY-MM-DD') : null,
            open: parseFloat(row.open),
            high: parseFloat(row.high),
            low: parseFloat(row.low),
            close: parseFloat(row.close)
        }));
    },
    
    /**
     * Retrieves a single 'YGN_GOLD' stock price record by its price_date.
     * @param {string} priceDate - The date of the 'YGN_GOLD' price record to retrieve (YYYY-MM-DD).
     * @returns {Promise<Object|null>} - A promise that resolves with the 'YGN_GOLD' stock price object or null if not found.
     */
    async getYgnGoldPriceByDate(priceDate) {
        const query = `SELECT id, symbol, price_date, open, high, low, close FROM stock_prices WHERE symbol = 'YGN_GOLD' AND price_date = ?`;
        const rows = await db.query(query, [priceDate]);
        if (rows.length > 0) {
            return {
                ...rows[0],
                price_date: rows[0].price_date 
                            ? moment(rows[0].price_date).tz('Asia/Yangon').format('YYYY-MM-DD'): null,
                open: parseFloat(rows[0].open),
                high: parseFloat(rows[0].high),
                low: parseFloat(rows[0].low),
                close: parseFloat(rows[0].close)
            };
        }
        return null; // Stock not found for that date
    },    
    
        /**
     * Updates an existing 'YGN_GOLD' stock price record in the database based on its price_date.
     * The symbol is fixed to 'YGN_GOLD' and cannot be changed via this function.
     * @param {string} originalPriceDate - The original date of the 'YGN_GOLD' price record to update (YYYY-MM-DD).
     * @param {Object} stockData - An object containing updated stock price details (open, high, low, close, and potentially new price_date).
     * @param {string} stockData.price_date - The new date for the price (YYYY-MM-DD).
     * @param {number} stockData.open - The opening price.
     * @param {number} stockData.high - The high price.
     * @param {number} stockData.low - The low price.
     * @param {number} stockData.close - The closing price.
     * @returns {Promise<Object>} - A promise that resolves with the update result or rejects with an error.
     */
    async updateYgnGoldPrice(originalPriceDate, stockData) {
        // We update based on the original date, and allow the price_date itself to be updated.
        // The symbol is hardcoded to 'YGN_GOLD' to ensure only this specific symbol is affected.
        const query = `
            UPDATE stock_prices
            SET price_date = ?, open = ?, high = ?, low = ?, close = ?
            WHERE symbol = 'YGN_GOLD' AND price_date = ?
        `;
        const result = await db.query(query, [
            stockData.price_date, // New date
            stockData.open,
            stockData.high,
            stockData.low,
            stockData.close,
            originalPriceDate // Original date for WHERE clause
        ]);
        console.log(`YGN_GOLD stock price for date ${originalPriceDate} updated:`, result);
        return result; // Contains affectedRows etc.
    }
    




}
module.exports = stockModel;