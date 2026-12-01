import { finYearOf, formatBillNo } from "../finyear.js";
import { isUuidV7, uuidv7 } from "../uuid.js";
import { assertBalanced, receiptRows, reverseRows, saleRows } from "./postings.js";
import type {
  Cancellation,
  CounterScope,
  Posting,
  Receipt,
  Sale,
  SaleReturn,
  Voucher,
  VoucherRows,
  VoucherStore,
  VoucherTransaction,
} from "./types.js";

export type * from "./types.js";

function counterOf({ tenantId, companyId, outletId, deviceId }: CounterScope): CounterScope {
  return { tenantId, companyId, outletId, deviceId };
}

function publish(tx: VoucherTransaction, counter: CounterScope, voucher: Voucher, rows: VoucherRows) {
  const cancelled = voucher.status === "cancelled";
  tx.enqueue(
    counter,
    {
      id: uuidv7(),
      idempotencyKey: cancelled ? `cancel:${voucher.id}` : voucher.id,
      eventType: cancelled ? "voucher.cancelled" : "voucher.posted",
      payload: { voucher, rows },
    },
    voucher.updatedAt,
  );
}

export function createVoucherEngine(store: VoucherStore, clock = () => new Date()) {
  function post(
    input: Posting & { originalVoucherId?: string },
    type: Voucher["type"],
    prepare: (tx: VoucherTransaction) => {
      rows: VoucherRows;
      total: number;
      partyId?: string | null;
      originalVoucherId?: string;
    },
  ): Voucher {
    if (!isUuidV7(input.id)) throw new Error("Voucher ID must be UUID v7.");
    return store.transaction((tx) => {
      const counter = counterOf(input);
      const existing = tx.findVoucher(counter, input.id);
      if (existing) {
        if (
          existing.type !== type ||
          existing.deviceId !== counter.deviceId ||
          (type === "return" && existing.originalVoucherId !== input.originalVoucherId)
        ) {
          throw new Error("Voucher ID is already in use.");
        }
        return existing;
      }
      const finYear = finYearOf(input.businessDate).code;
      formatBillNo(input.series, 1);
      const at = clock().toISOString();
      const { rows, total, partyId, originalVoucherId } = prepare(tx);
      assertBalanced(rows);
      const voucher: Voucher = {
        ...counter,
        id: input.id,
        type,
        status: "posted",
        partyId: partyId ?? input.partyId ?? null,
        originalVoucherId: originalVoucherId ?? null,
        finYear,
        series: input.series,
        billNo: tx.nextBillNumber(counter, finYear, input.series, at),
        total,
        postedAt: at,
        updatedAt: at,
        cancellationReason: null,
      };
      if (!tx.insertVoucher(voucher)) throw new Error("Voucher ID is already in use.");
      tx.insertRows(voucher, rows);
      publish(tx, counter, voucher, rows);
      return voucher;
    });
  }

  return {
    postSale(input: Sale): Voucher {
      return post(input, "sale", () => saleRows(input));
    },

    postReceipt(input: Receipt): Voucher {
      return post(input, "receipt", () => ({ rows: receiptRows(input), total: input.amount }));
    },

    postReturn(input: SaleReturn): Voucher {
      return post(input, "return", (tx) => {
        const original = tx.findVoucher(input, input.originalVoucherId);
        if (original?.type !== "sale" || original.status !== "posted") {
          throw new Error("A return requires a posted sale in this outlet.");
        }
        if (tx.hasActiveReturn(input, original.id)) throw new Error("This sale has already been returned.");
        return {
          rows: reverseRows(tx.readRows(original), true),
          total: original.total,
          partyId: original.partyId,
          originalVoucherId: original.id,
        };
      });
    },

    cancelVoucher(input: Cancellation): Voucher {
      const reason = input.reason.trim();
      if (!reason || !isUuidV7(input.userId)) throw new Error("Enter a cancellation reason and user.");
      return store.transaction((tx) => {
        const counter = counterOf(input);
        const original = tx.findVoucher(counter, input.id);
        if (!original) throw new Error("Voucher was not found in this outlet.");
        if (original.status === "cancelled") return original;
        if (tx.hasActiveReturn(counter, original.id)) {
          throw new Error("Cancel the linked return before cancelling the sale.");
        }
        const voucher: Voucher = {
          ...original,
          status: "cancelled",
          cancellationReason: reason,
          updatedAt: clock().toISOString(),
        };
        const rows = reverseRows(tx.readRows(original), false);
        assertBalanced(rows);
        tx.markCancelled(voucher);
        tx.insertRows(voucher, rows);
        tx.auditCancellation(voucher, input.userId, uuidv7());
        publish(tx, counter, voucher, rows);
        return voucher;
      });
    },
  };
}
