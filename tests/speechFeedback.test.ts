import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

type SpeakCall = { text: string; options: Record<string, any> };
const speech = { calls: [] as SpeakCall[], stops: 0 };
(globalThis as any).__speechMock = speech;

// Stub the native modules speechFeedback.ts imports so it loads under node.
const stubs: Record<string, string> = {
  'expo-speech': `const m = globalThis.__speechMock;
    export function speak(text, options = {}) { m.calls.push({ text, options }); }
    export function stop() { m.stops += 1; }`,
  'react-native': `export const Platform = { OS: 'web' };`,
  'expo-haptics': `export const ImpactFeedbackStyle = {}; export const NotificationFeedbackType = {};`,
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    const source = stubs[specifier];
    if (source) {
      return { url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { speakConfirmation, stopAllSpeech } = await import('../src/voice/speechFeedback.ts');

describe('speakConfirmation — single spoken confirmation', () => {
  beforeEach(() => {
    speech.calls.length = 0;
    speech.stops = 0;
  });

  it('does not re-speak in en-IN when our own stop interrupts hi-IN (3.2 s cutoff)', () => {
    let doneCount = 0;
    speakConfirmation('Ritu ji, total Rs 820.00', () => doneCount++);
    assert.equal(speech.calls.length, 1);
    const first = speech.calls[0].options;
    assert.equal(first.language, 'hi-IN');

    first.onStart();
    stopAllSpeech(); // cutoff timer
    first.onError(new Error('interrupted')); // web reports cancel() as an error

    assert.equal(speech.calls.length, 1, 'cancelled confirmation must not be replayed');
    assert.equal(doneCount, 0, 'stale callback must not fire onDone');
  });

  it('does not replay the old text when a new confirmation replaces an in-flight one', () => {
    speakConfirmation('old text');
    const old = speech.calls[0].options;
    speakConfirmation('new text');
    old.onError(new Error('canceled'));

    assert.deepEqual(
      speech.calls.map((c) => c.text),
      ['old text', 'new text'],
    );
  });

  it('still falls back to en-IN when hi-IN genuinely fails to start', () => {
    let doneCount = 0;
    speakConfirmation('Meena ji, Rs 880 Baaki', () => doneCount++);
    speech.calls[0].options.onError(new Error('language-unavailable'));

    assert.equal(speech.calls.length, 2);
    const fallback = speech.calls[1];
    assert.equal(fallback.text, 'Meena ji, Rs 880 Baaki');
    assert.equal(fallback.options.language, 'en-IN');

    fallback.options.onDone();
    assert.equal(doneCount, 1);
  });
});
