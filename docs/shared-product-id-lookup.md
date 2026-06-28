# Shared Product ID Lookup

## Purpose
Provide one reusable lookup method for Product ID values sourced from `product_invoice_f.product_id`.

This is intended for UI forms with large master data (10k+ rows), so pages should not preload all IDs.

## Shared Method
- File: `models/productLookupModel.js`
- Method: `searchProductIds(rawQuery, options)`
- Helper: `normalizeLimit(limit, defaultLimit, maxLimit)`

### Behavior
- Source table: `product_invoice_f`
- Filters:
  - `product_id IS NOT NULL`
  - `product_id <> ''`
  - Prefix match when query provided: `product_id LIKE '${query}%'`
- Sorted by `product_id`
- Limit is normalized and capped

## API Endpoint
- Route: `GET /productionOrders/products/search`
- Controller: `controllers/productionOrderController.js` -> `searchProductIds`
- Query params:
  - `q`: search text (minimum length 2 in controller)
  - `limit`: optional result limit
- Response:

```json
{
  "products": ["P001", "P002"]
}
```

## Current Consumers
- `productionOrderForm.ejs`
- `scmJobForm.ejs`

Both forms:
- preload a small initial list from `showCreateForm` / `showScmJobForm`
- use async lookup while typing
