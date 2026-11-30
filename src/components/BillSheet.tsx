import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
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
import { STR } from '../copy/strings';
import {
  buildUpiUri,
  buildWhatsAppBillMessage,
  buildWhatsAppUrl,
  formatQty,
  formatRupeesDecimal,
  sanitizeIndianPhone,
} from '../core/billing';
import { DEFAULT_UPI_ID } from '../core/seed';
import type { ActiveBill } from '../core/types';
import { Icon } from './Icons';
import { ProductSwatch } from './ProductSwatch';
import { BoardLabel } from './StationBoard';
import { TranscriptBox } from './TranscriptBox';
import { COLORS, FONT, SIZES, TYPE } from './theme';
import { useFlip } from './useFlip';
import {
  isFullyPaid,
  money,
  payChoice,
  quickFixLine,
  sheetHeard,
  shortItemName,
  type HeardNow,
  type PayChoice,
} from './view';

interface BillSheetProps {
  visible: boolean;
  bill: ActiveBill | null;
  upiId: string;
  isRecording: boolean;
  recordingSeconds: number;
  /** Set while an utterance is still streaming in. */
  heardNow: HeardNow | null;
  sheetToast: string | null;
  stockShortages: Record<string, number>;
  /** True when this confirmed bill could not be handed to WhatsApp. */
  sendFailed: boolean;
  onClose: () => void;
  onVoiceUndoMicPress: () => void;
  onQuickVoiceCommand: (commandText: string) => void;
  onToggleOutOfStock: (lineId: string) => void;
  onChangeLineQty: (lineId: string, nextQty: number) => void;
  onRemoveLine: (lineId: string) => void;
  onSetPaymentMode: (mode: 'paid' | 'baaki' | 'custom', paidPaise?: number) => void;
  onUpdatePhone: (phone: string) => void;
  onUpdateCustomerName: (name: string) => void;
  onEditUpi: () => void;
  onSendResult: (billId: string, opened: boolean) => void;
  onConfirmBill: () => ActiveBill | null;
}

export function BillSheet({
  visible,
  bill,
  upiId,
  isRecording,
  recordingSeconds,
  heardNow,
  sheetToast,
  stockShortages,
  sendFailed,
  onClose,
  onVoiceUndoMicPress,
  onQuickVoiceCommand,
  onToggleOutOfStock,
  onChangeLineQty,
  onRemoveLine,
  onSetPaymentMode,
  onUpdatePhone,
  onUpdateCustomerName,
  onEditUpi,
  onSendResult,
  onConfirmBill,
}: BillSheetProps) {
  const [paidInput, setPaidInput] = useState('0.00');
  const [partOpen, setPartOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customerDraft, setCustomerDraft] = useState('');
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const isEditingPaidRef = useRef(false);
  const lastBillIdRef = useRef<string | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [stripFlap] = useFlip(`${bill?.billId}:${bill?.confirmed}`);

  useEffect(() => {
    if (!bill) {
      setCopyNotice(null);
      setEditingCustomer(false);
      setPartOpen(false);
      lastBillIdRef.current = null;
      return;
    }
    const billChanged = lastBillIdRef.current !== bill.billId;
    if (billChanged) {
      lastBillIdRef.current = bill.billId;
      isEditingPaidRef.current = false;
      setCopyNotice(null);
      setEditingCustomer(false);
      setPartOpen(false);
      setCustomerDraft(bill.customerName);
      setPaidInput(formatRupeesDecimal(bill.paidPaise));
      return;
    }
    // Only resync formatted text when the user is NOT actively typing into the Paid now field
    if (!isEditingPaidRef.current) {
      setPaidInput(formatRupeesDecimal(bill.paidPaise));
    }
  }, [bill?.billId, bill?.paidPaise]);

  // The sent message sits at the top, so show it as soon as the bill locks.
  useEffect(() => {
    if (bill?.confirmed) scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [bill?.confirmed]);

  if (!bill) return null;

  const upiUri = buildUpiUri(upiId, bill.baakiPaise);
  const canConfirm = bill.totalPaise > 0;
  const fullyPaid = isFullyPaid(bill);
  const choice = payChoice(bill.totalPaise, bill.paidPaise, partOpen);
  const quickFix = quickFixLine(bill.items);
  const upiMissing = upiId.trim() === DEFAULT_UPI_ID;
  const message = buildWhatsAppBillMessage(bill, upiId);

  const handleCopyUpi = async () => {
    await Clipboard.setStringAsync(upiUri);
    setCopyNotice(STR.sheet.upiCopied);
  };

  const handleCustomPaidChange = (raw: string) => {
    setPaidInput(raw);
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const parsed = parseFloat(cleaned);
    const paise = Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
    onSetPaymentMode('custom', paise);
  };

  const handleChoosePayment = (next: PayChoice) => {
    isEditingPaidRef.current = false;
    setPartOpen(next === 'part');
    if (next === 'part') {
      onSetPaymentMode('custom', bill.paidPaise);
    } else {
      onSetPaymentMode(next);
    }
  };

  const handleConfirmAndWhatsApp = async () => {
    if (!canConfirm) return;
    const confirmed = onConfirmBill();
    const targetBill = confirmed ?? bill;
    const { url } = buildWhatsAppUrl(
      targetBill.phone,
      buildWhatsAppBillMessage(targetBill, upiId),
    );

    let opened = false;
    try {
      if (await Linking.canOpenURL(url)) {
        await Linking.openURL(url);
        opened = true;
      }
    } catch {
      opened = false;
    }
    onSendResult(targetBill.billId, opened);
  };

  const handleCopyWhatsAppMessage = async () => {
    await Clipboard.setStringAsync(message);
    setCopyNotice(STR.sheet.billCopied);
  };

  const handleShareBill = async () => {
    try {
      await Share.share({ message });
    } catch {
      setCopyNotice(STR.sheet.shareClosed);
    }
  };

  const saveCustomerName = () => {
    onUpdateCustomerName(customerDraft.trim() || STR.sheet.walkIn);
    setEditingCustomer(false);
  };

  const activeToast = copyNotice || sheetToast;
  const toast = activeToast ? (
    <View style={styles.toast} accessibilityLiveRegion="polite">
      <Text style={styles.toastText}>{activeToast}</Text>
    </View>
  ) : null;

  const paymentSegments: Array<{ id: PayChoice; label: string }> = [
    { id: 'paid', label: STR.sheet.allPaid },
    { id: 'baaki', label: STR.sheet.unpaid },
    { id: 'part', label: STR.sheet.partPaid },
  ];
  const halfPaise = Math.round(bill.totalPaise / 2);
  const quickPay = [
    { label: STR.sheet.half(money(halfPaise)), paise: halfPaise },
    { label: STR.sheet.plus100, paise: bill.paidPaise + 10000 },
    { label: STR.sheet.plus200, paise: bill.paidPaise + 20000 },
  ];

  const upiCard = !canConfirm ? null :
    bill.baakiPaise > 0 ? (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{STR.sheet.upiTitle(money(bill.baakiPaise))}</Text>
          <Text style={styles.cardHint}>{STR.sheet.anyUpiApp}</Text>
        </View>
        {upiMissing ? (
          <View style={styles.upiWarning}>
            <Icon name="alert" size={24} color={COLORS.warning} />
            <Text style={styles.upiWarningText}>{STR.sheet.upiMissing}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={onEditUpi}
              style={({ pressed }) => [styles.upiAddButton, pressed && styles.pressed]}
            >
              <Text style={styles.upiAddText}>{STR.sheet.upiAdd}</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.qrBox}>
          <QRCode value={upiUri} size={168} color={COLORS.ink} backgroundColor="#FFFFFF" />
        </View>
        <Text style={styles.upiIdText} selectable>
          {upiId} · AnjaliCounter
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void handleCopyUpi()}
          style={({ pressed }) => [styles.outlineButton, pressed && styles.pressed]}
        >
          <Icon name="copy" size={22} color={COLORS.ink} />
          <Text style={styles.outlineText}>{STR.sheet.copyUpi}</Text>
        </Pressable>
      </View>
    ) : (
      <View style={styles.okBanner}>
        <Icon name="check-circle" size={28} color={COLORS.signalGreen} />
        <Text style={styles.okText}>{STR.sheet.fullyPaid}</Text>
      </View>
    );

  const items = (
    <View>
      <View style={styles.itemsHeader}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          {STR.sheet.items(bill.items.length)}
        </Text>
        <Text style={styles.itemsColumn}>{STR.sheet.amount}</Text>
      </View>
      {bill.items.map((line) => {
        const step = line.unit === 'kg' ? 0.5 : 1;
        const shortage = stockShortages[line.id];
        return (
          <View key={line.id} style={styles.line}>
            <View style={styles.lineTop}>
              <ProductSwatch name={line.name} size={52} />
              <View style={styles.lineInfo}>
                <Text style={[styles.itemName, line.outOfStock && styles.struck]}>
                  {line.name}
                </Text>
                <View style={styles.rateRow}>
                  <Text style={styles.itemRate}>
                    {formatQty(line.quantity, line.unit)} × {money(line.unitPricePaise)}
                  </Text>
                  {line.matchedViaMemory ? (
                    <View style={styles.memoryChip}>
                      <Icon name="sparkle" size={14} color={COLORS.memoryBlue} />
                      <Text style={styles.memoryText}>{line.memoryPhrase}</Text>
                    </View>
                  ) : null}
                </View>
                {line.outOfStock ? (
                  <Text style={styles.oosTag}>{STR.sheet.outOfStock}</Text>
                ) : shortage !== undefined && !bill.confirmed ? (
                  <Text style={styles.shortage}>
                    {STR.sheet.shortage(formatQty(shortage, line.unit))}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.lineTotal, line.outOfStock && styles.struck]}>
                {money(line.lineTotalPaise)}
              </Text>
            </View>

            {!bill.confirmed ? (
              <View style={styles.lineControls}>
                {!line.outOfStock ? (
                  <View style={styles.stepper}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={STR.sheet.decrease(line.name)}
                      onPress={() => onChangeLineQty(line.id, line.quantity - step)}
                      style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
                    >
                      <Icon name="minus" size={24} color={COLORS.ink} />
                    </Pressable>
                    <Text style={styles.stepValue}>{formatQty(line.quantity, line.unit)}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={STR.sheet.increase(line.name)}
                      onPress={() => onChangeLineQty(line.id, line.quantity + step)}
                      style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
                    >
                      <Icon name="plus" size={24} color={COLORS.ink} />
                    </Pressable>
                  </View>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    line.outOfStock
                      ? STR.sheet.restore(line.name)
                      : STR.sheet.markOutOfStock(line.name)
                  }
                  onPress={() => onToggleOutOfStock(line.id)}
                  style={({ pressed }) => [
                    styles.stockButton,
                    line.outOfStock && styles.stockButtonOn,
                    pressed && styles.pressed,
                  ]}
                >
                  {line.outOfStock ? (
                    <Icon name="undo" size={20} color={COLORS.surface} />
                  ) : null}
                  <Text style={[styles.stockText, line.outOfStock && styles.stockTextOn]}>
                    {line.outOfStock ? STR.sheet.restock : STR.sheet.outOfStock}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={STR.sheet.remove(line.name)}
                  onPress={() => onRemoveLine(line.id)}
                  style={({ pressed }) => [styles.trashButton, pressed && styles.pressed]}
                >
                  <Icon name="trash" size={24} color={COLORS.mutedText} />
                </Pressable>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );

  const phone = (
    <View style={styles.card}>
      <Text style={styles.phoneLabel}>{STR.sheet.phoneLabel}</Text>
      <TextInput
        value={bill.phone}
        onChangeText={onUpdatePhone}
        accessibilityLabel={STR.sheet.phoneLabel}
        placeholder={STR.sheet.phonePlaceholder}
        placeholderTextColor={COLORS.mutedText}
        keyboardType="phone-pad"
        style={styles.input}
      />
      {bill.phone.trim().length > 0 && !sanitizeIndianPhone(bill.phone) ? (
        <Text style={styles.shortage}>{STR.sheet.phoneHint}</Text>
      ) : null}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.webShell}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={STR.sheet.dismiss}
          onPress={onClose}
          style={styles.scrimTop}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              {editingCustomer && !bill.confirmed ? (
                <View style={styles.nameEditRow}>
                  <TextInput
                    value={customerDraft}
                    onChangeText={setCustomerDraft}
                    accessibilityLabel={STR.sheet.namePlaceholder}
                    placeholder={STR.sheet.namePlaceholder}
                    placeholderTextColor={COLORS.mutedText}
                    autoFocus
                    style={[styles.input, styles.nameInput]}
                    returnKeyType="done"
                    onSubmitEditing={saveCustomerName}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={STR.sheet.saveName}
                    onPress={saveCustomerName}
                    style={({ pressed }) => [styles.nameSave, pressed && styles.pressed]}
                  >
                    <Icon name="check" size={24} color={COLORS.surface} />
                  </Pressable>
                </View>
              ) : bill.confirmed ? (
                <Text style={[styles.name, styles.nameLocked]} numberOfLines={1}>
                  {bill.customerName}
                </Text>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${bill.customerName}. ${STR.sheet.editName}`}
                  onPress={() => {
                    setCustomerDraft(bill.customerName);
                    setEditingCustomer(true);
                  }}
                  style={({ pressed }) => [styles.nameButton, pressed && styles.pressed]}
                >
                  <Text style={styles.name} numberOfLines={1}>
                    {bill.customerName}
                  </Text>
                  <Icon name="pencil" size={22} color={COLORS.mutedText} />
                </Pressable>
              )}
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, bill.confirmed && styles.statusDotDone]} />
                <Text style={styles.status}>
                  {!bill.confirmed
                    ? STR.sheet.draftStatus
                    : sendFailed
                      ? STR.sheet.lockedStatus
                      : STR.sheet.sentStatus}
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={STR.sheet.close}
              onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <Icon name="close" size={30} color={COLORS.ink} />
            </Pressable>
          </View>

          <View style={styles.strip}>
            <Animated.View style={[styles.stripInner, stripFlap]}>
              <View style={styles.stripLeft}>
                {bill.confirmed ? (
                  <View style={styles.stripLabelRow}>
                    <BoardLabel state={sendFailed ? 'locked' : 'sent'} />
                  </View>
                ) : (
                  <Text style={styles.stripLabel}>{STR.sheet.total}</Text>
                )}
                <Text style={styles.stripTotal} numberOfLines={1}>
                  {money(bill.totalPaise)}
                </Text>
              </View>
              <View style={styles.stripRight}>
                <Text style={[styles.tag, fullyPaid ? styles.tagPaid : styles.tagBaaki]}>
                  {fullyPaid ? STR.sheet.paidTag : STR.sheet.dueTag(money(bill.baakiPaise))}
                </Text>
                <Text style={styles.stripPaid}>
                  {STR.sheet.paidAmount(money(bill.paidPaise))}
                </Text>
              </View>
            </Animated.View>
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {bill.confirmed ? (
              <>
                <View
                  style={[styles.okBanner, sendFailed && styles.failedBanner]}
                  accessibilityLiveRegion="polite"
                >
                  <Icon
                    name={sendFailed ? 'alert' : 'check-circle'}
                    size={28}
                    color={sendFailed ? COLORS.warning : COLORS.signalGreen}
                  />
                  <Text style={[styles.okText, sendFailed && styles.failedText]}>
                    {sendFailed ? STR.sheet.sendFailed : STR.sheet.sentTo(bill.customerName)}
                  </Text>
                </View>
                <View style={styles.whatsappBubble}>
                  <Text style={styles.whatsappText} selectable>
                    {message}
                  </Text>
                </View>
                <View style={styles.buttonRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void handleCopyWhatsAppMessage()}
                    style={({ pressed }) => [
                      styles.outlineButton,
                      styles.rowButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Icon name="copy" size={22} color={COLORS.ink} />
                    <Text style={styles.outlineText}>{STR.sheet.copyBill}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void handleShareBill()}
                    style={({ pressed }) => [
                      styles.outlineButton,
                      styles.rowButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Icon name="share" size={22} color={COLORS.ink} />
                    <Text style={styles.outlineText}>{STR.sheet.share}</Text>
                  </Pressable>
                </View>
                {toast}
                {upiCard}
                {items}
                {phone}
              </>
            ) : (
              <>
                {/* Proof pairing: the transcript that produced this total sits right under it. */}
                <TranscriptBox
                  {...sheetHeard(bill, heardNow)}
                  isRecording={isRecording}
                  compact
                />

                <Pressable
                  accessibilityRole="button"
                  onPress={onVoiceUndoMicPress}
                  style={({ pressed }) => [
                    styles.voiceButton,
                    isRecording && styles.voiceButtonLive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon name={isRecording ? 'stop' : 'mic'} size={24} color={COLORS.surface} />
                  <Text style={styles.voiceText}>
                    {isRecording
                      ? STR.sheet.stopVoice(recordingSeconds)
                      : STR.sheet.changeByVoice}
                  </Text>
                </Pressable>
                <View style={styles.buttonRow}>
                  {quickFix ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onChangeLineQty(quickFix.id, 1)}
                      style={({ pressed }) => [
                        styles.outlineButton,
                        styles.rowButton,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.outlineText, styles.centered]}>
                        {STR.sheet.onlyOne(shortItemName(quickFix.name))}
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onQuickVoiceCommand('Cancel karo')}
                    style={({ pressed }) => [
                      styles.outlineButton,
                      styles.rowButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.cancelText}>{STR.sheet.cancelBill}</Text>
                  </Pressable>
                </View>

                {toast}
                {items}

                {bill.totalPaise > 0 ? (
                  <View style={styles.card}>
                    <View style={styles.cardHeader}>
                      <Text style={styles.cardTitle}>{STR.sheet.payTitle}</Text>
                      <Text style={styles.cardHint}>{STR.sheet.payAsk(bill.customerName)}</Text>
                    </View>
                    <View style={styles.segments}>
                      {paymentSegments.map((segment) => {
                        const selected = choice === segment.id;
                        return (
                          <Pressable
                            key={segment.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            aria-pressed={selected}
                            onPress={() => handleChoosePayment(segment.id)}
                            style={[
                              styles.segment,
                              segment.id !== 'paid' && styles.segmentDivider,
                              selected && segmentSelected[segment.id],
                            ]}
                          >
                            <Text
                              style={[styles.segmentText, selected && styles.segmentTextSelected]}
                              numberOfLines={1}
                            >
                              {segment.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {choice === 'part' ? (
                      <>
                        <View style={styles.paidRow}>
                          <Text style={styles.phoneLabel}>{STR.sheet.paidNow}</Text>
                          <View style={styles.rupeeBox}>
                            <Text style={styles.rupeePrefix}>₹</Text>
                            <TextInput
                              value={paidInput}
                              onChangeText={handleCustomPaidChange}
                              accessibilityLabel={STR.sheet.paidNow}
                              onFocus={() => {
                                isEditingPaidRef.current = true;
                                setPartOpen(true);
                              }}
                              onBlur={() => {
                                isEditingPaidRef.current = false;
                                setPaidInput(formatRupeesDecimal(bill.paidPaise));
                              }}
                              keyboardType="decimal-pad"
                              style={styles.paidInput}
                            />
                          </View>
                        </View>
                        <View style={styles.buttonRow}>
                          {quickPay.map((quick) => (
                            <Pressable
                              key={quick.label}
                              accessibilityRole="button"
                              onPress={() => {
                                setPartOpen(true);
                                onSetPaymentMode('custom', quick.paise);
                              }}
                              style={({ pressed }) => [
                                styles.outlineButton,
                                styles.rowButton,
                                pressed && styles.pressed,
                              ]}
                            >
                              <Text style={styles.outlineText}>{quick.label}</Text>
                            </Pressable>
                          ))}
                        </View>
                        <View style={styles.dueRow}>
                          <Text style={styles.dueLabel}>{STR.sheet.stillDue}</Text>
                          <Text style={styles.dueAmount}>{money(bill.baakiPaise)}</Text>
                        </View>
                      </>
                    ) : null}
                  </View>
                ) : null}

                {upiCard}
                {phone}
              </>
            )}
          </ScrollView>

          <View style={styles.footer}>
            {canConfirm ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void handleConfirmAndWhatsApp()}
                style={({ pressed }) => [
                  styles.confirmButton,
                  bill.confirmed && styles.resendButton,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.confirmIcon}>
                  <Icon name="whatsapp" size={28} color={COLORS.ink} />
                </View>
                <View style={styles.confirmCopy}>
                  <Text style={styles.confirmTitle}>
                    {bill.confirmed
                      ? STR.sheet.resend
                      : STR.sheet.confirm(money(bill.totalPaise))}
                  </Text>
                  <Text style={styles.confirmSub}>
                    {bill.confirmed ? STR.sheet.resendSub : STR.sheet.confirmSub}
                  </Text>
                </View>
              </Pressable>
            ) : (
              <Text style={styles.footerNote}>{STR.sheet.nothingToSend}</Text>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  webShell: {
    flex: 1,
    backgroundColor: 'rgba(10, 10, 12, 0.48)',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  scrimTop: {
    width: '100%',
    height: SIZES.minTarget,
  },
  sheet: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: SIZES.radiusLg,
    borderTopRightRadius: SIZES.radiusLg,
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.hairlineStrong,
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 16,
    paddingRight: 6,
    paddingBottom: 6,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
  },
  nameButton: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: SIZES.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 8,
  },
  name: {
    ...FONT.bold,
    flexShrink: 1,
    fontSize: 27,
    color: COLORS.ink,
  },
  nameLocked: {
    lineHeight: SIZES.minTarget,
  },
  nameEditRow: {
    flexDirection: 'row',
    gap: SIZES.padSm,
  },
  nameInput: {
    flex: 1,
    minWidth: 0,
  },
  nameSave: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.mutedText,
  },
  statusDotDone: {
    backgroundColor: COLORS.signalGreen,
  },
  status: {
    ...FONT.regular,
    flexShrink: 1,
    fontSize: 17,
    color: COLORS.mutedText,
  },
  closeButton: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strip: {
    marginHorizontal: SIZES.padMd,
    backgroundColor: COLORS.boardYellow,
    borderWidth: SIZES.boardEdge,
    borderColor: COLORS.slate,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  stripInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stripLeft: {
    flexShrink: 1,
  },
  stripLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stripLabel: {
    ...FONT.wide,
    fontSize: TYPE.label,
    letterSpacing: 1.4,
    color: COLORS.ink,
  },
  stripTotal: {
    ...FONT.heavy,
    fontSize: TYPE.figureLarge,
    lineHeight: 54,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  stripRight: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
    gap: 6,
  },
  stripPaid: {
    ...FONT.semi,
    fontSize: 17,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  tag: {
    ...FONT.wide,
    fontSize: 17,
    letterSpacing: 1.2,
    color: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
    overflow: 'hidden',
    fontVariant: ['tabular-nums'],
  },
  tagBaaki: {
    backgroundColor: COLORS.signalRed,
  },
  tagPaid: {
    backgroundColor: COLORS.signalGreen,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padMd,
    gap: SIZES.padMd,
    paddingBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: SIZES.padSm,
  },
  rowButton: {
    flex: 1,
  },
  outlineButton: {
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.hairline,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },
  outlineText: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  voiceButton: {
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.slate,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  voiceButtonLive: {
    backgroundColor: COLORS.signalRed,
  },
  voiceText: {
    ...FONT.bold,
    flexShrink: 1,
    fontSize: TYPE.body,
    textAlign: 'center',
    color: COLORS.surface,
    fontVariant: ['tabular-nums'],
  },
  centered: {
    flexShrink: 1,
    textAlign: 'center',
  },
  cancelText: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.signalRed,
  },
  toast: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  toastText: {
    ...FONT.semi,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingBottom: 6,
  },
  itemsColumn: {
    ...FONT.wide,
    fontSize: TYPE.label,
    letterSpacing: 1,
    color: COLORS.mutedText,
  },
  line: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    paddingVertical: 12,
    gap: 10,
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  lineInfo: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    ...FONT.bold,
    fontSize: TYPE.title,
    lineHeight: 26,
    color: COLORS.ink,
  },
  rateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
  },
  itemRate: {
    ...FONT.regular,
    fontSize: 18,
    color: COLORS.mutedText,
    fontVariant: ['tabular-nums'],
  },
  memoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.memoryBlueSoft,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  memoryText: {
    ...FONT.semi,
    fontSize: TYPE.label,
    color: COLORS.memoryBlue,
  },
  shortage: {
    ...FONT.semi,
    fontSize: TYPE.label,
    color: COLORS.warning,
  },
  oosTag: {
    ...FONT.semi,
    fontSize: TYPE.label,
    color: COLORS.mutedText,
  },
  struck: {
    textDecorationLine: 'line-through',
    color: COLORS.mutedText,
  },
  lineTotal: {
    ...FONT.heavy,
    fontSize: TYPE.amount,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  lineControls: {
    flexDirection: 'row',
    gap: SIZES.padSm,
  },
  stepper: {
    flexDirection: 'row',
    height: SIZES.minTarget + 4,
    borderWidth: 2,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
  },
  stepButton: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    ...FONT.bold,
    minWidth: 50,
    paddingHorizontal: 4,
    height: SIZES.minTarget,
    lineHeight: SIZES.minTarget,
    textAlign: 'center',
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: COLORS.hairline,
    fontSize: TYPE.body,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  stockButton: {
    flex: 1,
    minHeight: SIZES.minTarget,
    borderWidth: 2,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  stockButtonOn: {
    backgroundColor: COLORS.slate,
    borderColor: COLORS.slate,
  },
  stockText: {
    ...FONT.semi,
    flexShrink: 1,
    fontSize: 18,
    textAlign: 'center',
    color: COLORS.mutedText,
  },
  stockTextOn: {
    color: COLORS.surface,
  },
  trashButton: {
    marginLeft: 'auto',
    width: SIZES.minTarget + 4,
    minHeight: SIZES.minTarget,
    borderWidth: 2,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 8,
  },
  cardTitle: {
    ...FONT.bold,
    fontSize: 21,
    color: COLORS.ink,
  },
  cardHint: {
    ...FONT.regular,
    fontSize: TYPE.label,
    color: COLORS.mutedText,
  },
  segments: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: COLORS.slate,
    borderRadius: SIZES.radius,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minHeight: SIZES.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  segmentDivider: {
    borderLeftWidth: 2,
    borderLeftColor: COLORS.slate,
  },
  segmentText: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  segmentTextSelected: {
    color: COLORS.surface,
  },
  paidRow: {
    gap: 4,
  },
  rupeeBox: {
    minHeight: SIZES.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: COLORS.slate,
    borderRadius: SIZES.radius,
    paddingLeft: 12,
  },
  rupeePrefix: {
    ...FONT.bold,
    fontSize: TYPE.title,
    color: COLORS.mutedText,
  },
  paidInput: {
    ...FONT.bold,
    flex: 1,
    minWidth: 0,
    minHeight: SIZES.minTarget,
    fontSize: TYPE.title,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  upiWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1.5,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  upiWarningText: {
    ...FONT.semi,
    flex: 1,
    fontSize: 18,
    color: COLORS.warning,
  },
  upiAddButton: {
    minHeight: SIZES.minTarget,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 2.5,
    borderColor: COLORS.slate,
    borderRadius: SIZES.radius,
  },
  upiAddText: {
    ...FONT.bold,
    fontSize: 18,
    color: COLORS.ink,
  },
  qrBox: {
    alignSelf: 'center',
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: SIZES.boardEdge,
    borderColor: COLORS.slate,
    borderRadius: SIZES.radius,
  },
  upiIdText: {
    ...FONT.regular,
    textAlign: 'center',
    fontSize: TYPE.label,
    color: COLORS.mutedText,
  },
  okBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  okText: {
    ...FONT.semi,
    flex: 1,
    fontSize: TYPE.body,
    color: COLORS.signalGreen,
  },
  failedBanner: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warningBorder,
  },
  failedText: {
    color: COLORS.warning,
  },
  whatsappBubble: {
    backgroundColor: COLORS.whatsappBubble,
    borderWidth: 1,
    borderColor: COLORS.whatsappBubbleBorder,
    borderRadius: 10,
    borderBottomLeftRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  whatsappText: {
    ...FONT.regular,
    fontSize: 17,
    lineHeight: 23,
    color: COLORS.ink,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    paddingTop: 10,
  },
  dueLabel: {
    ...FONT.semi,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  dueAmount: {
    ...FONT.heavy,
    fontSize: TYPE.amount,
    color: COLORS.signalRed,
    fontVariant: ['tabular-nums'],
  },
  phoneLabel: {
    ...FONT.semi,
    fontSize: 18,
    color: COLORS.ink,
  },
  input: {
    ...FONT.semi,
    minHeight: SIZES.minTarget,
    borderWidth: 2,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    backgroundColor: COLORS.surface,
    padding: SIZES.padMd,
  },
  confirmButton: {
    minHeight: SIZES.ptt,
    borderRadius: 8,
    borderWidth: SIZES.boardEdge,
    borderColor: COLORS.slate,
    backgroundColor: COLORS.boardYellow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  resendButton: {
    backgroundColor: COLORS.surface,
  },
  confirmIcon: {
    flexShrink: 0,
  },
  confirmCopy: {
    flexShrink: 1,
  },
  confirmTitle: {
    ...FONT.heavy,
    fontSize: 22,
    lineHeight: 27,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  confirmSub: {
    ...FONT.semi,
    fontSize: TYPE.label,
    color: COLORS.ink,
  },
  footerNote: {
    ...FONT.semi,
    minHeight: SIZES.minTarget,
    fontSize: TYPE.body,
    color: COLORS.ink,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});

const segmentSelected = StyleSheet.create({
  paid: { backgroundColor: COLORS.signalGreen },
  baaki: { backgroundColor: COLORS.signalRed },
  part: { backgroundColor: COLORS.slate },
});
