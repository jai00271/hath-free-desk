import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { STR } from '../copy/strings';
import { Icon } from './Icons';
import { COLORS, FONT, SHADOWS, SIZES, TYPE } from './theme';

export type SpotlightTargetId = 'queue' | 'dock' | 'ledger' | 'catalogTab';
export type MeasurableView = React.ComponentRef<typeof View>;
export type MeasurableViewRef = React.RefObject<MeasurableView | null>;

interface MeasurableNode {
  measureInWindow?: (
    cb: (x: number, y: number, width: number, height: number) => void,
  ) => void;
  getBoundingClientRect?: () => {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

function measureNode(
  node: MeasurableView | null,
  cb: (x: number, y: number, width: number, height: number) => void,
): void {
  if (!node) return;
  const candidate = node as unknown as MeasurableNode;
  if (typeof candidate.measureInWindow === 'function') {
    candidate.measureInWindow(cb);
    return;
  }
  if (typeof candidate.getBoundingClientRect === 'function') {
    const r = candidate.getBoundingClientRect();
    cb(r.left, r.top, r.width, r.height);
  }
}

export interface SpotlightStep {
  id: SpotlightTargetId;
  title: string;
  description: string;
  tag: string;
}

export const SPOTLIGHT_STEPS: SpotlightStep[] = (
  ['queue', 'dock', 'ledger', 'catalogTab'] as const
).map((id) => ({ id, ...STR.tour.steps[id] }));

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface GuidedSpotlightProps {
  visible: boolean;
  stepIndex: number;
  containerRef: MeasurableViewRef;
  targetRefs: Record<SpotlightTargetId, MeasurableViewRef>;
  onChangeStep: (nextIndex: number) => void;
  onClose: () => void;
}

const PAD = 6;
const CALLOUT_ROOM = 340;

export function GuidedSpotlight({
  visible,
  stepIndex,
  containerRef,
  targetRefs,
  onChangeStep,
  onClose,
}: GuidedSpotlightProps) {
  const [containerSize, setContainerSize] = useState<{ width: number; height: number } | null>(null);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);

  const step = SPOTLIGHT_STEPS[stepIndex] ?? SPOTLIGHT_STEPS[0];

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    const measure = () => {
      const containerNode = containerRef.current;
      const targetNode = targetRefs[step.id]?.current;
      if (!containerNode || !targetNode) return;

      measureNode(containerNode, (cx, cy, cw, ch) => {
        if (cancelled || cw <= 0 || ch <= 0) return;
        setContainerSize({ width: cw, height: ch });

        measureNode(targetNode, (tx, ty, tw, th) => {
          if (cancelled || tw <= 0 || th <= 0) return;
          const padX = step.id === 'catalogTab' ? 2 : PAD;
          const padY = step.id === 'catalogTab' || step.id === 'ledger' ? 2 : PAD;
          const relX = Math.max(4, tx - cx - padX);
          const relY = Math.max(4, ty - cy - padY);
          const maxW = Math.max(40, cw - relX - 4);
          const maxH = Math.max(32, ch - relY - 4);
          setTargetRect({
            x: relX,
            y: relY,
            width: Math.min(tw + padX * 2, maxW),
            height: Math.min(th + padY * 2, maxH),
          });
        });
      });
    };

    const rafId = requestAnimationFrame(measure);
    const retryId = setTimeout(measure, 120);

    let onKeyDown: ((e: KeyboardEvent) => void) | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
        if (e.key === 'ArrowRight' && stepIndex < SPOTLIGHT_STEPS.length - 1) {
          onChangeStep(stepIndex + 1);
        }
        if (e.key === 'ArrowLeft' && stepIndex > 0) {
          onChangeStep(stepIndex - 1);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('resize', measure);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(retryId);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (onKeyDown) window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', measure);
      }
    };
  }, [visible, step.id, stepIndex, containerRef, targetRefs, onChangeStep, onClose]);

  if (!visible || !containerSize || !targetRect) return null;

  const { width: cw, height: ch } = containerSize;
  const rx = targetRect.x;
  const ry = targetRect.y;
  const rw = targetRect.width;
  const rh = targetRect.height;
  const bottomY = Math.min(ch, ry + rh);
  const rightX = Math.min(cw, rx + rw);

  const spaceBelow = ch - bottomY;
  const placeAbove = spaceBelow < CALLOUT_ROOM && ry > CALLOUT_ROOM;
  const isLast = stepIndex === SPOTLIGHT_STEPS.length - 1;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {/* 4-rect dark scrim forming a crisp, sharp cutout around the highlighted part */}
      <View style={[styles.scrim, { top: 0, left: 0, right: 0, height: ry }]} />
      <View style={[styles.scrim, { top: bottomY, left: 0, right: 0, bottom: 0 }]} />
      <View style={[styles.scrim, { top: ry, left: 0, width: rx, height: rh }]} />
      <View style={[styles.scrim, { top: ry, left: rightX, right: 0, height: rh }]} />

      {/* Highlight focus ring around the active major part */}
      <View
        pointerEvents="none"
        style={[
          styles.focusRing,
          {
            top: ry,
            left: rx,
            width: rw,
            height: rh,
          },
        ]}
      />

      {/* Floating callout card explaining what this highlighted part does */}
      <View
        style={[
          styles.callout,
          placeAbove
            ? { bottom: Math.max(12, ch - ry + 12) }
            : { top: Math.max(12, Math.min(ch - CALLOUT_ROOM, bottomY + 12)) },
        ]}
      >
        <View style={styles.calloutHeader}>
          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>
              {stepIndex + 1} / {SPOTLIGHT_STEPS.length} · {step.tag}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={STR.tour.close}
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Icon name="close" size={26} color={COLORS.ink} />
          </Pressable>
        </View>

        <Text style={styles.calloutTitle}>{step.title}</Text>
        <Text style={styles.calloutDesc}>{step.description}</Text>

        <View style={styles.calloutFooter}>
          <View style={styles.dotsRow}>
            {SPOTLIGHT_STEPS.map((s, idx) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={STR.tour.showStep(idx + 1, s.title)}
                onPress={() => onChangeStep(idx)}
                style={styles.dotTarget}
              >
                <View style={[styles.dot, idx === stepIndex && styles.dotActive]} />
              </Pressable>
            ))}
          </View>

          <View style={styles.navBtns}>
            {stepIndex > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => onChangeStep(stepIndex - 1)}
                style={({ pressed }) => [
                  styles.backBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.backBtnText}>{STR.tour.back}</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                style={({ pressed }) => [
                  styles.backBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.backBtnText}>{STR.tour.skip}</Text>
              </Pressable>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (isLast) {
                  onClose();
                } else {
                  onChangeStep(stepIndex + 1);
                }
              }}
              style={({ pressed }) => [
                styles.nextBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.nextBtnText}>
                {isLast ? STR.tour.done : STR.tour.next}
              </Text>
              {!isLast ? (
                <Icon name="arrow-right" size={14} color="#FFFFFF" strokeWidth={2.5} />
              ) : null}
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  scrim: {
    position: 'absolute',
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
  },
  focusRing: {
    position: 'absolute',
    borderRadius: SIZES.radius,
    borderWidth: SIZES.boardEdge,
    borderColor: COLORS.boardYellow,
    backgroundColor: 'transparent',
  },
  callout: {
    position: 'absolute',
    left: 14,
    right: 14,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    padding: 14,
    gap: 8,
    borderWidth: SIZES.boardEdge,
    borderColor: COLORS.boardBlack,
    ...SHADOWS.floating,
  },
  calloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  stepPillText: {
    ...FONT.bold,
    fontSize: TYPE.label,
    color: COLORS.ink,
  },
  closeBtn: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calloutTitle: {
    ...FONT.bold,
    fontSize: TYPE.title,
    color: COLORS.ink,
  },
  calloutDesc: {
    ...FONT.regular,
    fontSize: TYPE.body,
    lineHeight: 26,
    color: COLORS.ink,
  },
  calloutFooter: {
    marginTop: 4,
    gap: 4,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dotTarget: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.hairlineStrong,
  },
  dotActive: {
    width: 26,
    backgroundColor: COLORS.boardBlack,
  },
  navBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  backBtn: {
    flex: 1,
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.hairline,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  nextBtn: {
    flex: 1.4,
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.boardBlack,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
  },
  nextBtnText: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.surface,
  },
  pressed: {
    opacity: 0.82,
  },
});
