import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  boardKind,
  isFullyPaid,
  money,
  payChoice,
  quickFixLine,
  shortItemName,
} from '../src/components/view.ts';
import type { BillLineItem } from '../src/core/types.ts';

const line = (over: Partial<BillLineItem>): BillLineItem => ({
  id: 'l1',
  itemId: 'i1',
  name: 'Patchwork Tote',
  quantity: 2,
  unit: 'pc',
  unitPricePaise: 35000,
  lineTotalPaise: 70000,
  outOfStock: false,
  matchedViaMemory: false,
  ...over,
});

describe('station board and bill sheet display rules', () => {
  it('formats whole rupees without decimals and keeps real paise', () => {
    assert.equal(money(82000), '₹820');
    assert.equal(money(82050), '₹820.50');
    assert.equal(money(0), '₹0');
  });

  it('shows the live mic above everything else, then the parse, then the bill', () => {
    const bill = { billId: 'b1', confirmed: false };
    const base = { isRecording: false, isStreaming: false, bill, unsentBillId: null };
    assert.equal(boardKind({ ...base, isRecording: true, isStreaming: true }), 'listening');
    assert.equal(boardKind({ ...base, isStreaming: true }), 'working');
    assert.equal(boardKind(base), 'ready');
    assert.equal(boardKind({ ...base, bill: null }), 'idle');
  });

  it('never says "sent" for a bill whose WhatsApp did not open', () => {
    const bill = { billId: 'b1', confirmed: true };
    const base = { isRecording: false, isStreaming: false, bill };
    assert.equal(boardKind({ ...base, unsentBillId: null }), 'sent');
    assert.equal(boardKind({ ...base, unsentBillId: 'b1' }), 'locked');
    assert.equal(boardKind({ ...base, unsentBillId: 'other' }), 'sent');
  });

  it('does not call an empty bill paid', () => {
    assert.equal(isFullyPaid({ totalPaise: 0, baakiPaise: 0 }), false);
    assert.equal(isFullyPaid({ totalPaise: 82000, baakiPaise: 0 }), true);
    assert.equal(isFullyPaid({ totalPaise: 82000, baakiPaise: 100 }), false);
  });

  it('keeps "Thode mile" selected while its amount passes through 0 or the full total', () => {
    assert.equal(payChoice(82000, 0, false), 'baaki');
    assert.equal(payChoice(82000, 82000, false), 'paid');
    assert.equal(payChoice(82000, 40000, false), 'part');
    assert.equal(payChoice(82000, 0, true), 'part');
    assert.equal(payChoice(82000, 82000, true), 'part');
  });

  it('offers the quick chip only for an in-stock counted line above one', () => {
    assert.equal(quickFixLine([line({})])?.id, 'l1');
    assert.equal(quickFixLine([line({ quantity: 1 })]), null);
    assert.equal(quickFixLine([line({ unit: 'kg', quantity: 2 })]), null);
    assert.equal(quickFixLine([line({ outOfStock: true })]), null);
    assert.equal(shortItemName('Patchwork Tote'), 'tote');
  });
});
