import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import type {
  CounterScope,
  LedgerEntry,
  OutletScope,
  StockMove,
  Voucher,
  VoucherItem,
  VoucherStore,
  VoucherTransaction,
} from "@setupro/core";

const scopeKeys = "tenant_id = ? AND company_id = ? AND outlet_id = ?";
const valuesFor = (scope: OutletScope) => [scope.tenantId, scope.companyId, scope.outletId] as const;
const persistedVoucher = `id, tenant_id AS tenantId, company_id AS companyId,
  outlet_id AS outletId, device_id AS deviceId, type, status, party_id AS partyId,
  original_voucher_id AS originalVoucherId, fin_year AS finYear, series, bill_no AS billNo,
  total, posted_at AS postedAt, updated_at AS updatedAt, cancellation_reason AS cancellationReason`;

function snakeCase(key: string): string {
  return key.replace(/[A-Z]/g, (character) => `_${character.toLowerCase()}`);
}

function sqliteTransaction(db: DatabaseSync): VoucherTransaction {
  function insert(table: string, row: Record<string, SQLInputValue>, onConflict = "") {
    const columns = Object.keys(row).map(snakeCase);
    const values = Object.values(row);
    return db
      .prepare(
        `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${values.map(() => "?").join(", ")}) ${onConflict}`,
      )
      .run(...values);
  }

  function findVoucher(scope: OutletScope, id: string): Voucher | undefined {
    return db
      .prepare(`SELECT ${persistedVoucher} FROM vouchers WHERE ${scopeKeys} AND id = ?`)
      .get(...valuesFor(scope), id) as Voucher | undefined;
  }

  function readRows(voucher: Voucher) {
    const where = `WHERE ${scopeKeys} AND voucher_id = ? ORDER BY id`;
    const params = [...valuesFor(voucher), voucher.id];
    const items = db
      .prepare(
        `SELECT id, item_id AS itemId, quantity, unit_price AS unitPrice,
      discount, tax_amount AS taxAmount, line_total AS lineTotal, attributes FROM voucher_items ${where}`,
      )
      .all(...params) as unknown as (Omit<VoucherItem, "attributes"> & { attributes: string })[];
    const stock = db
      .prepare(`SELECT id, item_id AS itemId, quantity_delta AS quantityDelta FROM stock_moves ${where}`)
      .all(...params) as unknown as StockMove[];
    const ledger = db
      .prepare(`SELECT id, ledger_id AS ledgerId, debit, credit FROM ledger_entries ${where}`)
      .all(...params) as unknown as LedgerEntry[];
    return {
      items: items.map((item) => ({
        ...item,
        attributes: JSON.parse(item.attributes) as VoucherItem["attributes"],
      })),
      stock,
      ledger,
    };
  }

  function nextBillNumber(scope: CounterScope, finYear: string, series: string, at: string) {
    const result = db
      .prepare(
        `UPDATE bill_series SET next_bill_no = next_bill_no + 1, updated_at = ?
      WHERE ${scopeKeys} AND device_id = ? AND fin_year = ? AND series = ?
        AND next_bill_no BETWEEN 1 AND 2147483646
      RETURNING next_bill_no - 1 AS billNo`,
      )
      .get(at, ...valuesFor(scope), scope.deviceId, finYear, series);
    if (typeof result?.billNo !== "number")
      throw new Error("Bill series is unavailable for this device and financial year.");
    return result.billNo;
  }

  return {
    findVoucher,
    readRows,
    nextBillNumber,
    hasActiveReturn(scope, id) {
      return Boolean(
        db
          .prepare(
            `SELECT 1 FROM vouchers WHERE ${scopeKeys}
        AND original_voucher_id = ? AND type = 'return' AND status = 'posted' LIMIT 1`,
          )
          .get(...valuesFor(scope), id),
      );
    },
    insertVoucher(voucher) {
      return (
        insert("vouchers", { ...voucher, createdAt: voucher.postedAt }, "ON CONFLICT (id) DO NOTHING")
          .changes === 1
      );
    },
    markCancelled(voucher) {
      const result = db
        .prepare(
          `UPDATE vouchers SET status = 'cancelled', cancellation_reason = ?, updated_at = ?
        WHERE ${scopeKeys} AND id = ? AND status = 'posted'`,
        )
        .run(voucher.cancellationReason, voucher.updatedAt, ...valuesFor(voucher), voucher.id);
      if (result.changes !== 1) throw new Error("Voucher can no longer be cancelled.");
    },
    insertRows(voucher, rows) {
      const { tenantId, companyId, outletId, id: voucherId, updatedAt } = voucher;
      const common = { tenantId, companyId, outletId, voucherId, createdAt: updatedAt, updatedAt };
      for (const item of rows.items)
        insert("voucher_items", { ...common, ...item, attributes: JSON.stringify(item.attributes) });
      for (const move of rows.stock) insert("stock_moves", { ...common, ...move });
      for (const entry of rows.ledger) insert("ledger_entries", { ...common, ...entry });
    },
    enqueue(counter, event, at) {
      insert("outbox", {
        ...counter,
        ...event,
        payload: JSON.stringify(event.payload),
        createdAt: at,
        updatedAt: at,
      });
    },
    auditCancellation(voucher, userId, id) {
      const { tenantId, companyId, outletId, id: entityId, cancellationReason, updatedAt } = voucher;
      insert("audit_log", {
        id,
        tenantId,
        companyId,
        outletId,
        userId,
        entityId,
        entityType: "voucher",
        action: "cancel",
        details: JSON.stringify({ reason: cancellationReason }),
        createdAt: updatedAt,
        updatedAt,
      });
    },
  };
}

/** The supplied connection must be dedicated to the caller while a write is running. */
export function createSQLiteVoucherStore(db: DatabaseSync): VoucherStore {
  db.exec(
    "PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;",
  );
  const tx = sqliteTransaction(db);
  return {
    transaction(operation) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = operation(tx);
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
