import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DEMO_CLIPS } from '../core/seed';
import type { ActiveBill, DemoClip, QueueCard, TranscriptSegment } from '../core/types';
import { formatRupeesDecimal } from '../core/billing';
import { Icon } from './Icons';
import type { MeasurableViewRef } from './GuidedSpotlight';
import { TranscriptBox } from './TranscriptBox';
import { COLORS, SHADOWS, SIZES, TYPE } from './theme';

interface LiveWorkbenchTabProps {
  queue: QueueCard[];
  segments: TranscriptSegment[];
  visibleWordLimit: number | null;
  transcriptSource: string | null;
  statusBanner: string | null;
  isRecording: boolean;
  isStreaming: boolean;
  recordingSeconds: number;
  isSpeakingConfirmation: boolean;
  canUndo: boolean;
  activeBill: ActiveBill | null;
  draftSkuCount: number;
  queueRef?: MeasurableViewRef;
  dockRef?: MeasurableViewRef;
  onSelectQueueCard: (card: QueueCard) => void;
  onPushToTalkPress: () => void;
  onSubmitTypedText: (text: string) => void;
  onTriggerDemoClip: (clip: DemoClip) => void;
  onUndoLastAction: () => void;
  onReopenBill: () => void;
  onJumpToInventory: () => void;
}

const WAVE_BARS = [6, 12, 18, 10, 16, 20, 9, 15, 19, 11, 14, 8, 17, 13];
const AVATAR_PALETTE = [
  { bg: '#FEF3C7', text: '#92400E' },
  { bg: '#E0E7FF', text: '#3730A3' },
  { bg: '#DCFCE7', text: '#065F46' },
];

function formatQueueBadgeLabel(raw: string): string {
  return raw
    .replace(/^Rs\s+/i, '₹')
    .replace(/\.00\b/, '')
    .replace(/\bBaaki\b/i, 'Due (Baaki)');
}

export function LiveWorkbenchTab({
  queue,
  segments,
  visibleWordLimit,
  transcriptSource,
  statusBanner,
  isRecording,
  isStreaming,
  recordingSeconds,
  isSpeakingConfirmation,
  canUndo,
  activeBill,
  draftSkuCount,
  queueRef,
  dockRef,
  onSelectQueueCard,
  onPushToTalkPress,
  onSubmitTypedText,
  onTriggerDemoClip,
  onUndoLastAction,
  onReopenBill,
  onJumpToInventory,
}: LiveWorkbenchTabProps) {
  const [typedText, setTypedText] = useState('');
  const [showTypeComposer, setShowTypeComposer] = useState(false);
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

  const noisyOrderClip = DEMO_CLIPS[0];
  const newItemClip = DEMO_CLIPS[2];

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Progressive live feedback — appears ONLY when voice/order is active */}
        {statusBanner ? (
          <View style={styles.bannerBox}>
            <View style={styles.bannerIconWrap}>
              <Icon
                name={isSpeakingConfirmation ? 'volume' : 'sparkle'}
                size={18}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.bannerText}>{statusBanner}</Text>
            {canUndo ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Undo last voice action"
                onPress={onUndoLastAction}
                style={({ pressed }) => [
                  styles.bannerUndoBtn,
                  pressed && styles.cardPressed,
                ]}
              >
                <Icon name="undo" size={15} color="#FFFFFF" />
                <Text style={styles.bannerUndoText}>Undo</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {hasActiveTranscript ? (
          <TranscriptBox
            segments={segments}
            visibleWordLimit={visibleWordLimit}
            isRecording={isRecording}
            isStreaming={isStreaming}
            sourceLabel={transcriptSource}
          />
        ) : null}

        {(activeBill || draftSkuCount > 0) ? (
          <View style={styles.quickActionRow}>
            {activeBill ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open current bill"
                onPress={onReopenBill}
                style={({ pressed }) => [
                  styles.quickOpenBtn,
                  pressed && styles.cardPressed,
                ]}
              >
                <Icon name="receipt" size={19} color="#FFFFFF" />
                <Text style={styles.quickOpenText}>
                  Open Bill · {activeBill.customerName} (₹{formatRupeesDecimal(activeBill.totalPaise)})
                </Text>
                <Icon name="chevron-right" size={19} color="#FFFFFF" />
              </Pressable>
            ) : null}

            {draftSkuCount > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open pending draft items"
                onPress={onJumpToInventory}
                style={({ pressed }) => [
                  styles.quickDraftBtn,
                  pressed && styles.cardPressed,
                ]}
              >
                <Icon name="camera" size={19} color={COLORS.warning} />
                <Text style={styles.quickDraftText}>
                  {draftSkuCount} dictated item waiting for photo
                </Text>
                <Icon name="chevron-right" size={19} color={COLORS.warning} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Zone 1: Forwarded WhatsApp Voice Notes */}
        <View ref={queueRef} collapsable={false} style={styles.queueSection}>
          <View style={styles.sectionHeaderBlock}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>WhatsApp Voice Notes</Text>
              <View
                style={[
                  styles.countPill,
                  unbilledCount === 0 && styles.countPillDone,
                ]}
              >
                <Text
                  style={[
                    styles.sectionCount,
                    unbilledCount === 0 && styles.sectionCountDone,
                  ]}
                >
                  {unbilledCount > 0 ? `${unbilledCount} ready` : 'All billed'}
                </Text>
              </View>
            </View>
            <Text style={styles.sectionHint}>
              Tap any customer voice note to auto-build an itemized bill & UPI QR.
            </Text>
          </View>

          <View style={styles.queueList}>
            {queue.map((card, index) => {
              const avatar = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
              const initial = card.customerName.trim().charAt(0).toUpperCase();
              return (
                <Pressable
                  key={card.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Build bill from voice note by ${card.customerName}, ${formatQueueBadgeLabel(card.summaryAmountLabel)}`}
                  onPress={() => onSelectQueueCard(card)}
                  style={({ pressed }) => [
                    styles.queueCard,
                    card.processed && styles.queueCardProcessed,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={styles.queueHeader}>
                    <View style={[styles.avatar, { backgroundColor: avatar.bg }]}>
                      <Text style={[styles.avatarText, { color: avatar.text }]}>
                        {initial}
                      </Text>
                    </View>

                    <View style={styles.queueIdentity}>
                      <View style={styles.nameLine}>
                        <View style={styles.nameWithDot}>
                          {!card.processed ? <View style={styles.unreadDot} /> : null}
                          <Text style={styles.queueCustomer}>{card.customerName}</Text>
                        </View>
                        <Text style={styles.queueTime}>{card.receivedLabel}</Text>
                      </View>
                      <View style={styles.badgeRow}>
                        <View
                          style={[
                            styles.amountBadge,
                            card.badgeType === 'paid'
                              ? styles.amountBadgePaid
                              : styles.amountBadgeBaaki,
                          ]}
                        >
                          <Text
                            style={[
                              styles.amountBadgeText,
                              card.badgeType === 'paid'
                                ? styles.amountBadgeTextPaid
                                : styles.amountBadgeTextBaaki,
                            ]}
                          >
                            {formatQueueBadgeLabel(card.summaryAmountLabel)}
                          </Text>
                        </View>
                        {card.processed ? (
                          <View style={styles.doneChip}>
                            <Icon name="check" size={12} color={COLORS.successDark} strokeWidth={2.5} />
                            <Text style={styles.doneChipText}>Billed</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </View>

                  {/* WhatsApp voice note waveform bar + unmistakable action cue */}
                  <View style={styles.voiceBubble}>
                    <View
                      style={[
                        styles.playCircle,
                        card.processed && styles.playCircleDone,
                      ]}
                    >
                      <Icon
                        name={card.processed ? 'check' : 'play'}
                        size={15}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.waveRow}>
                      {WAVE_BARS.map((h, i) => (
                        <View
                          key={i}
                          style={[
                            styles.waveBar,
                            { height: h },
                            card.processed && styles.waveBarDone,
                          ]}
                        />
                      ))}
                    </View>
                    <Text style={styles.voiceDuration}>{card.durationLabel}</Text>
                    <View
                      style={[
                        styles.cardActionPill,
                        card.processed && styles.cardActionPillDone,
                      ]}
                    >
                      <Text
                        style={[
                          styles.cardActionText,
                          card.processed && styles.cardActionTextDone,
                        ]}
                      >
                        {card.processed ? 'View' : 'Bill'}
                      </Text>
                      <Icon
                        name="arrow-right"
                        size={13}
                        color={card.processed ? COLORS.successDark : '#FFFFFF'}
                        strokeWidth={2.4}
                      />
                    </View>
                  </View>

                  <Text style={styles.queueQuote} numberOfLines={2}>
                    "{card.transcript}"
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Zone 2: Focused Hands-Free Counter Dock (progressive disclosure, zero dead-ends) */}
      <View ref={dockRef} collapsable={false} style={styles.dock}>
        {showTypeComposer ? (
          <View style={styles.composerRow}>
            <TextInput
              value={typedText}
              onChangeText={setTypedText}
              placeholder='Type Hinglish (e.g. "2 patchwork bag, Ritu ji")'
              placeholderTextColor={COLORS.inkMuted}
              style={styles.typeInput}
              returnKeyType="send"
              autoFocus
              onSubmitEditing={handleSendTyped}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Run typed Hinglish text"
              onPress={handleSendTyped}
              style={({ pressed }) => [
                styles.sendBtn,
                !typedText.trim() && styles.sendBtnDisabled,
                pressed && styles.cardPressed,
              ]}
            >
              <Icon name="send" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isRecording ? 'Stop Push-to-Talk recording' : 'Tap to speak order, mic is off'
          }
          onPress={onPushToTalkPress}
          style={({ pressed }) => [
            styles.pttButton,
            isRecording && styles.pttButtonRecording,
            pressed && styles.pttPressed,
          ]}
        >
          <View style={styles.pttIconBubble}>
            <Icon
              name={isRecording ? 'stop' : 'mic'}
              size={24}
              color="#FFFFFF"
              strokeWidth={2.2}
            />
          </View>
          <View style={styles.pttCopyWrap}>
            <Text style={styles.pttText}>
              {isRecording
                ? `Stop Recording (${recordingSeconds}s / 10s)`
                : 'Tap to Speak Order'}
            </Text>
            <Text style={styles.pttSubText}>
              {isRecording
                ? 'Listening now · Tap to finish'
                : 'Mic Off · 10s max · Filters side-talk'}
            </Text>
          </View>
        </Pressable>

        {/* Contextual quick tries + optional typing toggle */}
        <View style={styles.clipsRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try noisy counter order with side-talk filtered"
            onPress={() => onTriggerDemoClip(noisyOrderClip)}
            style={({ pressed }) => [
              styles.clipBtn,
              pressed && styles.clipBtnPressed,
            ]}
          >
            <Icon name="volume" size={15} color={COLORS.primary} />
            <Text style={styles.clipBtnText} numberOfLines={1}>
              Noisy Order
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try dictating a new catalog item without photo"
            onPress={() => onTriggerDemoClip(newItemClip)}
            style={({ pressed }) => [
              styles.clipBtn,
              pressed && styles.clipBtnPressed,
            ]}
          >
            <Icon name="camera" size={15} color={COLORS.primary} />
            <Text style={styles.clipBtnText} numberOfLines={1}>
              Dictate Item
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showTypeComposer ? 'Hide text input' : 'Type Hinglish order instead'}
            onPress={() => setShowTypeComposer((prev) => !prev)}
            style={({ pressed }) => [
              styles.clipBtn,
              styles.clipBtnCompact,
              showTypeComposer && styles.clipBtnActive,
              pressed && styles.clipBtnPressed,
            ]}
          >
            <Icon
              name={showTypeComposer ? 'close' : 'keyboard'}
              size={15}
              color={showTypeComposer ? COLORS.primary : COLORS.inkSecondary}
            />
            <Text
              style={[
                styles.clipBtnText,
                showTypeComposer && styles.clipBtnTextActive,
              ]}
              numberOfLines={1}
            >
              {showTypeComposer ? 'Close' : 'Type'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padMd,
    gap: 12,
    paddingBottom: 20,
  },
  queueSection: {
    gap: 10,
  },
  sectionHeaderBlock: {
    gap: 3,
    paddingHorizontal: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.2,
  },
  sectionHint: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.inkSecondary,
    fontWeight: '500',
  },
  countPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: SIZES.radiusPill,
  },
  countPillDone: {
    backgroundColor: COLORS.successSoft,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  sectionCountDone: {
    color: COLORS.successDark,
  },
  queueList: {
    gap: 10,
  },
  queueCard: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 13,
    gap: 9,
    ...SHADOWS.card,
  },
  queueCardProcessed: {
    borderColor: COLORS.successBorder,
    backgroundColor: '#FAFDFB',
  },
  cardPressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
  queueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 19,
    fontWeight: '800',
  },
  queueIdentity: {
    flex: 1,
    gap: 4,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#25D366',
  },
  queueCustomer: {
    fontSize: TYPE.body,
    fontWeight: '700',
    color: COLORS.ink,
  },
  queueTime: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  amountBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: SIZES.radiusPill,
  },
  amountBadgeBaaki: {
    backgroundColor: COLORS.dangerSoft,
  },
  amountBadgePaid: {
    backgroundColor: COLORS.successSoft,
  },
  amountBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  amountBadgeTextBaaki: {
    color: COLORS.danger,
  },
  amountBadgeTextPaid: {
    color: COLORS.successDark,
  },
  doneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SIZES.radiusPill,
  },
  doneChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  voiceBubble: {
    backgroundColor: COLORS.whatsappBubble,
    borderWidth: 1,
    borderColor: COLORS.whatsappBubbleBorder,
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playCircleDone: {
    backgroundColor: COLORS.success,
  },
  waveRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 3,
    height: 22,
  },
  waveBar: {
    flex: 1,
    maxWidth: 4,
    borderRadius: 2,
    backgroundColor: '#0A7E66',
    opacity: 0.65,
  },
  waveBarDone: {
    backgroundColor: COLORS.success,
    opacity: 0.45,
  },
  voiceDuration: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.successDark,
    fontVariant: ['tabular-nums'],
  },
  cardActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: SIZES.radiusPill,
  },
  cardActionPillDone: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  cardActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardActionTextDone: {
    color: COLORS.successDark,
  },
  queueQuote: {
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.inkSecondary,
    fontWeight: '500',
  },
  bannerBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primarySoft,
    borderRadius: SIZES.radius,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...SHADOWS.card,
  },
  bannerIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
    lineHeight: 20,
  },
  bannerUndoBtn: {
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.ink,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bannerUndoText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickActionRow: {
    gap: 8,
  },
  quickOpenBtn: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.ink,
    borderRadius: SIZES.radius,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    ...SHADOWS.card,
  },
  quickOpenText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  quickDraftBtn: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickDraftText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.warning,
  },
  dock: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: SIZES.radiusLg,
    borderTopRightRadius: SIZES.radiusLg,
    paddingHorizontal: SIZES.padMd,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    ...SHADOWS.floating,
  },
  pttButton: {
    minHeight: SIZES.pttHeight,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    ...SHADOWS.cta,
  },
  pttButtonRecording: {
    backgroundColor: COLORS.danger,
  },
  pttPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  pttIconBubble: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pttCopyWrap: {
    alignItems: 'flex-start',
    gap: 1,
  },
  pttText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  pttSubText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.brandSubtitle,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusPill,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    paddingLeft: 15,
    paddingRight: 5,
    paddingVertical: 4,
    minHeight: 52,
    gap: 8,
  },
  typeInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.ink,
    paddingVertical: 7,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  clipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  clipBtn: {
    flex: 1.15,
    minHeight: 44,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  clipBtnCompact: {
    flex: 0.78,
  },
  clipBtnActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  clipBtnPressed: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  clipBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    flexShrink: 1,
  },
  clipBtnTextActive: {
    color: COLORS.primary,
  },
});
