import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatRs } from '../core/billing';
import { Icon } from './Icons';
import { COLORS, SHADOWS, SIZES, TYPE } from './theme';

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
    <View style={styles.wrapper}>
      {/* Rich WhatsApp / GPay style emerald brand bar */}
      <View style={styles.brandBar}>
        <View style={styles.brandTitleWrap}>
          <Text style={styles.storeName} numberOfLines={1}>
            {storeName}
          </Text>
          <View style={styles.subActionRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isRecording ? 'Stop microphone recording' : 'Microphone is off'
              }
              onPress={onMicPillPress}
              style={({ pressed }) => [
                styles.privacyPill,
                isRecording ? styles.privacyPillLive : styles.privacyPillOff,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  isRecording ? styles.statusDotLive : styles.statusDotOff,
                ]}
              />
              <Icon
                name={isRecording ? 'mic' : 'mic-off'}
                size={15}
                color="#FFFFFF"
                strokeWidth={2.2}
              />
              <Text style={styles.privacyText} numberOfLines={1}>
                {isRecording
                  ? `Mic Live (${recordingSeconds}s/10s)`
                  : 'Mic Off - Tap to Talk'}
              </Text>
            </Pressable>

            <View style={styles.iconActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit UPI ID"
                onPress={() => {
                  setUpiDraft(upiId);
                  setEditingUpi((prev) => !prev);
                }}
                style={({ pressed }) => [
                  styles.glassBtn,
                  editingUpi && styles.glassBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="qr" size={18} color="#FFFFFF" />
                <Text style={styles.glassBtnText}>UPI</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset Demo"
                onPress={onResetDemo}
                style={({ pressed }) => [
                  styles.glassBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="refresh" size={18} color="#FFFFFF" />
                <Text style={styles.glassBtnText}>Reset</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* Inline UPI editor dropdown */}
      {editingUpi ? (
        <View style={styles.upiEditorCard}>
          <Text style={styles.upiEditorLabel}>Shop UPI ID (used in offline QR)</Text>
          <View style={styles.upiEditorRow}>
            <TextInput
              value={upiDraft}
              onChangeText={setUpiDraft}
              placeholder="yourshop@upi"
              placeholderTextColor={COLORS.inkMuted}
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
              style={({ pressed }) => [
                styles.upiSaveBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.upiSaveText}>Save</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Clean floating Today summary strip */}
      <View style={styles.tallyStrip}>
        <Text style={styles.tallyText} numberOfLines={1} adjustsFontSizeToFit>
          Today:{' '}
          <Text style={styles.paidText}>{formatRs(todayPaidPaise)} Paid</Text>
          <Text style={styles.divider}>  |  </Text>
          <Text style={styles.baakiText}>{formatRs(todayBaakiPaise)} Baaki</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.brandBar,
  },
  brandBar: {
    paddingHorizontal: SIZES.padMd,
    paddingTop: 12,
    paddingBottom: 12,
  },
  brandTitleWrap: {
    gap: 10,
  },
  storeName: {
    fontSize: TYPE.storeTitle,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  privacyPill: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusPill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    borderWidth: 1,
  },
  privacyPillOff: {
    backgroundColor: COLORS.brandGlass,
    borderColor: COLORS.brandGlassBorder,
  },
  privacyPillLive: {
    backgroundColor: COLORS.danger,
    borderColor: '#FCA5A5',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotOff: {
    backgroundColor: '#34D399',
  },
  statusDotLive: {
    backgroundColor: '#FFFFFF',
  },
  privacyText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  iconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  glassBtn: {
    minHeight: 44,
    paddingHorizontal: 11,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.brandGlass,
    borderWidth: 1,
    borderColor: COLORS.brandGlassBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  glassBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  glassBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  upiEditorCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SIZES.padMd,
    marginBottom: 10,
    borderRadius: SIZES.radius,
    padding: 12,
    gap: 8,
    ...SHADOWS.card,
  },
  upiEditorLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  upiEditorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  upiInput: {
    flex: 1,
    minHeight: 48,
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    paddingHorizontal: 12,
    fontSize: 18,
    color: COLORS.ink,
  },
  upiSaveBtn: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  upiSaveText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tallyStrip: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: SIZES.padMd,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  tallyText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  paidText: {
    color: COLORS.successDark,
    fontWeight: '800',
  },
  divider: {
    color: COLORS.hairlineStrong,
  },
  baakiText: {
    color: COLORS.danger,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
  },
});
