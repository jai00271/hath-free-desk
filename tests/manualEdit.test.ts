import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addBillLine,
  buildUpiUri,
  confirmBillInStore,
  getBillStockShortages,
  newBillLine,
  parseQuantityInput,
  recalculateBill,
  setBillPaymentMode,
  toggleBillLineOutOfStock,
  updateBillLineQuantity,
} from '../src/core/billing.ts';
import { parseUtterance } from '../src/core/parser.ts';
import { createSeedState, DEMO_CLIPS } from '../src/core/seed.ts';
import { searchStock } from '../src/components/view.ts';
import type { ActiveBill } from '../src/core/types.ts';

const seed = createSeedState();
const item = (id: string) => seed.catalog.find((c) => c.id === id)!;
const tote = item('item-patchwork-tote'); // ₹350, 8 pc
const cushion = item('item-cushion-cover'); // ₹280, 10 pc
const cotton = item('item-cotton-filling'); // ₹240/kg, 5 kg
const parse = (text: string) => parseUtterance(text, seed.catalog, seed.memoryRules);

const draft = (text = '2 tote'): ActiveBill =>
  recalculateBill({
    billId: 'bill-manual',
    customerName: 'Ritu ji',
    phone: '',
    items: parse(text).items,
    paymentStatus: 'baaki',
    paidPaise: 0,
    baakiPaise: 0,
    totalPaise: 0,
    confirmed: false,
    rawTranscript: text,
    segments: [],
    filteredBanter: [],
    memoryMatches: [],
  });

describe('add an item by hand', () => {
  it('appends a new item with one step: 1 piece or 0.5 kg', () => {
    const before = draft();
    const bill = addBillLine(addBillLine(before, newBillLine(cushion)), newBillLine(cotton));
    assert.deepEqual(
      bill.items.map((l) => [l.name, l.quantity, l.lineTotalPaise]),
      [
        ['Patchwork Tote', 2, 70000],
        ['Block-Print Cushion Cover', 1, 28000],
        ['Cotton Filling', 0.5, 12000],
      ],
    );
    assert.equal(bill.totalPaise, 110000);
    assert.equal(bill.baakiPaise, 110000);
    assert.equal(new Set(bill.items.map((l) => l.id)).size, 3);
    assert.equal(before.items.length, 1, 'the earlier bill stays intact for undo');
  });

  it('raises the quantity of an item already on the bill, keeping its line and price', () => {
    const before = draft();
    const bill = addBillLine(before, { ...newBillLine(tote), unitPricePaise: 99900 });
    assert.equal(bill.items.length, 1);
    assert.equal(bill.items[0].id, before.items[0].id);
    assert.equal(bill.items[0].quantity, 3);
    assert.equal(bill.totalPaise, 105000);
  });

  it('brings an out-of-stock line back with only the added quantity', () => {
    const before = draft();
    const out = toggleBillLineOutOfStock(before, before.items[0].id);
    const bill = addBillLine(out, newBillLine(tote));
    assert.equal(bill.items[0].outOfStock, false);
    assert.equal(bill.items[0].quantity, 1);
    assert.equal(bill.totalPaise, 35000);
  });

  it('keeps a fully paid bill paid and a part payment unchanged', () => {
    const paid = addBillLine(setBillPaymentMode(draft(), 'paid'), newBillLine(cushion));
    assert.equal(paid.paidPaise, 98000);
    assert.equal(paid.baakiPaise, 0);
    assert.equal(paid.paymentStatus, 'paid');

    const part = addBillLine(setBillPaymentMode(draft(), 'custom', 20000), newBillLine(cushion));
    assert.equal(part.paidPaise, 20000);
    assert.equal(part.baakiPaise, 78000);
    assert.equal(part.paymentStatus, 'partial');
    assert.match(buildUpiUri('shop@upi', part.baakiPaise), /am=780\.00/);
  });

  it('flags a shortage, deducts stock on confirm, and refuses a confirmed bill', () => {
    const bill = addBillLine(draft('8 tote'), newBillLine(tote));
    assert.deepEqual(getBillStockShortages(seed.catalog, bill), { [bill.items[0].id]: 8 });
    const done = confirmBillInStore(seed, addBillLine(draft(), newBillLine(cotton)));
    assert.equal(done.state.catalog.find((c) => c.id === cotton.id)!.stock, 4.5);
    assert.equal(addBillLine(done.bill, newBillLine(cushion)), done.bill);
  });
});

describe('type an exact quantity', () => {
  it('accepts decimals for weight and whole numbers for pieces', () => {
    assert.equal(parseQuantityInput('7.5', 'kg'), 7.5);
    assert.equal(parseQuantityInput(' .25 ', 'kg'), 0.25);
    assert.equal(parseQuantityInput('2.', 'kg'), 2);
    assert.equal(parseQuantityInput('12', 'pc'), 12);
    assert.equal(parseQuantityInput('9999', 'pc'), 9999);
  });

  it('rejects zero, negative, too small, too large and garbage', () => {
    for (const raw of ['', ' ', '0', '-1', 'abc', '1e3', '2,5', '7.5 kg', '10000', 'Infinity']) {
      assert.equal(parseQuantityInput(raw, 'kg'), null, raw);
      assert.equal(parseQuantityInput(raw, 'pc'), null, raw);
    }
    for (const raw of ['2.5', '1.0']) assert.equal(parseQuantityInput(raw, 'pc'), null, raw);
    for (const raw of ['0.1', '0.00', '1.234', '1.2.3', '.']) {
      assert.equal(parseQuantityInput(raw, 'kg'), null, raw);
    }
  });

  it('updates totals, payment and shortage from the typed number', () => {
    const before = draft('1 kg cotton');
    const bill = updateBillLineQuantity(before, before.items[0].id, 7.5);
    assert.equal(bill.totalPaise, 180000);
    assert.equal(bill.baakiPaise, 180000);
    assert.deepEqual(getBillStockShortages(seed.catalog, bill), { [bill.items[0].id]: 5 });

    const part = setBillPaymentMode(bill, 'custom', 100000);
    const less = updateBillLineQuantity(part, part.items[0].id, 2);
    assert.equal(less.totalPaise, 48000);
    assert.equal(less.paidPaise, 48000);
    assert.equal(less.baakiPaise, 0);
    assert.deepEqual(getBillStockShortages(seed.catalog, less), {});
  });
});

describe('add to an open bill by words', () => {
  it('marks additions typed or spoken', () => {
    for (const text of [
      'Add 1 cushion cover',
      'please add 2 more pouches',
      'Also add half a kilo of cotton',
      'ek cushion cover bhi jod do',
      'aur ek tote jod do.',
      'cotton aadha kilo bhi add karo',
      'Add 1 tote to the bill',
    ]) {
      const parsed = parse(text);
      assert.equal(parsed.intent, 'order', text);
      assert.equal(parsed.add_to_bill, true, text);
      assert.equal(parsed.items.length, 1, text);
    }
  });

  it('leaves plain orders and new bills alone', () => {
    for (const text of [
      '2 patchwork bag, Ritu ji',
      'ek pouch dena',
      "Make Ritu ji's bill: two patchwork bags, and add half a kilo of raw cotton.",
      DEMO_CLIPS[0].transcript,
      ...seed.queue.map((card) => card.transcript),
    ]) {
      assert.equal(parse(text).add_to_bill, false, text);
    }
  });

  it('extends the bill with the parsed quantities', () => {
    const bill = parse('Add 1 cushion cover and 2 tote').items.reduce(addBillLine, draft());
    assert.deepEqual(
      bill.items.map((l) => [l.name, l.quantity]),
      [
        ['Patchwork Tote', 4],
        ['Block-Print Cushion Cover', 1],
      ],
    );
    assert.equal(bill.totalPaise, 168000);
  });
});

describe('add-item search', () => {
  it('matches names and other names, and lists everything when empty', () => {
    assert.equal(searchStock(seed.catalog, '  ').length, seed.catalog.length);
    assert.deepEqual(searchStock(seed.catalog, 'RUI').map((c) => c.id), [cotton.id]);
    assert.deepEqual(searchStock(seed.catalog, 'cushion').map((c) => c.id), [cushion.id]);
    assert.deepEqual(searchStock(seed.catalog, 'zzz'), []);
  });
});
