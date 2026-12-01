import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, test } from "vitest";
import * as postgres from "./postgres.js";
import * as sqlite from "./sqlite.js";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

const id = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

async function verifySchema(
  execute: (sql: string) => Promise<void>,
  schema: typeof postgres | typeof sqlite,
) {
  expect(Object.keys(schema)).toHaveLength(18);
  await execute(`INSERT INTO tenants (id, tenant_id, name) VALUES ('${id(1)}', '${id(1)}', 'Shop')`);
  await execute(
    `INSERT INTO companies (id, tenant_id, company_id, name) VALUES ('${id(2)}', '${id(1)}', '${id(2)}', 'Company')`,
  );
  const scope = `'${id(1)}', '${id(2)}'`;
  await execute(
    `INSERT INTO outlets (id, tenant_id, company_id, name) VALUES ('${id(3)}', ${scope}, 'Outlet'), ('${id(4)}', ${scope}, 'Other outlet')`,
  );
  await execute(
    `INSERT INTO devices (id, tenant_id, company_id, outlet_id, name) VALUES ('${id(5)}', ${scope}, '${id(3)}', 'Counter')`,
  );
  const insertVoucher = (n: number, outlet: number, bill: number, status = "posted", total = "1200") =>
    execute(`INSERT INTO vouchers
      (id, tenant_id, company_id, outlet_id, device_id, type, status, fin_year, series, bill_no, total, posted_at)
      VALUES ('${id(n)}', ${scope}, '${id(outlet)}', '${id(5)}', 'sale', '${status}', '2026-27', 'A', ${bill}, ${total}, '2026-11-30T00:00:00Z')`);
  await insertVoucher(6, 3, 1);
  await expect(insertVoucher(7, 3, 1)).rejects.toThrow(/unique/i);
  await expect(insertVoucher(8, 4, 2)).rejects.toThrow(/foreign key/i);
  await expect(insertVoucher(9, 3, 2, "cancelled")).rejects.toThrow(/check constraint/i);
  await expect(
    execute(
      `INSERT INTO units (id, tenant_id, company_id, name, symbol)
       VALUES ('00000000-0000-4000-8000-000000000001', ${scope}, 'Piece', 'pc')`,
    ),
  ).rejects.toThrow(/check constraint/i);
  return insertVoucher;
}

test("SQLite migration CLI applies twice and enforces scope and integer paise", async () => {
  const dir = mkdtempSync(join(tmpdir(), "setupro-db-"));
  try {
    const path = join(dir, "local.sqlite");
    const script = fileURLToPath(new URL("../scripts/migrate.mjs", import.meta.url));
    for (const run of [1, 2]) {
      const output = execFileSync(process.execPath, [script, "sqlite"], {
        env: { ...process.env, SQLITE_PATH: path },
        encoding: "utf8",
      });
      expect(output, `migration run ${run}`).toContain("Applied sqlite migrations");
    }
    const db = new DatabaseSync(path);
    try {
      const insertVoucher = await verifySchema(async (query) => {
        db.exec(query);
        await Promise.resolve();
      }, sqlite);
      await expect(insertVoucher(10, 3, 2, "posted", "1.25")).rejects.toThrow(/check constraint/i);
      expect(db.prepare("SELECT total FROM vouchers").get()?.total).toBe(1200);
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("SQLite upgrades a populated voucher and preserves its ledger entries", async () => {
  const dir = mkdtempSync(join(tmpdir(), "setupro-db-upgrade-"));
  const path = join(dir, "local.sqlite");
  const script = fileURLToPath(new URL("../scripts/migrate.mjs", import.meta.url));
  const migrationsFolder = fileURLToPath(new URL("../migrations/sqlite/", import.meta.url));
  try {
    const db = new DatabaseSync(path);
    try {
      const [initial] = readMigrationFiles({ migrationsFolder });
      if (!initial) throw new Error("Initial migration missing.");
      for (const statement of initial.sql) db.exec(statement);
      db.exec("CREATE TABLE __drizzle_migrations (created_at INTEGER PRIMARY KEY, hash TEXT NOT NULL)");
      db.prepare("INSERT INTO __drizzle_migrations VALUES (?, ?)").run(initial.folderMillis, initial.hash);
      await verifySchema(async (statement) => {
        db.exec(statement);
        await Promise.resolve();
      }, sqlite);
      db.prepare(
        "INSERT INTO ledgers (id, tenant_id, company_id, name, account_type) VALUES (?, ?, ?, 'Sales', 'income')",
      ).run(id(11), id(1), id(2));
      db.prepare(
        `INSERT INTO ledger_entries (id, tenant_id, company_id, outlet_id, voucher_id, ledger_id, debit, credit)
        VALUES (?, ?, ?, ?, ?, ?, 0, 1200)`,
      ).run(id(12), id(1), id(2), id(3), id(6), id(11));
    } finally {
      db.close();
    }
    execFileSync(process.execPath, [script, "sqlite"], {
      env: { ...process.env, SQLITE_PATH: path },
      stdio: "pipe",
    });
    const migrated = new DatabaseSync(path);
    try {
      expect(
        migrated.prepare("SELECT original_voucher_id, total FROM vouchers WHERE id = ?").get(id(6)),
      ).toEqual({ original_voucher_id: null, total: 1200 });
      expect(migrated.prepare("SELECT credit FROM ledger_entries WHERE id = ?").get(id(12))?.credit).toBe(
        1200,
      );
      expect(migrated.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
    } finally {
      migrated.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("PostgreSQL migrations apply twice and preserve exact numeric money", async () => {
  const client = new PGlite();
  try {
    const db = drizzle(client);
    const migrationsFolder = fileURLToPath(new URL("../migrations/postgres/", import.meta.url));
    await migrate(db, { migrationsFolder });
    await migrate(db, { migrationsFolder });
    await verifySchema(async (query) => {
      await client.exec(query);
    }, postgres);
    const result = await client.query("SELECT total FROM vouchers");
    expect(result.rows).toEqual([{ total: "1200.00" }]);
  } finally {
    await client.close();
  }
}, 15_000);
