ALTER TABLE `public_cv` ADD `discoverable` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `public_cv` ADD `display_name` text;--> statement-breakpoint
ALTER TABLE `public_cv` ADD `headline` text;--> statement-breakpoint
ALTER TABLE `public_cv` ADD `location` text;--> statement-breakpoint
ALTER TABLE `public_cv` ADD `updated_at` integer DEFAULT (unixepoch()) NOT NULL;--> statement-breakpoint
CREATE INDEX `public_cv_discoverable_user_id_idx` ON `public_cv` (`discoverable`,`user_id`);