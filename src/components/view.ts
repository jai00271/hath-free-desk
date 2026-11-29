// Display-only decisions for the board and bill sheet. No billing math lives here.
import { formatRupeesDecimal } from '../core/billing.ts';
import type { ActiveBill, BillLineItem } from '../core/types';

/** "₹820" for whole rupees, "₹820.50" otherwise. */
export function money(paise: number): string {
  return `₹${formatRupeesDecimal(paise).replace(/\.00$/, '')}`;
}

export type BoardKind = 'idle' | 'listening' | 'working' | 'ready' | 'sent' | 'locked';

/** The one situation the station board announces, most urgent first. */
export function boardKind(state: {
  isRecording: boolean;
  isStreaming: boolean;
  bill: Pick<ActiveBill, 'billId' | 'confirmed'> | null;
  unsentBillId: string | null;
}): BoardKind {
  if (state.isRecording) return 'listening';
  if (state.isStreaming) return 'working';
  if (!state.bill) return 'idle';
  if (!state.bill.confirmed) return 'ready';
  return state.bill.billId === state.unsentBillId ? 'locked' : 'sent';
}

/** An empty bill (everything out of stock) has nothing owed, but nothing was paid either. */
export function isFullyPaid(bill: Pick<ActiveBill, 'totalPaise' | 'baakiPaise'>): boolean {
  return bill.totalPaise > 0 && bill.baakiPaise === 0;
}

export type PayChoice = 'paid' | 'baaki' | 'part';

/** Which payment segment is selected. `partOpen` holds "Thode mile" while the amount is typed. */
export function payChoice(totalPaise: number, paidPaise: number, partOpen: boolean): PayChoice {
  if (partOpen) return 'part';
  if (paidPaise <= 0) return 'baaki';
  return paidPaise >= totalPaise ? 'paid' : 'part';
}

/** The line behind the "Ek hi …" quick chip: the first counted item with more than one. */
export function quickFixLine(items: BillLineItem[]): BillLineItem | null {
  return (
    items.find((line) => line.unit === 'pc' && !line.outOfStock && line.quantity > 1) ?? null
  );
}

/** "Patchwork Tote" → "tote", the way it is said at the counter. */
export function shortItemName(name: string): string {
  return name.trim().split(/\s+/).pop()?.toLowerCase() ?? name;
}
