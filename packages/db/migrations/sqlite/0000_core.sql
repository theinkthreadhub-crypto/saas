CREATE TABLE `activity_log` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`user_id` text NOT NULL,
	`device_id` text NOT NULL,
	`kind` text NOT NULL,
	`screen` text NOT NULL,
	`action` text,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`user_id`) REFERENCES `users`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`device_id`) REFERENCES `devices`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "activity_log_id_v7" CHECK("activity_log"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `activity_log_scope_id_key` ON `activity_log` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text,
	`user_id` text,
	`entity_id` text NOT NULL,
	`entity_type` text NOT NULL,
	`action` text NOT NULL,
	`details` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`user_id`) REFERENCES `users`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "audit_log_id_v7" CHECK("audit_log"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `audit_log_scope_id_key` ON `audit_log` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `bill_series` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`device_id` text NOT NULL,
	`fin_year` text NOT NULL,
	`series` text NOT NULL,
	`next_bill_no` integer NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`device_id`) REFERENCES `devices`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "bill_series_id_v7" CHECK("bill_series"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bill_series_scope_id_key` ON `bill_series` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `bill_series_numbering_key` ON `bill_series` (`company_id`,`fin_year`,`series`);--> statement-breakpoint
CREATE TABLE `companies` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`gstin` text,
	`attributes` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "companies_id_v7" CHECK("companies"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'),
	CONSTRAINT "companies_self_scope" CHECK("companies"."company_id" = "companies"."id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `companies_tenant_id_id_key` ON `companies` (`tenant_id`,`id`);--> statement-breakpoint
CREATE TABLE `devices` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`name` text NOT NULL,
	`last_synced_at` text,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "devices_id_v7" CHECK("devices"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `devices_scope_id_key` ON `devices` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `devices_outlet_id_key` ON `devices` (`tenant_id`,`company_id`,`outlet_id`,`id`);--> statement-breakpoint
CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`sku` text,
	`hsn` text,
	`unit_id` text NOT NULL,
	`attributes` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`unit_id`) REFERENCES `units`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "items_id_v7" CHECK("items"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_scope_id_key` ON `items` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `ledger_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`voucher_id` text NOT NULL,
	`ledger_id` text NOT NULL,
	`debit` integer NOT NULL,
	`credit` integer NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`voucher_id`) REFERENCES `vouchers`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`ledger_id`) REFERENCES `ledgers`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "ledger_entries_id_v7" CHECK("ledger_entries"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'),
	CONSTRAINT "ledger_entries_debit_paise" CHECK(typeof("ledger_entries"."debit") = 'integer' and "ledger_entries"."debit" between -99999999999999 and 99999999999999),
	CONSTRAINT "ledger_entries_credit_paise" CHECK(typeof("ledger_entries"."credit") = 'integer' and "ledger_entries"."credit" between -99999999999999 and 99999999999999)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ledger_entries_scope_id_key` ON `ledger_entries` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `ledgers` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`account_type` text NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "ledgers_id_v7" CHECK("ledgers"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ledgers_scope_id_key` ON `ledgers` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`device_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`event_type` text NOT NULL,
	`payload` text DEFAULT '{}' NOT NULL,
	`synced_at` text,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`device_id`) REFERENCES `devices`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "outbox_id_v7" CHECK("outbox"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE INDEX `outbox_pending_idx` ON `outbox` (`tenant_id`,`company_id`,`synced_at`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_scope_id_key` ON `outbox` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_idempotency_key` ON `outbox` (`tenant_id`,`company_id`,`idempotency_key`);--> statement-breakpoint
CREATE TABLE `outlets` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`attributes` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "outlets_id_v7" CHECK("outlets"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outlets_scope_id_key` ON `outlets` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `parties` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`gstin` text,
	`attributes` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "parties_id_v7" CHECK("parties"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `parties_scope_id_key` ON `parties` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `roles` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`permissions` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "roles_id_v7" CHECK("roles"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `roles_scope_id_key` ON `roles` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `stock_moves` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`voucher_id` text NOT NULL,
	`item_id` text NOT NULL,
	`quantity_delta` text NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`voucher_id`) REFERENCES `vouchers`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`item_id`) REFERENCES `items`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "stock_moves_id_v7" CHECK("stock_moves"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stock_moves_scope_id_key` ON `stock_moves` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `tenants` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text,
	`name` text NOT NULL,
	CONSTRAINT "tenants_id_v7" CHECK("tenants"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'),
	CONSTRAINT "tenants_self_scope" CHECK("tenants"."tenant_id" = "tenants"."id" and "tenants"."company_id" is null)
);
--> statement-breakpoint
CREATE TABLE `units` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`symbol` text NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "units_id_v7" CHECK("units"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `units_scope_id_key` ON `units` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text,
	`login_id` text NOT NULL,
	`display_name` text NOT NULL,
	`role_id` text NOT NULL,
	`password_hash` text,
	`pin_hash` text,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`role_id`) REFERENCES `roles`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "users_id_v7" CHECK("users"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_scope_id_key` ON `users` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_login_key` ON `users` (`tenant_id`,`company_id`,`login_id`);--> statement-breakpoint
CREATE TABLE `voucher_items` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`voucher_id` text NOT NULL,
	`item_id` text NOT NULL,
	`quantity` text NOT NULL,
	`unit_price` integer NOT NULL,
	`discount` integer NOT NULL,
	`tax_amount` integer NOT NULL,
	`line_total` integer NOT NULL,
	`attributes` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`tenant_id`,`company_id`) REFERENCES `companies`(`tenant_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`) REFERENCES `outlets`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`outlet_id`,`voucher_id`) REFERENCES `vouchers`(`tenant_id`,`company_id`,`outlet_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tenant_id`,`company_id`,`item_id`) REFERENCES `items`(`tenant_id`,`company_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "voucher_items_id_v7" CHECK("voucher_items"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'),
	CONSTRAINT "voucher_items_unit_price_paise" CHECK(typeof("voucher_items"."unit_price") = 'integer' and "voucher_items"."unit_price" between -99999999999999 and 99999999999999),
	CONSTRAINT "voucher_items_discount_paise" CHECK(typeof("voucher_items"."discount") = 'integer' and "voucher_items"."discount" between -99999999999999 and 99999999999999),
	CONSTRAINT "voucher_items_tax_amount_paise" CHECK(typeof("voucher_items"."tax_amount") = 'integer' and "voucher_items"."tax_amount" between -99999999999999 and 99999999999999),
	CONSTRAINT "voucher_items_line_total_paise" CHECK(typeof("voucher_items"."line_total") = 'integer' and "voucher_items"."line_total" between -99999999999999 and 99999999999999)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_items_scope_id_key` ON `voucher_items` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE TABLE `vouchers` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`tenant_id` text NOT NULL,
	`company_id` text NOT NULL,
	`outlet_id` text NOT NULL,
	`type` text NOT NULL,
	`status` text NOT NULL,
	`device_id` text NOT NULL,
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
	CONSTRAINT "vouchers_id_v7" CHECK("vouchers"."id" glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'),
	CONSTRAINT "vouchers_total_paise" CHECK(typeof("vouchers"."total") = 'integer' and "vouchers"."total" between -99999999999999 and 99999999999999),
	CONSTRAINT "vouchers_cancel_reason" CHECK("vouchers"."status" <> 'cancelled' or nullif(trim("vouchers"."cancellation_reason"), '') is not null)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vouchers_scope_id_key` ON `vouchers` (`tenant_id`,`company_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vouchers_outlet_id_key` ON `vouchers` (`tenant_id`,`company_id`,`outlet_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vouchers_bill_number_key` ON `vouchers` (`company_id`,`fin_year`,`series`,`bill_no`);