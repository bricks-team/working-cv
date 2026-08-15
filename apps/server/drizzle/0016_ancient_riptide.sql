PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_cv_document` (
	`user_id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cv_document_encrypted_payload_check" CHECK(json_valid("__new_cv_document"."payload")
        AND json_type("__new_cv_document"."payload", '$.version') = 'integer'
        AND json_extract("__new_cv_document"."payload", '$.version') = 1
        AND json_type("__new_cv_document"."payload", '$.keyId') = 'text'
        AND length(json_extract("__new_cv_document"."payload", '$.keyId')) BETWEEN 1 AND 32
        AND json_extract("__new_cv_document"."payload", '$.keyId') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type("__new_cv_document"."payload", '$.nonce') = 'text'
        AND length(json_extract("__new_cv_document"."payload", '$.nonce')) = 16
        AND json_extract("__new_cv_document"."payload", '$.nonce') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type("__new_cv_document"."payload", '$.ciphertext') = 'text'
        AND length(json_extract("__new_cv_document"."payload", '$.ciphertext')) >= 22
        AND json_extract("__new_cv_document"."payload", '$.ciphertext') NOT GLOB '*[^A-Za-z0-9_-]*'),
	CONSTRAINT "cv_document_version_check" CHECK("__new_cv_document"."version" = 1)
);
--> statement-breakpoint
INSERT INTO `__new_cv_document`("user_id", "payload", "version") SELECT "user_id", "payload", "version" FROM `cv_document`;--> statement-breakpoint
DROP TABLE `cv_document`;--> statement-breakpoint
ALTER TABLE `__new_cv_document` RENAME TO `cv_document`;--> statement-breakpoint
PRAGMA foreign_keys=ON;