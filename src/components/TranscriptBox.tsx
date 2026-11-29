import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { TranscriptSegment } from '../core/types';
import { Icon } from './Icons';
import { COLORS, SHADOWS, SIZES } from './theme';

interface TranscriptBoxProps {
  segments: TranscriptSegment[];
  visibleWordLimit: number | null;
  isRecording: boolean;
  isStreaming?: boolean;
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
  isStreaming = false,
  sourceLabel,
  compact = false,
}: TranscriptBoxProps) {
  const [expandedInSheet, setExpandedInSheet] = useState(false);
  const hasContent = segments.length > 0;
  let remaining = visibleWordLimit ?? Number.MAX_SAFE_INTEGER;

  const banterSegments = segments.filter((s) => s.kind === 'banter');
  const memorySegments = segments.filter((s) => s.kind === 'memory');

  // In compact Bill Sheet mode, keep the filtered proof crisp & above-the-fold without burying bill items.
  if (compact && hasContent && !expandedInSheet) {
    const cleanSummary = segments
      .filter((s) => s.kind !== 'banter')
      .map((s) => s.text.trim())
      .filter(Boolean)
      .join(' ');

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Expand full filtered transcript"
        onPress={() => setExpandedInSheet(true)}
        style={styles.compactCard}
      >
        <View style={styles.compactTopRow}>
          <View style={styles.titleWrap}>
            <View
              style={[
                styles.liveDot,
                isRecording ? styles.liveDotActive : styles.liveDotIdle,
              ]}
            />
            <Text style={styles.title}>Filtered Transcript</Text>
          </View>
          <Text style={styles.toggleLink}>Expand</Text>
        </View>

        <Text style={styles.compactQuote} numberOfLines={2}>
          "{cleanSummary}"
        </Text>

        {(banterSegments.length > 0 || memorySegments.length > 0) ? (
          <View style={styles.compactBadgesRow}>
            {banterSegments.map((b, i) => (
              <View key={`cb-${i}`} style={styles.compactBanterChip}>
                <Text style={styles.banterTag}>Side-talk ignored</Text>
                <Text style={styles.compactBanterText} numberOfLines={1}>
                  {b.text}
                </Text>
              </View>
            ))}
            {memorySegments.map((m, i) => (
              <View key={`cm-${i}`} style={styles.compactMemoryChip}>
                <Icon name="sparkle" size={12} color={COLORS.successDark} strokeWidth={2.3} />
                <Text style={styles.memoryBadgeText} numberOfLines={1}>
                  Nickname → {m.resolvedLabel ?? m.text}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
    );
  }

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View
            style={[
              styles.liveDot,
              isRecording || isStreaming ? styles.liveDotActive : styles.liveDotIdle,
            ]}
          />
          <Text style={styles.title}>
            {isRecording
              ? 'Listening...'
              : isStreaming
                ? 'Transcribing...'
                : compact
                  ? 'Filtered Transcript'
                  : 'Live Transcript'}
          </Text>
        </View>
        {compact ? (
          <Pressable onPress={() => setExpandedInSheet(false)} hitSlop={8}>
            <Text style={styles.toggleLink}>Collapse</Text>
          </Pressable>
        ) : sourceLabel ? (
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
            ? 'Speak naturally in Hinglish. Workshop side-talk is filtered automatically.'
            : 'Tap any WhatsApp note above, press Talk, or type Hinglish below.'}
        </Text>
      ) : (
        <View style={styles.segmentsStack}>
          {segments.map((seg, idx) => {
            if (remaining <= 0) return null;
            const { shown, used } = sliceWords(seg.text, remaining);
            remaining -= used;
            if (!shown.trim()) return null;

            if (seg.kind === 'banter') {
              return (
                <View key={`b-${idx}`} style={styles.banterCard}>
                  <View style={styles.banterTagPill}>
                    <Text style={styles.banterTag}>Side-talk ignored</Text>
                  </View>
                  <Text style={styles.banterText}>{shown.trim()}</Text>
                </View>
              );
            }

            if (seg.kind === 'memory') {
              return (
                <View key={`m-${idx}`} style={styles.memoryCard}>
                  <Text style={styles.memoryText}>{shown.trim()}</Text>
                  <View style={styles.memoryBadge}>
                    <Icon name="sparkle" size={13} color={COLORS.successDark} strokeWidth={2.2} />
                    <Text style={styles.memoryBadgeText}>
                      Shop Nickname{seg.resolvedLabel ? ` → ${seg.resolvedLabel}` : ''}
                    </Text>
                  </View>
                </View>
              );
            }

            return (
              <Text key={`t-${idx}`} style={styles.normalText}>
                {shown.trim()}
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
    padding: 14,
    gap: 10,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  containerCompact: {
    padding: 12,
    gap: 8,
  },
  compactCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 12,
    gap: 7,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  compactTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  compactQuote: {
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.ink,
    fontWeight: '500',
  },
  compactBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    width: '100%',
  },
  compactBanterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  compactBanterText: {
    fontSize: 13,
    color: COLORS.dangerDark,
    textDecorationLine: 'line-through',
    fontWeight: '500',
    flexShrink: 1,
  },
  compactMemoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    maxWidth: '100%',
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
    gap: 7,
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
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  sourceChip: {
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    maxWidth: 185,
  },
  sourceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  emptyText: {
    fontSize: 17,
    lineHeight: 24,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },
  segmentsStack: {
    gap: 8,
    width: '100%',
  },
  normalText: {
    fontSize: 19,
    lineHeight: 26,
    color: COLORS.ink,
    fontWeight: '600',
    width: '100%',
  },
  // Block-level wrapped pill guarantees zero horizontal overflow on 360px screens
  banterCard: {
    width: '100%',
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 4,
  },
  banterTagPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  banterTag: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.danger,
  },
  banterText: {
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.dangerDark,
    textDecorationLine: 'line-through',
    fontWeight: '500',
    flexShrink: 1,
  },
  memoryCard: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  memoryText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.successDark,
    flexShrink: 1,
  },
  memoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    flexShrink: 1,
  },
  memoryBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.successDark,
    flexShrink: 1,
  },
});
