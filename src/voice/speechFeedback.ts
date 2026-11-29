import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';

export function stopAllSpeech(): void {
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
  try {
    Speech.speak(text, {
      language: 'hi-IN',
      rate: 1.0,
      pitch: 1.0,
      onDone: () => onDone?.(),
      onStopped: () => onDone?.(),
      onError: () => {
        try {
          Speech.speak(text, {
            language: 'en-IN',
            rate: 1.0,
            onDone: () => onDone?.(),
            onStopped: () => onDone?.(),
            onError: () => onDone?.(),
          });
        } catch {
          onDone?.();
        }
      },
    });
  } catch {
    onDone?.();
  }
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
