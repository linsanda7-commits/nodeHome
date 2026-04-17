const stockModel = require('../models/stockModel');

const stockLineController ={
	async showChart(req, res) {
	    const symbol = req.query.symbol || 'Ygn_Gold';
	    const start = req.query.start || '2025-01-01';
	    const end = req.query.end || '2025-12-31';
	
	    const data = await stockModel.getStockDataInRange(symbol, start, end);
		const trendLines = await stockModel.getAllTrendLines(symbol);	
	    
	    const highLine = data.map(row => ({
	        x: new Date(row.price_date).getTime(),
	        y: row.high
	    }));
	
	    const lowLine = data.map(row => ({
	        x: new Date(row.price_date).getTime(),
	        y: row.low
	    }));

	    const chartTrendLines = [];
	
	    for (const trend of trendLines) {
	        const startTime = new Date(trend.start_date).getTime();

	        const startIndex = data.findIndex(row => new Date(row.price_date).getTime() >= startTime);
	        if (startIndex === -1) continue;
	
            const series = data.slice(startIndex).map((row, i) => {
                const x = new Date(row.price_date).getTime();
                const y = trend.base_price + trend.slope * i;
                return { x, y };
            });
            
	        chartTrendLines.push({
	            name: trend.label || 'Trend Line',
	            data: series,
	            color: trend.color || '#00AA00',
	            dashArray: 5
	        });
	    }
	
	    res.render('chart_line', {
	        symbol,
	        start,
	        end,
	        highLine: JSON.stringify(highLine),
	        lowLine: JSON.stringify(lowLine),
	        trendSeries: JSON.stringify(chartTrendLines)
	    });
	},
	
	
	async getAddStockForm(req, res) {
    // Render the EJS template located in the 'views' directory
    res.render('stockForm', {
        title: 'Add Stock Price Data',
        message: null, // Initialize message to null
        error: null // Initialize error to null
    });
	},
	
	
		/**
	 * Handles the submission of new stock price data.
	 * Validates input and calls the model to insert data into the database.
	 * @param {Object} req - The Express request object.
	 * @param {Object} res - The Express response object.
	 */
	async addStockPrice(req, res) {
	    const { symbol, price_date, open, high, low, close } = req.body;
	
	    // Basic server-side validation
	    if (!symbol || !price_date || !open || !high || !low || !close) {
	        return res.render('stockForm', {
	            title: 'Add Stock Price Data',
	            message: null,
	            error: 'All fields are required. Please fill them out.'
	        });
	    }
	
	    // Convert price values to numbers
	    const stockData = {
	        symbol: symbol.toUpperCase(), // Store symbol in uppercase for consistency
	        price_date: price_date,
	        open: parseFloat(open),
	        high: parseFloat(high),
	        low: parseFloat(low),
	        close: parseFloat(close)
	    };
	
	    // Validate if prices are valid numbers
	    if (isNaN(stockData.open) || isNaN(stockData.high) || isNaN(stockData.low) || isNaN(stockData.close)) {
	        return res.render('stockForm', {
	            title: 'Add Stock Price Data',
	            message: null,
	            error: 'Open, High, Low, and Close prices must be valid numbers.'
	        });
	    }
	
	    try {
	        await stockModel.insertStockPrice(stockData);
	        // On successful insertion, render the form again with a success message
	        res.render('stockForm', {
	            title: 'Add Stock Price Data',
	            message: 'Stock price data added successfully!',
	            error: null
	        });
	    } catch (err) {
	        console.error('Error in addStockPrice controller:', err);
	        // On error, render the form again with an error message
	        res.render('stockForm', {
	            title: 'Add Stock Price Data',
	            message: null,
	            error: 'Failed to add stock price data. Please try again. Error: ' + err.message
	        });
	    }
	},
	

	/**
	 * Renders a list of all 'YGN_GOLD' stock prices.
	 * @param {Object} req - The Express request object.
	 * @param {Object} res - The Express response object.
	 */
	async listYgnGoldPrices(req, res) {
	    try {
	        const stocks = await stockModel.getAllYgnGoldPrices();
	        res.render('ygnGoldList', {
	            title: 'YGN_GOLD Stock Prices',
	            stocks: stocks,
	            message: req.query.message || null,
	            error: null
	        });
	    } catch (err) {
	        console.error('Error in listYgnGoldPrices controller:', err);
	        res.render('ygnGoldList', {
	            title: 'YGN_GOLD Stock Prices',
	            stocks: [],
	            message: null,
	            error: 'Failed to retrieve YGN_GOLD stock prices. Error: ' + err.message
	        });
	    }
	},

	/**
	 * Renders the form for editing an existing 'YGN_GOLD' stock price data by date.
	 * @param {Object} req - The Express request object.
	 * @param {Object} res - The Express response object.
	 */
	async getEditYgnGoldForm(req, res) {
	    const priceDate = req.params.date; // Date comes from URL parameter
	    try {
	        const stock = await stockModel.getYgnGoldPriceByDate(priceDate);
	        if (!stock) {
	            return res.status(404).render('error', { message: `YGN_GOLD stock data for date ${priceDate} not found.` });
	        }
	        res.render('editYgnGoldForm', {
	            title: `Edit YGN_GOLD Price for ${stock.price_date}`,
	            stock: stock,
	            message: null,
	            error: null
	        });
	    } catch (err) {
	        console.error(`Error in getEditYgnGoldForm controller for date ${priceDate}:`, err);
	        res.status(500).render('error', { message: 'Failed to load YGN_GOLD stock data for editing. Error: ' + err.message });
	    }
	},
	
	
	async updateYgnGoldPrice(req, res) {
	    const originalPriceDate = req.params.date; // Original date from URL parameter
	    const { price_date, open, high, low, close } = req.body; // New date and prices from form
	
	    // Symbol is implicitly 'YGN_GOLD' for this route, so we don't need to get it from req.body
	    // and we don't allow it to be changed.
	
	    if (!price_date || !open || !high || !low || !close) {
	        const stock = await stockModel.getYgnGoldPriceByDate(originalPriceDate);
	        return res.render('editYgnGoldForm', {
	            title: `Edit YGN_GOLD Price for ${stock ? stock.price_date : originalPriceDate}`,
	            stock: stock,
	            message: null,
	            error: 'All fields are required. Please fill them out.'
	        });
	    }
	
	    const stockData = {
	        price_date: price_date, // This allows changing the date itself
	        open: parseFloat(open),
	        high: parseFloat(high),
	        low: parseFloat(low),
	        close: parseFloat(close)
	    };
	
	    if (isNaN(stockData.open) || isNaN(stockData.high) || isNaN(stockData.low) || isNaN(stockData.close)) {
	        const stock = await stockModel.getYgnGoldPriceByDate(originalPriceDate);
	        return res.render('editYgnGoldForm', {
	            title: `Edit YGN_GOLD Price for ${stock ? stock.price_date : originalPriceDate}`,
	            stock: stock,
	            message: null,
	            error: 'Open, High, Low, and Close prices must be valid numbers.'
	        });
	    }
	
	    try {
	        // Pass the original date for the WHERE clause and the new data for SET clause
	        await stockModel.updateYgnGoldPrice(originalPriceDate, stockData);
	        // Redirect to the YGN_GOLD list page with a success message
	        res.redirect('/ygn-gold?message=' + encodeURIComponent('YGN_GOLD price updated successfully!'));
	    } catch (err) {
	        console.error(`Error in updateYgnGoldPrice controller for date ${originalPriceDate}:`, err);
	        const stock = await stockModel.getYgnGoldPriceByDate(originalPriceDate);
	        res.render('editYgnGoldForm', {
	            title: `Edit YGN_GOLD Price for ${stock ? stock.price_date : originalPriceDate}`,
	            stock: stock,
	            message: null,
	            error: 'Failed to update YGN_GOLD price. Please try again. Error: ' + err.message
	        });
	    }
	}

	
	
	
	
	
	
	
	
	
	
	
	
	
}

module.exports = stockLineController;