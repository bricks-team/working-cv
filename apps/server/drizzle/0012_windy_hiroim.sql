CREATE TABLE `avatar_object` (
	`object_key` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`avatar_url` text NOT NULL,
	`state` text NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "avatar_object_state_check" CHECK("avatar_object"."state" IN ('uploading', 'ready', 'deleting'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `avatar_object_avatar_url_unique` ON `avatar_object` (`avatar_url`);--> statement-breakpoint
CREATE INDEX `avatar_object_user_id_idx` ON `avatar_object` (`user_id`);--> statement-breakpoint
CREATE INDEX `avatar_object_state_updated_at_idx` ON `avatar_object` (`state`,`updated_at`);