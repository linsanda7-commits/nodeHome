# Shared Vendor Partner Lookup

## Purpose
Provide one reusable lookup source for vendor partner values used by UI datalists such as `vendorPartnerList`.

## Shared Method
- File: `models/vendorLookupModel.js`
- Method: `getVendorPartnerOptions(rawQuery, options)`
- Helper: `normalizeLimit(limit, defaultLimit, maxLimit)`

## Data Source
- Table: `vendor1`
- Columns returned:
  - `vendor1_id`
  - `partner_id`
  - `name1`
  - `name2`

## Behavior
- Filters out null/empty `partner_id`
- Optional prefix search using `partner_id LIKE '${query}%'`
- Sorted by `partner_id`
- Applies normalized/capped `LIMIT`

## Current Consumers
- `showCreateForm` in `controllers/productionOrderController.js`
- `showScmJobForm` in `controllers/productionOrderController.js`
- `showTransportPlanForm` in `controllers/productionOrderController.js`
- `showEditTransportPlanForm` in `controllers/productionOrderController.js`

These controller actions now provide `vendorOptions` from the same shared lookup method.
