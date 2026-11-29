import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatRupeesDecimal } from '../core/billing';
import { Icon } from './Icons';
import { COLORS, SHADOWS, SIZES } from './theme';

export type ActiveTab = 'workbench' | 'inventory';

interface HeaderProps {
  storeName: string;
  todayPaidPaise: number;
  todayBaakiPaise: number;
  isRecording: boolean;
  recordingSeconds: number;
  upiId: string;
  activeTab: ActiveTab;
  draftSkuCount: number;
  onSelectTab: (tab: ActiveTab) => void;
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
  activeTab,
  draftSkuCount,
  onSelectTab,
  onUpdateUpiId,
  onResetDemo,
  onMicPillPress,
}: HeaderProps) {
  const [editingUpi, setEditingUpi] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [upiDraft, setUpiDraft] = useState(upiId);

  const handleSaveUpi = () => {
    const cleaned = upiDraft.trim() || 'yourshop@upi';
    onUpdateUpiId(cleaned);
    setUpiDraft(cleaned);
    setEditingUpi(false);
  };

  return (
    <View style={styles.wrapper}>
      {/* Top WhatsApp Business / PhonePe Business style emerald header */}
      <View style={styles.topSection}>
        <View style={styles.brandRow}>
          <View style={styles.shopEmblem}>
            <Text style={styles.shopEmblemText}>A</Text>
          </View>
          <View style={styles.titleBlock}>
            <Text style={styles.storeName} numberOfLines={1}>
              {storeName}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isRecording ? 'Stop microphone recording' : 'Microphone is off'
              }
              onPress={onMicPillPress}
              style={({ pressed }) => [
                styles.micBadge,
                isRecording && styles.micBadgeLive,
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
                size={12}
                color="#FFFFFF"
                strokeWidth={2.3}
              />
              <Text style={styles.micBadgeText} numberOfLines={1}>
                {isRecording
                  ? `Mic Live (${recordingSeconds}s/10s)`
                  : 'Mic Off - Tap to Talk'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.topActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit UPI ID"
              onPress={() => {
                setConfirmingReset(false);
                setUpiDraft(upiId);
                setEditingUpi((prev) => !prev);
              }}
              style={({ pressed }) => [
                styles.iconPill,
                editingUpi && styles.iconPillActive,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="qr" size={17} color="#FFFFFF" />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset Demo"
              onPress={() => {
                setEditingUpi(false);
                setConfirmingReset((prev) => !prev);
              }}
              style={({ pressed }) => [
                styles.iconPill,
                confirmingReset && styles.iconPillActive,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="refresh" size={17} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Inline UPI ID editor */}
        {editingUpi ? (
          <View style={styles.upiEditorCard}>
            <Text style={styles.upiEditorLabel}>Shop UPI ID (for offline QR)</Text>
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

        {/* Inline Reset Demo confirmation guard so one stray tap cannot wipe the day's books */}
        {confirmingReset ? (
          <View style={styles.upiEditorCard}>
            <Text style={styles.upiEditorLabel}>
              Reset demo? This clears today's totals and restores seeded stock & memory.
            </Text>
            <View style={styles.upiEditorRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmingReset(false)}
                style={({ pressed }) => [
                  styles.resetCancelBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.resetCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm Reset Demo"
                onPress={() => {
                  setConfirmingReset(false);
                  onResetDemo();
                }}
                style={({ pressed }) => [
                  styles.resetConfirmBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.upiSaveText}>Yes, Reset Demo</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* PhonePe / Khatabook style twin Today KPI cards */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Today Paid</Text>
            <Text style={styles.kpiValuePaid} numberOfLines={1}>
              ₹{formatRupeesDecimal(todayPaidPaise)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Today Baaki</Text>
            <Text style={styles.kpiValueBaaki} numberOfLines={1}>
              ₹{formatRupeesDecimal(todayBaakiPaise)}
            </Text>
          </View>
        </View>
      </View>

      {/* WhatsApp-style integrated underline tab bar (saves 62px vertical space!) */}
      <View style={styles.tabRow}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'workbench' }}
          onPress={() => onSelectTab('workbench')}
          style={styles.tabItem}
        >
          <View style={styles.tabLabelWrap}>
            <Icon
              name="mic"
              size={16}
              color={activeTab === 'workbench' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'workbench' && styles.tabTextActive,
              ]}
            >
              Live Workbench
            </Text>
          </View>
          <View
            style={[
              styles.tabIndicator,
              activeTab === 'workbench' && styles.tabIndicatorActive,
            ]}
          />
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'inventory' }}
          onPress={() => onSelectTab('inventory')}
          style={styles.tabItem}
        >
          <View style={styles.tabLabelWrap}>
            <Icon
              name="package"
              size={16}
              color={activeTab === 'inventory' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'inventory' && styles.tabTextActive,
              ]}
            >
              Stock & Memory
            </Text>
            {draftSkuCount > 0 ? (
              <View style={styles.tabCountBadge}>
                <Text style={styles.tabCountText}>{draftSkuCount}</Text>
              </View>
            ) : null}
          </View>
          <View
            style={[
              styles.tabIndicator,
              activeTab === 'inventory' && styles.tabIndicatorActive,
            ]}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.brandBar,
  },
  topSection: {
    paddingHorizontal: SIZES.padMd,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shopEmblem: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shopEmblemText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  titleBlock: {
    flex: 1,
    gap: 3,
  },
  storeName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  micBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SIZES.radiusPill,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  micBadgeLive: {
    backgroundColor: COLORS.danger,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotOff: {
    backgroundColor: '#34D399',
  },
  statusDotLive: {
    backgroundColor: '#FFFFFF',
  },
  micBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconPillActive: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  upiEditorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 11,
    gap: 7,
    ...SHADOWS.card,
  },
  upiEditorLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  upiEditorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  upiInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    paddingHorizontal: 11,
    fontSize: 16,
    color: COLORS.ink,
  },
  upiSaveBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  upiSaveText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  resetCancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  resetConfirmBtn: {
    flex: 1.2,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: COLORS.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  kpiValuePaid: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.successDark,
    fontVariant: ['tabular-nums'],
  },
  kpiValueBaaki: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  tabRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  tabItem: {
    flex: 1,
    minHeight: 46,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
  },
  tabLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  tabCountBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  tabCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#064E3B',
  },
  tabIndicator: {
    height: 3,
    width: '72%',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: 'transparent',
    marginTop: 7,
  },
  tabIndicatorActive: {
    backgroundColor: '#FFFFFF',
  },
  pressed: {
    opacity: 0.78,
  },
});
