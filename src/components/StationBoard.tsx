import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { STR } from '../copy/strings';
import type { ActiveBill } from '../core/types';
import { MAX_PTT_SECONDS } from '../voice/transcribeAdapter';
import { Icon } from './Icons';
import { COLORS, FONT, SIZES, TYPE } from './theme';
import { useFlip } from './useFlip';
import { boardKind, isFullyPaid, money, type BoardKind } from './view';

// Station boards are bilingual. Set to false for English only.
const showHindiLine = true;

/** A board state's name: English, then its small Hindi line. */
export function BoardLabel({ state }: { state: BoardKind }) {
  const { en, hi } = STR.board[state];
  return (
    <>
      <Text style={styles.latin} numberOfLines={1}>
        {en}
      </Text>
      {showHindiLine ? <Text style={styles.hindi}>{hi}</Text> : null}
    </>
  );
}

interface StationBoardProps {
  bill: ActiveBill | null;
  unsentBillId: string | null;
  isRecording: boolean;
  isStreaming: boolean;
  recordingSeconds: number;
  isSpeaking: boolean;
  canUndo: boolean;
  message: string | null;
  sourceLabel: string | null;
  onTalk: () => void;
  onUndo: () => void;
  onOpenBill: () => void;
}

/**
 * The one yellow board that says what is happening: mic off, listening, bill
 * ready, sent. It carries the mic state, the status message, Undo and View bill.
 */
export function StationBoard({
  bill,
  unsentBillId,
  isRecording,
  isStreaming,
  recordingSeconds,
  isSpeaking,
  canUndo,
  message,
  sourceLabel,
  onTalk,
  onUndo,
  onOpenBill,
}: StationBoardProps) {
  const kind = boardKind({ isRecording, isStreaming, bill, unsentBillId });
  const billKind = kind === 'ready' || kind === 'sent' || kind === 'locked';
  const [labelFlap, bodyFlap, actionFlap] = useFlip(`${kind}:${bill?.billId ?? ''}`);

  const showUndo = canUndo && (kind === 'idle' || kind === 'ready');
  const messageLine = message && kind !== 'listening' ? message : null;

  return (
    <View style={styles.board} accessibilityLiveRegion="polite">
      <Animated.View style={[styles.labelRow, labelFlap]}>
        <BoardLabel state={kind} />
        <View style={styles.lamp}>
          {isRecording ? (
            <View style={styles.liveLamp} />
          ) : (
            <Icon name={isSpeaking ? 'volume' : 'mic-off'} size={20} color={COLORS.ink} />
          )}
          <Text style={styles.lampText}>
            {isRecording
              ? STR.board.micOn
              : isSpeaking
                ? STR.board.speaking
                : STR.board.micOff}
          </Text>
        </View>
      </Animated.View>

      <Animated.View style={bodyFlap}>
        {billKind && bill ? (
          <View style={styles.billRow}>
            <Text style={styles.who} numberOfLines={1}>
              {bill.customerName}
            </Text>
            <Text style={[styles.tag, isFullyPaid(bill) ? styles.tagPaid : styles.tagBaaki]}>
              {isFullyPaid(bill) ? STR.orders.paid : STR.orders.due}
            </Text>
            <Text style={styles.amount} numberOfLines={1}>
              {money(bill.totalPaise)}
            </Text>
          </View>
        ) : kind === 'listening' ? (
          <View style={styles.countRow}>
            <Text style={styles.amountLeft}>{STR.board.seconds(recordingSeconds)}</Text>
            <Text style={styles.countOf}>{STR.board.outOf(MAX_PTT_SECONDS)}</Text>
          </View>
        ) : kind === 'working' ? (
          <View style={styles.headlineWrap}>
            <Text style={styles.headline}>{STR.board.understanding}</Text>
            {sourceLabel ? (
              <Text style={styles.source} numberOfLines={1}>
                {sourceLabel}
              </Text>
            ) : null}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${STR.board.talk}. ${STR.board.micOff}`}
            onPress={onTalk}
            style={({ pressed }) => [styles.idleTalk, pressed && styles.pressed]}
          >
            <Text style={styles.headline}>{STR.board.talk}</Text>
          </Pressable>
        )}
        {messageLine ? (
          <Text style={styles.message} numberOfLines={3}>
            {messageLine}
          </Text>
        ) : null}
      </Animated.View>

      {billKind || showUndo || kind === 'listening' ? (
        <Animated.View style={[styles.actions, actionFlap]}>
          {kind === 'listening' ? (
            <Pressable
              accessibilityRole="button"
              onPress={onTalk}
              style={({ pressed }) => [styles.button, styles.buttonDark, pressed && styles.pressed]}
            >
              <Icon name="stop" size={24} color={COLORS.boardYellow} />
              <Text style={styles.buttonTextDark}>{STR.board.stop}</Text>
            </Pressable>
          ) : null}
          {showUndo ? (
            <Pressable
              accessibilityRole="button"
              onPress={onUndo}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            >
              <Icon name="undo" size={24} color={COLORS.ink} />
              <Text style={styles.buttonText}>{STR.board.undo}</Text>
            </Pressable>
          ) : null}
          {billKind ? (
            <Pressable
              accessibilityRole="button"
              onPress={onOpenBill}
              style={({ pressed }) => [styles.button, styles.buttonDark, pressed && styles.pressed]}
            >
              <Text style={styles.buttonTextDark}>{STR.board.open}</Text>
              <Icon name="chevron-right" size={24} color={COLORS.boardYellow} />
            </Pressable>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    marginHorizontal: SIZES.padMd,
    marginTop: SIZES.padMd,
    backgroundColor: COLORS.boardYellow,
    borderWidth: SIZES.boardEdge,
    borderColor: COLORS.slate,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
    overflow: 'hidden',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 30,
  },
  latin: {
    ...FONT.wide,
    flexShrink: 1,
    fontSize: 17,
    letterSpacing: 1.4,
    color: COLORS.ink,
  },
  hindi: {
    ...FONT.hindi,
    fontSize: TYPE.label,
    lineHeight: 24,
    // Devanagari sits high in its line box; this levels it with the English.
    marginTop: 4,
    color: COLORS.ink,
  },
  lamp: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveLamp: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.signalRed,
  },
  lampText: {
    ...FONT.semi,
    fontSize: TYPE.label,
    color: COLORS.ink,
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  who: {
    ...FONT.bold,
    flexShrink: 1,
    fontSize: 27,
    color: COLORS.ink,
  },
  tag: {
    ...FONT.wide,
    fontSize: TYPE.label,
    letterSpacing: 1.2,
    color: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 3,
    overflow: 'hidden',
  },
  tagBaaki: {
    backgroundColor: COLORS.signalRed,
  },
  tagPaid: {
    backgroundColor: COLORS.signalGreen,
  },
  amount: {
    ...FONT.heavy,
    marginLeft: 'auto',
    fontSize: 46,
    lineHeight: 52,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  amountLeft: {
    ...FONT.heavy,
    fontSize: 46,
    lineHeight: 52,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  countOf: {
    ...FONT.semi,
    fontSize: TYPE.title,
    color: COLORS.ink,
  },
  headlineWrap: {
    minHeight: SIZES.minTarget,
    justifyContent: 'center',
  },
  idleTalk: {
    minHeight: SIZES.minTarget,
    justifyContent: 'center',
  },
  headline: {
    ...FONT.heavy,
    fontSize: TYPE.figure,
    lineHeight: 40,
    color: COLORS.ink,
  },
  source: {
    ...FONT.semi,
    fontSize: TYPE.label,
    color: COLORS.ink,
  },
  message: {
    ...FONT.semi,
    fontSize: TYPE.body,
    lineHeight: 25,
    color: COLORS.ink,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: SIZES.padSm,
    marginTop: SIZES.padSm,
  },
  button: {
    flex: 1,
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    borderWidth: 2.5,
    borderColor: COLORS.slate,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },
  buttonDark: {
    flex: 1.15,
    backgroundColor: COLORS.slate,
  },
  buttonText: {
    ...FONT.bold,
    fontSize: TYPE.title,
    color: COLORS.ink,
  },
  buttonTextDark: {
    ...FONT.bold,
    fontSize: TYPE.title,
    color: COLORS.boardYellow,
  },
  pressed: {
    opacity: 0.78,
  },
});
