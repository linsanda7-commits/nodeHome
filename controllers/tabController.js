//tabController.js
const model = require('../models/seinModel');
const moment = require('moment-timezone');
exports.showTab = (req, res) => {
    const excelId = req.session.excel_id;   // like $_SESSION["excel_id"]

    res.render('tabViews/tabIndex', {
        excelId
    });
};

exports.showMain = (req, res) => {
    const excelId = req.session.excel_id;   // like $_SESSION["excel_id"]

    res.render('tabViews/tabMain', {
        excelId
    });
};


exports.showSein = async (req, res) => {
    const excelid = req.query.id || req.session.excel_id;
    const item = req.query.item || 'fr3';

    const rows = await model.getRecent(excelid);

    let latest = {
        whole: '',
        loose: '',
        stack: ''
    };
    if (rows.length > 0) {
        const last = rows[rows.length - 1];

        latest.whole = last.whole;
        latest.loose = last.loose;
        latest.stack = last.stack;
    }

    res.render('tabViews/seinView', {
        rows,
        excelid,
        item,
        latest,
        user: req.session.username
    });
};


exports.saveRecord = async (req, res) => {
    try {
        const excelid = req.body.excelid;

        const latestId = await model.insertMain(req.body);

        if (Number(req.body.qty2) !== 0) {
            await model.insertSecond({
                fk: latestId,
                ...req.body
            });
        }

        res.redirect(`/tab/sein?id=${excelid}&item=${req.body.item}`);

    } catch (err) {
        console.error(err);
        res.send(err.message);
    }
};