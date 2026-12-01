// Typed (or dictated, e.g. Wispr Flow) spellings of orders and corrections.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../src/core/seed.ts';
import { parseUtterance } from '../src/core/parser.ts';

const seed = createSeedState();
const parse = (text: string) => parseUtterance(text, seed.catalog, seed.memoryRules);
// "item-patchwork-tote" x2 -> "tote:2"; a removal reads "pouch:remove"
const lines = (text: string) =>
  parse(text)
    .items.map((i) => `${i.itemId.split('-').pop()}:${i.removeRequested ? 'remove' : i.quantity}`)
    .sort()
    .join(' ');

describe('typed and dictated orders', () => {
  const orders: Array<[string, string]> = [
    // units
    ['2 Kg. cotton', 'filling:2'],
    ['2 kgs cotton', 'filling:2'],
    ['2 kilos of cotton', 'filling:2'],
    ['2 kilograms of cotton filling', 'filling:2'],
    ['500 g of cotton', 'filling:0.5'],
    ['1/2 kg cotton', 'filling:0.5'],
    ['½ kg cotton', 'filling:0.5'],
    ['1½ kg cotton', 'filling:1.5'],
    ['1 1/2 kg cotton', 'filling:1.5'],
    ['half a kg cotton', 'filling:0.5'],
    ['one and a half kg cotton', 'filling:1.5'],
    ['quarter kilo cotton', 'filling:0.25'],
    // counts
    ['2 pcs tote', 'tote:2'],
    ['3 pieces of pouch', 'pouch:3'],
    ['2 x tote bag', 'tote:2'],
    ['2x pouch', 'pouch:2'],
    ['Pouch x 3', 'pouch:3'],
    ['Cotton: 2 kg, Pouch: 3', 'filling:2 pouch:3'],
    ['Tote - 2, Cushion cover - 4', 'cover:4 tote:2'],
    ['Add 2 more pouches', 'pouch:2'],
    // English names, plurals, number words
    ['Five pouches and two totes', 'pouch:5 tote:2'],
    ['2 table runners', 'runner:2'],
    ['3 jute bangle boxes', 'box:3'],
    ['2 block printed cushion covers', 'cover:2'],
    ['2 Block-Print Cushion Covers', 'cover:2'],
    ['2 patchwork tote-bags', 'tote:2'],
    ['Two patchwork bags and one blue zipper pouch.', 'pouch:1 tote:2'],
    [
      "Make Ritu ji's bill: two patchwork bags at ₹350 each, and add half a kilo of raw cotton.",
      'filling:0.5 tote:2',
    ],
    // Shop Memory counted once
    ['Meena-ji ka regular pouch aur 2 tote bag.', 'pouch:1 tote:2'],
    ['Please keep two totes and Meena ji’s regular pouch.', 'pouch:1 tote:2'],
    // a price is never a quantity
    ['2 ₹350 wale tote', 'tote:2'],
    ['Patchwork bags 350 each', 'tote:1'],
    ['2 totes 350 each', 'tote:2'],
    // side-talk and refusals
    [
      'Ritu ji ka bill bana do, 2 patchwork bag, arey Kiran woh blue wala thaan peeche rakh de, and half kg kacha cotton.',
      'filling:0.5 tote:2',
    ],
    ["2 totes. Don't add the cushion cover.", 'tote:2'],
    ['2 totes. Do not add the cushion cover.', 'tote:2'],
  ];
  for (const [text, expected] of orders) {
    it(text, () => {
      assert.equal(parse(text).intent, 'order');
      assert.equal(lines(text), expected);
    });
  }

  it('reads the customer from "Meena-ji"', () => {
    assert.equal(parse('Meena-ji ke liye 1 tote').customer_name, 'Meena ji');
  });
});

describe('typed payment wording', () => {
  const cases: Array<[string, number]> = [
    ['3 tote. Paid ₹500.', 50000],
    ['3 tote, paid 500 rupees', 50000],
    ['10 tote, ₹1,500 paid.', 150000],
    ['1 pouch, not paid yet.', 0],
    ['1 pouch, will be paid later.', 0],
    ['1 pouch, payment done.', 18000],
    ['1 pouch. I have paid via UPI.', 18000],
  ];
  for (const [text, paid] of cases) {
    it(text, () => assert.equal(parse(text).paid_amount, paid));
  }
});

describe('typed price questions, new items and corrections', () => {
  it('does not bill an English price question', () => {
    for (const text of ['What is the price of the pouch?', "What's the rate for a table runner?"]) {
      assert.equal(parse(text).intent, 'query', text);
    }
  });

  it('saves a new item without the price or photo note in its name', () => {
    for (const text of [
      'New item: Indigo Sling Bag, ₹400, 5 pieces. Photo later.',
      'Save a new item, indigo sling bag, Rs. 400, 5 pcs, I will add the photo later.',
      'New item indigo sling bag 400 rupees 5 pieces',
      'New item, indigo sling bag, ₹400/-, 5 pieces, add photo later',
    ]) {
      assert.deepEqual(
        parse(text).draft_sku,
        { name: 'Indigo Sling Bag', pricePaise: 40000, stock: 5, unit: 'pc' },
        text,
      );
    }
  });

  const edits: Array<[string, string]> = [
    ['Make the cotton 3 kg.', 'filling:3'],
    ['Change the patchwork bag to 1.', 'tote:1'],
    ['Update pouch quantity to 4', 'pouch:4'],
    ['Cotton 3 kg kar do.', 'filling:3'],
    ['Pouch 2 karo', 'pouch:2'],
    ['Ruko, 2 nahi, 1 patchwork bag karo.', 'tote:1'],
    ['2 nahi, 1 patchwork bag karo.', 'tote:1'],
    ['Remove the pouch.', 'pouch:remove'],
    ['Please delete the cotton', 'filling:remove'],
    ['Pouch remove karo', 'pouch:remove'],
  ];
  for (const [text, expected] of edits) {
    it(text, () => {
      assert.equal(parse(text).intent, 'edit');
      assert.equal(lines(text), expected);
    });
  }

  it('cancels on English wording', () => {
    for (const text of ['Cancel the bill.', 'Cancel.', 'Cancel this order']) {
      assert.equal(parse(text).intent, 'cancel', text);
    }
  });

  it('keeps a new order as an order when it only looks like a correction', () => {
    for (const text of ['Please make 2 tote bags for Ritu ji', '2 tote pack kar do', 'bill: tote 2 kar do']) {
      assert.equal(parse(text).intent, 'order', text);
    }
    // an unknown item never removes or cancels anything
    assert.equal(parse('Remove the oil.').items.length, 0);
    assert.equal(parse('Remove the oil.').intent, 'order');
  });
});
