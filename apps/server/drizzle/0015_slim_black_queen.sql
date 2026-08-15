CREATE TABLE `cv_document` (
	`user_id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cv_document_payload_check" CHECK(json_valid("cv_document"."payload")),
	CONSTRAINT "cv_document_version_check" CHECK("cv_document"."version" = 1)
);
--> statement-breakpoint
INSERT INTO `cv_document` (`user_id`, `payload`, `version`)
SELECT `user_id`, `payload`, 1 FROM `public_cv`;
--> statement-breakpoint
INSERT INTO `cv_document` (`user_id`, `payload`, `version`)
SELECT
	`encrypted_cv_document`.`user_id`,
	'{"certificationOrder":[],"certifications":[],"educationOrder":[],"educations":[],"positionOrder":[],"positions":[],"profile":null,"projectOrder":[],"projects":[]}',
	1
FROM `encrypted_cv_document`
WHERE NOT EXISTS (
	SELECT 1 FROM `cv_document` WHERE `cv_document`.`user_id` = `encrypted_cv_document`.`user_id`
);
--> statement-breakpoint
DROP TABLE `account_recovery_key`;--> statement-breakpoint
DROP TABLE `encrypted_cv_document`;
