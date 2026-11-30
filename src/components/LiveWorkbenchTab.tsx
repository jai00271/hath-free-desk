import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { STR } from '../copy/strings';
import { DEMO_CLIPS } from '../core/seed';
import type { DemoClip, QueueCard, TranscriptSegment } from '../core/types';
import { MAX_PTT_SECONDS } from '../voice/transcribeAdapter';
import type { MeasurableViewRef } from './GuidedSpotlight';
import { Icon } from './Icons';
import { TranscriptBox } from './TranscriptBox';
import { COLORS, FONT, NARROW_WIDTH, SIZES, TYPE } from './theme';

interface LiveWorkbenchTabProps {
  queue: QueueCard[];
  segments: TranscriptSegment[];
  visibleWordLimit: number | null;
  transcriptSource: string | null;
  isRecording: boolean;
  isStreaming: boolean;
  recordingSeconds: number;
  hasOpenDraft: boolean;
  draftSkuCount: number;
  queueRef?: MeasurableViewRef;
  dockRef?: MeasurableViewRef;
  onSelectQueueCard: (card: QueueCard) => void;
  onPushToTalkPress: () => void;
  onSubmitTypedText: (text: string) => void;
  onTriggerDemoClip: (clip: DemoClip) => void;
  onJumpToInventory: () => void;
}

// The Voice Undo clip edits an open draft, so it is offered only when one exists.
const VOICE_UNDO_CLIP_ID = 'clip-voice-undo';

/** "Rs 880.00 Baaki" → "₹880"; the Paid/Baaki word becomes the tag beside it. */
function queueAmount(raw: string): string {
  return raw
    .replace(/^Rs\s+/i, '₹')
    .replace(/\s*(Baaki|Paid)$/i, '')
    .replace(/\.00$/, '');
}

export function LiveWorkbenchTab({
  queue,
  segments,
  visibleWordLimit,
  transcriptSource,
  isRecording,
  isStreaming,
  recordingSeconds,
  hasOpenDraft,
  draftSkuCount,
  queueRef,
  dockRef,
  onSelectQueueCard,
  onPushToTalkPress,
  onSubmitTypedText,
  onTriggerDemoClip,
  onJumpToInventory,
}: LiveWorkbenchTabProps) {
  const [typedText, setTypedText] = useState('');
  const [showTypeComposer, setShowTypeComposer] = useState(false);
  const [showDemoClips, setShowDemoClips] = useState(false);
  const narrow = useWindowDimensions().width < NARROW_WIDTH;
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const hasActiveTranscript = isRecording || segments.length > 0;
  const unbilledCount = queue.filter((q) => !q.processed).length;

  useEffect(() => {
    if (hasActiveTranscript) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  }, [hasActiveTranscript, transcriptSource]);

  const handleSendTyped = () => {
    const clean = typedText.trim();
    if (!clean) return;
    onSubmitTypedText(clean);
    setTypedText('');
    setShowTypeComposer(false);
  };

  const demoClips = DEMO_CLIPS.filter(
    (clip) => hasOpenDraft || clip.id !== VOICE_UNDO_CLIP_ID,
  );

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {hasActiveTranscript ? (
          <TranscriptBox
            segments={segments}
            visibleWordLimit={visibleWordLimit}
            isRecording={isRecording}
            isStreaming={isStreaming}
            sourceLabel={transcriptSource}
          />
        ) : null}

        {draftSkuCount > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={onJumpToInventory}
            style={({ pressed }) => [styles.draftRow, pressed && styles.pressed]}
          >
            <Icon name="camera" size={24} color={COLORS.warning} />
            <Text style={styles.draftText}>{STR.orders.draftItems(draftSkuCount)}</Text>
            <Icon name="chevron-right" size={24} color={COLORS.warning} />
          </Pressable>
        ) : null}

        <View ref={queueRef} collapsable={false} style={styles.queueSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {STR.orders.title}
            </Text>
            <Text style={styles.sectionCount}>
              {unbilledCount > 0 ? STR.orders.newCount(unbilledCount) : STR.orders.allBilled}
            </Text>
          </View>

          <View style={styles.queueList}>
            {queue.map((card, index) => (
              <Pressable
                key={card.id}
                accessibilityRole="button"
                accessibilityLabel={`${
                  card.processed
                    ? STR.orders.viewBill(card.customerName)
                    : STR.orders.makeBill(card.customerName)
                }, ${queueAmount(card.summaryAmountLabel)} ${
                  card.badgeType === 'paid' ? STR.orders.paid : STR.orders.due
                }`}
                onPress={() => onSelectQueueCard(card)}
                style={({ pressed }) => [
                  styles.queueRow,
                  index > 0 && styles.rowDivider,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.play, card.processed && styles.playBilled]}>
                  <Icon
                    name={card.processed ? 'check' : 'play'}
                    size={24}
                    color={card.processed ? COLORS.ink : COLORS.surface}
                  />
                </View>

                <View style={styles.rowMiddle}>
                  <View style={styles.nameLine}>
                    <Text
                      style={[styles.name, card.processed && styles.struck]}
                      numberOfLines={1}
                    >
                      {card.customerName}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {card.receivedLabel.replace(/\s*ago$/, '')} · {card.durationLabel}
                    </Text>
                  </View>
                  <Text
                    style={[styles.quote, card.processed && styles.struck]}
                    numberOfLines={1}
                  >
                    “{card.transcript}”
                  </Text>
                  {card.processed ? (
                    <Text style={styles.billed}>{STR.orders.billed}</Text>
                  ) : null}
                </View>

                <View style={styles.rowRight}>
                  <Text style={styles.amount}>{queueAmount(card.summaryAmountLabel)}</Text>
                  <Text
                    style={[
                      styles.tag,
                      card.badgeType === 'paid' ? styles.tagPaid : styles.tagBaaki,
                    ]}
                  >
                    {card.badgeType === 'paid' ? STR.orders.paid : STR.orders.due}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View ref={dockRef} collapsable={false} style={styles.dock}>
        {showTypeComposer ? (
          <View style={styles.composerRow}>
            <TextInput
              value={typedText}
              onChangeText={setTypedText}
              accessibilityLabel={STR.dock.type}
              placeholder={STR.dock.typePlaceholder}
              placeholderTextColor={COLORS.mutedText}
              style={styles.typeInput}
              returnKeyType="send"
              autoFocus
              onSubmitEditing={handleSendTyped}
            />
            {typedText.trim() ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={STR.dock.send}
                onPress={handleSendTyped}
                style={({ pressed }) => [styles.sendButton, pressed && styles.pressed]}
              >
                <Icon name="send" size={24} color={COLORS.surface} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.dockRow}>
          <Pressable
            accessibilityRole="button"
            aria-expanded={showTypeComposer}
            onPress={() => setShowTypeComposer((prev) => !prev)}
            style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
          >
            <Icon name={showTypeComposer ? 'close' : 'keyboard'} size={24} color={COLORS.ink} />
            <Text style={styles.sideText} numberOfLines={1}>
              {showTypeComposer ? STR.dock.closeType : STR.dock.type}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onPushToTalkPress}
            style={({ pressed }) => [
              styles.talk,
              isRecording && styles.talkLive,
              pressed && styles.pressed,
            ]}
          >
            <Icon
              name={isRecording ? 'stop' : 'mic-off'}
              size={28}
              color={isRecording ? COLORS.surface : COLORS.ink}
              strokeWidth={2.2}
            />
            <View style={styles.talkCopy}>
              <Text
                style={[
                  styles.talkTitle,
                  narrow && styles.talkTitleNarrow,
                  isRecording && styles.talkTextLive,
                ]}
              >
                {isRecording ? STR.dock.stop : STR.dock.talk}
              </Text>
              <Text style={[styles.talkSub, isRecording && styles.talkTextLive]}>
                {isRecording
                  ? STR.dock.stopSub(recordingSeconds, MAX_PTT_SECONDS)
                  : STR.dock.talkSub(MAX_PTT_SECONDS)}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            aria-expanded={showDemoClips}
            onPress={() => setShowDemoClips(true)}
            style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
          >
            <Icon name="play" size={24} color={COLORS.ink} />
            <Text style={styles.sideText} numberOfLines={1}>
              {STR.dock.demo}
            </Text>
          </Pressable>
        </View>
      </View>

      <Modal
        visible={showDemoClips}
        animationType="fade"
        transparent
        onRequestClose={() => setShowDemoClips(false)}
      >
        <View style={styles.scrim}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={STR.dock.demoClose}
            onPress={() => setShowDemoClips(false)}
            style={styles.scrimFill}
          />
          <View style={styles.demoSheet}>
            <View style={styles.demoHeader}>
              <View style={styles.demoTitleWrap}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {STR.dock.demoTitle}
                </Text>
                <Text style={styles.sectionCount}>{STR.dock.demoHint}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={STR.dock.demoClose}
                onPress={() => setShowDemoClips(false)}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
              >
                <Icon name="close" size={28} color={COLORS.ink} />
              </Pressable>
            </View>
            {demoClips.map((clip) => (
              <Pressable
                key={clip.id}
                accessibilityRole="button"
                onPress={() => {
                  setShowDemoClips(false);
                  onTriggerDemoClip(clip);
                }}
                style={({ pressed }) => [styles.clipRow, pressed && styles.pressed]}
              >
                <View style={styles.play}>
                  <Icon name="play" size={24} color={COLORS.surface} />
                </View>
                <View style={styles.rowMiddle}>
                  <Text style={styles.name}>
                    {STR.clipNames[clip.label] ?? clip.shortLabel}
                  </Text>
                  <Text style={styles.quote} numberOfLines={1}>
                    “{clip.transcript}”
                  </Text>
                </View>
              </Pressable>
            ))}
            {!hasOpenDraft ? (
              <Text style={styles.sectionCount}>{STR.dock.undoClipLater}</Text>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.ground,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padMd,
    gap: SIZES.padMd,
  },
  draftRow: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1.5,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  draftText: {
    ...FONT.bold,
    flex: 1,
    fontSize: TYPE.body,
    color: COLORS.warning,
  },
  queueSection: {
    gap: SIZES.padSm,
  },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    ...FONT.bold,
    fontSize: 21,
    color: COLORS.ink,
  },
  sectionCount: {
    ...FONT.semi,
    fontSize: 17,
    color: COLORS.mutedText,
  },
  queueList: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
    overflow: 'hidden',
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 10,
    paddingRight: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  play: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBilled: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.slate,
  },
  rowMiddle: {
    flex: 1,
    minWidth: 0,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  name: {
    ...FONT.bold,
    flexShrink: 1,
    fontSize: 21,
    color: COLORS.ink,
  },
  meta: {
    ...FONT.regular,
    fontSize: TYPE.label,
    color: COLORS.mutedText,
    fontVariant: ['tabular-nums'],
  },
  quote: {
    ...FONT.regular,
    fontSize: 17,
    color: COLORS.mutedText,
  },
  struck: {
    textDecorationLine: 'line-through',
    textDecorationColor: COLORS.slate,
  },
  billed: {
    ...FONT.wide,
    fontSize: TYPE.label,
    letterSpacing: 1,
    color: COLORS.ink,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amount: {
    ...FONT.heavy,
    fontSize: TYPE.title,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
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
  dock: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    padding: SIZES.padMd,
    gap: SIZES.padSm,
  },
  dockRow: {
    flexDirection: 'row',
    gap: SIZES.padSm,
  },
  sideButton: {
    width: 60,
    minHeight: SIZES.ptt,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  sideText: {
    ...FONT.bold,
    fontSize: TYPE.label,
    color: COLORS.ink,
  },
  talk: {
    flex: 1,
    minHeight: SIZES.ptt,
    borderRadius: 8,
    borderWidth: SIZES.boardEdge,
    borderColor: COLORS.slate,
    backgroundColor: COLORS.boardYellow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 8,
  },
  talkLive: {
    backgroundColor: COLORS.signalRed,
  },
  talkCopy: {
    flexShrink: 1,
  },
  talkTitle: {
    ...FONT.heavy,
    fontSize: Platform.OS === 'web' ? 23 : 22,
    lineHeight: 28,
    color: COLORS.ink,
  },
  talkTitleNarrow: {
    fontSize: TYPE.body,
  },
  talkSub: {
    ...FONT.semi,
    fontSize: TYPE.label,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  talkTextLive: {
    color: COLORS.surface,
  },
  composerRow: {
    flexDirection: 'row',
    gap: SIZES.padSm,
  },
  typeInput: {
    ...FONT.semi,
    flex: 1,
    minWidth: 0,
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.slate,
    paddingHorizontal: 12,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  sendButton: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(10, 10, 12, 0.48)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  scrimFill: {
    flex: 1,
    alignSelf: 'stretch',
  },
  demoSheet: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: SIZES.radiusLg,
    borderTopRightRadius: SIZES.radiusLg,
    padding: SIZES.padMd,
    gap: SIZES.padSm,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.padSm,
  },
  demoTitleWrap: {
    flex: 1,
    paddingLeft: 2,
  },
  closeButton: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
  },
  pressed: {
    opacity: 0.78,
  },
});
