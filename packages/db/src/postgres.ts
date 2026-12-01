import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const identity = () => ({
  id: uuid("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

const companyScope = () => ({
  tenantId: uuid("tenant_id").notNull(),
  companyId: uuid("company_id").notNull(),
});

export const tenants = pgTable(
  "tenants",
  {
    ...identity(),
    tenantId: uuid("tenant_id").notNull(),
    companyId: uuid("company_id"),
    name: text("name").notNull(),
  },
  (row) => [
    check(
      "tenants_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    check("tenants_self_scope", sql`${row.tenantId} = ${row.id} and ${row.companyId} is null`),
  ],
);

export const companies = pgTable(
  "companies",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    gstin: text("gstin"),
    attributes: jsonb("attributes").$type<Record<string, unknown>>().notNull().default({}),
  },
  (row) => [
    check(
      "companies_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    check("companies_self_scope", sql`${row.companyId} = ${row.id}`),
    unique("companies_tenant_id_id_key").on(row.tenantId, row.id),
    foreignKey({ columns: [row.tenantId], foreignColumns: [tenants.id] }),
  ],
);

export const outlets = pgTable(
  "outlets",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    attributes: jsonb("attributes").$type<Record<string, unknown>>().notNull().default({}),
  },
  (row) => [
    check(
      "outlets_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("outlets_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const roles = pgTable(
  "roles",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    permissions: jsonb("permissions").$type<Record<string, unknown>>().notNull().default({}),
  },
  (row) => [
    check(
      "roles_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("roles_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const users = pgTable(
  "users",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id"),
    loginId: text("login_id").notNull(),
    displayName: text("display_name").notNull(),
    roleId: uuid("role_id").notNull(),
    passwordHash: text("password_hash"),
    pinHash: text("pin_hash"),
  },
  (row) => [
    check(
      "users_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("users_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "users_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "users_role_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.roleId],
      foreignColumns: [roles.tenantId, roles.companyId, roles.id],
    }),
    unique("users_login_key").on(row.tenantId, row.companyId, row.loginId),
  ],
);

export const devices = pgTable(
  "devices",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    name: text("name").notNull(),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true, mode: "string" }),
  },
  (row) => [
    check(
      "devices_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("devices_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    unique("devices_outlet_id_key").on(row.tenantId, row.companyId, row.outletId, row.id),
    foreignKey({
      name: "devices_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
  ],
);

export const units = pgTable(
  "units",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    symbol: text("symbol").notNull(),
  },
  (row) => [
    check(
      "units_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("units_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const items = pgTable(
  "items",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    sku: text("sku"),
    hsn: text("hsn"),
    unitId: uuid("unit_id").notNull(),
    attributes: jsonb("attributes").$type<Record<string, unknown>>().notNull().default({}),
  },
  (row) => [
    check(
      "items_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("items_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "items_unit_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.unitId],
      foreignColumns: [units.tenantId, units.companyId, units.id],
    }),
  ],
);

export const parties = pgTable(
  "parties",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    gstin: text("gstin"),
    attributes: jsonb("attributes").$type<Record<string, unknown>>().notNull().default({}),
  },
  (row) => [
    check(
      "parties_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("parties_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const ledgers = pgTable(
  "ledgers",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    accountType: text("account_type").notNull(),
  },
  (row) => [
    check(
      "ledgers_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("ledgers_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const billSeries = pgTable(
  "bill_series",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    deviceId: uuid("device_id").notNull(),
    finYear: text("fin_year").notNull(),
    series: text("series").notNull(),
    nextBillNo: integer("next_bill_no").notNull(),
  },
  (row) => [
    check(
      "bill_series_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("bill_series_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "bill_series_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "bill_series_device_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.deviceId],
      foreignColumns: [devices.tenantId, devices.companyId, devices.outletId, devices.id],
    }),
    unique("bill_series_numbering_key").on(row.companyId, row.finYear, row.series),
  ],
);

export const vouchers = pgTable(
  "vouchers",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    type: text("type").notNull(),
    status: text("status").notNull(),
    deviceId: uuid("device_id").notNull(),
    originalVoucherId: uuid("original_voucher_id"),
    partyId: uuid("party_id"),
    finYear: text("fin_year").notNull(),
    series: text("series").notNull(),
    billNo: integer("bill_no").notNull(),
    total: numeric("total", { precision: 14, scale: 2 }).notNull(),
    postedAt: timestamp("posted_at", { withTimezone: true, mode: "string" }).notNull(),
    cancellationReason: text("cancellation_reason"),
  },
  (row) => [
    check(
      "vouchers_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("vouchers_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    unique("vouchers_outlet_id_key").on(row.tenantId, row.companyId, row.outletId, row.id),
    foreignKey({
      name: "vouchers_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "vouchers_device_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.deviceId],
      foreignColumns: [devices.tenantId, devices.companyId, devices.outletId, devices.id],
    }),
    foreignKey({
      name: "vouchers_party_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.partyId],
      foreignColumns: [parties.tenantId, parties.companyId, parties.id],
    }),
    check(
      "vouchers_cancel_reason",
      sql`${row.status} <> 'cancelled' or nullif(trim(${row.cancellationReason}), '') is not null`,
    ),
    index("vouchers_original_idx").on(row.tenantId, row.companyId, row.outletId, row.originalVoucherId),
    foreignKey({
      name: "vouchers_original_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.originalVoucherId],
      foreignColumns: [row.tenantId, row.companyId, row.outletId, row.id],
    }),
    unique("vouchers_bill_number_key").on(row.companyId, row.finYear, row.series, row.billNo),
  ],
);

export const voucherItems = pgTable(
  "voucher_items",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    voucherId: uuid("voucher_id").notNull(),
    itemId: uuid("item_id").notNull(),
    quantity: numeric("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
    discount: numeric("discount", { precision: 14, scale: 2 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
    attributes: jsonb("attributes").$type<Record<string, unknown>>().notNull().default({}),
  },
  (row) => [
    check(
      "voucher_items_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("voucher_items_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "voucher_items_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "voucher_items_voucher_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.voucherId],
      foreignColumns: [vouchers.tenantId, vouchers.companyId, vouchers.outletId, vouchers.id],
    }),
    foreignKey({
      name: "voucher_items_item_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.itemId],
      foreignColumns: [items.tenantId, items.companyId, items.id],
    }),
  ],
);

export const stockMoves = pgTable(
  "stock_moves",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    voucherId: uuid("voucher_id").notNull(),
    itemId: uuid("item_id").notNull(),
    quantityDelta: numeric("quantity_delta").notNull(),
  },
  (row) => [
    check(
      "stock_moves_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("stock_moves_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "stock_moves_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "stock_moves_voucher_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.voucherId],
      foreignColumns: [vouchers.tenantId, vouchers.companyId, vouchers.outletId, vouchers.id],
    }),
    foreignKey({
      name: "stock_moves_item_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.itemId],
      foreignColumns: [items.tenantId, items.companyId, items.id],
    }),
  ],
);

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    voucherId: uuid("voucher_id").notNull(),
    ledgerId: uuid("ledger_id").notNull(),
    debit: numeric("debit", { precision: 14, scale: 2 }).notNull(),
    credit: numeric("credit", { precision: 14, scale: 2 }).notNull(),
  },
  (row) => [
    check(
      "ledger_entries_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("ledger_entries_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "ledger_entries_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "ledger_entries_voucher_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.voucherId],
      foreignColumns: [vouchers.tenantId, vouchers.companyId, vouchers.outletId, vouchers.id],
    }),
    foreignKey({
      name: "ledger_entries_ledger_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.ledgerId],
      foreignColumns: [ledgers.tenantId, ledgers.companyId, ledgers.id],
    }),
  ],
);

export const outbox = pgTable(
  "outbox",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    deviceId: uuid("device_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    syncedAt: timestamp("synced_at", { withTimezone: true, mode: "string" }),
  },
  (row) => [
    check(
      "outbox_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("outbox_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "outbox_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "outbox_device_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.deviceId],
      foreignColumns: [devices.tenantId, devices.companyId, devices.outletId, devices.id],
    }),
    unique("outbox_idempotency_key").on(row.tenantId, row.companyId, row.idempotencyKey),
    index("outbox_pending_idx").on(row.tenantId, row.companyId, row.syncedAt, row.createdAt),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id"),
    userId: uuid("user_id"),
    entityId: uuid("entity_id").notNull(),
    entityType: text("entity_type").notNull(),
    action: text("action").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  },
  (row) => [
    check(
      "audit_log_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("audit_log_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "audit_log_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "audit_log_user_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.userId],
      foreignColumns: [users.tenantId, users.companyId, users.id],
    }),
  ],
);

export const activityLog = pgTable(
  "activity_log",
  {
    ...identity(),
    ...companyScope(),
    outletId: uuid("outlet_id").notNull(),
    userId: uuid("user_id").notNull(),
    deviceId: uuid("device_id").notNull(),
    kind: text("kind").notNull(),
    screen: text("screen").notNull(),
    action: text("action"),
  },
  (row) => [
    check(
      "activity_log_id_v7",
      sql`${row.id}::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`,
    ),
    unique("activity_log_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    foreignKey({
      name: "activity_log_outlet_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId],
      foreignColumns: [outlets.tenantId, outlets.companyId, outlets.id],
    }),
    foreignKey({
      name: "activity_log_user_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.userId],
      foreignColumns: [users.tenantId, users.companyId, users.id],
    }),
    foreignKey({
      name: "activity_log_device_id_scope_fk",
      columns: [row.tenantId, row.companyId, row.outletId, row.deviceId],
      foreignColumns: [devices.tenantId, devices.companyId, devices.outletId, devices.id],
    }),
  ],
);
