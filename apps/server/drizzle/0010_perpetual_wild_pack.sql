CREATE TABLE `cv_image` (
	`user_id` text NOT NULL,
	`image_id` text NOT NULL,
	`object_key` text NOT NULL,
	`state` text NOT NULL,
	`operation_id` text NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`user_id`, `image_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cv_image_state_check" CHECK("cv_image"."state" IN ('uploading', 'ready', 'checking', 'deleting'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cv_image_object_key_idx` ON `cv_image` (`object_key`);--> statement-breakpoint
CREATE INDEX `cv_image_state_updated_at_idx` ON `cv_image` (`state`,`updated_at`);