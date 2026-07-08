const PlainSheetManagementModel = require('../models/plainSheetManagementModel');

function getDefaultDateInput() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseIds(value) {
    if (!value) {
        return [];
    }

    if (Array.isArray(value)) {
        return value.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0);
    }

    const num = Number(value);
    return Number.isInteger(num) && num > 0 ? [num] : [];
}

function sendApiError(res, error, fallbackMessage) {
    console.error(fallbackMessage, error);
    return res.status(500).json({
        success: false,
        error: error.message || fallbackMessage
    });
}

const PlainSheetManagementController = {
    async showScanRegistrationPage(req, res) {
        const productionDate = req.query.productionDate || getDefaultDateInput();
        const scanScope = req.query.scanScope || '';
        const message = req.query.message || null;
        const errorMessage = req.query.error || null;

        try {
            const [candidates, remnants, summary] = await Promise.all([
                PlainSheetManagementModel.getRemnantCandidates(productionDate),
                PlainSheetManagementModel.getRemnantsByDate(productionDate),
                PlainSheetManagementModel.getSummaryByDate(productionDate)
            ]);

            return res.render('plainSheet/scanAndRegister', {
                productionDate,
                scanScope,
                message,
                errorMessage,
                candidates,
                remnants,
                summary,
                scanSource: 'inventory_detail_f + product_invoice_f'
            });
        } catch (error) {
            console.error('Error loading plain sheet scan page:', error);
            return res.status(500).render('error', { error: 'Failed to load plain sheet scan page.' });
        }
    },

    async showRemnantByItemCodePage(req, res) {
        const message = req.query.message || null;
        const errorMessage = req.query.error || null;

        try {
            const itemGroups = await PlainSheetManagementModel.getRemnantItemCodeGroups();

            return res.render('plainSheet/remnantByItemCode', {
                itemGroups,
                message,
                errorMessage
            });
        } catch (error) {
            console.error('Error loading remnant item code page:', error);
            return res.status(500).render('error', { error: 'Failed to load remnant item code page.' });
        }
    },

    async showRemnantItemCodeDetailsPage(req, res) {
        const itemCode = String(req.params.itemCode || '').trim();
        const message = req.query.message || null;
        const errorMessage = req.query.error || null;

        if (!/^\d{8}$/.test(itemCode)) {
            return res.status(400).send('itemCode must be an 8-digit value.');
        }

        try {
            const [remnantsByItemCode, matchingOrders] = await Promise.all([
                PlainSheetManagementModel.getRemnantsByItemCode(itemCode),
                PlainSheetManagementModel.getMatchingCustomerOrders(itemCode)
            ]);

            return res.render('plainSheet/remnantItemCodeDetails', {
                itemCode,
                remnantsByItemCode,
                matchingOrders,
                message,
                errorMessage
            });
        } catch (error) {
            console.error('Error loading remnant item code detail page:', error);
            return res.status(500).render('error', { error: 'Failed to load remnant item code detail page.' });
        }
    },

    async registerRemnants(req, res) {
        const productionDate = req.body.productionDate || '';
        const scanScope = req.body.scanScope || '';
        const selectedInventoryIds = parseIds(req.body.selectedInventoryIds);
        const runBy = (req.session && req.session.username) ? req.session.username : 'system';

        if (!/^\d{4}-\d{2}-\d{2}$/.test(productionDate)) {
            return res.redirect('/plain-sheet?error=Invalid production date format. Use YYYY-MM-DD.');
        }

        try {
            const result = await PlainSheetManagementModel.registerCandidates({
                productionDate,
                scanScope,
                runBy,
                selectedInventoryIds
            });

            const message = `Detected ${result.detectedCount}, selected ${result.selectedCount}, registered ${result.registeredCount}.`;
            return res.redirect(`/plain-sheet?productionDate=${productionDate}&scanScope=${encodeURIComponent(scanScope)}&message=${encodeURIComponent(message)}`);
        } catch (error) {
            console.error('Error registering plain sheet remnants:', error);
            return res.redirect(`/plain-sheet?productionDate=${productionDate}&scanScope=${encodeURIComponent(scanScope)}&error=${encodeURIComponent(error.message || 'Failed to register remnants.')}`);
        }
    },

    async showQcPage(req, res) {
        const remnantId = Number(req.params.remnantId);
        const message = req.query.message || null;
        const errorMessage = req.query.error || null;

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).send('Invalid remnant id.');
        }

        try {
            const [remnant, qcHistory] = await Promise.all([
                PlainSheetManagementModel.getRemnantById(remnantId),
                PlainSheetManagementModel.getQcHistory(remnantId)
            ]);

            if (!remnant) {
                return res.status(404).send('Remnant not found.');
            }

            return res.render('plainSheet/qcForm', {
                remnant,
                qcHistory,
                message,
                errorMessage
            });
        } catch (error) {
            console.error('Error loading remnant QC page:', error);
            return res.status(500).render('error', { error: 'Failed to load remnant QC page.' });
        }
    },

    async submitQc(req, res) {
        const remnantId = Number(req.params.remnantId);
        const worthiness = String(req.body.worthiness || '').toUpperCase();
        const remark = String(req.body.remark || '').trim();
        const checkedBy = (req.session && req.session.username) ? req.session.username : 'system';

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).send('Invalid remnant id.');
        }

        if (!['WORTHY', 'REWORK', 'SCRAP', 'HOLD'].includes(worthiness)) {
            return res.redirect(`/plain-sheet/qc/${remnantId}?error=${encodeURIComponent('Invalid worthiness value.')}`);
        }

        try {
            await PlainSheetManagementModel.saveQcCheck({
                remnantId,
                worthiness,
                remark,
                checkedBy
            });

            return res.redirect(`/plain-sheet/qc/${remnantId}?message=${encodeURIComponent('QC saved successfully.')}`);
        } catch (error) {
            console.error('Error saving remnant QC:', error);
            return res.redirect(`/plain-sheet/qc/${remnantId}?error=${encodeURIComponent(error.message || 'Failed to save QC.')}`);
        }
    },

    async showMatchingPage(req, res) {
        const remnantId = Number(req.params.remnantId);
        const message = req.query.message || null;
        const errorMessage = req.query.error || null;

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).send('Invalid remnant id.');
        }

        try {
            const remnant = await PlainSheetManagementModel.getRemnantById(remnantId);
            if (!remnant) {
                return res.status(404).send('Remnant not found.');
            }

            const [orders, allocations] = await Promise.all([
                PlainSheetManagementModel.getMatchingCustomerOrders(remnant.item_code),
                PlainSheetManagementModel.getAllocationsForRemnant(remnantId)
            ]);

            return res.render('plainSheet/matchingAndAllocation', {
                remnant,
                orders,
                allocations,
                message,
                errorMessage
            });
        } catch (error) {
            console.error('Error loading remnant matching page:', error);
            return res.status(500).render('error', { error: 'Failed to load remnant matching page.' });
        }
    },

    async allocate(req, res) {
        const remnantId = Number(req.params.remnantId);
        const customerOrderId = Number(req.body.customerOrderId);
        const customerOrderLineId = Number(req.body.customerOrderLineId || req.body.customerOrderId);
        const allocatedQtySheet = Number(req.body.allocatedQtySheet);
        const allocatedWeightKg = req.body.allocatedWeightKg ? Number(req.body.allocatedWeightKg) : null;
        const remark = String(req.body.remark || '').trim();
        const allocatedBy = (req.session && req.session.username) ? req.session.username : 'system';

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).send('Invalid remnant id.');
        }

        if (!Number.isInteger(customerOrderId) || customerOrderId <= 0) {
            return res.redirect(`/plain-sheet/match/${remnantId}?error=${encodeURIComponent('Invalid customer order id.')}`);
        }

        if (!Number.isFinite(allocatedQtySheet) || allocatedQtySheet <= 0) {
            return res.redirect(`/plain-sheet/match/${remnantId}?error=${encodeURIComponent('Allocated quantity must be greater than zero.')}`);
        }

        try {
            await PlainSheetManagementModel.allocateRemnant({
                remnantId,
                customerOrderId,
                customerOrderLineId,
                allocatedQtySheet,
                allocatedWeightKg,
                remark,
                allocatedBy
            });

            return res.redirect(`/plain-sheet/match/${remnantId}?message=${encodeURIComponent('Allocation saved successfully.')}`);
        } catch (error) {
            console.error('Error allocating remnant:', error);
            return res.redirect(`/plain-sheet/match/${remnantId}?error=${encodeURIComponent(error.message || 'Failed to allocate remnant.')}`);
        }
    },

    async apiGetCandidates(req, res) {
        const productionDate = req.query.productionDate || '';
        const scanScope = req.query.scanScope || '';

        if (!/^\d{4}-\d{2}-\d{2}$/.test(productionDate)) {
            return res.status(400).json({
                success: false,
                error: 'productionDate is required in YYYY-MM-DD format.'
            });
        }

        try {
            const candidates = await PlainSheetManagementModel.getRemnantCandidates(productionDate);
            return res.json({
                success: true,
                productionDate,
                scanScope,
                count: candidates.length,
                scanSource: 'inventory_detail_f + product_invoice_f',
                data: candidates
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to load candidate remnants.');
        }
    },

    async apiGetRemnants(req, res) {
        const productionDate = req.query.productionDate || '';

        if (!/^\d{4}-\d{2}-\d{2}$/.test(productionDate)) {
            return res.status(400).json({
                success: false,
                error: 'productionDate is required in YYYY-MM-DD format.'
            });
        }

        try {
            const remnants = await PlainSheetManagementModel.getRemnantsByDate(productionDate);
            return res.json({
                success: true,
                productionDate,
                count: remnants.length,
                data: remnants
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to load registered remnants.');
        }
    },

    async apiGetSummary(req, res) {
        const productionDate = req.query.productionDate || '';

        if (!/^\d{4}-\d{2}-\d{2}$/.test(productionDate)) {
            return res.status(400).json({
                success: false,
                error: 'productionDate is required in YYYY-MM-DD format.'
            });
        }

        try {
            const summary = await PlainSheetManagementModel.getSummaryByDate(productionDate);
            return res.json({
                success: true,
                productionDate,
                data: summary
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to load summary.');
        }
    },

    async apiRegisterRemnants(req, res) {
        const productionDate = req.body.productionDate || '';
        const scanScope = req.body.scanScope || '';
        const selectedInventoryIds = parseIds(req.body.selectedInventoryIds);
        const runBy = (req.session && req.session.username) ? req.session.username : 'system';

        if (!/^\d{4}-\d{2}-\d{2}$/.test(productionDate)) {
            return res.status(400).json({
                success: false,
                error: 'productionDate is required in YYYY-MM-DD format.'
            });
        }

        try {
            const result = await PlainSheetManagementModel.registerCandidates({
                productionDate,
                scanScope,
                runBy,
                selectedInventoryIds
            });

            return res.status(201).json({
                success: true,
                message: 'Remnants registered successfully.',
                data: result
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to register remnants.');
        }
    },

    async apiGetQc(req, res) {
        const remnantId = Number(req.params.remnantId);

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).json({
                success: false,
                error: 'remnantId must be a positive integer.'
            });
        }

        try {
            const [remnant, qcHistory] = await Promise.all([
                PlainSheetManagementModel.getRemnantById(remnantId),
                PlainSheetManagementModel.getQcHistory(remnantId)
            ]);

            if (!remnant) {
                return res.status(404).json({ success: false, error: 'Remnant not found.' });
            }

            return res.json({
                success: true,
                data: {
                    remnant,
                    qcHistory
                }
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to load QC data.');
        }
    },

    async apiSubmitQc(req, res) {
        const remnantId = Number(req.params.remnantId);
        const worthiness = String(req.body.worthiness || '').toUpperCase();
        const remark = String(req.body.remark || '').trim();
        const checkedBy = (req.session && req.session.username) ? req.session.username : 'system';

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).json({ success: false, error: 'remnantId must be a positive integer.' });
        }

        if (!['WORTHY', 'REWORK', 'SCRAP', 'HOLD'].includes(worthiness)) {
            return res.status(400).json({ success: false, error: 'Invalid worthiness value.' });
        }

        try {
            await PlainSheetManagementModel.saveQcCheck({
                remnantId,
                worthiness,
                remark,
                checkedBy
            });

            return res.status(201).json({
                success: true,
                message: 'QC saved successfully.'
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to save QC.');
        }
    },

    async apiGetMatching(req, res) {
        const remnantId = Number(req.params.remnantId);

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).json({
                success: false,
                error: 'remnantId must be a positive integer.'
            });
        }

        try {
            const remnant = await PlainSheetManagementModel.getRemnantById(remnantId);
            if (!remnant) {
                return res.status(404).json({ success: false, error: 'Remnant not found.' });
            }

            const [orders, allocations] = await Promise.all([
                PlainSheetManagementModel.getMatchingCustomerOrders(remnant.item_code),
                PlainSheetManagementModel.getAllocationsForRemnant(remnantId)
            ]);

            return res.json({
                success: true,
                data: {
                    remnant,
                    orders,
                    allocations
                }
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to load matching and allocation data.');
        }
    },

    async apiAllocate(req, res) {
        const remnantId = Number(req.params.remnantId);
        const customerOrderId = Number(req.body.customerOrderId);
        const customerOrderLineId = Number(req.body.customerOrderLineId || req.body.customerOrderId);
        const allocatedQtySheet = Number(req.body.allocatedQtySheet);
        const allocatedWeightKg = req.body.allocatedWeightKg ? Number(req.body.allocatedWeightKg) : null;
        const remark = String(req.body.remark || '').trim();
        const allocatedBy = (req.session && req.session.username) ? req.session.username : 'system';

        if (!Number.isInteger(remnantId) || remnantId <= 0) {
            return res.status(400).json({ success: false, error: 'remnantId must be a positive integer.' });
        }

        if (!Number.isInteger(customerOrderId) || customerOrderId <= 0) {
            return res.status(400).json({ success: false, error: 'customerOrderId must be a positive integer.' });
        }

        if (!Number.isFinite(allocatedQtySheet) || allocatedQtySheet <= 0) {
            return res.status(400).json({ success: false, error: 'allocatedQtySheet must be greater than zero.' });
        }

        try {
            await PlainSheetManagementModel.allocateRemnant({
                remnantId,
                customerOrderId,
                customerOrderLineId,
                allocatedQtySheet,
                allocatedWeightKg,
                remark,
                allocatedBy
            });

            return res.status(201).json({
                success: true,
                message: 'Allocation saved successfully.'
            });
        } catch (error) {
            return sendApiError(res, error, 'Failed to allocate remnant.');
        }
    }
};

module.exports = PlainSheetManagementController;
