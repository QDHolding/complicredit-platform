CREATE TABLE `credit_readiness` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_profile_id` int NOT NULL,
	`overall_score` int NOT NULL,
	`compliance_score` int,
	`credit_history_score` int,
	`business_age_score` int,
	`revenue_score` int,
	`factors` text,
	`recommendations` text,
	`tier` enum('starter','intermediate','advanced','expert') DEFAULT 'starter',
	`calculated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `credit_readiness_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `credit_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_profile_id` int NOT NULL,
	`report_type` enum('dun_bradstreet','experian','equifax','manual') NOT NULL,
	`credit_score` int,
	`payment_history` text,
	`credit_utilization` int,
	`public_records` text,
	`tradelines` int,
	`file_url` varchar(500),
	`file_key` varchar(500),
	`analysis_data` text,
	`uploaded_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `credit_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vendor_approvals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_profile_id` int NOT NULL,
	`vendor_id` int NOT NULL,
	`status` enum('pending','approved','rejected','in_progress') DEFAULT 'pending',
	`applied_at` timestamp NOT NULL DEFAULT (now()),
	`approved_at` timestamp,
	`credit_limit` int,
	`notes` text,
	`tier` enum('starter','intermediate','advanced','expert') DEFAULT 'starter',
	CONSTRAINT `vendor_approvals_id` PRIMARY KEY(`id`)
);
