// controllers/delivery.controller.js (05232025)

const DeliveryModel = require('../models/delivery.model');
const moment = require('moment-timezone');

const deliveryController = {
	async showCreateForm(req, res) {
	    try {
	        const trucks = await DeliveryModel.getAllTrucks();
	        const customers = await DeliveryModel.getAllCustomers();
	        const cargo = await DeliveryModel.getAllCargo();
	        console.log('Trucks data in controller:', trucks); // Add this line
	        console.log('Customers data in controller:', customers); // Add this line
	        console.log('Cargo data in controller:', cargo); // Add this line
	        res.render('delivery_form', { trucks, customers, cargo });
	    } catch (error) {
	        console.error('Error fetching data for form:', error);
	        res.status(500).send('Error loading form data.');
	    }
	},

    async processCreateForm(req, res) {
        const { truckId, startTime, endTime, customerId, cargoId, quantity, weight, totalLoadedWeightKG } = req.body;

        try {
            const deliveryId = await DeliveryModel.createDelivery({
                TruckID: truckId,
                StartTime: startTime,
                EndTime: endTime,
                TotalLoadedWeightKG: totalLoadedWeightKG  // Include in createDelivery
            });

            // Assuming you might have multiple cargo items for a single delivery in the form
            if (Array.isArray(customerId) && Array.isArray(cargoId) && Array.isArray(quantity) && Array.isArray(weight)) {
                for (let i = 0; i < customerId.length; i++) {
                    await DeliveryModel.addDeliveryItem({
                        DeliveryID: deliveryId,
                        CustomerID: customerId[i],
                        CargoID: cargoId[i],
                        Quantity: quantity[i] || 1,
                        WeightKG: weight[i]
                    });
                }
            } else if (customerId && cargoId && weight) {
                await DeliveryModel.addDeliveryItem({
                    DeliveryID: deliveryId,
                    CustomerID: customerId,
                    CargoID: cargoId,
                    Quantity: quantity || 1,
                    WeightKG: weight
                });
            }

            res.redirect(`/delivery/view/${deliveryId}`); // Redirect to the view page
        } catch (error) {
            console.error('Error processing form:', error);
            res.status(500).send('Error saving delivery data.');
        }
    },
    
    
    async showDailyDeliveries(req, res) {
        try {
            const selectedDate = req.query.date;
            let startDate, endDate;

            if (selectedDate) {
                startDate = moment.tz(selectedDate, 'YYYY-MM-DD', 'Asia/Yangon').startOf('day').format('YYYY-MM-DD HH:mm:ss');
                endDate = moment.tz(selectedDate, 'YYYY-MM-DD', 'Asia/Yangon').endOf('day').format('YYYY-MM-DD HH:mm:ss');
            } else {
                // Default to today's date in Yangon
                startDate = moment().tz('Asia/Yangon').startOf('day').format('YYYY-MM-DD HH:mm:ss');
                endDate = moment().tz('Asia/Yangon').endOf('day').format('YYYY-MM-DD HH:mm:ss');
            }

            const dailyDeliveries = await DeliveryModel.getDailyDeliveriesWithItems(startDate, endDate);

            res.render('daily_deliveries_view', { deliveriesWithItems: dailyDeliveries, currentDate: selectedDate || moment().tz('Asia/Yangon').format('YYYY-MM-DD') });
        } catch (error) {
            console.error('Error fetching daily deliveries:', error);
            res.status(500).send('Error loading daily delivery data.');
        }
    },
        
//-----------------------
    async showEditForm(req, res) {
        const deliveryId = req.params.id;
        try {
            const deliveryData = await DeliveryModel.getDeliveryWithItems(deliveryId);
            const trucks = await DeliveryModel.getAllTrucks();
            const customers = await DeliveryModel.getAllCustomers();
            const cargo = await DeliveryModel.getAllCargo();
		    // Convert datetime to string formatted for datetime-local input
		    const formattedStart = moment(deliveryData.delivery.StartTime).tz('Asia/Yangon').format('YYYY-MM-DDTHH:mm');
		    const formattedEnd = deliveryData.delivery.EndTime ? moment(deliveryData.delivery.EndTime).tz('Asia/Yangon').format('YYYY-MM-DDTHH:mm') : '';


            if (deliveryData && deliveryData.delivery) {
                res.render('delivery_edit_form', {
                    trucks,
                    customers,
                    cargo,
                    delivery: {
            			...deliveryData.delivery,
            			formattedStart,
            			formattedEnd
        			},
			        deliveryItems: deliveryData.items
                });
            } else {
                res.status(404).send('Delivery not found for editing.');
            }
        } catch (error) {
            console.error('Error fetching data for edit form:', error);
            res.status(500).send('Error loading edit form.');
        }
    },

    async processUpdateForm(req, res) {
        const deliveryId = req.params.id;
        const { truckId, startTime, endTime, customerId, cargoId, quantity, weight, totalLoadedWeightKG } = req.body;

        try {
            await DeliveryModel.updateDelivery({
                DeliveryID: deliveryId,
                TruckID: truckId,
                StartTime: startTime,
                EndTime: endTime,
                TotalLoadedWeightKG: totalLoadedWeightKG // Include in updateDelivery
            });

            // Clear existing delivery items for this delivery
            await DeliveryModel.deleteDeliveryItems(deliveryId);

            // Add the updated delivery items
            if (Array.isArray(customerId) && Array.isArray(cargoId) && Array.isArray(quantity) && Array.isArray(weight)) {
                for (let i = 0; i < customerId.length; i++) {
                    await DeliveryModel.addDeliveryItem({
                        DeliveryID: deliveryId,
                        CustomerID: customerId[i],
                        CargoID: cargoId[i],
                        Quantity: quantity[i] || 1,
                        WeightKG: weight[i]
                    });
                }
            } else if (customerId && cargoId && weight) {
                await DeliveryModel.addDeliveryItem({
                    DeliveryID: deliveryId,
                    CustomerID: customerId,
                    CargoID: cargoId,
                    Quantity: quantity || 1,
                    WeightKG: weight
                });
            }

            res.redirect(`/delivery/view/${deliveryId}`); // Redirect to the updated view
        } catch (error) {
            console.error('Error updating delivery:', error);
            res.status(500).send('Error saving updated delivery data.');
        }
    },



//---------------

    async showDeliveryDetails(req, res) {
        const deliveryId = req.params.id;
        try {
            const deliveryData = await DeliveryModel.getDelivery(deliveryId);
            if (deliveryData && deliveryData.delivery) {
                res.render('delivery_view', { delivery: deliveryData.delivery, items: deliveryData.items });
            } else {
                res.status(404).send('Delivery not found.');
            }
        } catch (error) {
            console.error('Error fetching delivery details:', error);
            res.status(500).send('Error loading delivery details.');
        }
    }
};

module.exports = deliveryController;