export type ItemUnit = 'pc' | 'kg';

export interface CatalogItem {
  id: string;
  name: string;
  pricePaise: number;
  stock: number;
  unit: ItemUnit;
  aliases: string[];
  photoUri?: string | null;
}

export interface DraftSku {
  id: string;
  name: string;
  pricePaise: number;
  stock: number;
  unit: ItemUnit;
  photoUri: string | null;
  createdAt: number;
}

export interface ShopMemoryRule {
  id: string;
  phrase: string;
  itemId: string;
  itemName: string;
}

export interface MemoryMatch {
  phrase: string;
  itemId: string;
  itemName: string;
}

export type UtteranceIntent = 'order' | 'edit' | 'cancel' | 'draft_sku' | 'undo' | 'query';
export type PaymentStatus = 'paid' | 'baaki' | 'partial';

export interface BillLineItem {
  id: string;
  itemId: string;
  name: string;
  quantity: number;
  unit: ItemUnit;
  unitPricePaise: number;
  lineTotalPaise: number;
  outOfStock: boolean;
  matchedViaMemory: boolean;
  memoryPhrase?: string;
  removeRequested?: boolean;
}

export interface DraftSkuProposal {
  name: string;
  pricePaise: number;
  stock: number;
  unit: ItemUnit;
}

export interface TranscriptSegment {
  kind: 'text' | 'banter' | 'memory';
  text: string;
  resolvedLabel?: string;
}

export interface ParsedUtterance {
  raw_text: string;
  clean_text: string;
  customer_name: string | null;
  items: BillLineItem[];
  filtered_banter: string[];
  memory_matches: MemoryMatch[];
  payment_status: PaymentStatus;
  paid_amount: number;
  baaki_amount: number;
  total_amount: number;
  intent: UtteranceIntent;
  ambiguity_flags: string[];
  draft_sku?: DraftSkuProposal;
  /** An order worded as an addition ("add 1 tote", "tote bhi jod do"). */
  add_to_bill?: boolean;
  segments: TranscriptSegment[];
}

export interface ActiveBill {
  billId: string;
  sourceQueueId?: string;
  customerName: string;
  phone: string;
  items: BillLineItem[];
  paymentStatus: PaymentStatus;
  paidPaise: number;
  baakiPaise: number;
  totalPaise: number;
  confirmed: boolean;
  confirmedAt?: number;
  rawTranscript: string;
  segments: TranscriptSegment[];
  filteredBanter: string[];
  memoryMatches: MemoryMatch[];
}

export interface QueueCard {
  id: string;
  customerName: string;
  summaryAmountLabel: string;
  badgeType: 'baaki' | 'paid';
  durationLabel: string;
  receivedLabel: string;
  transcript: string;
  processed: boolean;
}

export interface DemoClip {
  id: string;
  label: string;
  shortLabel: string;
  transcript: string;
}

export interface StoreState {
  storeName: string;
  upiId: string;
  catalog: CatalogItem[];
  draftSkus: DraftSku[];
  memoryRules: ShopMemoryRule[];
  queue: QueueCard[];
  todayPaidPaise: number;
  todayBaakiPaise: number;
  confirmedBillIds: string[];
}
