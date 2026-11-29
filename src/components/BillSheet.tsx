import React, { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
import { Icon } from './Icons';
import { TranscriptBox } from './TranscriptBox';
import { COLORS, SHADOWS, SIZES, TYPE } from './theme';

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
    setCopyNotice('UPI payment link copied to clipboard');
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

    let note = 'Bill confirmed & stock updated. Opened WhatsApp.';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        note = 'Bill confirmed & stock updated. Copy or share the WhatsApp bill below.';
      }
    } catch {
      note = 'Bill confirmed & stock updated. Copy or share the WhatsApp bill below.';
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
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.webShell}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss bill sheet"
          onPress={onClose}
          style={styles.scrimTop}
        />
        <View style={styles.sheetRoot}>
          {/* Sheet handle + clean header */}
          <View style={styles.topBar}>
            <View style={styles.dragHandle} />
            <View style={styles.topRow}>
              <View style={styles.topTitleWrap}>
                <Text style={styles.sheetTitle}>{bill.customerName}</Text>
                <View style={styles.statusPillRow}>
                  <View
                    style={[
                      styles.stateDot,
                      bill.confirmed ? styles.stateDotDone : styles.stateDotDraft,
                    ]}
                  />
                  <Text style={styles.sheetSub}>
                    {bill.confirmed ? 'Confirmed · Stock updated' : 'Draft bill · Tap to edit'}
                  </Text>
                </View>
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
                <Icon name="close" size={20} color={COLORS.ink} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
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
                <Icon
                  name={isRecording ? 'stop' : 'mic'}
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.inlineMicText}>
                  {isRecording ? `Stop (${recordingSeconds}s)` : 'Voice Undo'}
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
                    <Text style={styles.quickCancelText}>Cancel</Text>
                  </Pressable>
                </>
              ) : null}
            </View>

            {statusBanner ? (
              <View style={styles.noticeBox}>
                <Icon name="volume" size={18} color={COLORS.primary} />
                <Text style={styles.noticeText}>{statusBanner}</Text>
              </View>
            ) : null}

            {/* Itemized rows */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Items ({bill.items.length})</Text>
              <View style={styles.groupedCard}>
                {bill.items.map((line, idx) => {
                  const step = line.unit === 'kg' ? 0.5 : 1;
                  return (
                    <View
                      key={line.id}
                      style={[
                        styles.itemRow,
                        idx > 0 && styles.rowDivider,
                        line.outOfStock && styles.itemRowOos,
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
                              <Icon name="sparkle" size={12} color={COLORS.successDark} />
                              <Text style={styles.memoryChipText}>
                                Memory · {line.memoryPhrase}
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
                            <Icon name="minus" size={18} color={COLORS.ink} />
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
                            <Icon name="plus" size={18} color={COLORS.ink} />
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
                          <Icon
                            name={line.outOfStock ? 'undo' : 'slash'}
                            size={15}
                            color={line.outOfStock ? '#FFFFFF' : COLORS.danger}
                          />
                          <Text
                            style={[
                              styles.oosText,
                              line.outOfStock && styles.oosTextActive,
                            ]}
                          >
                            {line.outOfStock ? 'Restore' : 'Out of Stock'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Paid / Baaki split */}
            <View style={styles.totalsCard}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Bill Total</Text>
                <Text style={styles.totalValue}>{formatRs(bill.totalPaise)}</Text>
              </View>

              <View style={styles.segmentedTrack}>
                <Pressable
                  accessibilityRole="button"
                  disabled={bill.confirmed}
                  onPress={() => onSetPaymentMode('paid')}
                  style={[
                    styles.segBtn,
                    bill.baakiPaise === 0 && bill.totalPaise > 0 && styles.segBtnPaidActive,
                    bill.confirmed && styles.qtyBtnDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.segBtnText,
                      bill.baakiPaise === 0 && bill.totalPaise > 0 && styles.segBtnTextActive,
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
                    styles.segBtn,
                    bill.paidPaise === 0 && bill.totalPaise > 0 && styles.segBtnBaakiActive,
                    bill.confirmed && styles.qtyBtnDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.segBtnText,
                      bill.paidPaise === 0 && bill.totalPaise > 0 && styles.segBtnTextActive,
                    ]}
                  >
                    All Baaki
                  </Text>
                </Pressable>
              </View>

              <View style={styles.paidInputRow}>
                <Text style={styles.paidInputLabel}>Paid now (Rs)</Text>
                <TextInput
                  value={paidInput}
                  onChangeText={handleCustomPaidChange}
                  editable={!bill.confirmed}
                  keyboardType="decimal-pad"
                  style={styles.paidInput}
                />
              </View>

              <View style={styles.splitSummaryRow}>
                <View style={styles.summaryPillPaid}>
                  <Text style={styles.paidSummary}>
                    Paid {formatRs(bill.paidPaise)}
                  </Text>
                </View>
                <View style={styles.summaryPillBaaki}>
                  <Text style={styles.baakiSummary}>
                    Baaki {formatRs(bill.baakiPaise)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Offline UPI QR (hidden when baaki is 0) */}
            {bill.baakiPaise > 0 ? (
              <View style={styles.qrCard}>
                <Text style={styles.qrTitle}>
                  Scan UPI QR · {formatRs(bill.baakiPaise)} Baaki
                </Text>
                <View style={styles.qrInner}>
                  <QRCode
                    value={upiUri}
                    size={168}
                    color={COLORS.ink}
                    backgroundColor="#FFFFFF"
                  />
                </View>
                <Text style={styles.upiUriText} selectable>
                  {upiId} · AnjaliCounter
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
                  <Icon name="copy" size={18} color={COLORS.primary} />
                  <Text style={styles.copyUpiText}>Copy UPI Link</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.paidDoneBox}>
                <Icon name="check-circle" size={22} color={COLORS.successDark} />
                <Text style={styles.paidDoneText}>
                  Fully paid — UPI QR hidden.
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
                placeholder="Blank opens WhatsApp contact picker"
                placeholderTextColor={COLORS.inkMuted}
                keyboardType="phone-pad"
                style={styles.phoneInput}
              />
            </View>

            {copyNotice ? (
              <View style={styles.noticeBox}>
                <Icon name="check-circle" size={18} color={COLORS.successDark} />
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
              <Icon name="whatsapp" size={24} color="#FFFFFF" />
              <Text style={styles.confirmBtnText}>
                {bill.confirmed
                  ? 'Confirmed · Send Again on WhatsApp'
                  : 'Confirm & Send on WhatsApp'}
              </Text>
            </Pressable>

            {/* Inline WhatsApp Preview + Copy/Share fallback */}
            {whatsAppPreview ? (
              <View style={styles.previewCard}>
                <Text style={styles.previewNote}>{whatsAppPreview.note}</Text>
                <View style={styles.whatsappBubble}>
                  <Text style={styles.previewMessage} selectable>
                    {whatsAppPreview.message}
                  </Text>
                </View>
                <View style={styles.previewActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void handleCopyWhatsAppMessage()}
                    style={({ pressed }) => [
                      styles.previewActionBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Icon name="copy" size={18} color={COLORS.ink} />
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
                    <Icon name="share" size={18} color={COLORS.ink} />
                    <Text style={styles.previewActionText}>Share Sheet</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  webShell: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  scrimTop: {
    width: '100%',
    height: 44,
  },
  sheetRoot: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  topBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
    paddingHorizontal: SIZES.padMd,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 6,
  },
  dragHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.hairlineStrong,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topTitleWrap: {
    flex: 1,
    gap: 2,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.ink,
  },
  statusPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stateDotDraft: {
    backgroundColor: COLORS.primary,
  },
  stateDotDone: {
    backgroundColor: COLORS.success,
  },
  sheetSub: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padMd,
    gap: 12,
    paddingBottom: 36,
  },
  voiceBar: {
    flexDirection: 'row',
    gap: 8,
  },
  inlineMicBtn: {
    flex: 1.2,
    minHeight: 50,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  inlineMicLive: {
    backgroundColor: COLORS.danger,
  },
  inlineMicText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickUndoBtn: {
    minHeight: 50,
    paddingHorizontal: 13,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radiusPill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickUndoText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  quickCancelBtn: {
    minHeight: 50,
    paddingHorizontal: 13,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: SIZES.radiusPill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.danger,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
    paddingHorizontal: 2,
  },
  groupedCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  itemRow: {
    padding: 14,
    gap: 10,
  },
  itemRowOos: {
    backgroundColor: '#FFF7F7',
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemInfo: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.ink,
  },
  itemSub: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  memoryChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.successSoft,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  memoryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  lineAmount: {
    fontSize: 21,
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
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusPill,
    padding: 3,
    gap: 4,
  },
  qtyBtn: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  qtyBtnDisabled: {
    opacity: 0.45,
  },
  qtyVal: {
    minWidth: 42,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  oosBtn: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.dangerSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  oosBtnActive: {
    backgroundColor: COLORS.danger,
  },
  oosText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.danger,
  },
  oosTextActive: {
    color: '#FFFFFF',
  },
  totalsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 15,
    gap: 12,
    ...SHADOWS.card,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  totalValue: {
    fontSize: TYPE.amount,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  segmentedTrack: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceTrack,
    borderRadius: SIZES.radiusPill,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: SIZES.radiusPill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segBtnPaidActive: {
    backgroundColor: COLORS.success,
  },
  segBtnBaakiActive: {
    backgroundColor: COLORS.danger,
  },
  segBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  segBtnTextActive: {
    color: '#FFFFFF',
  },
  paidInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paidInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  paidInput: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    fontVariant: ['tabular-nums'],
  },
  splitSummaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryPillPaid: {
    flex: 1,
    backgroundColor: COLORS.successSoft,
    borderRadius: SIZES.radiusSm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  summaryPillBaaki: {
    flex: 1,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: SIZES.radiusSm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  paidSummary: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.successDark,
    fontVariant: ['tabular-nums'],
  },
  baakiSummary: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  qrCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 16,
    alignItems: 'center',
    gap: 12,
    ...SHADOWS.card,
  },
  qrTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
  },
  qrInner: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  upiUriText: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  copyUpiBtn: {
    alignSelf: 'stretch',
    minHeight: 50,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.primarySoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  copyUpiText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  paidDoneBox: {
    backgroundColor: COLORS.successSoft,
    borderRadius: SIZES.radius,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paidDoneText: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  phoneCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 14,
    gap: 8,
    ...SHADOWS.card,
  },
  phoneLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  phoneInput: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    fontSize: 18,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
  },
  noticeBox: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.ink,
  },
  confirmBtn: {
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
  confirmBtnText: {
    fontSize: 19,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  disabledBtn: {
    backgroundColor: '#94A3B8',
  },
  previewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    padding: 14,
    gap: 10,
    ...SHADOWS.card,
  },
  previewNote: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  whatsappBubble: {
    backgroundColor: COLORS.whatsappBubble,
    borderWidth: 1,
    borderColor: COLORS.whatsappBubbleBorder,
    borderRadius: 14,
    padding: 12,
  },
  previewMessage: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.ink,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 10,
  },
  previewActionBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusPill,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  previewActionText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  pressed: {
    opacity: 0.8,
  },
});
