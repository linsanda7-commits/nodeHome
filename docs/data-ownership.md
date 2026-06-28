# Data Ownership

## Purpose

Define source of truth for each business entity across FactoryDB and HQDB.

## Ownership Table

| Entity | Source of Truth | Created In | Updated In | Synced To | Notes |
|---|---|---|---|---|---|
| production_order | TBD | TBD | TBD | TBD | |
| production_order_detail | TBD | TBD | TBD | TBD | |
| scm_job | TBD | TBD | TBD | TBD | |
| scm_job_detail | TBD | TBD | TBD | TBD | |
| transport_plan | TBD | TBD | TBD | TBD | planning artifact |
| transport_plan_job | TBD | TBD | TBD | TBD | |
| warehouse_receipt | TBD | TBD | TBD | TBD | may complete transport job |
| product_invoice | TBD | TBD | TBD | TBD | |
| customer_order | TBD | TBD | TBD | TBD | |

## Rules

- Every entity must have one declared source of truth.
- Cross-site updates must follow end-of-day sync policy.
- If ownership changes, update this file and sync rules together.
