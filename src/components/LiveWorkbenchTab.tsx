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
  onSelectQueueCard: (card: QueueCard) => void;
  onPushToTalkPress: () => void;
  onSubmitTypedText: (text: string) => void;
  onTriggerDemoClip: (clip: DemoClip) => void;
  onUndoLastAction: () => void;
  onReopenBill: () => void;
  onJumpToInventory: () => void;
}

const WAVE_BARS = [6, 12, 18, 10, 16, 20, 9, 15, 19, 11, 14, 8, 17, 13, 7, 12];
const AVATAR_PALETTE = [
  { bg: '#FEF3C7', text: '#92400E' },
  { bg: '#E0E7FF', text: '#3730A3' },
  { bg: '#DCFCE7', text: '#065F46' },
];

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
  onSelectQueueCard,
  onPushToTalkPress,
  onSubmitTypedText,
  onTriggerDemoClip,
  onUndoLastAction,
  onReopenBill,
  onJumpToInventory,
}: LiveWorkbenchTabProps) {
  const [typedText, setTypedText] = useState('');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const hasActiveTranscript = isRecording || segments.length > 0;

  // On small mobile screens, bring active transcript & status into view immediately.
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
  };

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Show active banner & streaming transcript at TOP on mobile so users watch it live before the bill sheet opens */}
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
                <Icon name="undo" size={16} color="#FFFFFF" />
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
                <Icon name="receipt" size={20} color="#FFFFFF" />
                <Text style={styles.quickOpenText}>
                  View Bill · {activeBill.customerName} (₹{formatRupeesDecimal(activeBill.totalPaise)})
                </Text>
                <Icon name="chevron-right" size={20} color="#FFFFFF" />
              </Pressable>
            ) : null}

            {draftSkuCount > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open Draft SKUs tab"
                onPress={onJumpToInventory}
                style={({ pressed }) => [
                  styles.quickDraftBtn,
                  pressed && styles.cardPressed,
                ]}
              >
                <Icon name="camera" size={20} color={COLORS.warning} />
                <Text style={styles.quickDraftText}>
                  {draftSkuCount} Draft SKU waiting for photo
                </Text>
                <Icon name="chevron-right" size={20} color={COLORS.warning} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>WhatsApp Voice Notes</Text>
          <View style={styles.countPill}>
            <Text style={styles.sectionCount}>{queue.length} forwarded</Text>
          </View>
        </View>

        <View style={styles.queueList}>
          {queue.map((card, index) => {
            const avatar = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
            const initial = card.customerName.trim().charAt(0).toUpperCase();
            return (
              <Pressable
                key={card.id}
                accessibilityRole="button"
                accessibilityLabel={`Play voice note from ${card.customerName}, ${card.summaryAmountLabel}`}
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
                          {card.summaryAmountLabel.replace(/^Rs\s+/i, '₹')}
                        </Text>
                      </View>
                      {card.processed ? (
                        <View style={styles.doneChip}>
                          <Icon name="check" size={13} color={COLORS.successDark} strokeWidth={2.5} />
                          <Text style={styles.doneChipText}>Billed</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>

                {/* Authentic WhatsApp-style voice note mini bar */}
                <View style={styles.voiceBubble}>
                  <View
                    style={[
                      styles.playCircle,
                      card.processed && styles.playCircleDone,
                    ]}
                  >
                    <Icon
                      name={card.processed ? 'check' : 'play'}
                      size={16}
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
                </View>

                <Text style={styles.queueQuote} numberOfLines={1}>
                  "{card.transcript}"
                </Text>
              </Pressable>
            );
          })}
        </View>

        {!hasActiveTranscript ? (
          <TranscriptBox
            segments={segments}
            visibleWordLimit={visibleWordLimit}
            isRecording={isRecording}
            sourceLabel={transcriptSource}
          />
        ) : null}
      </ScrollView>

      {/* Modern elevated bottom workbench dock */}
      <View style={styles.dock}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isRecording ? 'Stop Push-to-Talk recording' : 'Push-to-Talk microphone'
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
          <Text style={styles.pttText}>
            {isRecording
              ? `Stop Recording (${recordingSeconds}s / 10s)`
              : 'Push to Talk (10s max)'}
          </Text>
        </Pressable>

        {/* WhatsApp-style pill composer */}
        <View style={styles.composerRow}>
          <TextInput
            value={typedText}
            onChangeText={setTypedText}
            placeholder="Type Hinglish order or edit..."
            placeholderTextColor={COLORS.inkMuted}
            style={styles.typeInput}
            returnKeyType="send"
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
            <Icon name="send" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Quick demo clips with clear scenario icons */}
        <View style={styles.clipsRow}>
          {DEMO_CLIPS.map((clip, i) => (
            <Pressable
              key={clip.id}
              accessibilityRole="button"
              accessibilityLabel={`Play test clip ${clip.label}`}
              onPress={() => onTriggerDemoClip(clip)}
              style={({ pressed }) => [
                styles.clipBtn,
                pressed && styles.clipBtnPressed,
              ]}
            >
              <Icon
                name={i === 0 ? 'volume' : i === 1 ? 'undo' : 'camera'}
                size={15}
                color={COLORS.primary}
              />
              <Text style={styles.clipBtnText} numberOfLines={2}>
                {clip.shortLabel}
              </Text>
            </Pressable>
          ))}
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
  },
  countPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusPill,
  },
  sectionCount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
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
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  queueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 20,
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
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountBadge: {
    paddingHorizontal: 10,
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
    fontSize: 14,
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
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  playCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.successDark,
    fontVariant: ['tabular-nums'],
  },
  queueQuote: {
    fontSize: 16,
    lineHeight: 22,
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
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.ink,
    lineHeight: 21,
  },
  bannerUndoBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.ink,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bannerUndoText: {
    fontSize: 14,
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
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    ...SHADOWS.card,
  },
  quickOpenText: {
    flex: 1,
    fontSize: 17,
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
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickDraftText: {
    flex: 1,
    fontSize: 17,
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
    gap: 10,
    paddingHorizontal: 18,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pttText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusPill,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    paddingLeft: 16,
    paddingRight: 5,
    paddingVertical: 4,
    minHeight: SIZES.minTarget,
    gap: 8,
  },
  typeInput: {
    flex: 1,
    fontSize: 18,
    color: COLORS.ink,
    paddingVertical: 8,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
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
    flex: 1,
    minHeight: 46,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 5,
  },
  clipBtnPressed: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  clipBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    textAlign: 'center',
    flexShrink: 1,
  },
});
