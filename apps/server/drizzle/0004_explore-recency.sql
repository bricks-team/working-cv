ALTER TABLE `public_cv` ADD `updated_at` integer;--> statement-breakpoint
UPDATE `public_cv` SET `updated_at` = unixepoch() WHERE `updated_at` IS NULL;--> statement-breakpoint
CREATE INDEX `public_cv_discoverable_updated_at_idx` ON `public_cv` (`discoverable`,`updated_at`);