ALTER TABLE `public_cv` ADD `public_url_enabled` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `public_cv` ADD `share_token` text;--> statement-breakpoint
CREATE UNIQUE INDEX `public_cv_share_token_idx` ON `public_cv` (`share_token`);