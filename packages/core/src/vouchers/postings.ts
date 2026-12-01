import { gstOnTaxable, lineAmount, roundOffToRupee, sum, type Paise } from "../money.js";
import { uuidv7 } from "../uuid.js";
import type { LedgerEntry, Receipt, Sale, VoucherRows } from "./types.js";

export function requirePaise(value: Paise): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > 99_999_999_999_999) {
    throw new RangeError("Amount must be a non-negative integer within the database paise range.");
  }
}

function entry(ledgerId: string | undefined, amount: Paise): LedgerEntry[] {
  if (amount === 0) return [];
  if (!ledgerId) throw new Error("A ledger is required for each nonzero posting.");
  requirePaise(Math.abs(amount));
  return [{ id: uuidv7(), ledgerId, debit: Math.max(amount, 0), credit: Math.max(-amount, 0) }];
}

export function saleRows(sale: Sale): { rows: VoucherRows; total: Paise } {
  if (sale.lines.length === 0) throw new Error("A sale needs at least one item.");
  const lines = sale.lines.map((line) => {
    requirePaise(line.unitPrice);
    const discount = line.discount ?? 0;
    requirePaise(discount);
    if (!Number.isFinite(line.quantity) || line.quantity < 0.001 || line.quantity > 1_000_000) {
      throw new RangeError("Quantity must be between 0.001 and 1,000,000.");
    }
    if (
      !Number.isFinite(line.gstRate) ||
      line.gstRate < 0 ||
      line.gstRate > 100 ||
      Math.abs(line.gstRate * 100 - Math.round(line.gstRate * 100)) > 1e-8
    ) {
      throw new RangeError("GST rate must be between 0 and 100 with at most two decimals.");
    }
    const taxable = lineAmount(line.unitPrice, line.quantity) - discount;
    requirePaise(taxable);
    const gst = gstOnTaxable(taxable, line.gstRate, sale.interState);
    requirePaise(gst.total);
    return {
      gst,
      item: {
        id: uuidv7(),
        itemId: line.itemId,
        quantity: String(Math.round(line.quantity * 1000) / 1000),
        unitPrice: line.unitPrice,
        discount,
        taxAmount: gst.total - taxable,
        lineTotal: gst.total,
        attributes: { ...gst, gstRate: line.gstRate, interState: sale.interState },
      },
    };
  });
  const gross = sum(lines.map(({ gst }) => gst.total));
  const { rounded: total, roundOff } = sale.roundToRupee
    ? roundOffToRupee(gross)
    : { rounded: gross, roundOff: 0 };
  requirePaise(total);
  requirePaise(sale.paid);
  if (sale.paid > total) throw new RangeError("Payment exceeds the sale total.");
  const unpaid = total - sale.paid;
  if (unpaid && !sale.partyId) throw new Error("A credit sale requires a party.");
  if (unpaid && sale.ledgers.receivables === sale.ledgers.settlement && sale.paid) {
    throw new Error("Settlement and receivables must use different ledgers.");
  }
  const ledger = [
    ...entry(sale.ledgers.settlement, sale.paid),
    ...entry(sale.ledgers.receivables, unpaid),
    ...entry(sale.ledgers.sales, -sum(lines.map(({ gst }) => gst.taxable))),
    ...entry(sale.ledgers.cgst, -sum(lines.map(({ gst }) => gst.cgst))),
    ...entry(sale.ledgers.sgst, -sum(lines.map(({ gst }) => gst.sgst))),
    ...entry(sale.ledgers.igst, -sum(lines.map(({ gst }) => gst.igst))),
    ...entry(sale.ledgers.roundOff, -roundOff),
  ];
  const items = lines.map(({ item }) => item);
  const stock = items.map(({ itemId, quantity }) => ({
    id: uuidv7(),
    itemId,
    quantityDelta: `-${quantity}`,
  }));
  return { rows: { items, ledger, stock }, total };
}

export function receiptRows(receipt: Receipt): VoucherRows {
  requirePaise(receipt.amount);
  if (receipt.amount === 0 || !receipt.partyId)
    throw new Error("Enter a party and a positive receipt amount.");
  if (receipt.settlementLedgerId === receipt.receivablesLedgerId) {
    throw new Error("Settlement and receivables must use different ledgers.");
  }
  return {
    items: [],
    stock: [],
    ledger: [
      ...entry(receipt.settlementLedgerId, receipt.amount),
      ...entry(receipt.receivablesLedgerId, -receipt.amount),
    ],
  };
}

export function reverseRows(rows: VoucherRows, copyItems: boolean): VoucherRows {
  return {
    items: copyItems ? rows.items.map((item) => ({ ...item, id: uuidv7() })) : [],
    ledger: rows.ledger.map(({ ledgerId, debit, credit }) => ({
      id: uuidv7(),
      ledgerId,
      debit: credit,
      credit: debit,
    })),
    stock: rows.stock.map(({ itemId, quantityDelta }) => ({
      id: uuidv7(),
      itemId,
      quantityDelta: quantityDelta.startsWith("-") ? quantityDelta.slice(1) : `-${quantityDelta}`,
    })),
  };
}

export function assertBalanced(rows: VoucherRows): void {
  if (sum(rows.ledger.map(({ debit }) => debit)) !== sum(rows.ledger.map(({ credit }) => credit))) {
    throw new Error("Voucher ledger entries must balance.");
  }
}
