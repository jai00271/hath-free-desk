import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { CLIP_AUDIO } from './clipAudioFiles.ts';

// Give up on a recording that has not started by then and stream text-only instead.
export const CLIP_LOAD_TIMEOUT_MS = 2500;

let current: AudioPlayer | null = null;
// Bumped on every stop so callbacks from a stopped clip know they are stale.
let generation = 0;

export function stopClipAudio(): void {
  generation += 1;
  const player = current;
  current = null;
  if (!player) return;
  try {
    player.pause();
    player.remove();
  } catch {
    // Player already released
  }
}

/**
 * Plays a seeded clip's recording. Calls exactly one of onStart(remainingMs) once sound is
 * playing, or onFail() when the clip has no recording or it fails, is blocked, or is too slow.
 * Neither fires after stopClipAudio().
 */
export function playClipAudio(
  clipId: string,
  onStart: (remainingMs: number) => void,
  onFail: () => void,
): void {
  stopClipAudio();
  const source = CLIP_AUDIO[clipId];
  if (source == null) {
    onFail();
    return;
  }
  const myGeneration = generation;
  let settled = false;
  let sub: { remove(): void } | null = null;
  const settle = (ok: boolean, remainingMs = 0) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    sub?.remove();
    if (myGeneration !== generation) return;
    if (ok) {
      onStart(remainingMs);
    } else {
      stopClipAudio();
      onFail();
    }
  };
  const timer = setTimeout(() => settle(false), CLIP_LOAD_TIMEOUT_MS);
  try {
    const player = createAudioPlayer(source, { updateInterval: 100 });
    current = player;
    sub = player.addListener('playbackStatusUpdate', (s) => {
      if (s.error) settle(false);
      else if (s.playing && s.duration > 0) {
        settle(true, Math.max(0, (s.duration - s.currentTime) * 1000));
      }
    });
    player.play();
  } catch {
    settle(false);
  }
}

/** Interval between 2-word streaming steps so the last words land as the clip ends. */
export function clipStreamStepMs(totalWords: number, remainingMs: number, shownWords = 3): number {
  const steps = Math.max(1, Math.ceil((totalWords - shownWords) / 2));
  return remainingMs / steps;
}
