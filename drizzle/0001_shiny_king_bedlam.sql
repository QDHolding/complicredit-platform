CREATE TABLE `business_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`business_name` varchar(255) NOT NULL,
	`ein` varchar(20),
	`entity_type` varchar(100),
	`naics_code` varchar(10),
	`industry` varchar(255),
	`address` text,
	`city` varchar(100),
	`state` varchar(2),
	`zip_code` varchar(10),
	`website_url` varchar(500),
	`phone_number` varchar(20),
	`employee_count` int,
	`annual_revenue` int,
	`founded_year` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `business_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `compliance_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`scan_id` int NOT NULL,
	`category` varchar(100) NOT NULL,
	`requirement` text NOT NULL,
	`status` enum('compliant','non_compliant','partial','unknown') NOT NULL,
	`priority` enum('critical','high','medium','low') NOT NULL,
	`description` text,
	`action_steps` text,
	`due_date` timestamp,
	`completed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `compliance_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `compliance_scans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_profile_id` int NOT NULL,
	`overall_score` int NOT NULL,
	`federal_score` int,
	`state_score` int,
	`local_score` int,
	`analysis_data` text,
	`recommendations` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `compliance_scans_id` PRIMARY KEY(`id`)
);
