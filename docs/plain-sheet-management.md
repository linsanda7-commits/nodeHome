# Plain Sheet Management System

## Purpose

Track and follow up coil-produced plain sheet remnants.

Remnants are defined as inbound plain sheets with length not equal to 100 ft.

Based on existing item code rules in scm-business-rules:
- Plain sheet shape starts with `11` in the first 2 digits of item code.

## Business Definition

An item is considered a remnant when all conditions are true:
- Source row is from `inventory_detail_f` where `in_out = 1`.
- `inventory_detail_f.product_id = product_invoice_f.product_id`.
- `product_invoice_f.product_group` (8-digit code) starts with `11`.
- Measured or recorded length (`inventory_detail_f.running`) is not equal to 100 ft.
- Item date (`DATE(inventory_detail_f.deliver)`) equals the scanned production date.

## Main Workflow

1. User selects a production date.
2. System scans production output for that date.
3. System detects remnant candidates by scanning `inventory_detail_f` and joining `product_invoice_f` (`in_out = 1`, `product_group LIKE '11%'`, `running <> 100`).
4. System registers each candidate as a remnant record.
5. QC/user checks worthiness and writes remark per item.
6. System matches remnants to customer orders by full 8-digit item code.
7. System shows customer orders for the exact same 8-digit item code.
8. User can allocate suitable remnants to customer orders.

## Recommended Pages

### 1) Remnant Scan and Registration

- Inputs:
  - Production date
  - Optional factory/line filter
- Navigation:
  - Use button-type navigation (same style concept as SCM pages) for consistency.
- Output list:
  - Detected remnant candidates for the date
- Actions:
  - Register all
  - Register selected
  - Open quality check form per item
  - ScanAndRegister.ejs

### 2) Remnant Quality Check

For each remnant item:
- Worthiness: `WORTHY`, `REWORK`, `SCRAP`, `HOLD`
- Remark (required for `REWORK`, `SCRAP`, `HOLD`)
- Checked by / checked at
- qcForm.ejs

### 3) Remnant to Customer Order Matching

- Match remnants to customer order lines using exact 8-digit item code from `product_invoice_f.product_group`.
- Show customer order lines with the same full 8-digit product group code.
- Sort customer order lines by due date, then order number.
- Show allocatable quantity and remaining remnant quantity.
- MatchingAndAllocation.ejs

## Suggested Table Structure

## Core Tables

### 1) plain_sheet_remnant

Stores each detected and registered remnant item.

```sql
CREATE TABLE plain_sheet_remnant (
  remnant_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  production_date DATE NOT NULL,
  source_type ENUM('PRODUCTION_ORDER','SCM_JOB','MANUAL') NOT NULL DEFAULT 'PRODUCTION_ORDER',
  source_id BIGINT NULL,
  inventory_detail_f_id INT(11) NOT NULL,

  item_code VARCHAR(20) NOT NULL,
  shape_code CHAR(2) NOT NULL,
  color_code CHAR(2) NOT NULL,
  type_code CHAR(4) NOT NULL,
  remnant_group_code CHAR(4) NOT NULL,

  width_ft DECIMAL(10,2) NULL,
  length_ft DECIMAL(10,2) NOT NULL,
  qty_sheet DECIMAL(18,4) NOT NULL DEFAULT 1,
  qty_weight_kg DECIMAL(18,4) NULL,

  is_remnant TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('REGISTERED','CHECKED','ALLOCATED','CONSUMED','SCRAP','CLOSED') NOT NULL DEFAULT 'REGISTERED',

  location_id BIGINT NULL,
  remark VARCHAR(255) NULL,

  created_by VARCHAR(45) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by VARCHAR(45) NULL,
  updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_ps_remnant_inventory_detail_f
    FOREIGN KEY (inventory_detail_f_id) REFERENCES inventory_detail_f(inventory_detail_id),

  UNIQUE KEY uq_source_item (source_type, source_id, item_code, length_ft),
  KEY ix_inventory_detail_f_id (inventory_detail_f_id),
  KEY ix_prod_date (production_date),
  KEY ix_group_status (remnant_group_code, status),
  KEY ix_item_code (item_code)
);
```

### 2) plain_sheet_remnant_qc

Stores worthiness checks and remarks (supports re-check history).

```sql
CREATE TABLE plain_sheet_remnant_qc (
  qc_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  remnant_id BIGINT NOT NULL,
  worthiness ENUM('WORTHY','REWORK','SCRAP','HOLD') NOT NULL,
  remark VARCHAR(500) NULL,
  checked_by VARCHAR(45) NOT NULL,
  checked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_remnant_qc_remnant
    FOREIGN KEY (remnant_id) REFERENCES plain_sheet_remnant(remnant_id),

  KEY ix_remnant_checked_at (remnant_id, checked_at)
);
```

### 3) plain_sheet_remnant_allocation

Links remnants to customer order lines.

```sql
CREATE TABLE plain_sheet_remnant_allocation (
  allocation_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  remnant_id BIGINT NOT NULL,
  customer_order_id BIGINT NOT NULL,
  customer_order_line_id BIGINT NOT NULL,

  allocated_qty_sheet DECIMAL(18,4) NOT NULL DEFAULT 0,
  allocated_weight_kg DECIMAL(18,4) NULL,
  allocation_status ENUM('ALLOCATED','RELEASED','CONSUMED','CANCELLED') NOT NULL DEFAULT 'ALLOCATED',
  remark VARCHAR(255) NULL,

  allocated_by VARCHAR(45) NOT NULL,
  allocated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_remnant_alloc_remnant
    FOREIGN KEY (remnant_id) REFERENCES plain_sheet_remnant(remnant_id),

  KEY ix_order_line (customer_order_id, customer_order_line_id),
  KEY ix_remnant_status (remnant_id, allocation_status)
);
```

## Optional Support Tables

### 4) plain_sheet_remnant_scan_log

Keeps scan history per date to avoid duplicate registration and support audit.

```sql
CREATE TABLE plain_sheet_remnant_scan_log (
  scan_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  scan_date DATE NOT NULL,
  scan_scope VARCHAR(50) NULL,
  detected_count INT NOT NULL DEFAULT 0,
  registered_count INT NOT NULL DEFAULT 0,
  run_by VARCHAR(45) NOT NULL,
  run_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('SUCCESS','FAILED','PARTIAL') NOT NULL DEFAULT 'SUCCESS',
  error_message VARCHAR(500) NULL,

  KEY ix_scan_date (scan_date)
);
```

## Matching Rule

Customer order matching must use the full 8-digit code from `product_invoice_f.product_group`.

- Remnant matching code and customer-order matching code must be exactly the same 8-digit value.
- `remnant_group_code` can still be kept for reporting, but not for matching.

## Query Logic (Reference)

### Detect candidate remnants for a date

```sql
SELECT
  DATE(i.deliver) AS production_date,
  i.other_ref AS source_id,
  i.inventory_detail_id AS inventory_detail_f_id,
  i.product_id AS source_product_id,
  LPAD(CAST(pi.product_group AS CHAR), 8, '0') AS item_code,
  SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 1, 2) AS shape_code,
  SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 3, 2) AS color_code,
  SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 5, 4) AS type_code,
  SUBSTRING(LPAD(CAST(pi.product_group AS CHAR), 8, '0'), 1, 4) AS remnant_group_code,
  CAST(i.running AS DECIMAL(10,2)) AS length_ft,
  COALESCE(i.qty, 1) AS qty_sheet
FROM inventory_detail_f i
JOIN product_invoice_f pi ON pi.product_id = i.product_id
WHERE DATE(i.deliver) = ?
  AND i.in_out = 1
  AND pi.product_group IS NOT NULL
  AND CAST(pi.product_group AS CHAR) LIKE '11%'
  AND i.running IS NOT NULL
  AND i.running <> 100;
```

### Customer orders matching remnant item code

```sql
SELECT
  co.customer_order_id,
  co.customer_order_id AS customer_order_line_id,
  LPAD(CAST(pi.product_group AS CHAR), 8, '0') AS item_code,
  co.product_id AS source_product_id,
  COALESCE(co.qty, 0) AS qty_ordered,
  co.order_date AS due_date
FROM customer_order co
JOIN product_invoice_f pi ON pi.product_id = co.product_id
WHERE LPAD(CAST(pi.product_group AS CHAR), 8, '0') = ?
ORDER BY co.order_date, co.customer_order_id;
```

## Validation Rules

- Reject remnant registration when matching item code (`product_group`) does not start with `11`.
- Reject remnant registration when `inventory_detail_f.in_out <> 1`.
- Reject remnant registration when length (`inventory_detail_f.running`) is null or equal to 100 ft.
- Reject remnant registration when `inventory_detail_f_id` does not exist in `inventory_detail_f.inventory_detail_id`.
- Require QC remark when worthiness is `REWORK`, `SCRAP`, or `HOLD`.
- Prevent allocation beyond available remnant quantity.
- Keep allocation and remnant status updates in one transaction.

## Suggested Next Implementation Steps

1. Create DB tables above (start with core 3 tables).
2. Build scan endpoint and registration endpoint.
3. Build QC page and update workflow.
4. Build remnant-order matching page with full 8-digit item code filter.
5. Add dashboard counts: registered, checked, allocated, scrap.
