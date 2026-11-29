import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TranscriptSegment } from '../core/types';
import { Icon } from './Icons';
import { COLORS, SHADOWS, SIZES, TYPE } from './theme';

interface TranscriptBoxProps {
  segments: TranscriptSegment[];
  visibleWordLimit: number | null;
  isRecording: boolean;
  sourceLabel?: string | null;
  compact?: boolean;
}

function sliceWords(text: string, remaining: number): { shown: string; used: number } {
  if (remaining <= 0) return { shown: '', used: 0 };
  const tokens = text.split(/(\s+)/);
  let wordsUsed = 0;
  let result = '';
  for (const token of tokens) {
    if (!token) continue;
    if (/^\s+$/.test(token)) {
      if (wordsUsed > 0) result += token;
      continue;
    }
    if (wordsUsed >= remaining) break;
    result += token;
    wordsUsed += 1;
  }
  return { shown: result, used: wordsUsed };
}

export function TranscriptBox({
  segments,
  visibleWordLimit,
  isRecording,
  sourceLabel,
  compact = false,
}: TranscriptBoxProps) {
  const hasContent = segments.length > 0;
  let remaining = visibleWordLimit ?? Number.MAX_SAFE_INTEGER;

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View
            style={[
              styles.liveDot,
              isRecording ? styles.liveDotActive : styles.liveDotIdle,
            ]}
          />
          <Text style={styles.title}>
            {isRecording ? 'Listening...' : 'Live Transcript'}
          </Text>
        </View>
        {sourceLabel ? (
          <View style={styles.sourceChip}>
            <Text style={styles.sourceLabel} numberOfLines={1}>
              {sourceLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {!hasContent ? (
        <Text style={styles.emptyText}>
          {isRecording
            ? 'Speak naturally in Hinglish. Side-talk is filtered automatically.'
            : 'Tap any WhatsApp voice note above, press Talk, or type Hinglish below.'}
        </Text>
      ) : (
        <View style={styles.flowContainer}>
          {segments.map((seg, idx) => {
            if (remaining <= 0) return null;
            const { shown, used } = sliceWords(seg.text, remaining);
            remaining -= used;
            if (!shown.trim()) return null;

            if (seg.kind === 'banter') {
              return (
                <View key={`b-${idx}`} style={styles.banterWrap}>
                  <View style={styles.banterTagPill}>
                    <Text style={styles.banterTag}>[Filtered: Side-talk]</Text>
                  </View>
                  <Text style={styles.banterText}>{shown.trim()}</Text>
                </View>
              );
            }

            if (seg.kind === 'memory') {
              return (
                <View key={`m-${idx}`} style={styles.memoryWrap}>
                  <Text style={styles.memoryText}>{shown.trim()}</Text>
                  <View style={styles.memoryBadge}>
                    <Icon name="sparkle" size={13} color={COLORS.successDark} strokeWidth={2.2} />
                    <Text style={styles.memoryBadgeText}>
                      Memory{seg.resolvedLabel ? ` · ${seg.resolvedLabel}` : ''}
                    </Text>
                  </View>
                </View>
              );
            }

            return (
              <Text key={`t-${idx}`} style={styles.normalText}>
                {shown}
              </Text>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: SIZES.padMd,
    gap: 10,
    ...SHADOWS.card,
  },
  containerCompact: {
    padding: 12,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  liveDotIdle: {
    backgroundColor: COLORS.primary,
  },
  liveDotActive: {
    backgroundColor: COLORS.danger,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  sourceChip: {
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: 195,
  },
  sourceLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  emptyText: {
    fontSize: 18,
    lineHeight: 26,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },
  flowContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  normalText: {
    fontSize: TYPE.body,
    lineHeight: 28,
    color: COLORS.ink,
    fontWeight: '500',
  },
  banterWrap: {
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  banterTagPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  banterTag: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
  banterText: {
    fontSize: 16,
    color: COLORS.dangerDark,
    textDecorationLine: 'line-through',
    fontWeight: '500',
  },
  memoryWrap: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  memoryText: {
    fontSize: TYPE.body,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  memoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  memoryBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.successDark,
  },
});
