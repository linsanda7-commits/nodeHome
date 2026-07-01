CREATE TABLE `po2` (
  `po2_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `OurRef` varchar(12) DEFAULT NULL,
  `YourRef` varchar(12) DEFAULT NULL,
  `Date` datetime DEFAULT NULL,
  `Seller` varchar(25) DEFAULT NULL,
  `Factory` varchar(25) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `coil_no` varchar(255) DEFAULT NULL,
  `Part` varchar(25) DEFAULT NULL,
  `Qty` decimal(12,4) DEFAULT NULL,
  `Unit` varchar(255) DEFAULT NULL,
  `basic_unit` int(11) DEFAULT NULL,
  `meter` int(11) NOT NULL,
  `Price` int(11) NOT NULL,
  `Actual` varchar(255) DEFAULT NULL,
  `last_date` varchar(25) DEFAULT NULL,
  `Remark` varchar(12) DEFAULT NULL,
  `Remark2` varchar(255) DEFAULT NULL,
  `Paid` datetime DEFAULT NULL,
  `Lock` varchar(255) DEFAULT NULL,
  `FactoryNo` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`po2_id`),
  KEY `Base_index` (`basic_unit`),
  KEY `Meter_index` (`meter`),
  KEY `Price_index` (`Price`),
  KEY `po2_ourref_idx` (`OurRef`)
) ENGINE=InnoDB AUTO_INCREMENT=14966 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `po2_detail` (
  `po2_detail_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `partner_id` varchar(12) DEFAULT NULL,
  `product_id` varchar(25) DEFAULT NULL,
  `particular` varchar(255) DEFAULT NULL,
  `acc_no` int(11) DEFAULT NULL,
  `qty` decimal(65,4) DEFAULT NULL,
  `running` int(11) DEFAULT NULL,
  `basic_unit` int(11) DEFAULT NULL,
  `price` int(11) DEFAULT NULL,
  `in_out` int(11) DEFAULT NULL,
  `deliver` datetime DEFAULT NULL,
  `run_serial` varchar(12) DEFAULT NULL,
  `location` int(11) DEFAULT NULL,
  `remark1` varchar(25) DEFAULT NULL,
  `order_serial` varchar(25) DEFAULT NULL,
  `receive_serial` varchar(25) DEFAULT NULL,
  `po2_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`po2_detail_id`),
  KEY `acc_no_index` (`acc_no`),
  KEY `running_index` (`running`),
  KEY `basic_unit_index` (`basic_unit`),
  KEY `price_index` (`price`),
  KEY `in_out_index` (`in_out`),
  KEY `location_index` (`location`),
  KEY `po2_detail_run_serial_idx` (`run_serial`),
  KEY `po2_detail_inventory_detail_id_idx` (`other_ref`),
  CONSTRAINT `po2_detail_fk_inventory_detail` FOREIGN KEY (`other_ref`) REFERENCES `inventory_detail` (`inventory_detail_id`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=157131 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_move` (
  `coil_move_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `invoice_num` varchar(12) DEFAULT NULL,
  `invoice_date` datetime DEFAULT NULL,
  `deliver_date` datetime DEFAULT NULL,
  `from_id` varchar(45) DEFAULT NULL,
  `to_id` varchar(45) DEFAULT NULL,
  `remark1` varchar(45) DEFAULT NULL,
  `remark2` varchar(45) DEFAULT 'null',
  `type` varchar(5) DEFAULT NULL,
  PRIMARY KEY (`coil_move_id`),
  KEY `other_ref_index` (`other_ref`)
) ENGINE=InnoDB AUTO_INCREMENT=2658 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_move_detail` (
  `coil_move_detail_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `name_id` varchar(45) DEFAULT NULL,
  `invoice_num` varchar(45) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `deliver` datetime DEFAULT NULL,
  `po2_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`coil_move_detail_id`),
  KEY `fk_po2f_ourref_idx` (`product_id`),
  KEY `po2id_idx` (`po2_id`),
  CONSTRAINT `po2id` FOREIGN KEY (`po2_id`) REFERENCES `po2` (`po2_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=51127 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_move_f` (
  `coil_move_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `invoice_num` varchar(12) DEFAULT NULL,
  `invoice_date` datetime DEFAULT NULL,
  `deliver_date` datetime DEFAULT NULL,
  `from_id` varchar(45) DEFAULT NULL,
  `to_id` varchar(45) DEFAULT NULL,
  `remark1` varchar(45) DEFAULT NULL,
  `remark2` varchar(45) DEFAULT NULL,
  `type` varchar(5) DEFAULT NULL,
  PRIMARY KEY (`coil_move_id`),
  KEY `other_ref_index` (`other_ref`)
) ENGINE=InnoDB AUTO_INCREMENT=5035 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_move_detail_f` (
  `coil_move_detail_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `name_id` varchar(45) DEFAULT NULL,
  `invoice_num` varchar(45) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `deliver` datetime DEFAULT NULL,
  `po2_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`coil_move_detail_id`),
  KEY `fk_po2f_ourref_idx` (`product_id`),
  KEY `po2id_idx` (`po2_id`),
  CONSTRAINT `coil_move_detail_f` FOREIGN KEY (`po2_id`) REFERENCES `po2` (`po2_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=53248 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_remark` (
  `coil_remark_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `invoice_num` varchar(45) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `deliver` datetime DEFAULT NULL,
  `remark` varchar(45) DEFAULT NULL,
  `remark2` varchar(100) DEFAULT NULL,
  `your_ref` varchar(45) DEFAULT NULL,
  `po2_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`coil_remark_id`),
  KEY `fk_po2f_ourref_idx` (`product_id`),
  KEY `coil_remark_po2_idx` (`po2_id`),
  CONSTRAINT `coil_remark_po2` FOREIGN KEY (`po2_id`) REFERENCES `po2` (`po2_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10169 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_receipt_match` (
  `coil_receipt_match_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `transport_plan_job_id` BIGINT(20) NOT NULL,
  `receipt_source` varchar(20) NOT NULL,
  `receipt_detail_id` int(11) NOT NULL,
  `product_id` varchar(45) NOT NULL,
  `match_source` varchar(20) NOT NULL DEFAULT 'MANUAL',
  `match_note` varchar(255) DEFAULT NULL,
  `matched_by` varchar(45) DEFAULT NULL,
  `matched_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`coil_receipt_match_id`),
  UNIQUE KEY `uq_crm_job_receipt` (`transport_plan_job_id`,`receipt_source`,`receipt_detail_id`),
  KEY `idx_crm_product_id` (`product_id`),
  KEY `idx_crm_receipt_source` (`receipt_source`),
  KEY `idx_crm_receipt_detail_id` (`receipt_detail_id`),
  KEY `idx_crm_matched_at` (`matched_at`),
  CONSTRAINT `fk_crm_transport_plan_job` FOREIGN KEY (`transport_plan_job_id`) REFERENCES `transport_plan_job` (`transport_plan_job_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_status_cache` (
  `po2_id` int(11) NOT NULL,
  `used_status` varchar(45) DEFAULT NULL,
  `used_at` datetime DEFAULT NULL,
  `last_location` varchar(45) DEFAULT NULL,
  UNIQUE KEY `po2_id_UNIQUE` (`po2_id`),
  CONSTRAINT `csc_po2_id_po2_fk` FOREIGN KEY (`po2_id`) REFERENCES `po2` (`po2_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;
