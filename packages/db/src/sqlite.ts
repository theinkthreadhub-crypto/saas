import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";

const identity = () => ({
  id: text("id").primaryKey(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

const companyScope = () => ({
  tenantId: text("tenant_id").notNull(),
  companyId: text("company_id").notNull(),
});

export const tenants = sqliteTable(
  "tenants",
  {
    ...identity(),
    tenantId: text("tenant_id").notNull(),
    companyId: text("company_id"),
    name: text("name").notNull(),
  },
  (row) => [
    check(
      "tenants_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    check("tenants_self_scope", sql`${row.tenantId} = ${row.id} and ${row.companyId} is null`),
  ],
);

export const companies = sqliteTable(
  "companies",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    gstin: text("gstin"),
    attributes: text("attributes", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
  },
  (row) => [
    check(
      "companies_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    check("companies_self_scope", sql`${row.companyId} = ${row.id}`),
    unique("companies_tenant_id_id_key").on(row.tenantId, row.id),
    foreignKey({ columns: [row.tenantId], foreignColumns: [tenants.id] }),
  ],
);

export const outlets = sqliteTable(
  "outlets",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    attributes: text("attributes", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
  },
  (row) => [
    check(
      "outlets_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("outlets_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const roles = sqliteTable(
  "roles",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    permissions: text("permissions", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
  },
  (row) => [
    check(
      "roles_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("roles_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const users = sqliteTable(
  "users",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id"),
    loginId: text("login_id").notNull(),
    displayName: text("display_name").notNull(),
    roleId: text("role_id").notNull(),
    passwordHash: text("password_hash"),
    pinHash: text("pin_hash"),
  },
  (row) => [
    check(
      "users_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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

export const devices = sqliteTable(
  "devices",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    name: text("name").notNull(),
    lastSyncedAt: text("last_synced_at"),
  },
  (row) => [
    check(
      "devices_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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

export const units = sqliteTable(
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
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("units_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const items = sqliteTable(
  "items",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    sku: text("sku"),
    hsn: text("hsn"),
    unitId: text("unit_id").notNull(),
    attributes: text("attributes", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
  },
  (row) => [
    check(
      "items_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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

export const parties = sqliteTable(
  "parties",
  {
    ...identity(),
    ...companyScope(),
    name: text("name").notNull(),
    gstin: text("gstin"),
    attributes: text("attributes", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
  },
  (row) => [
    check(
      "parties_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("parties_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const ledgers = sqliteTable(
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
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("ledgers_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
  ],
);

export const billSeries = sqliteTable(
  "bill_series",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    deviceId: text("device_id").notNull(),
    finYear: text("fin_year").notNull(),
    series: text("series").notNull(),
    nextBillNo: integer("next_bill_no").notNull(),
  },
  (row) => [
    check(
      "bill_series_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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

export const vouchers = sqliteTable(
  "vouchers",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    type: text("type").notNull(),
    status: text("status").notNull(),
    deviceId: text("device_id").notNull(),
    originalVoucherId: text("original_voucher_id"),
    partyId: text("party_id"),
    finYear: text("fin_year").notNull(),
    series: text("series").notNull(),
    billNo: integer("bill_no").notNull(),
    total: integer("total").notNull(),
    postedAt: text("posted_at").notNull(),
    cancellationReason: text("cancellation_reason"),
  },
  (row) => [
    check(
      "vouchers_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("vouchers_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    unique("vouchers_outlet_id_key").on(row.tenantId, row.companyId, row.outletId, row.id),
    check(
      "vouchers_total_paise",
      sql`typeof(${row.total}) = 'integer' and ${row.total} between -99999999999999 and 99999999999999`,
    ),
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

export const voucherItems = sqliteTable(
  "voucher_items",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    voucherId: text("voucher_id").notNull(),
    itemId: text("item_id").notNull(),
    quantity: text("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    discount: integer("discount").notNull(),
    taxAmount: integer("tax_amount").notNull(),
    lineTotal: integer("line_total").notNull(),
    attributes: text("attributes", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
  },
  (row) => [
    check(
      "voucher_items_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("voucher_items_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    check(
      "voucher_items_unit_price_paise",
      sql`typeof(${row.unitPrice}) = 'integer' and ${row.unitPrice} between -99999999999999 and 99999999999999`,
    ),
    check(
      "voucher_items_discount_paise",
      sql`typeof(${row.discount}) = 'integer' and ${row.discount} between -99999999999999 and 99999999999999`,
    ),
    check(
      "voucher_items_tax_amount_paise",
      sql`typeof(${row.taxAmount}) = 'integer' and ${row.taxAmount} between -99999999999999 and 99999999999999`,
    ),
    check(
      "voucher_items_line_total_paise",
      sql`typeof(${row.lineTotal}) = 'integer' and ${row.lineTotal} between -99999999999999 and 99999999999999`,
    ),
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

export const stockMoves = sqliteTable(
  "stock_moves",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    voucherId: text("voucher_id").notNull(),
    itemId: text("item_id").notNull(),
    quantityDelta: text("quantity_delta").notNull(),
  },
  (row) => [
    check(
      "stock_moves_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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

export const ledgerEntries = sqliteTable(
  "ledger_entries",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    voucherId: text("voucher_id").notNull(),
    ledgerId: text("ledger_id").notNull(),
    debit: integer("debit").notNull(),
    credit: integer("credit").notNull(),
  },
  (row) => [
    check(
      "ledger_entries_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
    ),
    unique("ledger_entries_scope_id_key").on(row.tenantId, row.companyId, row.id),
    foreignKey({
      columns: [row.tenantId, row.companyId],
      foreignColumns: [companies.tenantId, companies.id],
    }),
    check(
      "ledger_entries_debit_paise",
      sql`typeof(${row.debit}) = 'integer' and ${row.debit} between -99999999999999 and 99999999999999`,
    ),
    check(
      "ledger_entries_credit_paise",
      sql`typeof(${row.credit}) = 'integer' and ${row.credit} between -99999999999999 and 99999999999999`,
    ),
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

export const outbox = sqliteTable(
  "outbox",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    deviceId: text("device_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    eventType: text("event_type").notNull(),
    payload: text("payload", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
    syncedAt: text("synced_at"),
  },
  (row) => [
    check(
      "outbox_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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

export const auditLog = sqliteTable(
  "audit_log",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id"),
    userId: text("user_id"),
    entityId: text("entity_id").notNull(),
    entityType: text("entity_type").notNull(),
    action: text("action").notNull(),
    details: text("details", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
  },
  (row) => [
    check(
      "audit_log_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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

export const activityLog = sqliteTable(
  "activity_log",
  {
    ...identity(),
    ...companyScope(),
    outletId: text("outlet_id").notNull(),
    userId: text("user_id").notNull(),
    deviceId: text("device_id").notNull(),
    kind: text("kind").notNull(),
    screen: text("screen").notNull(),
    action: text("action"),
  },
  (row) => [
    check(
      "activity_log_id_v7",
      sql`${row.id} glob '[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f]-7[0-9a-f][0-9a-f][0-9a-f]-[89ab][0-9a-f][0-9a-f][0-9a-f]-[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]'`,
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
