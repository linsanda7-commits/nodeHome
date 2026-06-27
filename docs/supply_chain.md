# Supply Chain Workflow

## Purchase Raw Material

Trigger:

* Purchase Invoice approved

Workflow:

1. Purchase Invoice Created
2. Transport to Warehouse
3. Warehouse Receipt
4. Production Request
5. Send to Factory
6. Production Finished
7. Finished Goods Received

Status:
1. PURCHASED
2. job created to define source factory
4. Production order with detail item
5. Production complete
6. transport to warehouse (partial allowed)
7. Warehouse Receipt (more than one location)
8. Closed (coil remark)


## Coil Purchase

Trigger:

* Coil Purchase Invoice approved

Workflow:

1. Coil Purchased
2. job created to transport to factory
3. Transport to Factory (coil move detail) entered
4. Production order with detail item
5. Production complete
6. transport to warehouse (partial allowed)
7. Warehouse Receipt (more than one location)
8. Closed (coil remark)

## Customer Order

Trigger:

* Customer Order Created

Workflow:

1. Order Received
2. Stock Allocation
3. Production Required (if stock insufficient)
4. Delivery Planning
5. Truck Assignment
6. Delivery
7. Customer Receipt
8. Closed
