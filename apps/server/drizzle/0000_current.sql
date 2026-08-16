CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_provider_id_account_id_idx` ON `account` (`provider_id`,`account_id`);--> statement-breakpoint
CREATE INDEX `account_user_id_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `company` (
	`id` text PRIMARY KEY NOT NULL,
	`home_country_code` text NOT NULL,
	`website_url` text NOT NULL,
	`normalized_domain` text NOT NULL,
	`search_priority` integer DEFAULT 0 NOT NULL,
	`status` text NOT NULL,
	`source_type` text NOT NULL,
	`source_reference` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "company_home_country_code_check" CHECK(length("company"."home_country_code") = 2),
	CONSTRAINT "company_website_url_check" CHECK(length("company"."website_url") > 0),
	CONSTRAINT "company_normalized_domain_check" CHECK(length("company"."normalized_domain") > 0),
	CONSTRAINT "company_search_priority_check" CHECK("company"."search_priority" BETWEEN 0 AND 1000),
	CONSTRAINT "company_status_check" CHECK("company"."status" IN ('active', 'merged', 'hidden')),
	CONSTRAINT "company_source_type_check" CHECK("company"."source_type" IN ('official-site', 'open-dart'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `company_normalized_domain_idx` ON `company` (`normalized_domain`);--> statement-breakpoint
CREATE TABLE `company_logo` (
	`company_id` text PRIMARY KEY NOT NULL,
	`asset_url` text NOT NULL,
	`mime_type` text NOT NULL,
	`checksum` text NOT NULL,
	`source_url` text NOT NULL,
	`source_repository` text NOT NULL,
	`source_version` text NOT NULL,
	`license_type` text NOT NULL,
	`license_url` text NOT NULL,
	`guidelines_url` text NOT NULL,
	`reviewed_at` integer NOT NULL,
	`next_review_at` integer NOT NULL,
	FOREIGN KEY (`company_id`) REFERENCES `company`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "company_logo_mime_type_check" CHECK("company_logo"."mime_type" = 'image/svg+xml'),
	CONSTRAINT "company_logo_required_metadata_check" CHECK(length("company_logo"."asset_url") > 0 AND length("company_logo"."checksum") > 0 AND length("company_logo"."source_url") > 0 AND length("company_logo"."source_repository") > 0 AND length("company_logo"."source_version") > 0 AND length("company_logo"."license_type") > 0 AND length("company_logo"."license_url") > 0 AND length("company_logo"."guidelines_url") > 0),
	CONSTRAINT "company_logo_review_window_check" CHECK("company_logo"."next_review_at" > "company_logo"."reviewed_at")
);
--> statement-breakpoint
CREATE TABLE `company_name` (
	`company_id` text NOT NULL,
	`locale` text NOT NULL,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL,
	`kind` text NOT NULL,
	`is_primary` integer NOT NULL,
	PRIMARY KEY(`company_id`, `locale`, `normalized_name`),
	FOREIGN KEY (`company_id`) REFERENCES `company`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "company_name_locale_check" CHECK("company_name"."locale" IN ('en', 'ko', 'ja', 'zh-Hans', 'zh-Hant')),
	CONSTRAINT "company_name_kind_check" CHECK("company_name"."kind" IN ('primary', 'alias', 'former', 'legal')),
	CONSTRAINT "company_name_value_check" CHECK(length("company_name"."name") > 0 AND length("company_name"."normalized_name") > 0),
	CONSTRAINT "company_name_primary_check" CHECK("company_name"."is_primary" IN (0, 1))
);
--> statement-breakpoint
CREATE INDEX `company_name_normalized_name_idx` ON `company_name` (`normalized_name`);--> statement-breakpoint
CREATE INDEX `company_name_company_id_locale_idx` ON `company_name` (`company_id`,`locale`);--> statement-breakpoint
CREATE UNIQUE INDEX `company_name_primary_locale_idx` ON `company_name` (`company_id`,`locale`) WHERE "company_name"."is_primary" = 1;--> statement-breakpoint
CREATE TABLE `cv_document` (
	`user_id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cv_document_encrypted_payload_check" CHECK(json_valid("cv_document"."payload")
        AND json_type("cv_document"."payload", '$.version') = 'integer'
        AND json_extract("cv_document"."payload", '$.version') = 1
        AND json_type("cv_document"."payload", '$.keyId') = 'text'
        AND length(json_extract("cv_document"."payload", '$.keyId')) BETWEEN 1 AND 32
        AND json_extract("cv_document"."payload", '$.keyId') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type("cv_document"."payload", '$.nonce') = 'text'
        AND length(json_extract("cv_document"."payload", '$.nonce')) = 16
        AND json_extract("cv_document"."payload", '$.nonce') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type("cv_document"."payload", '$.ciphertext') = 'text'
        AND length(json_extract("cv_document"."payload", '$.ciphertext')) >= 22
        AND json_extract("cv_document"."payload", '$.ciphertext') NOT GLOB '*[^A-Za-z0-9_-]*'),
	CONSTRAINT "cv_document_version_check" CHECK("cv_document"."version" = 1)
);
--> statement-breakpoint
CREATE TABLE `legal_acceptance` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`terms_version` text NOT NULL,
	`privacy_version` text NOT NULL,
	`accepted_at` integer NOT NULL,
	`locale` text NOT NULL,
	`age_14_confirmed` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "legal_acceptance_age_14_confirmed_check" CHECK("legal_acceptance"."age_14_confirmed" = 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `legal_acceptance_user_terms_version_idx` ON `legal_acceptance` (`user_id`,`terms_version`);--> statement-breakpoint
CREATE TABLE `public_cv` (
	`user_id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	`discoverable` integer DEFAULT false NOT NULL,
	`display_name` text,
	`headline` text,
	`location` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `public_cv_discoverable_user_id_idx` ON `public_cv` (`discoverable`,`user_id`);--> statement-breakpoint
CREATE TABLE `school` (
	`id` text PRIMARY KEY NOT NULL,
	`home_country_code` text NOT NULL,
	`website_url` text NOT NULL,
	`normalized_domain` text NOT NULL,
	`school_type` text NOT NULL,
	`search_priority` integer DEFAULT 0 NOT NULL,
	`status` text NOT NULL,
	`source_type` text NOT NULL,
	`source_reference` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "school_home_country_code_check" CHECK(length("school"."home_country_code") = 2),
	CONSTRAINT "school_website_url_check" CHECK(length("school"."website_url") > 0),
	CONSTRAINT "school_normalized_domain_check" CHECK(length("school"."normalized_domain") > 0),
	CONSTRAINT "school_search_priority_check" CHECK("school"."search_priority" BETWEEN 0 AND 1000),
	CONSTRAINT "school_type_check" CHECK("school"."school_type" IN ('university', 'college', 'high-school', 'vocational', 'other')),
	CONSTRAINT "school_status_check" CHECK("school"."status" IN ('active', 'merged', 'hidden')),
	CONSTRAINT "school_source_type_check" CHECK("school"."source_type" IN ('official-site', 'academyinfo')),
	CONSTRAINT "school_source_reference_check" CHECK(length("school"."source_reference") > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `school_normalized_domain_idx` ON `school` (`normalized_domain`);--> statement-breakpoint
CREATE TABLE `school_name` (
	`school_id` text NOT NULL,
	`locale` text NOT NULL,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL,
	`kind` text NOT NULL,
	`is_primary` integer NOT NULL,
	PRIMARY KEY(`school_id`, `locale`, `normalized_name`),
	FOREIGN KEY (`school_id`) REFERENCES `school`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "school_name_locale_check" CHECK("school_name"."locale" IN ('en', 'ko', 'ja', 'zh-Hans', 'zh-Hant')),
	CONSTRAINT "school_name_kind_check" CHECK("school_name"."kind" IN ('primary', 'alias', 'former', 'legal')),
	CONSTRAINT "school_name_value_check" CHECK(length("school_name"."name") > 0 AND length("school_name"."normalized_name") > 0),
	CONSTRAINT "school_name_primary_check" CHECK("school_name"."is_primary" IN (0, 1))
);
--> statement-breakpoint
CREATE INDEX `school_name_normalized_name_idx` ON `school_name` (`normalized_name`);--> statement-breakpoint
CREATE INDEX `school_name_school_id_locale_idx` ON `school_name` (`school_id`,`locale`);--> statement-breakpoint
CREATE UNIQUE INDEX `school_name_primary_locale_idx` ON `school_name` (`school_id`,`locale`) WHERE "school_name"."is_primary" = 1;--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_user_id_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`username` text,
	`preferred_locale` text DEFAULT 'auto' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "user_preferred_locale_check" CHECK("user"."preferred_locale" IN ('auto', 'en', 'ko', 'ja', 'zh-Hans', 'zh-Hant'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `user_username_unique` ON `user` (`username`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer,
	`updated_at` integer
);
--> statement-breakpoint
CREATE INDEX `verification_expires_at_idx` ON `verification` (`expires_at`);--> statement-breakpoint
CREATE INDEX `verification_identifier_created_at_idx` ON `verification` (`identifier`,`created_at`);