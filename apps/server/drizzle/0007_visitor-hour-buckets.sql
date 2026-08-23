CREATE TABLE `cv_view_salt` (
	`day` text PRIMARY KEY NOT NULL,
	`salt` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cv_view_visitor_hour` (
	`user_id` text NOT NULL,
	`hour` text NOT NULL,
	`visitor_hash` text NOT NULL,
	PRIMARY KEY(`user_id`, `hour`, `visitor_hash`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cv_view_visitor_hour_hour_idx` ON `cv_view_visitor_hour` (`hour`);