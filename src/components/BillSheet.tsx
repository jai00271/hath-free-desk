import React, { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import {
  buildUpiUri,
  buildWhatsAppBillMessage,
  buildWhatsAppUrl,
  formatQty,
  formatRs,
  formatRupeesDecimal,
} from '../core/billing';
import type { ActiveBill } from '../core/types';
import { TranscriptBox } from './TranscriptBox';
import { COLORS, SIZES, TYPE } from './theme';

interface BillSheetProps {
  visible: boolean;
  bill: ActiveBill | null;
  upiId: string;
  isRecording: boolean;
  recordingSeconds: number;
  visibleWordLimit: number | null;
  statusBanner: string | null;
  onClose: () => void;
  onVoiceUndoMicPress: () => void;
  onQuickVoiceCommand: (commandText: string) => void;
  onToggleOutOfStock: (lineId: string) => void;
  onChangeLineQty: (lineId: string, nextQty: number) => void;
  onSetPaymentMode: (mode: 'paid' | 'baaki' | 'custom', paidPaise?: number) => void;
  onUpdatePhone: (phone: string) => void;
  onConfirmBill: () => ActiveBill | null;
}

export function BillSheet({
  visible,
  bill,
  upiId,
  isRecording,
  recordingSeconds,
  visibleWordLimit,
  statusBanner,
  onClose,
  onVoiceUndoMicPress,
  onQuickVoiceCommand,
  onToggleOutOfStock,
  onChangeLineQty,
  onSetPaymentMode,
  onUpdatePhone,
  onConfirmBill,
}: BillSheetProps) {
  const [paidInput, setPaidInput] = useState('0');
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const [whatsAppPreview, setWhatsAppPreview] = useState<{
    message: string;
    url: string;
    note: string;
  } | null>(null);

  useEffect(() => {
    if (!bill) {
      setWhatsAppPreview(null);
      return;
    }
    setPaidInput(formatRupeesDecimal(bill.paidPaise));
  }, [bill?.billId, bill?.paidPaise]);

  if (!bill) return null;

  const upiUri = buildUpiUri(upiId, bill.baakiPaise);
  const canConfirm = bill.totalPaise > 0;

  const handleCopyUpi = async () => {
    await Clipboard.setStringAsync(upiUri);
    setCopyNotice('UPI payment link copied');
  };

  const handleCustomPaidChange = (raw: string) => {
    setPaidInput(raw);
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const parsed = parseFloat(cleaned);
    const paise = Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
    onSetPaymentMode('custom', paise);
  };

  const handleConfirmAndWhatsApp = async () => {
    if (!canConfirm) return;
    const confirmed = onConfirmBill();
    const targetBill = confirmed ?? bill;
    const message = buildWhatsAppBillMessage(targetBill, upiId);
    const { url } = buildWhatsAppUrl(targetBill.phone, message);

    let note = 'Bill locked & stock updated. Opened WhatsApp.';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        note = 'Bill locked & stock updated. WhatsApp app unavailable — copy or share below.';
      }
    } catch {
      note = 'Bill locked & stock updated. Use Copy Bill or Share Sheet below.';
    }

    setWhatsAppPreview({ message, url, note });
  };

  const handleCopyWhatsAppMessage = async () => {
    const msg =
      whatsAppPreview?.message ?? buildWhatsAppBillMessage(bill, upiId);
    await Clipboard.setStringAsync(msg);
    setCopyNotice('WhatsApp bill copied');
  };

  const handleShareBill = async () => {
    const msg =
      whatsAppPreview?.message ?? buildWhatsAppBillMessage(bill, upiId);
    try {
      await Share.share({ message: msg });
    } catch {
      setCopyNotice('Share dismissed');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.sheetRoot}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.topTitleWrap}>
            <Text style={styles.sheetTitle}>{bill.customerName}</Text>
            <Text style={styles.sheetSub}>
              {bill.confirmed ? 'Confirmed & Stock Updated' : 'Draft Bill — Ready to Confirm'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close bill sheet"
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeBtn,
              pressed && styles.pressed,
            ]}
          >
            <MaterialCommunityIcons name="close" size={24} color={COLORS.ink} />
            <Text style={styles.closeText}>Back</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Filtered transcript kept visible above the bill */}
          <TranscriptBox
            segments={bill.segments}
            visibleWordLimit={visibleWordLimit}
            isRecording={isRecording}
            sourceLabel="Filtered Transcript"
            compact
          />

          {/* Inline Voice Undo / Mic bar */}
          <View style={styles.voiceBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voice Undo microphone"
              onPress={onVoiceUndoMicPress}
              disabled={bill.confirmed}
              style={({ pressed }) => [
                styles.inlineMicBtn,
                isRecording && styles.inlineMicLive,
                bill.confirmed && styles.disabledBtn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name={isRecording ? 'stop-circle-outline' : 'microphone'}
                size={22}
                color={COLORS.primaryTextOnDark}
              />
              <Text style={styles.inlineMicText}>
                {isRecording ? `Stop (${recordingSeconds}s)` : 'Voice Undo / Mic'}
              </Text>
            </Pressable>

            {!bill.confirmed ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Voice edit to 1 patchwork bag"
                  onPress={() =>
                    onQuickVoiceCommand('Ruko, do nahi ek patchwork bag karo')
                  }
                  style={({ pressed }) => [
                    styles.quickUndoBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.quickUndoText}>Do nahi ek</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancel bill by voice"
                  onPress={() => onQuickVoiceCommand('Cancel karo')}
                  style={({ pressed }) => [
                    styles.quickCancelBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.quickCancelText}>Cancel karo</Text>
                </Pressable>
              </>
            ) : null}
          </View>

          {statusBanner ? (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>{statusBanner}</Text>
            </View>
          ) : null}

          {/* Itemized rows */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Items</Text>
            {bill.items.map((line) => {
              const step = line.unit === 'kg' ? 0.5 : 1;
              return (
                <View
                  key={line.id}
                  style={[
                    styles.itemCard,
                    line.outOfStock && styles.itemCardOos,
                  ]}
                >
                  <View style={styles.itemTopRow}>
                    <View style={styles.itemInfo}>
                      <Text
                        style={[
                          styles.itemName,
                          line.outOfStock && styles.strikethrough,
                        ]}
                      >
                        {line.name}
                      </Text>
                      <Text style={styles.itemSub}>
                        {formatQty(line.quantity, line.unit)} × {formatRs(line.unitPricePaise)}
                      </Text>
                      {line.matchedViaMemory ? (
                        <View style={styles.memoryChip}>
                          <MaterialCommunityIcons
                            name="brain"
                            size={14}
                            color={COLORS.successDark}
                          />
                          <Text style={styles.memoryChipText}>
                            Memory: {line.memoryPhrase}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <Text
                      style={[
                        styles.lineAmount,
                        line.outOfStock && styles.strikethrough,
                      ]}
                    >
                      {formatRs(line.lineTotalPaise)}
                    </Text>
                  </View>

                  <View style={styles.itemControls}>
                    <View style={styles.qtyGroup}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Decrease ${line.name}`}
                        disabled={bill.confirmed || line.outOfStock}
                        onPress={() => onChangeLineQty(line.id, line.quantity - step)}
                        style={[
                          styles.qtyBtn,
                          (bill.confirmed || line.outOfStock) && styles.qtyBtnDisabled,
                        ]}
                      >
                        <MaterialCommunityIcons name="minus" size={22} color={COLORS.ink} />
                      </Pressable>
                      <Text style={styles.qtyVal}>
                        {formatQty(line.quantity, line.unit)}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Increase ${line.name}`}
                        disabled={bill.confirmed || line.outOfStock}
                        onPress={() => onChangeLineQty(line.id, line.quantity + step)}
                        style={[
                          styles.qtyBtn,
                          (bill.confirmed || line.outOfStock) && styles.qtyBtnDisabled,
                        ]}
                      >
                        <MaterialCommunityIcons name="plus" size={22} color={COLORS.ink} />
                      </Pressable>
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Toggle out of stock for ${line.name}`}
                      disabled={bill.confirmed}
                      onPress={() => onToggleOutOfStock(line.id)}
                      style={[
                        styles.oosBtn,
                        line.outOfStock && styles.oosBtnActive,
                        bill.confirmed && styles.qtyBtnDisabled,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={line.outOfStock ? 'restore' : 'cancel'}
                        size={18}
                        color={line.outOfStock ? COLORS.primaryTextOnDark : COLORS.danger}
                      />
                      <Text
                        style={[
                          styles.oosText,
                          line.outOfStock && styles.oosTextActive,
                        ]}
                      >
                        {line.outOfStock ? 'Restore Item' : 'Out of Stock'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Paid / Baaki split */}
          <View style={styles.totalsCard}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{formatRs(bill.totalPaise)}</Text>
            </View>

            <View style={styles.splitBtnRow}>
              <Pressable
                accessibilityRole="button"
                disabled={bill.confirmed}
                onPress={() => onSetPaymentMode('paid')}
                style={[
                  styles.splitBtn,
                  bill.baakiPaise === 0 && bill.totalPaise > 0 && styles.splitBtnPaidActive,
                  bill.confirmed && styles.qtyBtnDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.splitBtnText,
                    bill.baakiPaise === 0 && bill.totalPaise > 0 && styles.splitBtnTextActive,
                  ]}
                >
                  All Paid
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={bill.confirmed}
                onPress={() => onSetPaymentMode('baaki')}
                style={[
                  styles.splitBtn,
                  bill.paidPaise === 0 && bill.totalPaise > 0 && styles.splitBtnBaakiActive,
                  bill.confirmed && styles.qtyBtnDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.splitBtnText,
                    bill.paidPaise === 0 && bill.totalPaise > 0 && styles.splitBtnTextActive,
                  ]}
                >
                  All Baaki
                </Text>
              </Pressable>
            </View>

            <View style={styles.paidInputRow}>
              <Text style={styles.paidInputLabel}>Paid now (Rs):</Text>
              <TextInput
                value={paidInput}
                onChangeText={handleCustomPaidChange}
                editable={!bill.confirmed}
                keyboardType="decimal-pad"
                style={styles.paidInput}
              />
            </View>

            <View style={styles.splitSummaryRow}>
              <Text style={styles.paidSummary}>
                Paid: {formatRs(bill.paidPaise)}
              </Text>
              <Text style={styles.baakiSummary}>
                Baaki: {formatRs(bill.baakiPaise)}
              </Text>
            </View>
          </View>

          {/* Offline UPI QR (hidden when baaki is 0) */}
          {bill.baakiPaise > 0 ? (
            <View style={styles.qrCard}>
              <Text style={styles.sectionTitle}>
                Offline UPI QR ({formatRs(bill.baakiPaise)} Baaki)
              </Text>
              <View style={styles.qrInner}>
                <QRCode
                  value={upiUri}
                  size={172}
                  color={COLORS.ink}
                  backgroundColor={COLORS.surface}
                />
              </View>
              <Text style={styles.upiUriText} selectable>
                {upiUri}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Copy UPI payment link"
                onPress={() => void handleCopyUpi()}
                style={({ pressed }) => [
                  styles.copyUpiBtn,
                  pressed && styles.pressed,
                ]}
              >
                <MaterialCommunityIcons name="content-copy" size={20} color={COLORS.ink} />
                <Text style={styles.copyUpiText}>Copy UPI</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.paidDoneBox}>
              <MaterialCommunityIcons
                name="check-circle"
                size={24}
                color={COLORS.successDark}
              />
              <Text style={styles.paidDoneText}>
                Baaki is Rs 0.00 — UPI QR hidden.
              </Text>
            </View>
          )}

          {/* Optional customer phone (never seeded) */}
          <View style={styles.phoneCard}>
            <Text style={styles.phoneLabel}>
              Customer WhatsApp Number (optional)
            </Text>
            <TextInput
              value={bill.phone}
              onChangeText={onUpdatePhone}
              placeholder="Leave blank to pick contact in WhatsApp"
              placeholderTextColor={COLORS.inkSecondary}
              keyboardType="phone-pad"
              style={styles.phoneInput}
            />
          </View>

          {copyNotice ? (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>{copyNotice}</Text>
            </View>
          ) : null}

          {/* Confirm & Send on WhatsApp */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Confirm and send bill on WhatsApp"
            disabled={!canConfirm}
            onPress={() => void handleConfirmAndWhatsApp()}
            style={({ pressed }) => [
              styles.confirmBtn,
              !canConfirm && styles.disabledBtn,
              pressed && styles.pressed,
            ]}
          >
            <MaterialCommunityIcons
              name="whatsapp"
              size={26}
              color={COLORS.primaryTextOnDark}
            />
            <Text style={styles.confirmBtnText}>
              {bill.confirmed
                ? 'Confirmed — Send Again on WhatsApp'
                : 'Confirm & Send on WhatsApp'}
            </Text>
          </Pressable>

          {/* Inline WhatsApp Preview + Copy/Share fallback */}
          {whatsAppPreview ? (
            <View style={styles.previewCard}>
              <Text style={styles.previewNote}>{whatsAppPreview.note}</Text>
              <Text style={styles.previewMessage} selectable>
                {whatsAppPreview.message}
              </Text>
              <View style={styles.previewActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleCopyWhatsAppMessage()}
                  style={({ pressed }) => [
                    styles.previewActionBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons name="content-copy" size={20} color={COLORS.ink} />
                  <Text style={styles.previewActionText}>Copy Bill</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleShareBill()}
                  style={({ pressed }) => [
                    styles.previewActionBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons name="share-variant" size={20} color={COLORS.ink} />
                  <Text style={styles.previewActionText}>Share Sheet</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetRoot: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.borderStrong,
    paddingHorizontal: SIZES.padMd,
    paddingTop: 14,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topTitleWrap: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: TYPE.amount,
    fontWeight: '800',
    color: COLORS.ink,
  },
  sheetSub: {
    fontSize: TYPE.badge,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  closeBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 14,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  closeText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.ink,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padMd,
    gap: 14,
    paddingBottom: 36,
  },
  voiceBar: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  inlineMicBtn: {
    flexGrow: 1,
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  inlineMicLive: {
    backgroundColor: COLORS.danger,
  },
  inlineMicText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
  },
  quickUndoBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickUndoText: {
    fontSize: TYPE.badge,
    fontWeight: '800',
    color: COLORS.ink,
  },
  quickCancelBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 2,
    borderColor: COLORS.dangerBorder,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickCancelText: {
    fontSize: TYPE.badge,
    fontWeight: '800',
    color: COLORS.danger,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: TYPE.heading,
    fontWeight: '800',
    color: COLORS.ink,
  },
  itemCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 12,
  },
  itemCardOos: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    fontSize: TYPE.bodyLarge,
    fontWeight: '800',
    color: COLORS.ink,
  },
  itemSub: {
    fontSize: TYPE.label,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    color: COLORS.dangerDark,
  },
  memoryChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  memoryChipText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  lineAmount: {
    fontSize: TYPE.amount,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  itemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  qtyGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyBtn: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnDisabled: {
    opacity: 0.45,
  },
  qtyVal: {
    minWidth: 44,
    textAlign: 'center',
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  oosBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 14,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  oosBtnActive: {
    backgroundColor: COLORS.danger,
  },
  oosText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.danger,
  },
  oosTextActive: {
    color: COLORS.primaryTextOnDark,
  },
  totalsCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: TYPE.bodyLarge,
    fontWeight: '800',
    color: COLORS.ink,
  },
  totalValue: {
    fontSize: TYPE.amount,
    fontWeight: '900',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  splitBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  splitBtn: {
    flex: 1,
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splitBtnPaidActive: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.successDark,
  },
  splitBtnBaakiActive: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.dangerDark,
  },
  splitBtnText: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.ink,
  },
  splitBtnTextActive: {
    color: COLORS.primaryTextOnDark,
  },
  paidInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paidInputLabel: {
    fontSize: TYPE.body,
    fontWeight: '700',
    color: COLORS.ink,
  },
  paidInput: {
    flex: 1,
    minHeight: SIZES.minTarget,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    fontSize: TYPE.bodyLarge,
    fontWeight: '800',
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    fontVariant: ['tabular-nums'],
  },
  splitSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
  },
  paidSummary: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.successDark,
    fontVariant: ['tabular-nums'],
  },
  baakiSummary: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  qrCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    alignItems: 'center',
    gap: 12,
  },
  qrInner: {
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  upiUriText: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
  copyUpiBtn: {
    alignSelf: 'stretch',
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  copyUpiText: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.ink,
  },
  paidDoneBox: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 2,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paidDoneText: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  phoneCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 8,
  },
  phoneLabel: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.ink,
  },
  phoneInput: {
    minHeight: SIZES.minTarget,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    fontSize: TYPE.body,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
  },
  noticeBox: {
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1.5,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    padding: 12,
  },
  noticeText: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.ink,
  },
  confirmBtn: {
    minHeight: SIZES.pttHeight,
    backgroundColor: COLORS.success,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.successDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  confirmBtnText: {
    fontSize: TYPE.bodyLarge,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
  },
  disabledBtn: {
    backgroundColor: '#9CA3AF',
    borderColor: '#6B7280',
  },
  previewCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 10,
  },
  previewNote: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  previewMessage: {
    fontSize: TYPE.label,
    lineHeight: 24,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 10,
  },
  previewActionBtn: {
    flex: 1,
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  previewActionText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.ink,
  },
  pressed: {
    opacity: 0.8,
  },
});
