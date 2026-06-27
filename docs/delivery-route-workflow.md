# Delivery Route Workflow

This document defines the request workflow for delivery routes and the recommended route design conventions.

## Goals

- Keep routing predictable and testable.
- Validate input at route boundaries before controller logic runs.
- Preserve backward compatibility for existing URLs while allowing cleaner APIs.

## Current Route Workflow

### 1) Open Create Form

- Method: `GET /delivery/`
- Controller: `showCreateForm`
- Output: renders `delivery_form` with trucks and status values.

### 2) Fetch Sale Invoices

- Method: `GET /delivery/sale-invoices/:date?`
- Validation:
	- If date is present, it must be `YYYY-MM-DD`.
- Controller: `getSaleInvoices`
- Output: JSON array of invoices.

### 3) Create Delivery

- Method: `POST /delivery/create`
- Controller: `processCreateForm`
- Typical flow:
	- Create delivery header.
	- Insert delivery items from selected invoices.
	- Redirect to delivery details page.

### 4) View Delivery Details

- Method: `GET /delivery/view/:id`
- Validation:
	- `id` must be numeric.
- Controller: `showDeliveryDetails`
- Output: renders delivery detail view.

### 5) Daily Delivery List

- Preferred method: `GET /delivery/daily?date=YYYY-MM-DD`
- Backward-compatible method: `GET /delivery/daily/:date`
- Validation:
	- Path date (if used) must be `YYYY-MM-DD`.
- Controller: `showDailyDeliveries`
- Output: renders daily deliveries view.

### 6) Open Edit Form

- Method: `GET /delivery/edit/:id`
- Validation:
	- `id` must be numeric.
- Controller: `showEditForm`
- Output: renders edit form.

### 7) Update Delivery

- Backward-compatible method: `POST /delivery/update/:id`
- REST-style method: `PUT /delivery/:id`
- Validation:
	- `id` must be numeric.
- Controller: `processUpdateForm`
- Output: redirects to delivery details.

### 8) Sync Sale Invoices

- Method: `POST /delivery/sync-sale-invoices/:date`
- Validation:
	- `date` is required and must be `YYYY-MM-DD`.
- Controller: `syncSaleInvoices`
- Output: JSON summary (`updated`, `inserted`).

## Route Improvement Checklist

- Validate all route params (`id`, `date`) in route middleware.
- Keep controller focused on business logic and DB operations.
- Return consistent error shape for API routes (`{ error: string }`).
- Use `GET` for reads, `POST` for create/actions, `PUT` for updates.
- Keep legacy URLs temporarily, then remove in a versioned cleanup.

## Next Improvements (Recommended)

- Move route validators into reusable middleware files.
- Add request body validation for create/update payloads.
- Add integration tests for each route (success and failure cases).
- Replace looped invoice-detail queries with batch query in model/service for performance.
- Add centralized error handler to standardize response and logging.
