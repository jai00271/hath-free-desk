import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DEMO_CLIPS } from '../core/seed';
import type { ActiveBill, DemoClip, QueueCard, TranscriptSegment } from '../core/types';
import { formatRs } from '../core/billing';
import { TranscriptBox } from './TranscriptBox';
import { COLORS, SIZES, TYPE } from './theme';

interface LiveWorkbenchTabProps {
  queue: QueueCard[];
  segments: TranscriptSegment[];
  visibleWordLimit: number | null;
  transcriptSource: string | null;
  statusBanner: string | null;
  isRecording: boolean;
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

export function LiveWorkbenchTab({
  queue,
  segments,
  visibleWordLimit,
  transcriptSource,
  statusBanner,
  isRecording,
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

  const handleSendTyped = () => {
    const clean = typedText.trim();
    if (!clean) return;
    onSubmitTypedText(clean);
    setTypedText('');
  };

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>WhatsApp Voice-Note Queue</Text>
          <Text style={styles.sectionCount}>{queue.length} notes</Text>
        </View>

        <View style={styles.queueList}>
          {queue.map((card) => (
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
              <View style={styles.queueTopRow}>
                <View style={styles.queueNameWrap}>
                  <MaterialCommunityIcons
                    name={card.processed ? 'check-circle' : 'play-circle'}
                    size={26}
                    color={card.processed ? COLORS.success : COLORS.primary}
                  />
                  <Text style={styles.queueCustomer}>{card.customerName}</Text>
                </View>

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
                    {card.summaryAmountLabel}
                  </Text>
                </View>
              </View>

              <Text style={styles.queueQuote} numberOfLines={1}>
                "{card.transcript}"
              </Text>

              <View style={styles.queueMetaRow}>
                <Text style={styles.queueMetaText}>
                  Voice note {card.durationLabel} · {card.receivedLabel}
                </Text>
                <Text style={styles.queueActionHint}>
                  {card.processed ? 'Billed — Tap to replay' : 'Tap to bill'}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>

        {statusBanner ? (
          <View style={styles.bannerBox}>
            <MaterialCommunityIcons
              name={isSpeakingConfirmation ? 'volume-high' : 'information-outline'}
              size={22}
              color={COLORS.ink}
            />
            <Text style={styles.bannerText}>{statusBanner}</Text>
            {canUndo ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Undo last voice action"
                onPress={onUndoLastAction}
                style={styles.bannerUndoBtn}
              >
                <Text style={styles.bannerUndoText}>Undo</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <TranscriptBox
          segments={segments}
          visibleWordLimit={visibleWordLimit}
          isRecording={isRecording}
          sourceLabel={transcriptSource}
        />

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
                <MaterialCommunityIcons
                  name="receipt-text-outline"
                  size={22}
                  color={COLORS.primaryTextOnDark}
                />
                <Text style={styles.quickOpenText}>
                  Open Bill ({activeBill.customerName} · {formatRs(activeBill.totalPaise)})
                </Text>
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
                <MaterialCommunityIcons
                  name="camera-plus-outline"
                  size={22}
                  color={COLORS.warning}
                />
                <Text style={styles.quickDraftText}>
                  {draftSkuCount} Draft SKU — Add Photo
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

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
          <MaterialCommunityIcons
            name={isRecording ? 'stop-circle-outline' : 'microphone'}
            size={28}
            color={COLORS.primaryTextOnDark}
          />
          <Text style={styles.pttText}>
            {isRecording
              ? `Stop Recording (${recordingSeconds}s / 10s)`
              : 'Push to Talk (10s max)'}
          </Text>
        </Pressable>

        <View style={styles.typeRow}>
          <TextInput
            value={typedText}
            onChangeText={setTypedText}
            placeholder="Type Hinglish order or edit..."
            placeholderTextColor={COLORS.inkSecondary}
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
            <MaterialCommunityIcons
              name="send"
              size={22}
              color={COLORS.primaryTextOnDark}
            />
          </Pressable>
        </View>

        <View style={styles.clipsRow}>
          {DEMO_CLIPS.map((clip) => (
            <Pressable
              key={clip.id}
              accessibilityRole="button"
              accessibilityLabel={`Play test clip ${clip.label}`}
              onPress={() => onTriggerDemoClip(clip)}
              style={({ pressed }) => [
                styles.clipBtn,
                pressed && styles.cardPressed,
              ]}
            >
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
    gap: 14,
    paddingBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: TYPE.heading,
    fontWeight: '800',
    color: COLORS.ink,
  },
  sectionCount: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  queueList: {
    gap: 10,
  },
  queueCard: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 8,
  },
  queueCardProcessed: {
    borderColor: COLORS.successBorder,
    backgroundColor: '#F6FCF8',
  },
  cardPressed: {
    opacity: 0.82,
  },
  queueTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  queueNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  queueCustomer: {
    fontSize: TYPE.bodyLarge,
    fontWeight: '800',
    color: COLORS.ink,
  },
  amountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: SIZES.radiusPill,
    borderWidth: 1.5,
  },
  amountBadgeBaaki: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
  },
  amountBadgePaid: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  amountBadgeText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  amountBadgeTextBaaki: {
    color: COLORS.danger,
  },
  amountBadgeTextPaid: {
    color: COLORS.successDark,
  },
  queueQuote: {
    fontSize: TYPE.body,
    lineHeight: 26,
    color: COLORS.ink,
    fontWeight: '500',
  },
  queueMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  queueMetaText: {
    fontSize: TYPE.badge,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  queueActionHint: {
    fontSize: TYPE.badge,
    color: COLORS.primary,
    fontWeight: '800',
  },
  bannerBox: {
    backgroundColor: COLORS.warningSoft,
    borderWidth: 2,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerText: {
    flex: 1,
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.ink,
  },
  bannerUndoBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 16,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerUndoText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
  },
  quickActionRow: {
    gap: 10,
  },
  quickOpenBtn: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.ink,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickOpenText: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
    fontVariant: ['tabular-nums'],
  },
  quickDraftBtn: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 2,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickDraftText: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.ink,
  },
  dock: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 2,
    borderTopColor: COLORS.borderStrong,
    paddingHorizontal: SIZES.padMd,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  pttButton: {
    minHeight: SIZES.pttHeight,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.primaryPressed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  pttButtonRecording: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.dangerDark,
  },
  pttPressed: {
    opacity: 0.88,
  },
  pttText: {
    fontSize: TYPE.bodyLarge,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
    fontVariant: ['tabular-nums'],
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeInput: {
    flex: 1,
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.bg,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  sendBtn: {
    minWidth: SIZES.minTarget,
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.ink,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#7B828E',
  },
  clipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  clipBtn: {
    flex: 1,
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  clipBtnText: {
    fontSize: TYPE.badge,
    fontWeight: '800',
    color: COLORS.ink,
    textAlign: 'center',
  },
});
