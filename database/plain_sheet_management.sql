-- Plain Sheet Management System tables
-- Source: docs/plain-sheet-management.md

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
