import type { ActiveBill, BillLineItem, CatalogItem, DraftSku, DraftSkuProposal, ItemUnit, PaymentStatus, StoreState } from './types';

export function formatRupeesDecimal(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.round(paise) : 0;
  return (safe / 100).toFixed(2);
}

export function formatRs(paise: number): string {
  return `Rs ${formatRupeesDecimal(paise)}`;
}

export function formatQty(quantity: number, unit: 'pc' | 'kg'): string {
  const clean = Number.isInteger(quantity)
    ? String(quantity)
    : Number(quantity.toFixed(2)).toString();
  return unit === 'kg' ? `${clean} kg` : clean;
}

export function computeLineTotalPaise(quantity: number, unitPricePaise: number): number {
  const safeQty = Math.max(0, quantity);
  return Math.round(safeQty * Math.round(unitPricePaise));
}

export function clampPayment(
  totalPaise: number,
  paidPaise: number,
): { totalPaise: number; paidPaise: number; baakiPaise: number; paymentStatus: PaymentStatus } {
  const safeTotal = Math.max(0, Math.round(totalPaise));
  const clampedPaid = Math.min(safeTotal, Math.max(0, Math.round(paidPaise)));
  const baakiPaise = safeTotal - clampedPaid;

  let paymentStatus: PaymentStatus = 'baaki';
  if (safeTotal > 0 && baakiPaise === 0) {
    paymentStatus = 'paid';
  } else if (clampedPaid > 0 && baakiPaise > 0) {
    paymentStatus = 'partial';
  }

  return {
    totalPaise: safeTotal,
    paidPaise: clampedPaid,
    baakiPaise,
    paymentStatus,
  };
}

export function recalculateBill(
  bill: ActiveBill,
  overridePaidPaise?: number,
): ActiveBill {
  const items: BillLineItem[] = bill.items.map((line) => ({
    ...line,
    lineTotalPaise: computeLineTotalPaise(line.quantity, line.unitPricePaise),
  }));

  const totalPaise = items.reduce(
    (sum, line) => (line.outOfStock ? sum : sum + line.lineTotalPaise),
    0,
  );

  // If the bill was fully paid before an edit/toggle and no explicit paid amount was passed,
  // keep paid synced to the new total; otherwise clamp existing paid between 0 and total.
  const targetPaid =
    overridePaidPaise !== undefined
      ? overridePaidPaise
      : bill.paymentStatus === 'paid' && bill.baakiPaise === 0
        ? totalPaise
        : bill.paidPaise;

  const settled = clampPayment(totalPaise, targetPaid);

  return {
    ...bill,
    items,
    totalPaise: settled.totalPaise,
    paidPaise: settled.paidPaise,
    baakiPaise: settled.baakiPaise,
    paymentStatus: settled.paymentStatus,
  };
}

export function toggleBillLineOutOfStock(bill: ActiveBill, lineId: string): ActiveBill {
  if (bill.confirmed) return bill;
  const updated: ActiveBill = {
    ...bill,
    items: bill.items.map((line) =>
      line.id === lineId ? { ...line, outOfStock: !line.outOfStock } : line,
    ),
  };
  return recalculateBill(updated);
}

/** Largest quantity that can be typed for one line. */
export const MAX_LINE_QTY = 9999;

export function minQuantity(unit: ItemUnit): number {
  return unit === 'pc' ? 1 : 0.25;
}

/** What one tap of − / + changes, and what a hand-added item starts with. */
export function quantityStep(unit: ItemUnit): number {
  return unit === 'pc' ? 1 : 0.5;
}

/** A typed quantity, or null if it is not one this unit can be billed in. */
export function parseQuantityInput(raw: string, unit: ItemUnit): number | null {
  const text = raw.trim();
  const shape = unit === 'pc' ? /^\d+$/ : /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/;
  if (!shape.test(text)) return null;
  const quantity = Number(text);
  return quantity >= minQuantity(unit) && quantity <= MAX_LINE_QTY ? quantity : null;
}

export function newBillLine(item: CatalogItem): BillLineItem {
  const quantity = quantityStep(item.unit);
  return {
    id: `line-${item.id}-added`,
    itemId: item.id,
    name: item.name,
    quantity,
    unit: item.unit,
    unitPricePaise: item.pricePaise,
    lineTotalPaise: computeLineTotalPaise(quantity, item.pricePaise),
    outOfStock: false,
    matchedViaMemory: false,
  };
}

/**
 * Adds a line to a draft bill. An item already on the bill gains the quantity and keeps
 * its price; one marked out of stock comes back with only the quantity being added.
 */
export function addBillLine(bill: ActiveBill, added: BillLineItem): ActiveBill {
  if (bill.confirmed) return bill;
  const onBill = bill.items.some((line) => line.itemId === added.itemId);
  const items = onBill
    ? bill.items.map((line) => {
        if (line.itemId !== added.itemId) return line;
        const base = line.outOfStock ? 0 : line.quantity;
        return {
          ...line,
          quantity: Math.round((base + added.quantity) * 100) / 100,
          outOfStock: false,
        };
      })
    : [...bill.items, added];
  return recalculateBill({ ...bill, items });
}

export function updateBillLineQuantity(
  bill: ActiveBill,
  lineId: string,
  nextQty: number,
): ActiveBill {
  if (bill.confirmed) return bill;
  const updated: ActiveBill = {
    ...bill,
    items: bill.items.map((line) => {
      if (line.id !== lineId) return line;
      const minQty = minQuantity(line.unit);
      const normalized =
        line.unit === 'pc'
          ? Math.max(minQty, Math.round(nextQty))
          : Math.max(minQty, Math.round(nextQty * 100) / 100);
      return { ...line, quantity: normalized };
    }),
  };
  return recalculateBill(updated);
}

export function removeBillLine(bill: ActiveBill, lineId: string): ActiveBill {
  if (bill.confirmed) return bill;
  const updated: ActiveBill = {
    ...bill,
    items: bill.items.filter((line) => line.id !== lineId),
  };
  return recalculateBill(updated);
}

export function getBillStockShortages(
  catalog: CatalogItem[],
  bill: ActiveBill,
): Record<string, number> {
  const byId = new Map(catalog.map((c) => [c.id, c]));
  const shortages: Record<string, number> = {};
  for (const line of bill.items) {
    if (line.outOfStock) continue;
    const item = byId.get(line.itemId);
    if (item && line.quantity > item.stock) {
      shortages[line.id] = item.stock;
    }
  }
  return shortages;
}

export function setBillPaymentMode(
  bill: ActiveBill,
  mode: 'paid' | 'baaki' | 'custom',
  customPaidPaise?: number,
): ActiveBill {
  if (bill.confirmed) return bill;
  const total = bill.totalPaise;
  if (mode === 'paid') {
    return recalculateBill({ ...bill, paymentStatus: 'paid', baakiPaise: 0 }, total);
  }
  if (mode === 'baaki') {
    return recalculateBill({ ...bill, paymentStatus: 'baaki' }, 0);
  }
  return recalculateBill({ ...bill, paymentStatus: 'partial' }, customPaidPaise ?? 0);
}

export function confirmBillInStore(
  state: StoreState,
  bill: ActiveBill,
): { state: StoreState; bill: ActiveBill; alreadyConfirmed: boolean } {
  const settled = recalculateBill(bill);
  if (settled.totalPaise <= 0) {
    return { state, bill: settled, alreadyConfirmed: false };
  }
  if (settled.confirmed || state.confirmedBillIds.includes(settled.billId)) {
    return {
      state,
      bill: { ...settled, confirmed: true },
      alreadyConfirmed: true,
    };
  }

  const nextCatalog: CatalogItem[] = state.catalog.map((cat) => {
    const deducted = settled.items
      .filter((line) => !line.outOfStock && line.itemId === cat.id)
      .reduce((sum, line) => sum + line.quantity, 0);
    if (deducted <= 0) return cat;
    const nextStock = Math.max(0, Math.round((cat.stock - deducted) * 100) / 100);
    return { ...cat, stock: nextStock };
  });

  const nextQueue = settled.sourceQueueId
    ? state.queue.map((q) =>
        q.id === settled.sourceQueueId ? { ...q, processed: true } : q,
      )
    : state.queue;

  const confirmedBill: ActiveBill = {
    ...settled,
    confirmed: true,
    confirmedAt: Date.now(),
  };

  return {
    alreadyConfirmed: false,
    bill: confirmedBill,
    state: {
      ...state,
      catalog: nextCatalog,
      queue: nextQueue,
      todayPaidPaise: state.todayPaidPaise + confirmedBill.paidPaise,
      todayBaakiPaise: state.todayBaakiPaise + confirmedBill.baakiPaise,
      confirmedBillIds: [...state.confirmedBillIds, confirmedBill.billId],
    },
  };
}

export function upsertDraftSku(
  drafts: DraftSku[],
  proposal: DraftSkuProposal,
): { drafts: DraftSku[]; draft: DraftSku; deduplicated: boolean } {
  const norm = proposal.name.trim().toLowerCase();
  const existing = drafts.find((d) => d.name.trim().toLowerCase() === norm);
  if (existing) {
    const updated: DraftSku = {
      ...existing,
      pricePaise: proposal.pricePaise,
      stock: proposal.stock,
      unit: proposal.unit,
    };
    return {
      deduplicated: true,
      draft: updated,
      drafts: drafts.map((d) => (d.id === existing.id ? updated : d)),
    };
  }

  const created: DraftSku = {
    id: `draft-${norm.replace(/[^a-z0-9]+/g, '-')}`,
    name: proposal.name.trim(),
    pricePaise: proposal.pricePaise,
    stock: proposal.stock,
    unit: proposal.unit,
    photoUri: null,
    createdAt: Date.now(),
  };
  return {
    deduplicated: false,
    draft: created,
    drafts: [created, ...drafts],
  };
}

export function publishDraftSku(
  state: StoreState,
  draftId: string,
  photoUri: string,
): StoreState {
  const draft = state.draftSkus.find((d) => d.id === draftId);
  if (!draft) return state;

  const norm = draft.name.trim().toLowerCase();
  const existingCatalog = state.catalog.find(
    (c) => c.name.trim().toLowerCase() === norm,
  );

  const words = norm.split(/\s+/).filter(Boolean);
  const derivedAliases = new Set<string>([norm]);
  if (words.length >= 3) {
    derivedAliases.add(words.slice(-2).join(' '));
  }

  const nextCatalog: CatalogItem[] = existingCatalog
    ? state.catalog.map((c) =>
        c.id === existingCatalog.id
          ? {
              ...c,
              pricePaise: draft.pricePaise,
              stock: Math.round((c.stock + draft.stock) * 100) / 100,
              photoUri,
            }
          : c,
      )
    : [
        {
          id: `item-${norm.replace(/[^a-z0-9]+/g, '-')}`,
          name: draft.name,
          pricePaise: draft.pricePaise,
          stock: draft.stock,
          unit: draft.unit,
          aliases: Array.from(derivedAliases),
          photoUri,
        },
        ...state.catalog,
      ];

  return {
    ...state,
    catalog: nextCatalog,
    draftSkus: state.draftSkus.filter((d) => d.id !== draftId),
  };
}

export function buildUpiUri(upiId: string, baakiPaise: number): string {
  const pa = (upiId.trim() || 'yourshop@upi');
  const am = formatRupeesDecimal(Math.max(0, baakiPaise));
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=AnjaliCounter&am=${encodeURIComponent(am)}&cu=INR`;
}

export function sanitizeIndianPhone(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  if (!trimmed) return '';
  // Reject multiple numbers separated by comma/slash or non-phone text
  if (/[,;/|]/.test(trimmed) || /[a-zA-Z]/.test(trimmed)) return '';
  const stripped = trimmed.replace(/[\s\-()]/g, '');
  if (!/^\+?\d+$/.test(stripped)) return '';

  // Reject explicit non-Indian country codes like +1...
  if (stripped.startsWith('+') && !stripped.startsWith('+91')) return '';

  let digits = stripped.replace(/^\+/, '');
  if (digits.startsWith('0091') && digits.length === 14) {
    digits = digits.slice(4);
  } else if (digits.startsWith('091') && digits.length === 13) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }

  return digits.length === 10 ? digits : '';
}

export function buildWhatsAppBillMessage(bill: ActiveBill, upiId: string): string {
  const customer = bill.customerName.trim() || 'ji';
  const activeLines = bill.items.filter((line) => !line.outOfStock);
  const itemLines = activeLines.map(
    (line) =>
      `- ${line.name} x ${formatQty(line.quantity, line.unit)} = ${formatRs(line.lineTotalPaise)}`,
  );

  const lines = [
    `Namaste ${customer}, aapka bill ready hai:`,
    '',
    ...itemLines,
    '',
    `Total: ${formatRs(bill.totalPaise)}`,
    `Paid: ${formatRs(bill.paidPaise)}`,
    `Due: ${formatRs(bill.baakiPaise)}`,
  ];

  if (bill.baakiPaise > 0) {
    lines.push('', `UPI Pay: ${buildUpiUri(upiId, bill.baakiPaise)}`);
  } else {
    lines.push('', 'Dhanyavaad! Payment receive ho gayi hai.');
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  rawPhone: string,
  message: string,
): { url: string; normalizedPhone: string } {
  const phone = sanitizeIndianPhone(rawPhone);
  const encoded = encodeURIComponent(message);
  if (phone.length === 10) {
    return {
      url: `https://wa.me/91${phone}?text=${encoded}`,
      normalizedPhone: phone,
    };
  }
  return {
    url: `https://wa.me/?text=${encoded}`,
    normalizedPhone: '',
  };
}
