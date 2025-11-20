CREATE TABLE `generated_documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_profile_id` int NOT NULL,
	`document_type` enum('operating_agreement','bylaws','boir_filing','terms_of_service','privacy_policy','funding_package') NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`pdf_url` varchar(500),
	`file_key` varchar(500),
	`version` int NOT NULL DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `generated_documents_id` PRIMARY KEY(`id`)
);
