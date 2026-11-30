import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { STR } from '../copy/strings';
import type { TranscriptSegment } from '../core/types';
import { Icon } from './Icons';
import { COLORS, FONT, SIZES, TYPE } from './theme';
import { latestHeard } from './view';

interface TranscriptBoxProps {
  segments: TranscriptSegment[];
  visibleWordLimit: number | null;
  isRecording: boolean;
  isStreaming?: boolean;
  sourceLabel?: string | null;
  compact?: boolean;
}

// Beyond this many characters the clamp is likely to hide words, so offer "see all".
const LONG_TRANSCRIPT = { full: 175, compact: 70 };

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

/** "Heard": what the phone heard, with side-talk struck through and short names tagged. */
export function TranscriptBox({
  segments,
  visibleWordLimit,
  isRecording,
  isStreaming = false,
  sourceLabel,
  compact = false,
}: TranscriptBoxProps) {
  const [expanded, setExpanded] = useState(false);
  const transcriptKey = segments.map((s) => s.text).join('|');

  useEffect(() => {
    setExpanded(false);
  }, [transcriptKey]);

  let remaining = visibleWordLimit ?? Number.MAX_SAFE_INTEGER;
  const shownSegments: TranscriptSegment[] = [];
  // Two lines only fit one utterance, so the closed bill card reads the newest one.
  for (const segment of compact && !expanded ? latestHeard(segments) : segments) {
    const { shown, used } = sliceWords(segment.text, remaining);
    remaining -= used;
    if (shown.trim()) shownSegments.push({ ...segment, text: shown.trim() });
  }

  const hasBanter = shownSegments.some((s) => s.kind === 'banter');
  const shortNames = new Map(
    shownSegments
      .filter((s) => s.kind === 'memory')
      .map((s) => [
        s.text.toLowerCase(),
        compact
          ? (s.resolvedLabel ?? s.text)
          : s.resolvedLabel
            ? `${s.text} = ${s.resolvedLabel}`
            : s.text,
      ]),
  );
  const isLong =
    segments.reduce((sum, s) => sum + s.text.length, 0) >
    LONG_TRANSCRIPT[compact ? 'compact' : 'full'];

  const status = isRecording
    ? STR.heard.listening
    : (sourceLabel ?? (isStreaming ? STR.heard.understanding : null));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      aria-expanded={expanded}
      onPress={() => setExpanded((prev) => !prev)}
      style={[styles.card, compact && styles.cardCompact]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, compact && styles.titleCompact]}>{STR.heard.title}</Text>
        {compact ? (
          <Text style={styles.toggle}>{expanded ? STR.heard.seeLess : STR.heard.seeAll}</Text>
        ) : status ? (
          <Text style={styles.source} numberOfLines={1}>
            {status}
          </Text>
        ) : null}
      </View>

      <Text
        style={[styles.paragraph, compact && styles.paragraphCompact]}
        numberOfLines={expanded ? undefined : compact ? 2 : 4}
      >
        {shownSegments.length === 0
          ? STR.heard.speakNow
          : shownSegments.map((segment, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 ? ' ' : ''}
                <Text
                  style={
                    segment.kind === 'banter'
                      ? styles.banter
                      : segment.kind === 'memory'
                        ? styles.memory
                        : undefined
                  }
                >
                  {segment.text}
                </Text>
              </React.Fragment>
            ))}
      </Text>

      {hasBanter || shortNames.size > 0 ? (
        <View style={styles.chips}>
          {hasBanter ? (
            <View style={[styles.chip, compact && styles.chipOnTint]}>
              <Icon name="slash" size={16} color={COLORS.mutedText} />
              <Text style={styles.chipText}>{STR.heard.banterRemoved}</Text>
            </View>
          ) : null}
          {[...shortNames].map(([phrase, chipLabel]) => (
            <View key={phrase} style={[styles.chip, styles.chipMemory]}>
              <Icon name="sparkle" size={16} color={COLORS.memoryBlue} />
              <Text style={[styles.chipText, styles.chipTextMemory]}>{chipLabel}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {!compact && isLong ? (
        <Text style={styles.toggle}>{expanded ? STR.heard.seeLess : STR.heard.seeAll}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 6,
  },
  cardCompact: {
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  titleCompact: {
    fontSize: 17,
  },
  source: {
    ...FONT.regular,
    flexShrink: 1,
    fontSize: TYPE.label,
    color: COLORS.mutedText,
  },
  toggle: {
    ...FONT.bold,
    fontSize: TYPE.label,
    color: COLORS.ink,
  },
  paragraph: {
    ...FONT.regular,
    fontSize: TYPE.body,
    lineHeight: 27,
    color: COLORS.ink,
  },
  paragraphCompact: {
    fontSize: 18,
    lineHeight: 24,
  },
  banter: {
    color: COLORS.banterText,
    textDecorationLine: 'line-through',
    textDecorationColor: COLORS.signalRed,
  },
  memory: {
    ...FONT.bold,
    color: COLORS.memoryBlue,
    backgroundColor: COLORS.memoryBlueSoft,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    backgroundColor: COLORS.primarySoft,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  chipOnTint: {
    backgroundColor: COLORS.surface,
  },
  chipMemory: {
    backgroundColor: COLORS.memoryBlueSoft,
  },
  chipText: {
    ...FONT.semi,
    flexShrink: 1,
    fontSize: TYPE.label,
    color: COLORS.mutedText,
  },
  chipTextMemory: {
    color: COLORS.memoryBlue,
  },
});
