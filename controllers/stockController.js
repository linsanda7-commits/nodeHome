// models/delivery.model.js
const stockModel = require('../models/stockModel');

async function showChart(req, res) {
    const symbol = req.query.symbol || 'Ygn_Gold'; // default
    const start = req.query.start || '2025-01-01'; // Default date
    const end = req.query.end || '2025-12-31';

    const data = await stockModel.getStockDataInRange(symbol, start, end);

    const candleData = data.map(row => [
        new Date(row.price_date).getTime(),
        row.open,
        row.high,
        row.low,
        row.close
    ]);
	console.log(candleData);
    res.render('chart', {
        symbol,
        start,
        end,
        candleData: JSON.stringify(candleData)
    });
}

module.exports = { showChart };