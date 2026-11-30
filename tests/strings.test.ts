import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { STR } from '../src/copy/strings.ts';

// Every label, with message builders called on placeholder arguments.
const labels = (node: unknown): string[] => {
  if (typeof node === 'string') return [node];
  if (typeof node === 'function') return labels(node(1, 2, 3, false));
  return Object.entries(node as object).flatMap(([key, value]) =>
    key === 'hi' ? [] : labels(value),
  );
};

describe('on-screen words', () => {
  it('uses standard English, with no Hinglish money words or developer terms', () => {
    // Quoted examples of what a shopkeeper says ("kacha cotton") are allowed to stay Hinglish.
    const banned =
      /\b(baaki|samaan|wapas|pakka|mile|bolke|badlo|dabao|bolo|bhej\w*|gapshap|naam|karo|dekho|likho|suna|aaj|naya|naye|workbench|memory|sku|filtered|side-talk)\b/i;
    const all = labels(STR);
    assert.ok(all.length > 150);
    assert.deepEqual(all.filter((label) => banned.test(label)), []);
  });
});
