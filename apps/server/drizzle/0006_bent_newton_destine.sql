CREATE TABLE `company` (
	`id` text PRIMARY KEY NOT NULL,
	`home_country_code` text NOT NULL,
	`website_url` text NOT NULL,
	`normalized_domain` text NOT NULL,
	`status` text NOT NULL,
	`source_type` text NOT NULL,
	`source_reference` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "company_home_country_code_check" CHECK(length("company"."home_country_code") = 2),
	CONSTRAINT "company_website_url_check" CHECK(length("company"."website_url") > 0),
	CONSTRAINT "company_normalized_domain_check" CHECK(length("company"."normalized_domain") > 0),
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
CREATE UNIQUE INDEX `company_name_primary_locale_idx` ON `company_name` (`company_id`,`locale`) WHERE "company_name"."is_primary" = 1;