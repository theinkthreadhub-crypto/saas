import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createVoucherEngine, type Sale } from "@setupro/core";
import { expect, test } from "vitest";
import { createSQLiteVoucherStore } from "./sqlite-vouchers.js";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
const id = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;
const scope = { tenantId: id(1), companyId: id(2), outletId: id(3), deviceId: id(4) };
const posting = { ...scope, series: "A", businessDate: "2026-12-01" };
const ledgers = {
  sales: id(10),
  settlement: id(11),
  receivables: id(12),
  cgst: id(13),
  sgst: id(14),
  igst: id(15),
  roundOff: id(16),
};
const sale: Sale = {
  ...posting,
  id: id(20),
  partyId: id(8),
  interState: false,
  roundToRupee: true,
  paid: 3000,
  ledgers,
  lines: [{ itemId: id(6), quantity: 1.5, unitPrice: 6501, discount: 1000, gstRate: 18 }],
};

function withDatabase(operation: (db: InstanceType<typeof DatabaseSync>, path: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "setupro-voucher-"));
  try {
    const path = join(dir, "voucher.sqlite");
    const script = fileURLToPath(new URL("../scripts/migrate.mjs", import.meta.url));
    execFileSync(process.execPath, [script, "sqlite"], {
      env: { ...process.env, SQLITE_PATH: path },
      stdio: "pipe",
    });
    const db = new DatabaseSync(path);
    try {
      const tenant = `'${id(1)}'`;
      const company = `'${id(2)}'`;
      const base = `${tenant}, ${company}`;
      const site = `${base}, '${id(3)}'`;
      db.exec(`
        INSERT INTO tenants (id, tenant_id, name) VALUES (${tenant}, ${tenant}, 'Shop');
        INSERT INTO companies (id, tenant_id, company_id, name) VALUES (${company}, ${base}, 'Company');
        INSERT INTO outlets (id, tenant_id, company_id, name) VALUES ('${id(3)}', ${base}, 'Outlet');
        INSERT INTO devices (id, tenant_id, company_id, outlet_id, name) VALUES ('${id(4)}', ${site}, 'Counter');
        INSERT INTO units (id, tenant_id, company_id, name, symbol) VALUES ('${id(5)}', ${base}, 'Piece', 'pc');
        INSERT INTO items (id, tenant_id, company_id, name, unit_id) VALUES ('${id(6)}', ${base}, 'Item', '${id(5)}');
        INSERT INTO roles (id, tenant_id, company_id, name) VALUES ('${id(7)}', ${base}, 'Owner');
        INSERT INTO parties (id, tenant_id, company_id, name) VALUES ('${id(8)}', ${base}, 'Customer');
        INSERT INTO users (id, tenant_id, company_id, login_id, display_name, role_id)
          VALUES ('${id(9)}', ${base}, 'owner', 'Owner', '${id(7)}');
        INSERT INTO bill_series (id, tenant_id, company_id, outlet_id, device_id, fin_year, series, next_bill_no)
          VALUES ('${id(17)}', ${site}, '${id(4)}', '2026-27', 'A', 1);
        ${Object.entries(ledgers)
          .map(
            ([name, ledgerId]) => `
          INSERT INTO ledgers (id, tenant_id, company_id, name, account_type)
          VALUES ('${ledgerId}', ${base}, '${name}', '${name}');`,
          )
          .join("")}
      `);
      operation(db, path);
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function ledgerFor(db: InstanceType<typeof DatabaseSync>, voucherId: string) {
  const rows = db
    .prepare(
      `SELECT ledger_id, debit, credit FROM ledger_entries
    WHERE voucher_id = ? ORDER BY ledger_id, debit, credit`,
    )
    .all(voucherId);
  const totals = db
    .prepare(
      `SELECT SUM(debit) AS debit, SUM(credit) AS credit
    FROM ledger_entries WHERE voucher_id = ?`,
    )
    .get(voucherId);
  expect(rows.length).toBeGreaterThan(0);
  expect(totals?.debit).toBe(totals?.credit);
  return rows;
}

test("posts a discounted partial-payment sale once and stores exact tax, stock and ledger amounts", () => {
  withDatabase((db) => {
    const engine = createVoucherEngine(createSQLiteVoucherStore(db));
    const result = engine.postSale(sale);
    expect(result).toMatchObject({ total: 10300, billNo: 1, finYear: "2026-27" });
    expect(engine.postSale(sale)).toEqual(result);
    expect(db.prepare("SELECT discount, tax_amount, line_total FROM voucher_items").all()).toEqual([
      { discount: 1000, tax_amount: 1576, line_total: 10328 },
    ]);
    expect(db.prepare("SELECT quantity_delta FROM stock_moves").all()).toEqual([{ quantity_delta: "-1.5" }]);
    expect(db.prepare("SELECT COUNT(*) AS count FROM vouchers").get()?.count).toBe(1);
    const amounts = ledgerFor(db, sale.id);
    expect(amounts).toEqual([
      { ledger_id: ledgers.sales, debit: 0, credit: 8752 },
      { ledger_id: ledgers.settlement, debit: 3000, credit: 0 },
      { ledger_id: ledgers.receivables, debit: 7300, credit: 0 },
      { ledger_id: ledgers.cgst, debit: 0, credit: 788 },
      { ledger_id: ledgers.sgst, debit: 0, credit: 788 },
      { ledger_id: ledgers.roundOff, debit: 28, credit: 0 },
    ]);
    expect(db.prepare("SELECT idempotency_key FROM outbox").all()).toEqual([{ idempotency_key: sale.id }]);
    expect(db.prepare("SELECT next_bill_no FROM bill_series").get()?.next_bill_no).toBe(2);
  });
});

test("returns and cancels with exact reversals and logs a receipt as a separate voucher", () => {
  withDatabase((db) => {
    const engine = createVoucherEngine(createSQLiteVoucherStore(db));
    engine.postSale({ ...sale, interState: true });
    expect(
      db.prepare("SELECT credit FROM ledger_entries WHERE ledger_id = ?").get(ledgers.igst)?.credit,
    ).toBe(1575);
    const originalLedger = ledgerFor(db, sale.id);
    expect(originalLedger.map((row) => row.ledger_id)).not.toContain(ledgers.cgst);
    expect(originalLedger.map((row) => row.ledger_id)).not.toContain(ledgers.sgst);
    const input = { ...posting, id: id(21), originalVoucherId: sale.id };
    expect(engine.postReturn(input)).toMatchObject({ billNo: 2, originalVoucherId: sale.id });
    expect(engine.postReturn(input).billNo).toBe(2);
    expect(ledgerFor(db, input.id)).toEqual(
      originalLedger.map((row) => ({ ledger_id: row.ledger_id, debit: row.credit, credit: row.debit })),
    );
    expect(db.prepare("SELECT quantity_delta FROM stock_moves WHERE voucher_id = ?").all(input.id)).toEqual([
      { quantity_delta: "1.5" },
    ]);
    expect(() => engine.postReturn({ ...input, id: id(22) })).toThrow(/already been returned/);
    const cancel = { ...scope, id: input.id, reason: "Entry error", userId: id(9) };
    expect(() => engine.cancelVoucher({ ...cancel, id: sale.id })).toThrow(/linked return/);
    expect(engine.cancelVoucher(cancel).status).toBe("cancelled");
    expect(engine.cancelVoucher(cancel).status).toBe("cancelled");
    expect(engine.cancelVoucher({ ...cancel, id: sale.id }).status).toBe("cancelled");
    expect(
      db
        .prepare("SELECT SUM(debit - credit) AS net FROM ledger_entries GROUP BY ledger_id")
        .all()
        .every((row) => row.net === 0),
    ).toBe(true);
    expect(db.prepare("SELECT SUM(CAST(quantity_delta AS REAL)) AS net FROM stock_moves").get()?.net).toBe(0);
    for (const voucherId of [sale.id, input.id]) {
      expect(ledgerFor(db, voucherId)).toHaveLength(originalLedger.length * 2);
      expect(
        db.prepare("SELECT status, cancellation_reason FROM vouchers WHERE id = ?").get(voucherId),
      ).toEqual({ status: "cancelled", cancellation_reason: "Entry error" });
    }
    expect(db.prepare("SELECT COUNT(*) AS count FROM audit_log").get()?.count).toBe(2);
    expect(
      engine.postReceipt({
        ...posting,
        id: id(23),
        partyId: id(8),
        amount: 500,
        settlementLedgerId: ledgers.settlement,
        receivablesLedgerId: ledgers.receivables,
      }),
    ).toMatchObject({ billNo: 3, total: 500, type: "receipt" });
    expect(ledgerFor(db, id(23))).toEqual([
      { ledger_id: ledgers.settlement, debit: 500, credit: 0 },
      { ledger_id: ledgers.receivables, debit: 0, credit: 500 },
    ]);
  });
});

test("rolls back all writes, including the bill number, when enqueue fails", () => {
  withDatabase((db) => {
    const engine = createVoucherEngine(createSQLiteVoucherStore(db));
    db.exec(
      "CREATE TRIGGER fail_enqueue BEFORE INSERT ON outbox BEGIN SELECT RAISE(ABORT, 'Write failed'); END",
    );
    expect(() => engine.postSale(sale)).toThrow("Write failed");
    for (const table of ["vouchers", "voucher_items", "stock_moves", "ledger_entries", "outbox"]) {
      expect(db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()?.count).toBe(0);
    }
    expect(db.prepare("SELECT next_bill_no FROM bill_series").get()?.next_bill_no).toBe(1);
    db.exec("DROP TRIGGER fail_enqueue");
    expect(engine.postSale(sale).billNo).toBe(1);
  });
});

test("rolls back a cancellation even after its audit row was written", () => {
  withDatabase((db) => {
    const engine = createVoucherEngine(createSQLiteVoucherStore(db));
    engine.postSale(sale);
    const original = ledgerFor(db, sale.id);
    const cancel = { ...scope, id: sale.id, reason: "Entry error", userId: id(9) };
    db.exec(`CREATE TRIGGER fail_cancellation BEFORE INSERT ON outbox
      WHEN NEW.event_type = 'voucher.cancelled'
      BEGIN SELECT RAISE(ABORT, 'Cancellation write failed'); END`);
    expect(() => engine.cancelVoucher(cancel)).toThrow("Cancellation write failed");
    expect(db.prepare("SELECT status, cancellation_reason FROM vouchers WHERE id = ?").get(sale.id)).toEqual({
      status: "posted",
      cancellation_reason: null,
    });
    expect(ledgerFor(db, sale.id)).toEqual(original);
    expect(db.prepare("SELECT quantity_delta FROM stock_moves").all()).toEqual([{ quantity_delta: "-1.5" }]);
    expect(db.prepare("SELECT COUNT(*) AS count FROM audit_log").get()?.count).toBe(0);
    expect(db.prepare("SELECT idempotency_key FROM outbox").all()).toEqual([{ idempotency_key: sale.id }]);
    db.exec("DROP TRIGGER fail_cancellation");
    expect(engine.cancelVoucher(cancel).status).toBe("cancelled");
    expect(ledgerFor(db, sale.id)).toHaveLength(original.length * 2);
  });
});

test("credits round-off when the GST-inclusive total rounds up", () => {
  withDatabase((db) => {
    const engine = createVoucherEngine(createSQLiteVoucherStore(db));
    const result = engine.postSale({
      ...sale,
      interState: true,
      paid: 11900,
      lines: [{ itemId: id(6), quantity: 1, unitPrice: 10077, gstRate: 18 }],
    });
    expect(result.total).toBe(11900);
    expect(ledgerFor(db, sale.id)).toEqual([
      { ledger_id: ledgers.sales, debit: 0, credit: 10077 },
      { ledger_id: ledgers.settlement, debit: 11900, credit: 0 },
      { ledger_id: ledgers.igst, debit: 0, credit: 1814 },
      { ledger_id: ledgers.roundOff, debit: 0, credit: 9 },
    ]);
  });
});

test("recovers after the writer is killed before committing the voucher", () => {
  withDatabase((db, path) => {
    const require = createRequire(import.meta.url);
    // Use the same TypeScript loader that Vitest already installs for this workspace.
    const viteNode = createRequire(require.resolve("vitest/package.json")).resolve("vite-node/vite-node.mjs");
    const fixture = fileURLToPath(new URL("../test/crash-voucher.ts", import.meta.url));
    const child = spawnSync(process.execPath, [viteNode, fixture, path, JSON.stringify(sale)], {
      encoding: "utf8",
      timeout: 10_000,
    });
    expect(child.error).toBeUndefined();
    expect(child.signal, child.stderr).toBe("SIGKILL");

    for (const table of ["vouchers", "voucher_items", "stock_moves", "ledger_entries", "outbox"]) {
      expect(db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()?.count).toBe(0);
    }
    expect(db.prepare("SELECT next_bill_no FROM bill_series").get()?.next_bill_no).toBe(1);
    const engine = createVoucherEngine(createSQLiteVoucherStore(db));
    expect(engine.postSale(sale).billNo).toBe(1);
    ledgerFor(db, sale.id);
  });
}, 15_000);
