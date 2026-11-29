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

describe('speakConfirmationCapped — cutoff is a 6 s safety cap', async () => {
  const { mock } = await import('node:test');
  const { speakConfirmationCapped, CONFIRMATION_MAX_MS } = await import('../src/voice/speechFeedback.ts');

  beforeEach(() => {
    speech.calls.length = 0;
    speech.stops = 0;
    mock.timers.enable({ apis: ['setTimeout'] });
  });

  it('caps at 6000 ms', () => {
    assert.equal(CONFIRMATION_MAX_MS, 6000);
    let ended = 0;
    speakConfirmationCapped('Ritu ji, total Rs 820.00, ₹820.00 Baaki.', () => ended++);
    const stopsAfterStart = speech.stops;
    mock.timers.tick(5999);
    assert.equal(ended, 0, 'must not cut off before 6 s');
    assert.equal(speech.stops, stopsAfterStart);
    mock.timers.tick(1);
    assert.equal(ended, 1);
    assert.equal(speech.stops, stopsAfterStart + 1, 'cap stops speech');
    mock.timers.reset();
  });

  it('ends as soon as speech finishes, without waiting for the cap', () => {
    let ended = 0;
    speakConfirmationCapped('Ritu ji, total Rs 820.00', () => ended++);
    const stopsAfterStart = speech.stops;
    mock.timers.tick(4000);
    speech.calls[0].options.onDone();
    assert.equal(ended, 1, 'speaking state cleared on natural finish');
    mock.timers.tick(10000);
    assert.equal(ended, 1, 'cap timer cleared');
    assert.equal(speech.stops, stopsAfterStart, 'no cutoff after natural finish');
    mock.timers.reset();
  });
});
