import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState, DEMO_CLIPS } from '../src/core/seed.ts';
import { parseUtterance } from '../src/core/parser.ts';
import {
  buildUpiUri,
  buildWhatsAppBillMessage,
  buildWhatsAppUrl,
  confirmBillInStore,
  getBillStockShortages,
  publishDraftSku,
  recalculateBill,
  removeBillLine,
  sanitizeIndianPhone,
  setBillPaymentMode,
  toggleBillLineOutOfStock,
  updateBillLineQuantity,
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
    assert.match(msg, /Paid: Rs 0\.00\nDue: Rs 820\.00/);
    assert.match(msg, /upi:\/\/pay\?pa=yourshop%40upi&pn=AnjaliCounter&am=820\.00&cu=INR/);

    const withPhone = buildWhatsAppUrl('+91 98765 43210', msg);
    assert.ok(withPhone.url.startsWith('https://wa.me/919876543210?text='));

    const withoutPhone = buildWhatsAppUrl('', msg);
    assert.ok(withoutPhone.url.startsWith('https://wa.me/?text='));
  });

  it('regression: fixes M1-M12, B4, U6, U7, U11, P2 from independent QA report', () => {
    const seed = createSeedState();

    // M1: Orders starting with "arey" or "suno" must NOT be dropped as banter
    const m1a = parseUtterance('arey ek tote dena Mehta ji ko', seed.catalog, seed.memoryRules);
    assert.equal(m1a.intent, 'order');
    assert.equal(m1a.customer_name, 'Mehta ji');
    assert.equal(m1a.total_amount, 35000);
    assert.equal(m1a.filtered_banter.length, 0);

    const m1b = parseUtterance(
      'suno, 2 cushion cover pack karo Verma ji ke liye',
      seed.catalog,
      seed.memoryRules,
    );
    assert.equal(m1b.total_amount, 56000);
    assert.equal(m1b.customer_name, 'Verma ji');

    // M2: Inline self-correction inside a new order replaces instead of summing
    const m2 = parseUtterance('do tote nahi teen tote, Mehta ji', seed.catalog, seed.memoryRules);
    assert.equal(m2.intent, 'order');
    assert.equal(m2.items.length, 1);
    assert.equal(m2.items[0].quantity, 3);
    assert.equal(m2.total_amount, 105000);

    // M3: Negation excludes negated item
    const m3 = parseUtterance(
      'cushion cover nahi chahiye, sirf 2 tote',
      seed.catalog,
      seed.memoryRules,
    );
    assert.equal(m3.items.length, 1);
    assert.equal(m3.items[0].name, 'Patchwork Tote');
    assert.equal(m3.total_amount, 70000);

    // M4: Published multi-word draft SKU generates tail alias ("cookies dabba")
    let bakerState = seed;
    const draft = upsertDraftSku(bakerState.draftSkus, {
      name: 'Atta Cookies Dabba',
      pricePaise: 25000,
      stock: 10,
      unit: 'pc',
    });
    bakerState = publishDraftSku(
      { ...bakerState, draftSkus: draft.drafts },
      draft.draft.id,
      'sample://cookies',
    );
    const m4 = parseUtterance('do cookies dabba, 300 de diye', bakerState.catalog, bakerState.memoryRules);
    assert.equal(m4.items.length, 1);
    assert.equal(m4.total_amount, 50000);
    assert.equal(m4.paid_amount, 30000);
    assert.equal(m4.baaki_amount, 20000);

    // M5: "ek pouch hata do" removes that item (intent=edit, removeRequested=true) instead of cancelling bill
    const m5 = parseUtterance('ek pouch hata do', seed.catalog, seed.memoryRules);
    assert.equal(m5.intent, 'edit');
    assert.equal(m5.items.length, 1);
    assert.equal(m5.items[0].name, 'Blue Zip Pouch');
    assert.equal(m5.items[0].removeRequested, true);

    // B4: Bare "undo" and "ruko ruko" classify as undo
    assert.equal(parseUtterance('undo', seed.catalog, seed.memoryRules).intent, 'undo');
    assert.equal(parseUtterance('ruko ruko', seed.catalog, seed.memoryRules).intent, 'undo');

    // M7 & U11 & M8: pc min qty is 1 (never 0.25), removeBillLine drops line, getBillStockShortages flags oversell
    let testBill: ActiveBill = recalculateBill({
      billId: 'bill-m7',
      customerName: 'Mehta ji',
      phone: '',
      items: parseUtterance('1 tote aur 1 pouch', seed.catalog, seed.memoryRules).items,
      paymentStatus: 'baaki',
      paidPaise: 0,
      baakiPaise: 53000,
      totalPaise: 53000,
      confirmed: false,
      rawTranscript: '',
      segments: [],
      filteredBanter: [],
      memoryMatches: [],
    });
    testBill = updateBillLineQuantity(testBill, testBill.items[0].id, 0);
    assert.equal(testBill.items[0].quantity, 1);
    const oversellBill = updateBillLineQuantity(testBill, testBill.items[0].id, 12);
    assert.equal(getBillStockShortages(seed.catalog, oversellBill)[oversellBill.items[0].id], 8);
    const removed = removeBillLine(testBill, testBill.items[1].id);
    assert.equal(removed.items.length, 1);
    assert.equal(removed.totalPaise, 35000);

    // M9: grams, paav, saadhe teen kilo
    const m9a = parseUtterance('cotton 250 gram', seed.catalog, seed.memoryRules);
    assert.equal(m9a.items[0].quantity, 0.25);
    assert.equal(m9a.total_amount, 6000);
    const m9b = parseUtterance('paav kilo rui', seed.catalog, seed.memoryRules);
    assert.equal(m9b.items[0].quantity, 0.25);
    const m9c = parseUtterance('saadhe teen kilo cotton', seed.catalog, seed.memoryRules);
    assert.equal(m9c.items[0].quantity, 3.5);
    assert.equal(m9c.total_amount, 84000);

    // M10: >100 qty, Hindi >10 (gyarah, bees), trailing qty, zero rejection
    assert.equal(parseUtterance('150 cushion cover', seed.catalog, seed.memoryRules).items[0].quantity, 150);
    assert.equal(parseUtterance('gyarah cushion cover', seed.catalog, seed.memoryRules).items[0].quantity, 11);
    assert.equal(parseUtterance('bees jute box', seed.catalog, seed.memoryRules).items[0].quantity, 20);
    assert.equal(parseUtterance('tote 3', seed.catalog, seed.memoryRules).items[0].quantity, 3);
    assert.equal(parseUtterance('0 tote', seed.catalog, seed.memoryRules).items.length, 0);
    assert.equal(parseUtterance('zero tote', seed.catalog, seed.memoryRules).items.length, 0);

    // M11: price question does not create a bill
    const m11 = parseUtterance('pouch ka rate kya hai', seed.catalog, seed.memoryRules);
    assert.equal(m11.intent, 'query');
    assert.equal(m11.total_amount, 0);

    // M12: "500 rupaye diye" and "UPI se payment ho gaya"
    const m12a = parseUtterance('teen tote, 500 rupaye diye', seed.catalog, seed.memoryRules);
    assert.equal(m12a.paid_amount, 50000);
    assert.equal(m12a.baaki_amount, 55000);
    const m12b = parseUtterance('ek pouch, UPI se payment ho gaya', seed.catalog, seed.memoryRules);
    assert.equal(m12b.payment_status, 'paid');
    assert.equal(m12b.baaki_amount, 0);

    // U6: Honorifics & filler word exclusion
    assert.equal(parseUtterance('Gupta aunty ke liye ek tote', seed.catalog, seed.memoryRules).customer_name, 'Gupta aunty');
    assert.equal(parseUtterance('theek hai ji ek tote', seed.catalog, seed.memoryRules).customer_name, null);
    assert.equal(parseUtterance('Achha ji ek tote', seed.catalog, seed.memoryRules).customer_name, null);

    // U7: Strict Indian 10-digit phone normalization
    assert.equal(sanitizeIndianPhone('091-98200-12345'), '9820012345');
    assert.equal(sanitizeIndianPhone('0091 98200 12345'), '9820012345');
    assert.equal(sanitizeIndianPhone('98200123456'), '');
    assert.equal(sanitizeIndianPhone('+1 415 555 0100'), '');

    // P2: Preserve acronym ORS in Draft SKU title casing
    const p2 = parseUtterance('Naya item save karo, ORS packet 21.50 rupaye, 10 piece', seed.catalog, seed.memoryRules);
    assert.equal(p2.draft_sku?.name, 'ORS Packet');
  });
});
