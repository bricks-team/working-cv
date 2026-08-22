CREATE TABLE `cv_view_hourly` (
	`user_id` text NOT NULL,
	`hour` text NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`uniques` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`user_id`, `hour`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cv_view_hourly_hour_idx` ON `cv_view_hourly` (`hour`);