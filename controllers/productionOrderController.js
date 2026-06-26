// controllers/productionOrderController.js
const productionOrderModel = require('../models/productionOrderModel');

module.exports = {
  displayProductionOrders: async (req, res) => {
    try {
      const ordersRaw = await productionOrderModel.getAllOrders();

      const sanitizeRow = row => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          typeof value === 'bigint' ? value.toString() : value
        ])
      );

      const orders = (ordersRaw || []).map(raw => {
        const o = sanitizeRow(raw);
        return {
          ...o,
          production_date: o.production_date ? new Date(o.production_date) : null,
          quantity: o.total_qty
        };
      });

      const ids = orders.map(o => o.id).filter(Boolean);
      const rawDetails = ids.length ? await productionOrderModel.getDetailsByOrderIds(ids) : [];

      const detailsByOrder = {};
      (rawDetails || []).forEach(raw => {
        const d = sanitizeRow(raw);
        const key = d.production_order_id;
        if (!detailsByOrder[key]) detailsByOrder[key] = [];
        detailsByOrder[key].push(d);
      });

      res.render('productionOrder/productionOrder', { orders, detailsByOrder });
    } catch (err) {
      console.error('productionOrderController error:', err);
      res.status(500).send('Error fetching production orders');
    }
  },

  showCreateForm: async (req, res) => {
    try {
      const statuses = ['OPEN', 'IN_PROGRESS', 'PARTIAL', 'COMPLETED', 'CANCELLED'];
      const productionNo = await productionOrderModel.getNextProductionNo();
      res.render('productionOrder/productionOrderForm', { statuses, productionNo });
    } catch (err) {
      console.error('productionOrderController showCreateForm error:', err);
      res.status(500).send('Error loading production order form');
    }
  },

  processCreateForm: async (req, res) => {
    try {
      const {
        production_no,
        factory_id,
        planned_start_date,
        planned_finish_date,
        actual_finish_date,
        status,
        source_type,
        source_id,
        remark,
        product_id,
        qty_ordered,
        qty_completed
      } = req.body;

      const generatedProductionNo = await productionOrderModel.getNextProductionNo();

      const orderData = {
        production_no: production_no || generatedProductionNo,
        factory_id,
        planned_start_date: planned_start_date || null,
        planned_finish_date: planned_finish_date || null,
        actual_finish_date: actual_finish_date || null,
        status: status || null,
        source_type: source_type || null,
        source_id: source_id ? Number(source_id) : null,
        remark: remark || null
      };

      const details = [];
      if (product_id) {
        const productIds = Array.isArray(product_id) ? product_id : [product_id];
        const orderedQtys = Array.isArray(qty_ordered) ? qty_ordered : [qty_ordered];
        const completedQtys = Array.isArray(qty_completed) ? qty_completed : [qty_completed];

        for (let i = 0; i < productIds.length; i++) {
          const productId = productIds[i];
          if (!productId) continue;
          details.push({
            product_id: productId,
            qty_ordered: orderedQtys[i] ? Number(orderedQtys[i]) : 0,
            qty_completed: completedQtys[i] ? Number(completedQtys[i]) : 0
          });
        }
      }

      await productionOrderModel.createOrderWithDetails(orderData, details);
      res.redirect('/productionOrders');
    } catch (err) {
      console.error('productionOrderController processCreateForm error:', err);
      res.status(500).send('Error saving production order');
    }
  }
};
