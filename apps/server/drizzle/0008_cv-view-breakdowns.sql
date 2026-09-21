CREATE TABLE `cv_view_breakdown` (
	`user_id` text NOT NULL,
	`bucket` text NOT NULL,
	`dimension` text NOT NULL,
	`value` text NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`user_id`, `bucket`, `dimension`, `value`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cv_view_breakdown_bucket_idx` ON `cv_view_breakdown` (`bucket`);