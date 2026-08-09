PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_account_recovery_key` (
	`user_id` text PRIMARY KEY NOT NULL,
	`algorithm` text NOT NULL,
	`ciphertext` text NOT NULL,
	`nonce` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_account_recovery_key`("user_id", "algorithm", "ciphertext", "nonce", "version") SELECT "user_id", "algorithm", "ciphertext", "nonce", "version" FROM `account_recovery_key`;--> statement-breakpoint
DROP TABLE `account_recovery_key`;--> statement-breakpoint
ALTER TABLE `__new_account_recovery_key` RENAME TO `account_recovery_key`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_encrypted_cv_document` (
	`user_id` text PRIMARY KEY NOT NULL,
	`algorithm` text NOT NULL,
	`ciphertext` text NOT NULL,
	`nonce` text NOT NULL,
	`schema_version` integer NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_encrypted_cv_document`("user_id", "algorithm", "ciphertext", "nonce", "schema_version", "version") SELECT "user_id", "algorithm", "ciphertext", "nonce", "schema_version", "version" FROM `encrypted_cv_document`;--> statement-breakpoint
DROP TABLE `encrypted_cv_document`;--> statement-breakpoint
ALTER TABLE `__new_encrypted_cv_document` RENAME TO `encrypted_cv_document`;--> statement-breakpoint
CREATE TABLE `__new_public_cv` (
	`user_id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_public_cv`("user_id", "payload", "version") SELECT "user_id", "payload", "version" FROM `public_cv`;--> statement-breakpoint
DROP TABLE `public_cv`;--> statement-breakpoint
ALTER TABLE `__new_public_cv` RENAME TO `public_cv`;