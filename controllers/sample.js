// models/delivery.model.js

// Replace with your actual database connection details and library
const db = require('./db'); // Assuming you have a database.js file

const DeliveryModel = {
    async createDelivery(deliveryData) {
        try {
            const result = await db.query(
        	    'INSERT INTO deliveries (TruckID, StartTime, EndTime) VALUES (?, ?, ?)',
                [deliveryData.TruckID, deliveryData.StartTime, deliveryData.EndTime]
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
                'SELECT di.*, c.CustomerName, cg.ItemDescription FROM deliveryItems di ' +
                'JOIN customers c ON di.CustomerID = c.CustomerID ' +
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
            const trucks = await db.query('SELECT TruckID, TruckNumber FROM trucks');
            return trucks;
        } catch (error) {
            console.error('Error getting trucks:', error);
            throw error;
        }
    },

    async getAllCustomers() {
        try {
            const customers = await db.query('SELECT CustomerID, CustomerName FROM customers');
            return customers;
        } catch (error) {
            console.error('Error getting customers:', error);
            throw error;
        }
    },

    async getAllCargo() {
        try {
            const cargo = await db.query('SELECT CargoID, ItemDescription FROM cargo');
            return cargo;
        } catch (error) {
            console.error('Error getting cargo:', error);
            throw error;
        }
    },
    

	async getDailyDeliveriesWithItems(startDate, endDate) {
	    try {
	        const deliveries = await db.query(
	            'SELECT DeliveryID, TruckID, StartTime, EndTime, TotalLoadedWeightKG FROM deliveries WHERE StartTime >= ? AND StartTime <= ? ORDER BY StartTime DESC',
	            [startDate, endDate]
	        );
	
	        const deliveriesWithItems = [];
	        for (const delivery of deliveries) {
	            const items = await db.query(
	                'SELECT di.*, c.CustomerName, cg.ItemDescription FROM deliveryItems di ' +
	                'JOIN customers c ON di.CustomerID = c.CustomerID ' +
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
                'SELECT di.*, c.CustomerName, cg.ItemDescription FROM deliveryItems di ' +
                'JOIN customers c ON di.CustomerID = c.CustomerID ' +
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
     	        'UPDATE deliveries SET TruckID = ?, StartTime = ?, EndTime = ? WHERE DeliveryID = ?', // Include EndTime
                [deliveryData.TruckID, deliveryData.StartTime, deliveryData.EndTime, deliveryData.DeliveryID]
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
    // Add more methods for updating, deleting, etc. as needed
};

module.exports = DeliveryModel;