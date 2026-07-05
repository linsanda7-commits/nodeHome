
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

CREATE TABLE `transport_plan_job_detail` (
  `transport_plan_job_detail_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `transport_plan_job_id` bigint(20) NOT NULL,
  `scm_job_detail_id` bigint(20) NOT NULL,
  `qty_assigned` decimal(18,4) NOT NULL DEFAULT 0.0000,
  PRIMARY KEY (`transport_plan_job_detail_id`),
  UNIQUE KEY `uniq_transport_plan_job_detail` (`transport_plan_job_id`,`scm_job_detail_id`),
  KEY `idx_tpjd_scm_job_detail_id` (`scm_job_detail_id`),
  CONSTRAINT `transport_plan_job_detail_ibfk_1` FOREIGN KEY (`transport_plan_job_id`) REFERENCES `transport_plan_job` (`transport_plan_job_id`) ON DELETE CASCADE,
  CONSTRAINT `transport_plan_job_detail_ibfk_2` FOREIGN KEY (`scm_job_detail_id`) REFERENCES `scm_job_detail` (`scm_job_detail_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE vehicle_master (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,

    plate_number VARCHAR(20) NOT NULL, -- license plate
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE `vehicle_operator` (
  `driver_id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `license_number` varchar(50) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`driver_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `coil_receipt_match` (
  `coil_receipt_match_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `transport_plan_job_id` bigint(20) NOT NULL,
  `receipt_source` varchar(20) NOT NULL,
  `receipt_detail_id` int(11) NOT NULL,
  `product_id` varchar(45) NOT NULL,
  `match_source` varchar(20) NOT NULL DEFAULT 'MANUAL',
  `match_note` varchar(255) DEFAULT NULL,
  `matched_by` varchar(45) DEFAULT NULL,
  `matched_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`coil_receipt_match_id`),
  UNIQUE KEY `uq_crm_job_receipt` (`transport_plan_job_id`,`receipt_source`,`receipt_detail_id`),
  UNIQUE KEY `uq_receipt_detail` (`receipt_source`,`receipt_detail_id`),
  KEY `idx_crm_product_id` (`product_id`),
  KEY `idx_crm_receipt_source` (`receipt_source`),
  KEY `idx_crm_receipt_detail_id` (`receipt_detail_id`),
  KEY `idx_crm_matched_at` (`matched_at`),
  CONSTRAINT `fk_crm_transport_plan_job` FOREIGN KEY (`transport_plan_job_id`) REFERENCES `transport_plan_job` (`transport_plan_job_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

