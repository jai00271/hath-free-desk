import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { TranscriptSegment } from '../core/types';
import { COLORS, SIZES, TYPE } from './theme';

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
          <MaterialCommunityIcons
            name={isRecording ? 'waveform' : 'text-box-outline'}
            size={20}
            color={isRecording ? COLORS.danger : COLORS.ink}
          />
          <Text style={styles.title}>
            {isRecording ? 'Listening now...' : 'Live Transcript'}
          </Text>
        </View>
        {sourceLabel ? (
          <Text style={styles.sourceLabel} numberOfLines={1}>
            {sourceLabel}
          </Text>
        ) : null}
      </View>

      {!hasContent ? (
        <Text style={styles.emptyText}>
          {isRecording
            ? 'Speak naturally in Hinglish. Tap Stop or wait for the 10s limit.'
            : 'Tap a WhatsApp note above, press Talk below, or type Hinglish.'}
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
                  <Text style={styles.banterTag}>[Filtered: Side-talk]</Text>
                  <Text style={styles.banterText}>{shown.trim()}</Text>
                </View>
              );
            }

            if (seg.kind === 'memory') {
              return (
                <View key={`m-${idx}`} style={styles.memoryWrap}>
                  <Text style={styles.memoryText}>{shown.trim()}</Text>
                  <View style={styles.memoryBadge}>
                    <MaterialCommunityIcons
                      name="brain"
                      size={15}
                      color={COLORS.successDark}
                    />
                    <Text style={styles.memoryBadgeText}>
                      Memory{seg.resolvedLabel ? `: ${seg.resolvedLabel}` : ''}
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
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 10,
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
  title: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.ink,
  },
  sourceLabel: {
    fontSize: TYPE.badge,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    maxWidth: 190,
  },
  emptyText: {
    fontSize: TYPE.body,
    lineHeight: 28,
    color: COLORS.inkSecondary,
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
    fontWeight: '600',
  },
  banterWrap: {
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1.5,
    borderColor: COLORS.dangerBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  banterTag: {
    fontSize: TYPE.badge,
    fontWeight: '800',
    color: COLORS.danger,
  },
  banterText: {
    fontSize: TYPE.label,
    color: COLORS.dangerDark,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  memoryWrap: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 1.5,
    borderColor: COLORS.successBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  memoryText: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  memoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  memoryBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.successDark,
  },
});
