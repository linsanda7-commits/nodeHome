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
    console.log("👉 Received getInvoiceList request with query:", req.query);
    const { date, type } = req.query;

    const data = await deliveryService.getInvoiceList(date, type);

    res.json(data);   // 👈 JSON for modal
};

exports.getInvoiceDetail = async (req, res) => {
    try {
        const invoice_num = req.query.invoice_num;
        const details = await deliveryService.getInvoiceDetail(invoice_num);
        //console.log("details =", details);
        return res.json(details);   // ✅ MUST be JSON
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Server error" });
    }
};

exports.processInvoice = async (req, res) => {
    console.log("👉 controller processInvoice request with body:", req.body);
    const { invoice_num } = req.query;   
    try {
        await deliveryService.processInvoice(invoice_num);
        res.json({ success: true });
    } catch (err) {
        console.error("Error processing invoice:", err);
        res.status(500).json({ success: false, message: "Failed to process invoice" });
    }
};   