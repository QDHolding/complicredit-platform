CREATE TABLE `funding_opportunities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`type` enum('grant','loan','credit_line','investment') NOT NULL,
	`provider` varchar(255),
	`amount` varchar(100),
	`min_amount` int,
	`max_amount` int,
	`eligible_states` text,
	`eligible_industries` text,
	`min_credit_score` int,
	`max_annual_revenue` int,
	`min_annual_revenue` int,
	`requires_compliance` int DEFAULT 1,
	`application_url` varchar(500),
	`deadline` varchar(255),
	`requirements` text,
	`benefits` text,
	`is_active` int DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `funding_opportunities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recommendations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_profile_id` int NOT NULL,
	`item_type` enum('vendor','funding') NOT NULL,
	`item_id` int NOT NULL,
	`confidence_score` int NOT NULL,
	`reasoning` text,
	`status` enum('recommended','applied','approved','rejected') DEFAULT 'recommended',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `recommendations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`category` varchar(100),
	`website_url` varchar(500),
	`logo_url` varchar(500),
	`min_credit_score` int,
	`requires_ein` int DEFAULT 1,
	`requires_business_license` int DEFAULT 0,
	`min_months_in_business` int DEFAULT 0,
	`min_annual_revenue` int DEFAULT 0,
	`credit_limit` varchar(100),
	`benefits` text,
	`application_url` varchar(500),
	`is_active` int DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vendors_id` PRIMARY KEY(`id`)
);
