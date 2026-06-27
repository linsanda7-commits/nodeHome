# Supply Chain Workflow

## Principles

Business documents create SCM jobs automatically.

Users never create SCM jobs manually except for miscellaneous transport.

Transport planners only assign SCM transport jobs to trucks.

Production orders are manufacturing documents.
SCM tracks their progress.

---

## Coil Purchase Workflow

1. User creates Coil Purchase Invoice.

2. When approved:

   - Create SCM Transport Job.
   - Status = WAITING.

3. Transport planner assigns truck.

4. Truck transports coils.

5. Factory receives coils.

6. Create Production Order.

7. Create SCM Production Job.

8. When production is completed:

   - Create SCM Transport Job.
   - Pickup finished goods.

9. Warehouse receives goods.

10. Close SCM Job.