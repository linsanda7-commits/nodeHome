// models/delivery.model.js (05232025)

const db = require('./db'); // Assuming you have a database.js file

const DeliveryModel = {
    async createDelivery(deliveryData) {
        try {
            const result = await db.query(
        	    'INSERT INTO deliveries (TruckID, StartTime, EndTime, TotalLoadedWeightKG) VALUES (?, ?, ?, ?)',
                [deliveryData.TruckID, deliveryData.StartTime, deliveryData.EndTime, deliveryData.TotalLoadedWeightKG]
            );
            console.log('Insert result:', result); // You'll see what mariadb actually returns
            return result.insertId; // Return the ID of the newly created delivery
        } catch (error) {
            console.error('Error creating delivery:', error);
            throw error;
        }
    },

    async addDeliveryItem(itemData) {
        try {
            await db.query(
                'INSERT INTO deliveryItems (DeliveryID, CustomerID, CargoID, Quantity, WeightKG) VALUES (?, ?, ?, ?, ?)',
                [itemData.DeliveryID, itemData.CustomerID, itemData.CargoID, itemData.Quantity, itemData.WeightKG]
            );
        } catch (error) {
            console.error('Error adding delivery item:', error);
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
                'SELECT di.*, c.partner_id AS CustomerName, cg.ItemDescription FROM deliveryItems di ' +
                'JOIN vendor1 c ON di.CustomerID = c.vendor1_id ' +
                'JOIN cargo cg ON di.CargoID = cg.CargoID ' +
                'WHERE di.DeliveryID = ?',
                [deliveryId]
            );
            return { delivery: delivery[0], items };
        } catch (error) {
            console.error('Error getting delivery:', error);
            throw error;
        }
    },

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
	                'SELECT d.DeliveryID, d.TruckID, d.StartTime, d.EndTime, d.TotalLoadedWeightKG, v.partner_id as TruckNumber, d.DeliveryStatus ' + // Join with trucks table
	                'FROM deliveries d ' +
	                'JOIN vendor1 v ON d.TruckID = v.vendor1_id ' + // Join based on TruckID
	                'WHERE d.StartTime >= ? AND d.StartTime <= ? ORDER BY d.StartTime DESC',
	                [startDate, endDate]
	            );
	
	        const deliveriesWithItems = [];
	        for (const delivery of deliveries) {
	            const items = await db.query(
	                'SELECT di.*, c.partner_id AS CustomerName, cg.ItemDescription FROM deliveryItems di ' +
	                'JOIN vendor1 c ON di.CustomerID = c.vendor1_id ' +
	                'JOIN cargo cg ON di.CargoID = cg.CargoID ' +
	                'WHERE di.DeliveryID = ?',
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

//--------
    async getDeliveryWithItems(deliveryId) {
        try {
            const delivery = await db.query(
                'SELECT * FROM deliveries WHERE DeliveryID = ?',
                [deliveryId]
            );
            const items = await db.query(
                'SELECT di.*, c.partner_id AS CustomerName, cg.ItemDescription FROM deliveryItems di ' +
                'JOIN vendor1 c ON di.CustomerID = c.vendor1_id ' +
                'JOIN cargo cg ON di.CargoID = cg.CargoID ' +
                'WHERE di.DeliveryID = ?',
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
            await db.query(
     	        'UPDATE deliveries SET TruckID = ?, StartTime = ?, EndTime = ?, TotalLoadedWeightKG = ? WHERE DeliveryID = ?', // Include EndTime
                [deliveryData.TruckID, deliveryData.StartTime, deliveryData.EndTime, deliveryData.TotalLoadedWeightKG, deliveryData.DeliveryID]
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

	
    // Add more methods for updating, deleting, etc. as needed
};

module.exports = DeliveryModel;