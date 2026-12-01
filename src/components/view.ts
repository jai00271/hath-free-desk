// Display-only decisions for the board and bill sheet. No billing math lives here.
import { formatRupeesDecimal } from '../core/billing.ts';
import type { ActiveBill, BillLineItem, CatalogItem, TranscriptSegment } from '../core/types';
import { STR } from '../copy/strings.ts';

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

/** Which payment segment is selected. `partOpen` holds "Part paid" while the amount is typed. */
export function payChoice(totalPaise: number, paidPaise: number, partOpen: boolean): PayChoice {
  if (partOpen) return 'part';
  if (paidPaise <= 0) return 'baaki';
  return paidPaise >= totalPaise ? 'paid' : 'part';
}

/** An utterance while its words are still streaming in. */
export interface HeardNow {
  segments: TranscriptSegment[];
  visibleWordLimit: number | null;
}

/** The bill sheet's "Heard" card follows the utterance being heard, else reads the bill's own. */
export function sheetHeard(
  bill: Pick<ActiveBill, 'segments'>,
  heardNow: HeardNow | null,
): HeardNow {
  return heardNow ?? { segments: bill.segments, visibleWordLimit: null };
}

/** The words after the last voice change; the whole transcript if the bill was never changed. */
export function latestHeard(segments: TranscriptSegment[]): TranscriptSegment[] {
  return segments.slice(
    segments.map((s) => s.text).lastIndexOf(STR.app.voiceFixMarker) + 1,
  );
}

/** The line behind the "Make it 1 …" quick chip: the first counted item with more than one. */
export function quickFixLine(items: BillLineItem[]): BillLineItem | null {
  return (
    items.find((line) => line.unit === 'pc' && !line.outOfStock && line.quantity > 1) ?? null
  );
}

/** "Patchwork Tote" → "tote", the way it is said at the counter. */
export function shortItemName(name: string): string {
  return name.trim().split(/\s+/).pop()?.toLowerCase() ?? name;
}

/** The add-item list: stock whose name or another name contains the typed words. */
export function searchStock(catalog: CatalogItem[], query: string): CatalogItem[] {
  const wanted = query.trim().toLowerCase();
  return catalog.filter((item) =>
    [item.name, ...item.aliases].some((name) => name.toLowerCase().includes(wanted)),
  );
}
