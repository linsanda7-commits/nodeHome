// routes/delivery.routes.js

const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateNumericId(paramName) {
	return (req, res, next) => {
		const value = req.params[paramName];
		if (!/^\d+$/.test(String(value || ''))) {
			return res.status(400).json({ error: `${paramName} must be a numeric value.` });
		}
		return next();
	};
}

function validateIsoDateParam(paramName, options = {}) {
	const { optional = false } = options;

	return (req, res, next) => {
		const value = req.params[paramName];

		if (!value) {
			if (optional) {
				return next();
			}
			return res.status(400).json({ error: `${paramName} is required in YYYY-MM-DD format.` });
		}

		if (!ISO_DATE_RE.test(value)) {
			return res.status(400).json({ error: `${paramName} must be in YYYY-MM-DD format.` });
		}

		return next();
	};
}

function mapDailyDateParamToQuery(req, res, next) {
	// Backward compatibility: /daily/:date is mapped to controller's expected ?date=.
	if (req.params.date && !req.query.date) {
		req.query.date = req.params.date;
	}
	return next();
}

// Route to display the data entry form
router.get('/', deliveryController.showCreateForm);

// New route to get sale invoices by date
router.get('/sale-invoices/:date?', validateIsoDateParam('date', { optional: true }), deliveryController.getSaleInvoices); // Date is optional

// Route to handle the submission of the data entry form
router.post('/create', deliveryController.processCreateForm);

// Route to display the details of a specific delivery
router.get('/view/:id', validateNumericId('id'), deliveryController.showDeliveryDetails);

router.get('/daily', deliveryController.showDailyDeliveries);
router.get('/daily/:date', validateIsoDateParam('date'), mapDailyDateParamToQuery, deliveryController.showDailyDeliveries);

router.get('/edit/:id', validateNumericId('id'), deliveryController.showEditForm); // New route for editing form
router.post('/update/:id', validateNumericId('id'), deliveryController.processUpdateForm); // Existing route kept for compatibility
router.put('/:id', validateNumericId('id'), deliveryController.processUpdateForm); // REST-style update route

router.post('/sync-sale-invoices/:date', validateIsoDateParam('date'), deliveryController.syncSaleInvoices);

module.exports = router;