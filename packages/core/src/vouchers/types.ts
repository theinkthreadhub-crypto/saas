import type { Paise } from "../money.js";

export interface OutletScope {
  tenantId: string;
  companyId: string;
  outletId: string;
}

export interface CounterScope extends OutletScope {
  deviceId: string;
}

export interface Posting extends CounterScope {
  id: string;
  businessDate: string;
  series: string;
  partyId?: string;
}

export interface SaleLine {
  itemId: string;
  quantity: number;
  unitPrice: Paise;
  discount?: Paise;
  gstRate: number;
}

export interface Sale extends Posting {
  lines: readonly SaleLine[];
  interState: boolean;
  roundToRupee?: boolean;
  paid: Paise;
  ledgers: {
    sales: string;
    settlement?: string;
    receivables?: string;
    cgst?: string;
    sgst?: string;
    igst?: string;
    roundOff?: string;
  };
}

export interface SaleReturn extends Omit<Posting, "partyId"> {
  originalVoucherId: string;
}

export interface Receipt extends Posting {
  partyId: string;
  amount: Paise;
  settlementLedgerId: string;
  receivablesLedgerId: string;
}

export interface Cancellation extends CounterScope {
  id: string;
  reason: string;
  userId: string;
}

export interface Voucher extends CounterScope {
  id: string;
  type: "sale" | "return" | "receipt";
  status: "posted" | "cancelled";
  partyId: string | null;
  originalVoucherId: string | null;
  finYear: string;
  series: string;
  billNo: number;
  total: Paise;
  postedAt: string;
  updatedAt: string;
  cancellationReason: string | null;
}

export interface VoucherItem {
  id: string;
  itemId: string;
  quantity: string;
  unitPrice: Paise;
  discount: Paise;
  taxAmount: Paise;
  lineTotal: Paise;
  attributes: Record<string, unknown>;
}

export interface LedgerEntry {
  id: string;
  ledgerId: string;
  debit: Paise;
  credit: Paise;
}

export interface StockMove {
  id: string;
  itemId: string;
  quantityDelta: string;
}

export interface VoucherRows {
  items: readonly VoucherItem[];
  ledger: readonly LedgerEntry[];
  stock: readonly StockMove[];
}

export interface VoucherEvent {
  id: string;
  idempotencyKey: string;
  eventType: "voucher.posted" | "voucher.cancelled";
  payload: Record<string, unknown>;
}

export interface VoucherTransaction {
  findVoucher(scope: OutletScope, id: string): Voucher | undefined;
  hasActiveReturn(scope: OutletScope, id: string): boolean;
  readRows(voucher: Voucher): VoucherRows;
  nextBillNumber(scope: CounterScope, finYear: string, series: string, at: string): number;
  insertVoucher(voucher: Voucher): boolean;
  markCancelled(voucher: Voucher): void;
  insertRows(voucher: Voucher, rows: VoucherRows): void;
  enqueue(counter: CounterScope, event: VoucherEvent, at: string): void;
  auditCancellation(voucher: Voucher, userId: string, auditId: string): void;
}

/** Execute synchronously in one writer transaction, rolling back on any thrown error. */
export interface VoucherStore {
  transaction<T>(operation: (tx: VoucherTransaction) => T): T;
}
