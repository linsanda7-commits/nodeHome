// models/delivery.model.js (05252025)

const db = require('./db'); // Assuming you have a database.js file
const moment = require('moment-timezone');

const DeliveryModel = {
    async createDelivery(deliveryData) {
        try {
            // Set DeliveryStatus to 'Planning' by default if not provided
            const deliveryStatus = deliveryData.DeliveryStatus || 'Planning';
            const now = moment().tz('Asia/Yangon').format('YYYY-MM-DD HH:mm:ss');

            const result = await db.query(
                'INSERT INTO deliveries (TruckID, StartTime, EndTime, TotalLoadedWeightKG, Location,DeliveryStatus, UpdatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [deliveryData.TruckID, deliveryData.StartTime, deliveryData.EndTime, deliveryData.TotalLoadedWeightKG, deliveryData.LocationID, deliveryStatus, now]
            );
            console.log('Insert result:', result);
            return result.insertId;
        } catch (error) {
            console.error('Error creating delivery:', error);
            throw error;
        }
    },
	//delivery-controller-->getSaleinvoices
    async getSaleInvoices(invoiceDate) {
        try {
            let query = `SELECT sale_invoice_id, invoice_num, invoice_date, partner, weightKg FROM sale_data`;
            const params = [];

            if (invoiceDate) {
                // If a date is provided, filter invoices for that specific day
                const startOfDay = moment.tz(invoiceDate, 'Asia/Yangon').startOf('day').format('YYYY-MM-DD HH:mm:ss');
                const endOfDay = moment.tz(invoiceDate, 'Asia/Yangon').endOf('day').format('YYYY-MM-DD HH:mm:ss');
                query += ' WHERE invoice_date BETWEEN ? AND ?';
                params.push(startOfDay, endOfDay);
            }
            query += ' ORDER BY partner'; // Order by date for better presentation

            const invoices = await db.query(query, params);
            console.log('invoice data@delivery.model', invoices);
            return invoices;
        } catch (error) {
            console.error('Error getting sale invoices:', error);
            throw error;
        }
    },

    async addDeliveryItem(itemData) {
        try {
            // Check if the item already exists for this delivery
            const existingItem = await db.query(
                'SELECT * FROM deliveryItems WHERE sale_invoice_id = ?',
                [itemData.sale_invoice_id]
            );
            if (existingItem.length === 0) {
                // If the item does not exist, insert it
                await db.query(
                    'INSERT INTO deliveryItems (DeliveryID, sale_invoice_id, Quantity, WeightKG) VALUES (?, ?, ?, ?)',
                    [itemData.DeliveryID, itemData.sale_invoice_id, itemData.Quantity, itemData.WeightKG]
                );
                console.log(`Added delivery item for DeliveryID: ${itemData.DeliveryID}, Sale Invoice ID: ${itemData.sale_invoice_id}`);

            } else {
                // Optionally, update the existing item or log a message
                // For now, we'll just log that it already exists and do nothing.
                console.log(`Delivery item for DeliveryID: ${itemData.DeliveryID}, Sale Invoice ID: ${itemData.sale_invoice_id} already exists. Skipping insertion.`);
                // If you want to update quantity/weight if it exists, you'd do:
                await db.query(
                     'UPDATE deliveryItems SET Quantity = ?, WeightKG = ?, DeliveryID = ? WHERE sale_invoice_id = ?',
                     [itemData.Quantity, itemData.WeightKG, itemData.DeliveryID, itemData.sale_invoice_id]
                );
                // console.log(`Updated delivery item for DeliveryID: ${itemData.DeliveryID}, Sale Invoice ID: ${itemData.sale_invoice_id}`);
            }
        } catch (error) {
            console.error('Error adding delivery item:', error);
            throw error;
        }
    },

    //delivery.controller-->ProcessCreateForm New function to get details of a single sale invoice in 
    async getSaleInvoiceDetails(saleInvoiceId) {
        try {
            const [invoice] = await db.query(
                'SELECT sale_invoice_id, invoice_num, partner, weightKg FROM sale_data WHERE sale_invoice_id = ?',
                [saleInvoiceId]
            );
            // You need to map the 'partner' from sale_invoice to 'vendor1_id' (CustomerID)
            // This assumes 'partner' in sale_invoice is directly the 'partner_id' from vendor1,
            // or you might need a JOIN here if 'partner' stores the 'name1' or 'name2'.
            // For simplicity, let's assume 'partner' is the partner_id to find vendor1_id.
            if (invoice) {
                const [vendor] = await db.query(
                    'SELECT vendor1_id FROM vendor1 WHERE partner_id = ?',
                    [invoice.partner]
                );
                if (vendor) {
                    invoice.partner_id = vendor.vendor1_id; // Add CustomerID for deliveryItems
                } else {
                    console.warn(`Vendor not found for partner: ${invoice.partner}`);
                    // Handle cases where partner might not exist in vendor1 table or is not a customer
                    // You might want to throw an error or skip this item.
                    return null; 
                }
            }
            return invoice;
        } catch (error) {
            console.error('Error getting sale invoice details:', error);
            throw error;
        }
    },

    async getDelivery(deliveryId) {
        try {
            const delivery = await db.query(
                'SELECT * FROM deliveries WHERE DeliveryID = ?',
                [deliveryId]
            );
            const items = await db.query(
                `SELECT di.*, si.partner, si.invoice_num, si.weightKg FROM deliveryItems di 
                JOIN sale_data si ON di.sale_invoice_id = si.sale_invoice_id
                WHERE di.DeliveryID = ?`,
                [deliveryId]
            );
            return { delivery: delivery[0], items };
        } catch (error) {
            console.error('Error getting delivery:', error);
            throw error;
        }
    },
	//delivery_controller-->showCreateForm
    async getAllTrucks() {
        try {
            const trucks = await db.query('SELECT vendor1_id AS TruckID, partner_id as TruckNumber FROM vendor1');
            return trucks;
        } catch (error) {
            console.error('Error getting trucks:', error);
            throw error;
        }
    },

    async getAllCustomers() {
        try {
            const customers = await db.query('SELECT vendor1_id AS CustomerID, partner_id AS CustomerName FROM vendor1');
            return customers;
        } catch (error) {
            console.error('Error getting customers:', error);
            throw error;
        }
    },

    async getAllCargo() {
        try {
        const cargo = await db.query(`
            SELECT c.CargoID, v.vendor1_id as CustomerID, c.ItemDescription, c.WeightKG
            FROM cargo c
            JOIN vendor1 v ON c.CustomerID = v.vendor1_id
        `);
        return cargo;
        } catch (error) {
            console.error('Error getting cargo:', error);
            throw error;
        }
    },
    
    async getDailyDeliveriesWithItems(startDate, endDate) {
        try {
            const deliveries = await db.query(
                'SELECT d.DeliveryID, d.TruckID, d.StartTime, d.EndTime, d.TotalLoadedWeightKG, d.DeliveryStatus, d.UpdatedAt, d.Location, v.partner_id as TruckNumber ' +
                'FROM deliveries d ' +
                'JOIN vendor1 v ON d.TruckID = v.vendor1_id ' +
                'WHERE d.StartTime >= ? AND d.StartTime <= ? ORDER BY d.StartTime DESC',
                [startDate, endDate]
            );

            const deliveriesWithItems = [];
            for (const delivery of deliveries) {
                const items = await db.query(
                    `SELECT di.*,  si.partner, si.invoice_num, si.weightKg FROM deliveryItems di
                    JOIN sale_data si ON di.sale_invoice_id = si.sale_invoice_id
                    WHERE di.DeliveryID = ?`,
                    [delivery.DeliveryID]
                );
                deliveriesWithItems.push({ delivery, items });
            }

            return deliveriesWithItems;
        } catch (error) {
            console.error('Error getting daily deliveries with items:', error);
            throw error;
        }
    },

    async getDeliveryWithItems(deliveryId) {
        try {
            const delivery = await db.query(
                'SELECT DeliveryID, TruckID, StartTime, EndTime, TotalLoadedWeightKG, DeliveryStatus, Location FROM deliveries WHERE DeliveryID = ?',
                [deliveryId]
            );
            const items = await db.query(
                    `SELECT di.*,  si.partner, si.invoice_num, si.weightKg FROM deliveryItems di
                    JOIN sale_data si ON di.sale_invoice_id = si.sale_invoice_id
                    WHERE di.DeliveryID = ?`,
                [deliveryId]
            );
            return { delivery: delivery[0], items };
        } catch (error) {
            console.error('Error getting delivery with items:', error);
            throw error;
        }
    },

    async updateDelivery(deliveryData) {
        try {
            // Updated to include DeliveryStatus and rely on DB for UpdatedAt
            await db.query(
                'UPDATE deliveries SET TruckID = ?, StartTime = ?, EndTime = ?, TotalLoadedWeightKG = ?, DeliveryStatus = ?, Location = ? WHERE DeliveryID = ?',
                [deliveryData.TruckID, deliveryData.StartTime, deliveryData.EndTime, deliveryData.TotalLoadedWeightKG, deliveryData.DeliveryStatus, deliveryData.Location, deliveryData.DeliveryID]
            );
        } catch (error) {
            console.error('Error updating delivery:', error);
            throw error;
        }
    },

    async deleteDeliveryItems(deliveryId) {
        try {
            await db.query(
                'DELETE FROM deliveryItems WHERE DeliveryID = ?',
                [deliveryId]
            );
        } catch (error) {
            console.error('Error deleting delivery items:', error);
            throw error;
        }
    },

    async getCargoByCustomerId(customerId) {
	    try {
        const rows = await db.query(
            'SELECT CargoID, ItemDescription, WeightKG FROM Cargo WHERE CustomerID = ?',
            [customerId]
        );
        return rows;
	    } catch (error) {
        console.error('Error getting cargo by customer ID:', error);
        throw error;
	    }
    },

    // NEW FUNCTION: Synchronize sale_invoice data with sale_data
    async syncSaleInvoices(invoiceDate) {
        try {
            const startOfDay = moment.tz(invoiceDate, 'Asia/Yangon').startOf('day').format('YYYY-MM-DD HH:mm:ss');
            const endOfDay = moment.tz(invoiceDate, 'Asia/Yangon').endOf('day').format('YYYY-MM-DD HH:mm:ss');
			console.log('begin@delivery.model syncSaleInvoices');
            // Get all invoices from sale_invoice for the given date
            const saleInvoices = await db.query(
                `SELECT si.sale_invoice_id, si.invoice_num, si.invoice_date, si.partner, sum((sd.running*1000)/(pi.running*pi.divide)) AS weightKg
                 FROM sale_invoice AS si JOIN sale_invoice_detail AS sd ON si.invoice_num = sd.invoice_num
                 JOIN product_invoice_f as pi ON sd.product_id = pi.product_id
                 WHERE si.invoice_date BETWEEN ? AND ? GROUP BY si.sale_invoice_id, si.invoice_num, si.invoice_date, si.partner`,
                [startOfDay, endOfDay]
            );
            console.log('sale invoice data@delivery.model', saleInvoices);

            const results = { updated: 0, inserted: 0 };

            for (const si of saleInvoices) {
                // Check if invoice_num exists in sale_data
                const existingSaleData = await db.query(
                    'SELECT sale_invoice_id FROM sale_data WHERE invoice_num = ?',
                    [si.invoice_num]
                );
	            console.log('existing sale data@delivery.model', existingSaleData);

                if (existingSaleData.length > 0) {
                    // Update existing record in sale_data
                    await db.query(
                        `UPDATE sale_data
                         SET invoice_date = ?, partner = ?, weightKg = ?
                         WHERE invoice_num = ?`,
                        [
                            si.invoice_date,
                            si.partner,
                            si.weightKg,
                            si.invoice_num
                        ]
                    );
                    results.updated++;
                } else {
                    // Insert new record into sale_data
                    await db.query(
                        `INSERT INTO sale_data (invoice_num, invoice_date, partner, weightKg)
                         VALUES (?, ?, ?, ?)`,
                        [
                            si.invoice_num,
                            si.invoice_date,
                            si.partner,
                            si.weightKg // Assuming grand_total from sale_invoice maps to weightKg
                        ]
                    );
                    results.inserted++;
                }
            }
            return results;
        } catch (error) {
            console.error('Error syncing sale invoices:', error);
            throw error;
        }
    },

	
    // Add more methods for updating, deleting, etc. as needed
};

module.exports = DeliveryModel;