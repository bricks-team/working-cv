CREATE TABLE `cv_document_revision` (
	`user_id` text NOT NULL,
	`revision` integer NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`source` text NOT NULL,
	PRIMARY KEY(`user_id`, `revision`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cv_document_revision_version_check" CHECK("cv_document_revision"."version" = 1)
);
--> statement-breakpoint
CREATE TABLE `cv_variant` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`locale` text NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	`pdf_options` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cv_variant_version_check" CHECK("cv_variant"."version" = 1)
);
--> statement-breakpoint
CREATE INDEX `cv_variant_user_id_idx` ON `cv_variant` (`user_id`);--> statement-breakpoint
ALTER TABLE `cv_document` ADD `revision` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `cv_document` ADD `updated_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `public_cv` ADD `document_revision` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `user` ADD `deletion_requested_at` integer;