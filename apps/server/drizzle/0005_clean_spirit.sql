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
CREATE UNIQUE INDEX `legal_acceptance_user_terms_version_idx` ON `legal_acceptance` (`user_id`,`terms_version`);