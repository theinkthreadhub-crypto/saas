CREATE TABLE `__new_vouchers` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`type` text NOT NULL,
	`status` text NOT NULL,
	`device_id` text NOT NULL,
	`original_voucher_id` text,
	`party_id` text,
	`fin_year` text NOT NULL,
	`series` text NOT NULL,
	`bill_no` integer NOT NULL,
	`total` integer NOT NULL,
	`posted_at` text NOT NULL,
	`cancellation_reason` text,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`device_id`) REFERENCES `devices`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`party_id`) REFERENCES `parties`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`original_voucher_id`) REFERENCES `vouchers`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "vouchers_id_v7" CHECK("__new_vouchers"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'),
	CONSTRAINT "vouchers_total_paise" CHECK(typeof("__new_vouchers"."total") = 'integer' and "__new_vouchers"."total" between -99999999999999 and 99999999999999),
	CONSTRAINT "vouchers_cancel_reason" CHECK("__new_vouchers"."status" <> 'cancelled' or nullif(trim("__new_vouchers"."cancellation_reason"), '') is not null)
);
--> statement-breakpoint
INSERT INTO `__new_vouchers`("id", "created_at", "updated_at", "tenant_id", "company_id", "outlet_id", "type", "status", "device_id", "original_voucher_id", "party_id", "fin_year", "series", "bill_no", "total", "posted_at", "cancellation_reason") SELECT "id", "created_at", "updated_at", "tenant_id", "company_id", "outlet_id", "type", "status", "device_id", NULL, "party_id", "fin_year", "series", "bill_no", "total", "posted_at", "cancellation_reason" FROM `vouchers`;--> statement-breakpoint
DROP TABLE `vouchers`;--> statement-breakpoint
ALTER TABLE `__new_vouchers` RENAME TO `vouchers`;--> statement-breakpoint
CREATE INDEX `vouchers_original_idx` ON `vouchers` (`tenant_id`,`company_id`,`outlet_id`,`original_voucher_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vouchers_scope_id_key` ON `vouchers` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vouchers_outlet_id_key` ON `vouchers` (`tenant_id`,`company_id`,`outlet_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vouchers_bill_number_key` ON `vouchers` (`company_id`,`fin_year`,`series`,`bill_no`);