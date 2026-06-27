CREATE TABLE `acc_opening` (
  `acc_opening_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `transaction_date` datetime DEFAULT NULL,
  `acc_no` int(11) DEFAULT NULL,
  `dr` bigint(20) DEFAULT NULL,
  `cr` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`acc_opening_id`),
  KEY `Acc_No_index` (`acc_no`),
  KEY `Dr_index` (`dr`),
  KEY `Cr_index` (`cr`)
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `bankstatement` (
  `bankstatement_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `ref1` varchar(12) DEFAULT NULL,
  `ref2` varchar(12) DEFAULT NULL,
  `recon_date` datetime DEFAULT NULL,
  `dr` int(11) DEFAULT NULL,
  `cr` int(11) DEFAULT NULL,
  `acc` int(11) DEFAULT NULL,
  `remark` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`bankstatement_id`),
  KEY `Acc_index` (`acc`),
  KEY `bs_ref2_idx` (`ref2`)
) ENGINE=InnoDB AUTO_INCREMENT=28322 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `bankstatementopening` (
  `bank_statement_opeing_id` int(11) NOT NULL AUTO_INCREMENT,
  `ID` int(11) DEFAULT NULL,
  `Ref2` varchar(5) DEFAULT NULL,
  `ReconDate` datetime DEFAULT NULL,
  `Dr` int(11) DEFAULT NULL,
  `Cr` int(11) DEFAULT NULL,
  `Acc` int(11) DEFAULT NULL,
  PRIMARY KEY (`bank_statement_opeing_id`),
  KEY `Dr_index` (`Dr`),
  KEY `Cr_index` (`Cr`),
  KEY `Acc_index` (`Acc`)
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `bankstatement_snapshot` (
  `snapshot_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `snapshot_date` date NOT NULL,
  `accounting_period_id` int(11) DEFAULT NULL,
  `acc` int(11) NOT NULL,
  `opening_balance` decimal(18,2) NOT NULL DEFAULT 0.00,
  `debit_total` decimal(18,2) NOT NULL DEFAULT 0.00,
  `credit_total` decimal(18,2) NOT NULL DEFAULT 0.00,
  `closing_balance` decimal(18,2) NOT NULL DEFAULT 0.00,
  `transaction_count` int(11) DEFAULT NULL,
  `last_bankstatement_id` int(11) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`snapshot_id`),
  KEY `idx_bankstatement_snapshot_date_acc` (`snapshot_date`,`acc`),
  KEY `idx_bankstatement_snapshot_period` (`accounting_period_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


CREATE TABLE `cashacc` (
  `cashacc_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `transaction_date` datetime DEFAULT NULL,
  `partner` varchar(45) DEFAULT NULL,
  `partner_name` varchar(90) DEFAULT NULL,
  `acc_no` int(11) NOT NULL,
  `type` varchar(5) DEFAULT NULL,
  `ref` varchar(255) DEFAULT NULL,
  `dr` bigint(20) DEFAULT 0,
  `cr` bigint(20) DEFAULT 0,
  `particular` varchar(255) DEFAULT NULL,
  `OldSerial` varchar(255) DEFAULT NULL,
  `reconcile` varchar(25) DEFAULT NULL,
  `ref2` varchar(25) DEFAULT NULL,
  `ref3` int(10) unsigned zerofill DEFAULT NULL,
  PRIMARY KEY (`cashacc_id`),
  KEY `Acc_No_index` (`acc_no`),
  KEY `Dr_index` (`dr`),
  KEY `Cr_index` (`cr`),
  KEY `Ref3_index` (`ref3`),
  KEY `ca_ref2_idx` (`ref2`)
) ENGINE=InnoDB AUTO_INCREMENT=135740 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `cashacc_snapshot` (
  `snapshot_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `snapshot_date` date NOT NULL,
  `accounting_period_id` int(11) DEFAULT NULL,
  `acc_no` int(11) NOT NULL,
  `opening_balance` decimal(18,2) NOT NULL DEFAULT 0.00,
  `debit_total` decimal(18,2) NOT NULL DEFAULT 0.00,
  `credit_total` decimal(18,2) NOT NULL DEFAULT 0.00,
  `closing_balance` decimal(18,2) NOT NULL DEFAULT 0.00,
  `transaction_count` int(11) DEFAULT NULL,
  `last_cashacc_id` int(11) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`snapshot_id`),
  KEY `idx_snapshot_date_acc` (`snapshot_date`,`acc_no`),
  KEY `idx_snapshot_period` (`accounting_period_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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


CREATE TABLE `coil_purchase_invoice` (
  `invoice_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `invoice_num` varchar(12) DEFAULT NULL,
  `invoice_date` datetime DEFAULT NULL,
  `partner` varchar(25) DEFAULT NULL,
  `partner_name` varchar(25) DEFAULT NULL,
  `remark1` varchar(25) DEFAULT NULL,
  `remark2` varchar(25) DEFAULT NULL,
  `grand_total` int(11) NOT NULL,
  `type` varchar(5) DEFAULT NULL,
  `valid` int(11) NOT NULL,
  `user` varchar(45) DEFAULT '0',
  PRIMARY KEY (`invoice_id`),
  KEY `other_ref_index` (`other_ref`),
  KEY `grand_total_index` (`grand_total`),
  KEY `valid_index` (`valid`)
) ENGINE=InnoDB AUTO_INCREMENT=2279 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_purchase_invoice_detail` (
  `invoice_detail_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `invoice_num` varchar(12) DEFAULT NULL,
  `product_id` varchar(25) DEFAULT NULL,
  `particular` varchar(255) DEFAULT NULL,
  `acc_no` int(11) NOT NULL,
  `qty` decimal(12,4) DEFAULT NULL,
  `running` decimal(12,4) DEFAULT NULL,
  `basic_unit` decimal(12,4) DEFAULT NULL,
  `price` int(11) DEFAULT NULL,
  `dr` int(11) DEFAULT 0,
  `cr` int(11) DEFAULT 0,
  `in_out` int(11) DEFAULT NULL,
  `remark` varchar(255) DEFAULT NULL,
  `order_serial` varchar(12) DEFAULT NULL,
  `run_serial` varchar(12) DEFAULT NULL,
  `deliver` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`invoice_detail_id`),
  KEY `Acc_No_index` (`acc_no`),
  KEY `Price_index` (`price`),
  KEY `Dr_index` (`dr`),
  KEY `Cr_index` (`cr`),
  KEY `InoutFactor_index` (`in_out`)
) ENGINE=InnoDB AUTO_INCREMENT=6494 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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


CREATE TABLE `customer_order` (
  `customer_order_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `order_serial` varchar(12) DEFAULT NULL,
  `order_date` datetime DEFAULT NULL,
  `partner_id` varchar(25) DEFAULT NULL,
  `partner_name` varchar(45) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `product_name` varchar(255) DEFAULT NULL,
  `qty` decimal(12,4) DEFAULT NULL,
  `basic_unit` decimal(12,4) DEFAULT NULL,
  `running` decimal(12,4) DEFAULT NULL,
  `price` int(11) DEFAULT NULL,
  `subtotal` int(11) DEFAULT NULL,
  `deliver` int(11) DEFAULT 0,
  `valid` tinyint(1) DEFAULT 0,
  `user_name` varchar(12) DEFAULT '0',
  PRIMARY KEY (`customer_order_id`),
  KEY `Partner_id_index` (`partner_id`),
  KEY `idx_order_serial` (`order_serial`),
  KEY `idx_co_valid` (`valid`),
  KEY `idx_co_valid_order` (`valid`,`order_serial`)
) ENGINE=InnoDB AUTO_INCREMENT=285027 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


CREATE TABLE `inventory_detail_opening` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `product_invoice_fk` int(11) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `qty` int(11) DEFAULT NULL,
  `in_out` int(11) DEFAULT 1,
  `deliver` datetime DEFAULT NULL,
  `location` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=835 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `inventory_detail_snapshot` (
  `snapshot_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `product_id` varchar(45) NOT NULL,
  `snapshot_date` date NOT NULL,
  `opening_qty` decimal(18,3) DEFAULT NULL,
  `qty_in` decimal(18,3) DEFAULT NULL,
  `qty_out` decimal(18,3) DEFAULT NULL,
  `closing_qty` decimal(18,3) DEFAULT NULL,
  `location` int(11) DEFAULT NULL,
  `transaction_count` int(11) DEFAULT NULL,
  `last_transaction_id` bigint(20) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `in_out` int(11) DEFAULT NULL,
  `product_invoice_fk` int(11) DEFAULT NULL,
  `accounting_period_fk` int(11) DEFAULT NULL,
  PRIMARY KEY (`snapshot_id`)
) ENGINE=InnoDB AUTO_INCREMENT=1879 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `inventory_detail` (
  `inventory_detail_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `partner_id` varchar(25) DEFAULT NULL,
  `invoice_num` varchar(12) DEFAULT NULL,
  `product_id` varchar(25) DEFAULT NULL,
  `particular` varchar(255) DEFAULT NULL,
  `acc_no` int(11) NOT NULL,
  `qty` decimal(12,4) DEFAULT NULL,
  `running` decimal(12,4) DEFAULT NULL,
  `basic_unit` decimal(12,4) DEFAULT NULL,
  `price` int(11) NOT NULL DEFAULT 0,
  `in_out` int(11) NOT NULL,
  `deliver` datetime DEFAULT NULL,
  `run_serial` varchar(12) DEFAULT NULL,
  `location` int(11) NOT NULL,
  `remark1` varchar(95) DEFAULT NULL,
  `remark` varchar(45) DEFAULT NULL,
  `order_serial` varchar(12) DEFAULT NULL,
  `receive_serial` varchar(12) DEFAULT NULL,
  `debit` int(11) DEFAULT 0,
  `credit` int(11) DEFAULT 0,
  PRIMARY KEY (`inventory_detail_id`),
  KEY `Acc_No_index` (`acc_no`),
  KEY `Price_index` (`price`),
  KEY `InoutFactor_index` (`in_out`),
  KEY `Location_index` (`location`),
  KEY `id_inv_num_idx` (`invoice_num`),
  KEY `id_run_serial_idx` (`run_serial`),
  KEY `po2_detail_fk_inventory_detail_idx` (`other_ref`),
  KEY `idx_inv_order_partner` (`order_serial`,`partner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=662845 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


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

CREATE TABLE `production_order` (
  `production_order_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `production_no` varchar(20) DEFAULT NULL,
  `factory_id` varchar(25) DEFAULT NULL,
  `planned_start_date` date DEFAULT NULL,
  `planned_finish_date` date DEFAULT NULL,
  `actual_finish_date` date DEFAULT NULL,
  `status` enum('OPEN','IN_PROGRESS','PARTIAL','COMPLETED','CANCELLED') DEFAULT NULL,
  `source_type` varchar(30) DEFAULT NULL,
  `source_id` bigint(20) DEFAULT NULL,
  `remark` varchar(255) DEFAULT NULL,
  `completed_detail_count` int(10) unsigned NOT NULL DEFAULT 0,
  `total_detail_count` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`production_order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `production_order_detail` (
  `production_order_detail_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `production_order_id` bigint(20) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `qty_ordered` decimal(18,4) DEFAULT NULL,
  `qty_completed` decimal(18,4) DEFAULT NULL,
  `marked_completed_at` datetime DEFAULT NULL,
  `marked_completed_by` varchar(45) DEFAULT NULL,
  PRIMARY KEY (`production_order_detail_id`),
  KEY `production_order_id` (`production_order_id`),
  CONSTRAINT `production_order_detail_ibfk_1` FOREIGN KEY (`production_order_id`) REFERENCES `production_order` (`production_order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


CREATE TABLE `product_invoice_f` (
  `product_invoice_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `product_name` varchar(45) DEFAULT NULL,
  `myanmar_name` varchar(255) DEFAULT NULL,
  `product_group2` int(11) DEFAULT NULL,
  `base` decimal(10,2) DEFAULT NULL,
  `division` int(11) DEFAULT NULL,
  `running` int(11) DEFAULT NULL,
  `font` int(11) DEFAULT NULL,
  `sell` varchar(25) DEFAULT NULL,
  `labour` int(11) DEFAULT NULL,
  `build_material` int(11) DEFAULT NULL,
  `stack` int(11) DEFAULT NULL,
  `min_price` int(11) DEFAULT NULL,
  `build` decimal(6,2) DEFAULT NULL,
  `price` int(11) DEFAULT NULL,
  `select_name` varchar(25) DEFAULT NULL,
  `list` int(11) DEFAULT NULL,
  `product_group` int(11) DEFAULT NULL,
  `divide` int(11) DEFAULT NULL,
  PRIMARY KEY (`product_invoice_id`),
  UNIQUE KEY `product_id_UNIQUE` (`product_id`),
  KEY `ProductGroup_index` (`product_group2`),
  KEY `Base_index` (`base`),
  KEY `Division_index` (`division`),
  KEY `Running_index` (`running`),
  KEY `Font_index` (`font`),
  KEY `Labour_index` (`labour`),
  KEY `BuildMaterial_index` (`build_material`),
  KEY `Stack_index` (`stack`),
  KEY `MinPrice_index` (`min_price`),
  KEY `Build_index` (`build`),
  KEY `Price_index` (`price`),
  KEY `List_index` (`list`),
  KEY `ItemMatch_index` (`product_group`),
  KEY `Divide_index` (`divide`)
) ENGINE=InnoDB AUTO_INCREMENT=25600 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


CREATE TABLE `purchase_invoice` (
  `invoice_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `invoice_num` varchar(12) DEFAULT NULL,
  `invoice_date` datetime DEFAULT NULL,
  `partner` varchar(25) DEFAULT NULL,
  `partner_name` varchar(90) DEFAULT NULL,
  `remark1` varchar(90) DEFAULT NULL,
  `remark2` varchar(90) DEFAULT NULL,
  `grand_total` int(11) DEFAULT 0,
  `type` varchar(5) DEFAULT NULL,
  `valid` int(11) DEFAULT 0,
  `user` varchar(45) DEFAULT '0',
  PRIMARY KEY (`invoice_id`),
  KEY `other_ref_index` (`other_ref`),
  KEY `grand_total_index` (`grand_total`),
  KEY `valid_index` (`valid`)
) ENGINE=InnoDB AUTO_INCREMENT=5537 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `purchase_invoice_detail` (
  `invoice_detail_id` int(11) NOT NULL AUTO_INCREMENT,
  `other_ref` int(11) DEFAULT NULL,
  `invoice_num` varchar(12) DEFAULT NULL,
  `product_id` varchar(25) DEFAULT NULL,
  `particular` varchar(255) DEFAULT NULL,
  `acc_no` int(11) NOT NULL,
  `qty` decimal(12,4) DEFAULT NULL,
  `running` decimal(12,4) DEFAULT NULL,
  `basic_unit` decimal(12,4) DEFAULT NULL,
  `price` int(11) NOT NULL,
  `dr` int(11) NOT NULL DEFAULT 0,
  `cr` int(11) NOT NULL DEFAULT 0,
  `in_out` int(11) NOT NULL,
  `remark` varchar(255) DEFAULT NULL,
  `order_serial` varchar(12) DEFAULT NULL,
  `run_serial` varchar(12) DEFAULT NULL,
  `invoice_date` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`invoice_detail_id`),
  KEY `Acc_No_index` (`acc_no`),
  KEY `Price_index` (`price`),
  KEY `Dr_index` (`dr`),
  KEY `Cr_index` (`cr`),
  KEY `InoutFactor_index` (`in_out`)
) ENGINE=InnoDB AUTO_INCREMENT=17808 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


CREATE TABLE `scm_job` (
  `scm_job_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `job_no` varchar(20) DEFAULT NULL,
  `job_type` enum('PURCHASE_TRANSPORT','FACTORY_TRANSPORT','PRODUCTION','RETURN_TRANSPORT','DELIVERY') DEFAULT NULL,
  `source_type` varchar(30) DEFAULT NULL,
  `source_id` bigint(20) DEFAULT NULL,
  `from_location_id` int(11) DEFAULT NULL,
  `to_location_id` int(11) DEFAULT NULL,
  `planned_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `status` enum('OPEN','PARTIAL','COMPLETED','CANCELLED') DEFAULT NULL,
  `completion_percent` decimal(5,2) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `remark` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`scm_job_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `scm_job_detail` (
  `scm_job_detail_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `scm_job_id` bigint(20) DEFAULT NULL,
  `product_id` varchar(45) DEFAULT NULL,
  `qty_required` decimal(18,4) DEFAULT NULL,
  `qty_completed` decimal(18,4) DEFAULT 0.0000,
  PRIMARY KEY (`scm_job_detail_id`),
  KEY `scm_job_id` (`scm_job_id`),
  CONSTRAINT `scm_job_detail_ibfk_1` FOREIGN KEY (`scm_job_id`) REFERENCES `scm_job` (`scm_job_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `transport_plan` (
  `transport_plan_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `plan_no` varchar(20) DEFAULT NULL,
  `truck_id` int(11) DEFAULT NULL,
  `driver_id` int(11) DEFAULT NULL,
  `plan_date` date DEFAULT NULL,
  `start_location` int(11) DEFAULT NULL,
  `end_location` int(11) DEFAULT NULL,
  `departure_time` datetime DEFAULT NULL,
  `estimated_return_time` datetime DEFAULT NULL,
  `status` enum('PLANNED','LOADING','ON_ROUTE','COMPLETED','CANCELLED') DEFAULT NULL,
  `remark` varchar(255) DEFAULT NULL,
  `created_by` varchar(45) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  PRIMARY KEY (`transport_plan_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `transport_plan_job` (
  `transport_plan_job_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `transport_plan_id` bigint(20) DEFAULT NULL,
  `scm_job_id` bigint(20) DEFAULT NULL,
  `sequence_no` int(11) DEFAULT NULL,
  `qty_assigned` decimal(18,4) DEFAULT NULL,
  `status` enum('PLANNED','LOADED','DELIVERED') DEFAULT NULL,
  PRIMARY KEY (`transport_plan_job_id`),
  KEY `transport_plan_id` (`transport_plan_id`),
  KEY `scm_job_id` (`scm_job_id`),
  CONSTRAINT `transport_plan_job_ibfk_1` FOREIGN KEY (`transport_plan_id`) REFERENCES `transport_plan` (`transport_plan_id`),
  CONSTRAINT `transport_plan_job_ibfk_2` FOREIGN KEY (`scm_job_id`) REFERENCES `scm_job` (`scm_job_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `vendor1` (
  `vendor1_id` int(11) NOT NULL AUTO_INCREMENT,
  `partner_id` varchar(45) NOT NULL,
  `name1` varchar(45) NOT NULL,
  `name2` varchar(45) NOT NULL,
  `delivery_type` int(11) DEFAULT 9,
  PRIMARY KEY (`vendor1_id`,`partner_id`),
  UNIQUE KEY `NameID_UNIQUE` (`partner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=661 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


CREATE TABLE `xl_copy` (
  `xl_copy_f_id` int(11) NOT NULL AUTO_INCREMENT,
  `excel_file_id` int(11) NOT NULL,
  `entry_date` datetime DEFAULT NULL,
  `part` varchar(45) DEFAULT NULL,
  `qty` int(11) DEFAULT 0,
  `whole` int(11) DEFAULT 0,
  `loose` int(11) DEFAULT 0,
  `stack` int(11) DEFAULT 0,
  `remark` varchar(45) DEFAULT NULL,
  PRIMARY KEY (`xl_copy_f_id`),
  KEY `fk_excel_file_check_id_idx` (`excel_file_id`)
) ENGINE=InnoDB AUTO_INCREMENT=49186 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `xl_copy_snapshot` (
  `snapshot_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `snapshot_date` date NOT NULL,
  `accounting_period_id` int(11) DEFAULT NULL,
  `excel_file_id` int(11) DEFAULT NULL,
  `part` varchar(45) DEFAULT NULL,
  `qty_total` int(11) NOT NULL DEFAULT 0,
  `qty2_total` int(11) NOT NULL DEFAULT 0,
  `transaction_count` int(11) DEFAULT NULL,
  `last_xl_copy_id` int(11) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`snapshot_id`),
  KEY `idx_xl_copy_snapshot_date_file` (`snapshot_date`,`excel_file_id`),
  KEY `idx_xl_copy_snapshot_period` (`accounting_period_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


