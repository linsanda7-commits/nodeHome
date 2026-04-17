const stockModel = require('../models/stockModel');

const sampleController ={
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
                // Ensure 'i' is the index relative to the sliced 'data' array for the trend line calculation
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
	
        res.render('sampleView', {
	 	 	symbol,
	 	 	start,
	 	 	end,
	 	 	highLine: JSON.stringify(highLine),
	 	 	lowLine: JSON.stringify(lowLine),
	 	 	trendSeries: JSON.stringify(chartTrendLines)
	 	});
	},



}

module.exports = sampleController;