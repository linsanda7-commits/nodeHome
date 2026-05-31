const deliveryService = require('../../services/deliveryService');

exports.getSummary = async (req, res) => {
    try {
        const date = req.query.date || new Date().toISOString().slice(0,10);
        const summary = await deliveryService.getSummary(date);

        res.render('../views/delivery/deliveryHome', {
            summary,
            date
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
};

exports.getInvoiceList = async (req, res) => {

    const { date, type } = req.query;

    const data = await deliveryService.getInvoiceList(date, type);

    res.json(data);   // 👈 JSON for modal
};