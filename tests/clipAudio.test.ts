import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

type FakePlayer = {
  source: unknown;
  listener: ((s: Record<string, unknown>) => void) | null;
  played: boolean;
  removed: boolean;
};
const audio = { players: [] as FakePlayer[] };
(globalThis as any).__audioMock = audio;

// Stub expo-audio and the require()-based asset map so clipAudio.ts loads under node.
const stubs: Record<string, string> = {
  'expo-audio': `const m = globalThis.__audioMock;
    export function createAudioPlayer(source) {
      const p = { source, listener: null, played: false, removed: false };
      m.players.push(p);
      return {
        addListener(_e, fn) { p.listener = fn; return { remove() { p.listener = null; } }; },
        play() { p.played = true; },
        pause() {},
        remove() { p.removed = true; },
      };
    }`,
  './clipAudioFiles.ts': `export const CLIP_AUDIO = { 'clip-a': 1 };`,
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

const { playClipAudio, stopClipAudio, clipStreamStepMs } = await import('../src/voice/clipAudio.ts');

function track() {
  const calls: string[] = [];
  return {
    calls,
    onStart: (ms: number) => calls.push(`start:${ms}`),
    onFail: () => calls.push('fail'),
  };
}

describe('playClipAudio', () => {
  beforeEach(() => {
    stopClipAudio();
    audio.players.length = 0;
  });

  it('reports the remaining time once the recording is playing', () => {
    const t = track();
    playClipAudio('clip-a', t.onStart, t.onFail);
    const p = audio.players[0];
    assert.equal(p.played, true);
    p.listener!({ playing: true, duration: 0, currentTime: 0 }); // web onplay before metadata
    p.listener!({ playing: true, duration: 4, currentTime: 0.5 });
    p.listener?.({ playing: true, duration: 4, currentTime: 0.6 });
    assert.deepEqual(t.calls, ['start:3500']);
  });

  it('falls back to text-only when the clip has no recording', () => {
    const t = track();
    playClipAudio('clip-missing', t.onStart, t.onFail);
    assert.deepEqual(t.calls, ['fail']);
    assert.equal(audio.players.length, 0);
  });

  it('falls back and releases the player when playback errors (e.g. blocked)', () => {
    const t = track();
    playClipAudio('clip-a', t.onStart, t.onFail);
    audio.players[0].listener!({ error: 'NotAllowedError' });
    assert.deepEqual(t.calls, ['fail']);
    assert.equal(audio.players[0].removed, true);
  });

  it('stays silent after stopClipAudio (stop, undo, tab switch, reset)', () => {
    const t = track();
    playClipAudio('clip-a', t.onStart, t.onFail);
    const p = audio.players[0];
    const listener = p.listener!;
    stopClipAudio();
    assert.equal(p.removed, true);
    listener({ playing: true, duration: 4, currentTime: 0 });
    listener({ error: 'aborted' });
    assert.deepEqual(t.calls, []);
  });

  it('stops the previous clip when a new one starts', () => {
    const t = track();
    playClipAudio('clip-a', t.onStart, t.onFail);
    playClipAudio('clip-a', t.onStart, t.onFail);
    assert.equal(audio.players[0].removed, true);
    assert.equal(audio.players[1].removed, false);
  });
});

describe('clipStreamStepMs', () => {
  it('spreads 2-word steps so the last words land as the clip ends', () => {
    // 23 words, 3 shown: 10 steps over 10 s
    assert.equal(clipStreamStepMs(23, 10000), 1000);
    assert.equal(clipStreamStepMs(24, 11000), 1000);
    assert.equal(clipStreamStepMs(3, 500), 500);
  });
});
