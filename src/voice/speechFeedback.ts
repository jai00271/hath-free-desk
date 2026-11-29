import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';

// Bumped on every stop so callbacks from a cancelled utterance know they are stale.
// (On web, cancel() surfaces as onError with no usable error code.)
let speechGeneration = 0;

export function stopAllSpeech(): void {
  speechGeneration += 1;
  try {
    Speech.stop();
  } catch {
    // Ignore if speech engine is already idle or unavailable
  }
}

export function speakConfirmation(text: string, onDone?: () => void): void {
  stopAllSpeech();
  if (!text.trim()) {
    onDone?.();
    return;
  }
  const generation = speechGeneration;
  const isCurrent = () => generation === speechGeneration;
  const done = () => {
    if (isCurrent()) onDone?.();
  };
  let started = false;
  try {
    Speech.speak(text, {
      language: 'hi-IN',
      rate: 1.0,
      pitch: 1.0,
      onStart: () => {
        started = true;
      },
      onDone: done,
      onStopped: done,
      onError: () => {
        // Fall back to en-IN only when hi-IN genuinely failed to start,
        // never after we cancelled it (cutoff timer, new confirmation, etc.).
        if (started || !isCurrent()) {
          done();
          return;
        }
        try {
          Speech.speak(text, {
            language: 'en-IN',
            rate: 1.0,
            onDone: done,
            onStopped: done,
            onError: done,
          });
        } catch {
          done();
        }
      },
    });
  } catch {
    onDone?.();
  }
}

// Hard maximum for a spoken confirmation; normally speech ends on its own first.
export const CONFIRMATION_MAX_MS = 6000;

// Speaks a confirmation and calls onEnd exactly once: when speech finishes, or at the cap
// (which stops speech). Returns a cancel function that clears the cap timer.
export function speakConfirmationCapped(text: string, onEnd: () => void): () => void {
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    onEnd();
  };
  const timer = setTimeout(() => {
    stopAllSpeech();
    end();
  }, CONFIRMATION_MAX_MS);
  speakConfirmation(text, end);
  return () => {
    ended = true;
    clearTimeout(timer);
  };
}

export function triggerHaptic(kind: 'tap' | 'record' | 'success' | 'warning'): void {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'tap') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (kind === 'record') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else if (kind === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  } catch {
    // Haptics optional on simulators
  }
}
