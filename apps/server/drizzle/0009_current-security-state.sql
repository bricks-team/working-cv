PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_account_recovery_key` (
	`user_id` text PRIMARY KEY NOT NULL,
	`algorithm` text NOT NULL,
	`ciphertext` text NOT NULL,
	`key_id` text DEFAULT 'v2' NOT NULL,
	`nonce` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "account_recovery_key_algorithm_check" CHECK("__new_account_recovery_key"."algorithm" = 'AES-256-GCM'),
	CONSTRAINT "account_recovery_key_ciphertext_check" CHECK(length("__new_account_recovery_key"."ciphertext") > 0),
	CONSTRAINT "account_recovery_key_key_id_check" CHECK("__new_account_recovery_key"."key_id" IN ('v2', 'v3')),
	CONSTRAINT "account_recovery_key_nonce_check" CHECK(length("__new_account_recovery_key"."nonce") = 16),
	CONSTRAINT "account_recovery_key_version_check" CHECK("__new_account_recovery_key"."version" = 2)
);
--> statement-breakpoint
DROP TABLE `account_recovery_key`;--> statement-breakpoint
ALTER TABLE `__new_account_recovery_key` RENAME TO `account_recovery_key`;--> statement-breakpoint
UPDATE account
SET access_token = NULL,
    refresh_token = NULL,
    id_token = NULL,
    access_token_expires_at = NULL,
    refresh_token_expires_at = NULL;--> statement-breakpoint
DELETE FROM session;--> statement-breakpoint
DELETE FROM verification;--> statement-breakpoint
PRAGMA foreign_keys=ON;
