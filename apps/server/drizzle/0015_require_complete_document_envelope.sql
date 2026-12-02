CREATE TABLE `__new_cv_document` (
	`user_id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`updated_at` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cv_document_encrypted_payload_check" CHECK(json_valid("payload")
        AND json_type("payload", '$.version') IS 'integer'
        AND json_extract("payload", '$.version') = 1
        AND json_type("payload", '$.keyId') IS 'text'
        AND length(json_extract("payload", '$.keyId')) BETWEEN 1 AND 32
        AND json_extract("payload", '$.keyId') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type("payload", '$.nonce') IS 'text'
        AND length(json_extract("payload", '$.nonce')) = 16
        AND json_extract("payload", '$.nonce') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type("payload", '$.ciphertext') IS 'text'
        AND length(json_extract("payload", '$.ciphertext')) >= 22
        AND length(json_extract("payload", '$.ciphertext')) % 4 != 1
        AND json_extract("payload", '$.ciphertext') NOT GLOB '*[^A-Za-z0-9_-]*'),
	CONSTRAINT "cv_document_version_check" CHECK("version" = 1)
);
--> statement-breakpoint
INSERT INTO `__new_cv_document`("user_id", "payload", "version", "revision", "updated_at") SELECT "user_id", "payload", "version", "revision", "updated_at" FROM `cv_document`;--> statement-breakpoint
DROP TABLE `cv_document`;--> statement-breakpoint
ALTER TABLE `__new_cv_document` RENAME TO `cv_document`;
