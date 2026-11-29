import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform } from 'react-native';

function useReduceMotion(): boolean {
  // No motion until the setting is known.
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/**
 * Split-flap state change: when `stateKey` changes, three lines drop into place
 * one after another (~190 ms). Under reduce motion the new state cuts in.
 */
export function useFlip(stateKey: string) {
  const reduceMotion = useReduceMotion();
  const lines = useRef([0, 1, 2].map(() => new Animated.Value(1))).current;
  const previousKey = useRef(stateKey);

  useLayoutEffect(() => {
    if (previousKey.current === stateKey) return;
    previousKey.current = stateKey;
    if (reduceMotion) return;
    lines.forEach((value) => value.setValue(0));
    const flip = Animated.stagger(
      30,
      lines.map((value) =>
        Animated.timing(value, {
          toValue: 1,
          duration: 130,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ),
    );
    flip.start();
    return () => {
      flip.stop();
      lines.forEach((value) => value.setValue(1));
    };
  }, [stateKey, reduceMotion, lines]);

  return lines.map((value) => ({
    opacity: value,
    transform: [
      { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
    ],
  }));
}
