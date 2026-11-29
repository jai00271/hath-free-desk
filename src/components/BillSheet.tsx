import React, { useEffect, useRef, useState } from 'react';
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
  formatRupeesDecimal,
  sanitizeIndianPhone,
} from '../core/billing';
import type { ActiveBill } from '../core/types';
import { Icon } from './Icons';
import { ProductSwatch } from './ProductSwatch';
import { TranscriptBox } from './TranscriptBox';
import { COLORS, SHADOWS, SIZES, TYPE } from './theme';

interface BillSheetProps {
  visible: boolean;
  bill: ActiveBill | null;
  upiId: string;
  isRecording: boolean;
  recordingSeconds: number;
  visibleWordLimit: number | null;
  sheetToast: string | null;
  stockShortages: Record<string, number>;
  onClose: () => void;
  onVoiceUndoMicPress: () => void;
  onQuickVoiceCommand: (commandText: string) => void;
  onToggleOutOfStock: (lineId: string) => void;
  onChangeLineQty: (lineId: string, nextQty: number) => void;
  onRemoveLine: (lineId: string) => void;
  onSetPaymentMode: (mode: 'paid' | 'baaki' | 'custom', paidPaise?: number) => void;
  onUpdatePhone: (phone: string) => void;
  onUpdateCustomerName: (name: string) => void;
  onConfirmBill: () => ActiveBill | null;
}

export function BillSheet({
  visible,
  bill,
  upiId,
  isRecording,
  recordingSeconds,
  visibleWordLimit,
  sheetToast,
  stockShortages,
  onClose,
  onVoiceUndoMicPress,
  onQuickVoiceCommand,
  onToggleOutOfStock,
  onChangeLineQty,
  onRemoveLine,
  onSetPaymentMode,
  onUpdatePhone,
  onUpdateCustomerName,
  onConfirmBill,
}: BillSheetProps) {
  const [paidInput, setPaidInput] = useState('0.00');
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customerDraft, setCustomerDraft] = useState('');
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const [whatsAppPreview, setWhatsAppPreview] = useState<{
    message: string;
    url: string;
    note: string;
  } | null>(null);
  const isEditingPaidRef = useRef(false);
  const lastBillIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!bill) {
      setWhatsAppPreview(null);
      setCopyNotice(null);
      setEditingCustomer(false);
      lastBillIdRef.current = null;
      return;
    }
    const billChanged = lastBillIdRef.current !== bill.billId;
    if (billChanged) {
      lastBillIdRef.current = bill.billId;
      isEditingPaidRef.current = false;
      setEditingCustomer(false);
      setCustomerDraft(bill.customerName);
      setPaidInput(formatRupeesDecimal(bill.paidPaise));
      return;
    }
    // Only resync formatted text when the user is NOT actively typing into the Paid now field
    if (!isEditingPaidRef.current) {
      setPaidInput(formatRupeesDecimal(bill.paidPaise));
    }
  }, [bill?.billId, bill?.paidPaise]);

  if (!bill) return null;

  const upiUri = buildUpiUri(upiId, bill.baakiPaise);
  const canConfirm = bill.totalPaise > 0;
  const isPaidFull = bill.totalPaise > 0 && bill.baakiPaise === 0;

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
        note = 'Bill locked & stock updated. Copy or share the WhatsApp bill below.';
      }
    } catch {
      note = 'Bill locked & stock updated. Copy or share the WhatsApp bill below.';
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

  const activeToast = copyNotice || sheetToast;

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
          {/* Sheet handle + Customer + Hero Total Header */}
          <View style={styles.topBar}>
            <View style={styles.dragHandle} />
            <View style={styles.topRow}>
              <View style={styles.topTitleWrap}>
                {editingCustomer && !bill.confirmed ? (
                  <View style={styles.customerEditRow}>
                    <TextInput
                      value={customerDraft}
                      onChangeText={setCustomerDraft}
                      placeholder="Customer name"
                      placeholderTextColor={COLORS.inkMuted}
                      autoFocus
                      style={styles.customerEditInput}
                      returnKeyType="done"
                      onSubmitEditing={() => {
                        const clean = customerDraft.trim() || 'Walk-in Customer';
                        onUpdateCustomerName(clean);
                        setEditingCustomer(false);
                      }}
                    />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        const clean = customerDraft.trim() || 'Walk-in Customer';
                        onUpdateCustomerName(clean);
                        setEditingCustomer(false);
                      }}
                      style={styles.customerSaveBtn}
                    >
                      <Icon name="check" size={16} color="#FFFFFF" />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    disabled={bill.confirmed}
                    onPress={() => {
                      setCustomerDraft(bill.customerName);
                      setEditingCustomer(true);
                    }}
                  >
                    <Text style={styles.sheetTitle} numberOfLines={1}>
                      {bill.customerName}
                    </Text>
                  </Pressable>
                )}
                <View style={styles.statusPillRow}>
                  <View
                    style={[
                      styles.stateDot,
                      bill.confirmed ? styles.stateDotDone : styles.stateDotDraft,
                    ]}
                  />
                  <Text style={styles.sheetSub}>
                    {bill.confirmed
                      ? 'Confirmed · Stock updated once'
                      : 'Verified draft · Tap name to edit'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.heroAmountPill,
                  isPaidFull ? styles.heroPaidPill : styles.heroBaakiPill,
                ]}
              >
                <Text
                  style={[
                    styles.heroAmountText,
                    isPaidFull ? styles.heroPaidText : styles.heroBaakiText,
                  ]}
                >
                  ₹{formatRupeesDecimal(bill.totalPaise)}
                </Text>
                <Text
                  style={[
                    styles.heroStatusText,
                    isPaidFull ? styles.heroPaidText : styles.heroBaakiText,
                  ]}
                >
                  {isPaidFull ? 'Paid' : `₹${formatRupeesDecimal(bill.baakiPaise)} Due`}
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
            {/* Compact filtered transcript always visible above items without burying the bill */}
            <TranscriptBox
              segments={bill.segments}
              visibleWordLimit={visibleWordLimit}
              isRecording={isRecording}
              compact
            />

            {/* Sleek inline Voice Undo / Mic bar */}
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
                  size={17}
                  color="#FFFFFF"
                />
                <Text style={styles.inlineMicText}>
                  {isRecording ? `Stop (${recordingSeconds}s)` : 'Voice Fix'}
                </Text>
              </Pressable>

              {!bill.confirmed ? (
                <>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Try voice correction: make it 1 patchwork bag"
                    onPress={() =>
                      onQuickVoiceCommand('Ruko, do nahi ek patchwork bag karo')
                    }
                    style={({ pressed }) => [
                      styles.quickUndoBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.quickUndoText}>Try: "1 bag"</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Discard draft bill by voice"
                    onPress={() => onQuickVoiceCommand('Cancel karo')}
                    style={({ pressed }) => [
                      styles.quickCancelBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.quickCancelText}>Discard</Text>
                  </Pressable>
                </>
              ) : null}
            </View>

            {activeToast ? (
              <View style={styles.toastBar}>
                <Icon name="check-circle" size={16} color={COLORS.successDark} />
                <Text style={styles.toastText}>{activeToast}</Text>
              </View>
            ) : null}

            {/* Itemized rows (immediately visible above the fold on mobile!) */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Bill Items ({bill.items.length})</Text>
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
                        <ProductSwatch name={line.name} size={42} />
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
                            {formatQty(line.quantity, line.unit)} × ₹{formatRupeesDecimal(line.unitPricePaise)}
                          </Text>
                          {line.matchedViaMemory ? (
                            <View style={styles.memoryChip}>
                              <Icon name="sparkle" size={11} color={COLORS.successDark} />
                              <Text style={styles.memoryChipText}>
                                Nickname · "{line.memoryPhrase}"
                              </Text>
                            </View>
                          ) : null}
                          {stockShortages[line.id] !== undefined && !bill.confirmed ? (
                            <View style={styles.shortageChip}>
                              <Text style={styles.shortageText}>
                                Only {formatQty(stockShortages[line.id], line.unit)} in stock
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
                          ₹{formatRupeesDecimal(line.lineTotalPaise)}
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
                            <Icon name="minus" size={17} color={COLORS.ink} />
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
                            <Icon name="plus" size={17} color={COLORS.ink} />
                          </Pressable>
                        </View>

                        <View style={styles.rightItemActions}>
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
                              size={14}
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

                          {!bill.confirmed ? (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Remove ${line.name} from bill`}
                              onPress={() => onRemoveLine(line.id)}
                              style={({ pressed }) => [
                                styles.removeLineBtn,
                                pressed && styles.pressed,
                              ]}
                            >
                              <Icon name="trash" size={16} color={COLORS.inkSecondary} />
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Paid / Baaki split */}
            <View style={styles.totalsCard}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Payment Split</Text>
                <Text style={styles.totalValue}>₹{formatRupeesDecimal(bill.totalPaise)}</Text>
              </View>

              <View style={styles.segmentedTrack}>
                <Pressable
                  accessibilityRole="button"
                  disabled={bill.confirmed}
                  onPress={() => onSetPaymentMode('paid')}
                  style={[
                    styles.segBtn,
                    isPaidFull && styles.segBtnPaidActive,
                    bill.confirmed && styles.qtyBtnDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.segBtnText,
                      isPaidFull && styles.segBtnTextActive,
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
                    All Due (Baaki)
                  </Text>
                </Pressable>
              </View>

              <View style={styles.paidInputRow}>
                <Text style={styles.paidInputLabel}>Paid now</Text>
                <View style={styles.rupeeInputBox}>
                  <Text style={styles.rupeePrefix}>₹</Text>
                  <TextInput
                    value={paidInput}
                    onChangeText={handleCustomPaidChange}
                    onFocus={() => {
                      isEditingPaidRef.current = true;
                    }}
                    onBlur={() => {
                      isEditingPaidRef.current = false;
                      setPaidInput(formatRupeesDecimal(bill.paidPaise));
                    }}
                    editable={!bill.confirmed}
                    keyboardType="decimal-pad"
                    style={styles.paidInput}
                  />
                </View>
              </View>

              {!bill.confirmed && bill.totalPaise > 0 ? (
                <View style={styles.quickPayRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      onSetPaymentMode('custom', Math.round(bill.totalPaise / 2))
                    }
                    style={styles.quickPayChip}
                  >
                    <Text style={styles.quickPayText}>Half (50%)</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      onSetPaymentMode('custom', bill.paidPaise + 10000)
                    }
                    style={styles.quickPayChip}
                  >
                    <Text style={styles.quickPayText}>+₹100</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      onSetPaymentMode('custom', bill.paidPaise + 20000)
                    }
                    style={styles.quickPayChip}
                  >
                    <Text style={styles.quickPayText}>+₹200</Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.splitSummaryRow}>
                <View style={styles.summaryPillPaid}>
                  <Text style={styles.paidSummary}>
                    Paid ₹{formatRupeesDecimal(bill.paidPaise)}
                  </Text>
                </View>
                <View style={styles.summaryPillBaaki}>
                  <Text style={styles.baakiSummary}>
                    Due (Baaki) ₹{formatRupeesDecimal(bill.baakiPaise)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Offline UPI QR (PhonePe / GPay style counter standee, hidden when baaki is 0) */}
            {bill.baakiPaise > 0 ? (
              <View style={styles.qrCard}>
                <View style={styles.qrHeader}>
                  <Text style={styles.qrTitle}>Offline UPI QR · ₹0 fee</Text>
                  <View style={styles.qrAmountBadge}>
                    <Text style={styles.qrAmountText}>
                      ₹{formatRupeesDecimal(bill.baakiPaise)}
                    </Text>
                  </View>
                </View>
                <View style={styles.upiAppsRow}>
                  {['GPay', 'PhonePe', 'Paytm', 'BHIM'].map((app) => (
                    <View key={app} style={styles.upiAppPill}>
                      <Text style={styles.upiAppText}>{app}</Text>
                    </View>
                  ))}
                </View>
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
                  <Icon name="copy" size={17} color={COLORS.primary} />
                  <Text style={styles.copyUpiText}>Copy UPI Link</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.paidDoneBox}>
                <Icon name="check-circle" size={20} color={COLORS.successDark} />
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
              {bill.phone.trim().length > 0 && !sanitizeIndianPhone(bill.phone) ? (
                <Text style={styles.phoneHint}>
                  Enter a 10-digit Indian mobile number (or leave blank to pick in WhatsApp).
                </Text>
              ) : null}
            </View>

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
                    <Icon name="copy" size={17} color={COLORS.ink} />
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
                    <Icon name="share" size={17} color={COLORS.ink} />
                    <Text style={styles.previewActionText}>Share Sheet</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </ScrollView>

          {/* Sticky Bottom Checkout Footer (always 1 tap away!) */}
          <View style={styles.stickyFooter}>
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
              <Icon name="whatsapp" size={23} color="#FFFFFF" />
              <View style={styles.confirmTextWrap}>
                <Text style={styles.confirmBtnText}>
                  {bill.confirmed
                    ? 'Confirmed · Send Again on WhatsApp'
                    : `Send Free WhatsApp Bill · ₹${formatRupeesDecimal(bill.totalPaise)}`}
                </Text>
                <Text style={styles.confirmSubText}>
                  Updates stock once · Your own number (₹0 API fee)
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  webShell: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  scrimTop: {
    width: '100%',
    height: 36,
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
    paddingBottom: 11,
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
    gap: 8,
  },
  topTitleWrap: {
    flex: 1,
    gap: 2,
  },
  sheetTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.ink,
  },
  customerEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  customerEditInput: {
    flex: 1,
    minHeight: 38,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  customerSaveBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stateDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  stateDotDraft: {
    backgroundColor: COLORS.primary,
  },
  stateDotDone: {
    backgroundColor: COLORS.success,
  },
  sheetSub: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  heroAmountPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
    alignItems: 'flex-end',
  },
  heroPaidPill: {
    backgroundColor: COLORS.successSoft,
  },
  heroBaakiPill: {
    backgroundColor: COLORS.dangerSoft,
  },
  heroAmountText: {
    fontSize: 17,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroStatusText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  heroPaidText: {
    color: COLORS.successDark,
  },
  heroBaakiText: {
    color: COLORS.danger,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padMd,
    gap: 11,
    paddingBottom: 22,
  },
  voiceBar: {
    flexDirection: 'row',
    gap: 7,
  },
  inlineMicBtn: {
    flex: 1.2,
    minHeight: 46,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  inlineMicLive: {
    backgroundColor: COLORS.danger,
  },
  inlineMicText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickUndoBtn: {
    minHeight: 46,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radiusPill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickUndoText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  quickCancelBtn: {
    minHeight: 46,
    paddingHorizontal: 12,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: SIZES.radiusPill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
  toastBar: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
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
    padding: 12,
    gap: 10,
  },
  itemRowOos: {
    backgroundColor: '#FFF7F7',
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 18,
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
    paddingVertical: 2,
    marginTop: 2,
  },
  memoryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  shortageChip: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.warningSoft,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 2,
  },
  shortageText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.warning,
  },
  rightItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  removeLineBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    justifyContent: 'center',
    alignItems: 'center',
  },
  phoneHint: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.warning,
  },
  lineAmount: {
    fontSize: 20,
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
    width: 42,
    height: 42,
    backgroundColor: COLORS.surface,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  qtyBtnDisabled: {
    opacity: 0.45,
  },
  qtyVal: {
    minWidth: 40,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  oosBtn: {
    minHeight: 44,
    paddingHorizontal: 13,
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
    fontSize: 13,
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
    padding: 14,
    gap: 11,
    ...SHADOWS.card,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 17,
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
    minHeight: 44,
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
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  segBtnTextActive: {
    color: '#FFFFFF',
  },
  paidInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  paidInputLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    flexShrink: 0,
  },
  rupeeInputBox: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    backgroundColor: COLORS.bg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rupeePrefix: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  paidInput: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
    paddingVertical: 6,
  },
  quickPayRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickPayChip: {
    flex: 1,
    minHeight: 38,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickPayText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  upiAppsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  upiAppPill: {
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusPill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  upiAppText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  splitSummaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryPillPaid: {
    flex: 1,
    backgroundColor: COLORS.successSoft,
    borderRadius: SIZES.radiusSm,
    paddingVertical: 9,
    alignItems: 'center',
  },
  summaryPillBaaki: {
    flex: 1,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: SIZES.radiusSm,
    paddingVertical: 9,
    alignItems: 'center',
  },
  paidSummary: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.successDark,
    fontVariant: ['tabular-nums'],
  },
  baakiSummary: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  qrCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 15,
    alignItems: 'center',
    gap: 11,
    ...SHADOWS.card,
  },
  qrHeader: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
  },
  qrAmountBadge: {
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusPill,
  },
  qrAmountText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  qrInner: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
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
    minHeight: 48,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.primarySoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  copyUpiText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  paidDoneBox: {
    backgroundColor: COLORS.successSoft,
    borderRadius: SIZES.radius,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paidDoneText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  phoneCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 13,
    gap: 7,
    ...SHADOWS.card,
  },
  phoneLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  phoneInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    fontSize: 17,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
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
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.ink,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 10,
  },
  previewActionBtn: {
    flex: 1,
    minHeight: 46,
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
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  stickyFooter: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    paddingHorizontal: SIZES.padMd,
    paddingTop: 10,
    paddingBottom: 14,
    ...SHADOWS.floating,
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
  confirmTextWrap: {
    alignItems: 'flex-start',
  },
  confirmBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  confirmSubText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.brandSubtitle,
  },
  disabledBtn: {
    backgroundColor: '#94A3B8',
  },
  pressed: {
    opacity: 0.82,
  },
});
