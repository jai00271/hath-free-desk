import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState, DEMO_CLIPS } from '../src/core/seed.ts';
import { parseUtterance } from '../src/core/parser.ts';
import {
  buildUpiUri,
  buildWhatsAppBillMessage,
  buildWhatsAppUrl,
  confirmBillInStore,
  publishDraftSku,
  recalculateBill,
  sanitizeIndianPhone,
  setBillPaymentMode,
  toggleBillLineOutOfStock,
  upsertDraftSku,
} from '../src/core/billing.ts';
import type { ActiveBill } from '../src/core/types.ts';

describe('parseUtterance — 4-stage deterministic Hinglish parser', () => {
  it('parses Queue Card 1 (Meena ji, Rs 880 Baaki) using Shop Memory without double-counting pouch', () => {
    const seed = createSeedState();
    const card1 = seed.queue[0];
    const parsed = parseUtterance(card1.transcript, seed.catalog, seed.memoryRules, {
      fallbackCustomerName: card1.customerName,
    });

    assert.equal(parsed.intent, 'order');
    assert.equal(parsed.customer_name, 'Meena ji');
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[0].name, 'Patchwork Tote');
    assert.equal(parsed.items[0].quantity, 2);
    assert.equal(parsed.items[0].lineTotalPaise, 70000);
    assert.equal(parsed.items[1].name, 'Blue Zip Pouch');
    assert.equal(parsed.items[1].quantity, 1);
    assert.equal(parsed.items[1].matchedViaMemory, true);
    assert.equal(parsed.items[1].lineTotalPaise, 18000);
    assert.equal(parsed.memory_matches.length, 1);
    assert.equal(parsed.total_amount, 88000);
    assert.equal(parsed.paid_amount, 0);
    assert.equal(parsed.baaki_amount, 88000);
    assert.equal(parsed.payment_status, 'baaki');
  });

  it('parses Queue Card 2 (Ritu ji, Rs 180 Paid)', () => {
    const seed = createSeedState();
    const card2 = seed.queue[1];
    const parsed = parseUtterance(card2.transcript, seed.catalog, seed.memoryRules, {
      fallbackCustomerName: card2.customerName,
    });

    assert.equal(parsed.intent, 'order');
    assert.equal(parsed.customer_name, 'Ritu ji');
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.items[0].name, 'Blue Zip Pouch');
    assert.equal(parsed.items[0].quantity, 1);
    assert.equal(parsed.total_amount, 18000);
    assert.equal(parsed.paid_amount, 18000);
    assert.equal(parsed.baaki_amount, 0);
    assert.equal(parsed.payment_status, 'paid');
  });

  it('parses Counter+Banter (Ritu ji, Rs 820) and strips Kiran blue thaan banter without leaking Blue Zip Pouch', () => {
    const seed = createSeedState();
    const clip = DEMO_CLIPS[0];
    const parsed = parseUtterance(clip.transcript, seed.catalog, seed.memoryRules);

    assert.equal(parsed.intent, 'order');
    assert.equal(parsed.customer_name, 'Ritu ji');
    assert.equal(parsed.filtered_banter.length, 1);
    assert.match(parsed.filtered_banter[0], /Kiran/i);
    assert.match(parsed.filtered_banter[0], /blue/i);

    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[0].name, 'Patchwork Tote');
    assert.equal(parsed.items[0].quantity, 2);
    assert.equal(parsed.items[0].lineTotalPaise, 70000);
    assert.equal(parsed.items[1].name, 'Cotton Filling');
    assert.equal(parsed.items[1].quantity, 0.5);
    assert.equal(parsed.items[1].matchedViaMemory, true);
    assert.equal(parsed.items[1].lineTotalPaise, 12000);
    assert.equal(parsed.items.some((i) => i.name === 'Blue Zip Pouch'), false);
    assert.equal(parsed.total_amount, 82000);
    assert.equal(parsed.baaki_amount, 82000);
  });

  it('parses Voice Undo edit ("Ruko, do nahi ek patchwork bag karo") and cancel ("Cancel karo")', () => {
    const seed = createSeedState();
    const editParsed = parseUtterance(DEMO_CLIPS[1].transcript, seed.catalog, seed.memoryRules);
    assert.equal(editParsed.intent, 'edit');
    assert.equal(editParsed.items.length, 1);
    assert.equal(editParsed.items[0].name, 'Patchwork Tote');
    assert.equal(editParsed.items[0].quantity, 1);

    const cancelParsed = parseUtterance('Cancel karo', seed.catalog, seed.memoryRules);
    assert.equal(cancelParsed.intent, 'cancel');
    assert.equal(cancelParsed.items.length, 0);
  });

  it('parses New Draft SKU ("indigo sling bag char sau rupaye, paanch piece")', () => {
    const seed = createSeedState();
    const parsed = parseUtterance(DEMO_CLIPS[2].transcript, seed.catalog, seed.memoryRules);

    assert.equal(parsed.intent, 'draft_sku');
    assert.ok(parsed.draft_sku);
    assert.equal(parsed.draft_sku.name, 'Indigo Sling Bag');
    assert.equal(parsed.draft_sku.pricePaise, 40000);
    assert.equal(parsed.draft_sku.stock, 5);
    assert.equal(parsed.draft_sku.unit, 'pc');
  });

  it('normalizes pao (0.25) and dedh kilo (1.5) and Shop Memory chota bag', () => {
    const seed = createSeedState();
    const pao = parseUtterance('pao kacha cotton aur ek chota bag', seed.catalog, seed.memoryRules);
    assert.equal(pao.items.length, 2);
    assert.equal(pao.items[0].name, 'Cotton Filling');
    assert.equal(pao.items[0].quantity, 0.25);
    assert.equal(pao.items[0].lineTotalPaise, 6000);
    assert.equal(pao.items[1].name, 'Patchwork Tote');
    assert.equal(pao.items[1].quantity, 1);
    assert.equal(pao.total_amount, 41000);

    const dedh = parseUtterance('dedh kilo kacha cotton', seed.catalog, seed.memoryRules);
    assert.equal(dedh.items[0].quantity, 1.5);
    assert.equal(dedh.total_amount, 36000);
  });
});

describe('Deterministic billing, stock deduction, UPI & WhatsApp builders', () => {
  it('handles Out-of-Stock toggle, clamps paid between 0..total, and keeps baaki = total - paid', () => {
    const seed = createSeedState();
    const parsed = parseUtterance(DEMO_CLIPS[0].transcript, seed.catalog, seed.memoryRules);
    let bill: ActiveBill = {
      billId: 'bill-1',
      customerName: parsed.customer_name ?? 'Ritu ji',
      phone: '',
      items: parsed.items,
      paymentStatus: parsed.payment_status,
      paidPaise: parsed.paid_amount,
      baakiPaise: parsed.baaki_amount,
      totalPaise: parsed.total_amount,
      confirmed: false,
      rawTranscript: parsed.raw_text,
      segments: parsed.segments,
      filteredBanter: parsed.filtered_banter,
      memoryMatches: parsed.memory_matches,
    };

    // Set partial payment Rs 500
    bill = setBillPaymentMode(bill, 'custom', 50000);
    assert.equal(bill.paidPaise, 50000);
    assert.equal(bill.baakiPaise, 32000);

    // Mark Patchwork Tote (Rs 700) Out-of-Stock -> total drops to Rs 120, paid clamps to Rs 120, baaki = 0
    bill = toggleBillLineOutOfStock(bill, bill.items[0].id);
    assert.equal(bill.items[0].outOfStock, true);
    assert.equal(bill.totalPaise, 12000);
    assert.equal(bill.paidPaise, 12000);
    assert.equal(bill.baakiPaise, 0);

    // Restore Patchwork Tote -> total Rs 820 again
    bill = toggleBillLineOutOfStock(bill, bill.items[0].id);
    assert.equal(bill.totalPaise, 82000);
    assert.equal(bill.paidPaise + bill.baakiPaise, bill.totalPaise);
  });

  it('confirms bill idempotently once per billId and never drops stock below 0', () => {
    const seed = createSeedState();
    const parsed = parseUtterance(DEMO_CLIPS[0].transcript, seed.catalog, seed.memoryRules);
    const bill: ActiveBill = recalculateBill({
      billId: 'bill-idempotent',
      customerName: 'Ritu ji',
      phone: '',
      items: parsed.items,
      paymentStatus: 'baaki',
      paidPaise: 0,
      baakiPaise: parsed.total_amount,
      totalPaise: parsed.total_amount,
      confirmed: false,
      rawTranscript: parsed.raw_text,
      segments: parsed.segments,
      filteredBanter: parsed.filtered_banter,
      memoryMatches: parsed.memory_matches,
    });

    const first = confirmBillInStore(seed, bill);
    assert.equal(first.alreadyConfirmed, false);
    assert.equal(first.bill.confirmed, true);
    assert.equal(first.state.todayBaakiPaise, 82000);
    assert.equal(
      first.state.catalog.find((c) => c.id === 'item-patchwork-tote')?.stock,
      6,
    );
    assert.equal(
      first.state.catalog.find((c) => c.id === 'item-cotton-filling')?.stock,
      4.5,
    );

    // Second confirm on same billId must be a no-op
    const second = confirmBillInStore(first.state, bill);
    assert.equal(second.alreadyConfirmed, true);
    assert.equal(second.state.todayBaakiPaise, 82000);
    assert.equal(
      second.state.catalog.find((c) => c.id === 'item-patchwork-tote')?.stock,
      6,
    );
  });

  it('deduplicates Draft SKUs and publishes with photo into catalog', () => {
    let state = createSeedState();
    const proposal = { name: 'Indigo Sling Bag', pricePaise: 40000, stock: 5, unit: 'pc' as const };
    const first = upsertDraftSku(state.draftSkus, proposal);
    assert.equal(first.deduplicated, false);
    assert.equal(first.drafts.length, 1);

    const dup = upsertDraftSku(first.drafts, { ...proposal, stock: 6 });
    assert.equal(dup.deduplicated, true);
    assert.equal(dup.drafts.length, 1);
    assert.equal(dup.drafts[0].stock, 6);

    state = { ...state, draftSkus: dup.drafts };
    const published = publishDraftSku(state, dup.draft.id, 'sample://indigo-sling-bag');
    assert.equal(published.draftSkus.length, 0);
    assert.equal(published.catalog.some((c) => c.name === 'Indigo Sling Bag' && c.stock === 6), true);
  });

  it('formats URL-encoded UPI URI and WhatsApp links with/without phone', () => {
    const uri = buildUpiUri('anjali@okaxis', 82000);
    assert.equal(
      uri,
      'upi://pay?pa=anjali%40okaxis&pn=AnjaliCounter&am=820.00&cu=INR',
    );

    assert.equal(sanitizeIndianPhone('+91 98765 43210'), '9876543210');
    assert.equal(sanitizeIndianPhone('098765 43210'), '9876543210');

    const seed = createSeedState();
    const parsed = parseUtterance(DEMO_CLIPS[0].transcript, seed.catalog, seed.memoryRules);
    const bill: ActiveBill = {
      billId: 'bill-wa',
      customerName: 'Ritu ji',
      phone: '+91 98765 43210',
      items: parsed.items,
      paymentStatus: 'baaki',
      paidPaise: 0,
      baakiPaise: 82000,
      totalPaise: 82000,
      confirmed: false,
      rawTranscript: parsed.raw_text,
      segments: parsed.segments,
      filteredBanter: parsed.filtered_banter,
      memoryMatches: parsed.memory_matches,
    };

    const msg = buildWhatsAppBillMessage(bill, 'yourshop@upi');
    assert.match(msg, /Namaste Ritu ji, aapka bill ready hai:/);
    assert.match(msg, /Total: Rs 820\.00/);
    assert.match(msg, /upi:\/\/pay\?pa=yourshop%40upi&pn=AnjaliCounter&am=820\.00&cu=INR/);

    const withPhone = buildWhatsAppUrl('+91 98765 43210', msg);
    assert.ok(withPhone.url.startsWith('https://wa.me/919876543210?text='));

    const withoutPhone = buildWhatsAppUrl('', msg);
    assert.ok(withoutPhone.url.startsWith('https://wa.me/?text='));
  });
});
