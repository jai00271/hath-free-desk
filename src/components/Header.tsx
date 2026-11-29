import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { formatRs } from '../core/billing';
import { COLORS, SIZES, TYPE } from './theme';

interface HeaderProps {
  storeName: string;
  todayPaidPaise: number;
  todayBaakiPaise: number;
  isRecording: boolean;
  recordingSeconds: number;
  upiId: string;
  onUpdateUpiId: (nextUpi: string) => void;
  onResetDemo: () => void;
  onMicPillPress: () => void;
}

export function Header({
  storeName,
  todayPaidPaise,
  todayBaakiPaise,
  isRecording,
  recordingSeconds,
  upiId,
  onUpdateUpiId,
  onResetDemo,
  onMicPillPress,
}: HeaderProps) {
  const [editingUpi, setEditingUpi] = useState(false);
  const [upiDraft, setUpiDraft] = useState(upiId);

  const handleSaveUpi = () => {
    const cleaned = upiDraft.trim() || 'yourshop@upi';
    onUpdateUpiId(cleaned);
    setUpiDraft(cleaned);
    setEditingUpi(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.storeName} numberOfLines={2}>
          {storeName}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reset Demo"
          onPress={onResetDemo}
          style={({ pressed }) => [
            styles.resetBtn,
            pressed && styles.btnPressed,
          ]}
        >
          <MaterialCommunityIcons
            name="refresh"
            size={20}
            color={COLORS.ink}
          />
          <Text style={styles.resetText}>Reset Demo</Text>
        </Pressable>
      </View>

      <View style={styles.tallyRow}>
        <Text style={styles.tallyText}>
          Today:{' '}
          <Text style={styles.paidText}>{formatRs(todayPaidPaise)} Paid</Text>
          {' | '}
          <Text style={styles.baakiText}>
            {formatRs(todayBaakiPaise)} Baaki
          </Text>
        </Text>
      </View>

      <View style={styles.statusRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isRecording ? 'Stop microphone recording' : 'Microphone is off'
          }
          onPress={onMicPillPress}
          style={[
            styles.privacyPill,
            isRecording ? styles.privacyPillLive : styles.privacyPillOff,
          ]}
        >
          <MaterialCommunityIcons
            name={isRecording ? 'microphone' : 'microphone-off'}
            size={20}
            color={isRecording ? COLORS.primaryTextOnDark : COLORS.successDark}
          />
          <Text
            style={[
              styles.privacyText,
              isRecording ? styles.privacyTextLive : styles.privacyTextOff,
            ]}
            numberOfLines={1}
          >
            {isRecording
              ? `Mic Live (${recordingSeconds}s/10s)`
              : 'Mic Off - Tap to Talk'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit UPI ID"
          onPress={() => {
            setUpiDraft(upiId);
            setEditingUpi((prev) => !prev);
          }}
          style={({ pressed }) => [
            styles.upiBtn,
            pressed && styles.btnPressed,
          ]}
        >
          <MaterialCommunityIcons
            name="qrcode-edit"
            size={20}
            color={COLORS.ink}
          />
          <Text style={styles.upiBtnText} numberOfLines={1}>
            {upiId}
          </Text>
        </Pressable>
      </View>

      {editingUpi ? (
        <View style={styles.upiEditorRow}>
          <TextInput
            value={upiDraft}
            onChangeText={setUpiDraft}
            placeholder="yourshop@upi"
            placeholderTextColor={COLORS.inkSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.upiInput}
            returnKeyType="done"
            onSubmitEditing={handleSaveUpi}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save UPI ID"
            onPress={handleSaveUpi}
            style={styles.upiSaveBtn}
          >
            <Text style={styles.upiSaveText}>Save UPI</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.borderStrong,
    paddingHorizontal: SIZES.padMd,
    paddingTop: SIZES.padSm,
    paddingBottom: SIZES.padMd,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  storeName: {
    flex: 1,
    fontSize: TYPE.storeTitle,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  resetBtn: {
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
  resetText: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.ink,
  },
  btnPressed: {
    opacity: 0.78,
  },
  tallyRow: {
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tallyText: {
    fontSize: TYPE.body,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  paidText: {
    color: COLORS.successDark,
    fontWeight: '800',
  },
  baakiText: {
    color: COLORS.danger,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  privacyPill: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 10,
    borderRadius: SIZES.radiusPill,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  privacyPillOff: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  privacyPillLive: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.dangerDark,
  },
  privacyText: {
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  privacyTextOff: {
    color: COLORS.successDark,
  },
  privacyTextLive: {
    color: COLORS.primaryTextOnDark,
  },
  upiBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 10,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: 132,
  },
  upiBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    flexShrink: 1,
  },
  upiEditorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  upiInput: {
    flex: 1,
    minHeight: SIZES.minTarget,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    fontSize: TYPE.body,
    color: COLORS.ink,
    backgroundColor: COLORS.surface,
  },
  upiSaveBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 16,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  upiSaveText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
  },
});
