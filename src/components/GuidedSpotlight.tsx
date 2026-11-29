import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Icon } from './Icons';
import { COLORS, SHADOWS, SIZES } from './theme';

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

export const SPOTLIGHT_STEPS: SpotlightStep[] = [
  {
    id: 'queue',
    tag: 'Customer Orders',
    title: 'WhatsApp Voice Notes',
    description:
      'Forwarded customer voice notes land here. Tap any card to turn Hinglish speech into a verified bill and offline UPI QR.',
  },
  {
    id: 'dock',
    tag: 'Hands-Free Input',
    title: 'Push-to-Talk Voice Counter',
    description:
      'Tap to speak orders mid-task (10s max, never always-on). Background workshop banter is stripped out automatically.',
  },
  {
    id: 'ledger',
    tag: 'Deterministic Math',
    title: 'Paid Today & Due (Baaki)',
    description:
      'Confirmed bills update cash collected, unpaid credit (Baaki), and live stock using exact integer math — never LLM math.',
  },
  {
    id: 'catalogTab',
    tag: 'Shop Intelligence',
    title: 'Catalog, Drafts & Nicknames',
    description:
      'Attach photos later to voice-dictated items, adjust stock, and teach local shorthand like "kacha cotton" → Cotton Filling.',
  },
];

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
  const placeAbove = spaceBelow < 210 && ry > 190;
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
            : { top: Math.min(ch - 210, bottomY + 12) },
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
            accessibilityLabel="Close visual guide"
            onPress={onClose}
            hitSlop={8}
            style={styles.closeBtn}
          >
            <Icon name="close" size={16} color={COLORS.inkSecondary} />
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
                accessibilityLabel={`Highlight part ${idx + 1}: ${s.title}`}
                onPress={() => onChangeStep(idx)}
                hitSlop={6}
                style={[
                  styles.dot,
                  idx === stepIndex && styles.dotActive,
                ]}
              />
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
                <Text style={styles.backBtnText}>Back</Text>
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
                <Text style={styles.backBtnText}>Skip</Text>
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
                {isLast ? 'Got It' : 'Next'}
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
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  focusRing: {
    position: 'absolute',
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#34D399',
    backgroundColor: 'transparent',
  },
  callout: {
    position: 'absolute',
    left: 14,
    right: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 15,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.hairline,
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
    borderRadius: SIZES.radiusPill,
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calloutTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.2,
  },
  calloutDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkSecondary,
    fontWeight: '500',
  },
  calloutFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.hairlineStrong,
  },
  dotActive: {
    width: 22,
    backgroundColor: COLORS.primary,
  },
  navBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  nextBtn: {
    minHeight: 38,
    paddingHorizontal: 15,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    justifyContent: 'center',
  },
  nextBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.82,
  },
});
