// controllers/delivery.controller.js 05252025
const DeliveryModel = require('../models/delivery.model');
const moment = require('moment-timezone');

const deliveryController = {
    async showCreateForm(req, res) {
        try {
	            // Access the username from the session
            const loggedInUsername = req.session.username;
            console.log(`User "${loggedInUsername}" is preparing to create a new delivery.`);

            const trucks = await DeliveryModel.getAllTrucks();
            const deliveryStatuses = ['Planning', 'Loaded', 'Completed']; // Define available statuses
            console.log('Trucks data in controller:', trucks);
            res.render('delivery_form', { trucks, 
            deliveryStatuses,
            username: loggedInUsername // Pass username to the view            
            }); // Pass statuses
        } catch (error) {
            console.error('Error fetching data for form:', error);
            res.status(500).send('Error loading form data.');
        }
    },
    
	async getSaleInvoices(req, res) {
        try {
        	console.log('GET /delivery/sale-invoices/:date', req.params.date);
            const invoiceDate = req.params.date; // This will be 'YYYY-MM-DD'
            const invoices = await DeliveryModel.getSaleInvoices(invoiceDate);
            res.json(invoices);
        } catch (error) {
            console.error('Error getting sale invoices by date:', error);
            res.status(500).json({
                error: 'Failed to retrieve sale invoices.'
            });
        }
    },
    
    async processCreateForm(req, res) {
        // Destructure relevant fields. invoiceIds[] will be an array of IDs.
        //first add to delieries table
        //then save to deliveryItems
        //redirect
        const { truckId, startTime, endTime, totalLoadedWeightKG, location,invoiceIds } = req.body;
        try {
            const deliveryId = await DeliveryModel.createDelivery({
                TruckID: truckId,
                StartTime: startTime,
                EndTime: endTime,
                LocationID: location, // Add LocationID to the delivery record
                TotalLoadedWeightKG: totalLoadedWeightKG 
            });

            // If invoiceIds exist and are an array, add them as delivery items
            if (invoiceIds && Array.isArray(invoiceIds)) {
                for (const invoiceId of invoiceIds) {
                    // You'll need to fetch the weightKg and partner for each invoice
                    // if you want to store them in deliveryItems as well.
                    // For now, let's assume we pass what we have directly.
                    // You might need to adjust `addDeliveryItem` to take `sale_invoice_id`
                    // and then fetch `WeightKG` and `CustomerID` within the model.
                    
                    // Option 1: Fetch invoice details here (less efficient for many items)
                    const invoiceDetails = await DeliveryModel.getSaleInvoiceDetails(invoiceId);
                    if (invoiceDetails) {
                        await DeliveryModel.addDeliveryItem({
                            DeliveryID: deliveryId,
                            sale_invoice_id: invoiceDetails.sale_invoice_id,
                            Quantity: 1, // Or logic to determine quantity if applicable
                            WeightKG: invoiceDetails.weightKg
                        });
                    }
                }
            }

            res.redirect(`/delivery/view/${deliveryId}`); // Redirect to the view page
        } catch (error) {
            console.error('Error processing form:', error);
            res.status(500).send('Error saving delivery data.');
        }
    },
	//after processCreateForm it will shows delivery details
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

    async showEditForm(req, res) {
        const deliveryId = req.params.id;
        try {
            const deliveryData = await DeliveryModel.getDeliveryWithItems(deliveryId);
            const trucks = await DeliveryModel.getAllTrucks();
            const deliveryStatuses = ['Planning', 'Loaded', 'Completed']; // Define available statuses
		    // Convert datetime to string formatted for datetime-local input
		    const formattedStart = moment(deliveryData.delivery.StartTime).tz('Asia/Yangon').format('YYYY-MM-DDTHH:mm');
		    const formattedEnd = deliveryData.delivery.EndTime ? moment(deliveryData.delivery.EndTime).tz('Asia/Yangon').format('YYYY-MM-DDTHH:mm') : '';
            console.log("showEditForm - Delivery Data:", deliveryData);

            console.log(deliveryData.delivery.Location);
            console.log(typeof deliveryData.delivery.Location);

            if (deliveryData && deliveryData.delivery) {
                res.render('delivery_edit_form', {
                    trucks,
                    deliveryStatuses,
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
	    const { truckId, startTime, endTime, totalLoadedWeightKG, deliveryStatus, location, invoiceIds } = req.body; // <--- ADD invoiceIds here

        try {
            await DeliveryModel.updateDelivery({
                DeliveryID: deliveryId,
                TruckID: truckId,
                StartTime: startTime,
                EndTime: endTime,
                TotalLoadedWeightKG:  parseFloat(totalLoadedWeightKG),
                DeliveryStatus: deliveryStatus, // Pass DeliveryStatus
                Location: location // Pass Location
            });

            await DeliveryModel.deleteDeliveryItems(deliveryId);

            if (invoiceIds && Array.isArray(invoiceIds)) {
                for (const invoiceId of invoiceIds) {
                    // You'll need to fetch the weightKg and partner for each invoice
                    // if you want to store them in deliveryItems as well.
                    // For now, let's assume we pass what we have directly.
                    // You might need to adjust `addDeliveryItem` to take `sale_invoice_id`
                    // and then fetch `WeightKG` and `CustomerID` within the model.
                    
                    // Option 1: Fetch invoice details here (less efficient for many items)
                    const invoiceDetails = await DeliveryModel.getSaleInvoiceDetails(invoiceId);
                    if (invoiceDetails) {
                        await DeliveryModel.addDeliveryItem({
                            DeliveryID: deliveryId,
                            sale_invoice_id: invoiceDetails.sale_invoice_id,
                            Quantity: 1, // Or logic to determine quantity if applicable
                            WeightKG: invoiceDetails.weightKg
                        });
                    }
                }
            }


            res.redirect(`/delivery/view/${deliveryId}`);
        } catch (error) {
            console.error('Error updating delivery:', error);
            res.status(500).send('Error saving updated delivery data.');
        }
    },        
    
        // NEW FUNCTION: Handle the sync request
    async syncSaleInvoices(req, res) {
        try {
       	    console.log('Controller function entered: syncSaleInvoices');
            const invoiceDate = req.params.date; // Date from the URL parameter
            if (!invoiceDate) {
                return res.status(400).json({ error: 'Invoice date is required.' });
            }

            const results = await DeliveryModel.syncSaleInvoices(invoiceDate);
            res.json({
                message: `Synchronization complete. Updated: ${results.updated}, Inserted: ${results.inserted}`,
                results
            });
        } catch (error) {
            console.error('Error syncing sale invoices:', error);
            res.status(500).json({
                error: 'Failed to synchronize sale invoices.'
            });
        }
    },
    
    
};

module.exports = deliveryController;