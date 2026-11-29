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
import type { MeasurableViewRef } from './GuidedSpotlight';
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
  kpiRef?: MeasurableViewRef;
  catalogTabRef?: MeasurableViewRef;
  onSelectTab: (tab: ActiveTab) => void;
  onUpdateUpiId: (nextUpi: string) => void;
  onResetDemo: () => void;
  onMicPillPress: () => void;
  onStartTour: () => void;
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
  kpiRef,
  catalogTabRef,
  onSelectTab,
  onUpdateUpiId,
  onResetDemo,
  onMicPillPress,
  onStartTour,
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
      <View style={styles.topSection}>
        <View style={styles.brandRow}>
          <View style={styles.shopEmblem}>
            <Icon name="mic" size={19} color="#FFFFFF" strokeWidth={2.2} />
          </View>
          <View style={styles.titleBlock}>
            <Text style={styles.appTitle} numberOfLines={1}>
              Hath-Free Desk
            </Text>
            <Text style={styles.appSubtitle} numberOfLines={1}>
              Hands-free voice billing
            </Text>
          </View>

          <View style={styles.topActions}>
            {isRecording ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Stop microphone recording"
                onPress={onMicPillPress}
                style={({ pressed }) => [
                  styles.livePill,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.liveDot} />
                <Text style={styles.livePillText}>{recordingSeconds}s</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Highlight key parts of this screen"
                onPress={() => {
                  setEditingUpi(false);
                  setConfirmingReset(false);
                  onStartTour();
                }}
                style={({ pressed }) => [
                  styles.guidePill,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="help" size={15} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.guidePillText}>Guide</Text>
              </Pressable>
            )}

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
              <Icon name="qr" size={16} color="#FFFFFF" />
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
              <Icon name="refresh" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {editingUpi ? (
          <View style={styles.upiEditorCard}>
            <Text style={styles.upiEditorLabel}>Shop UPI ID (for offline ₹0-fee QR)</Text>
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

        {confirmingReset ? (
          <View style={styles.upiEditorCard}>
            <Text style={styles.upiEditorLabel}>
              Reset demo? This clears today's totals and restores sample stock & nicknames.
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

        {/* Deterministic Daily Ledger Strip (bilingual for instant global + local clarity) */}
        <View ref={kpiRef} collapsable={false} style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Paid Today</Text>
            <Text style={styles.kpiValuePaid} numberOfLines={1}>
              ₹{formatRupeesDecimal(todayPaidPaise)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Due (Baaki)</Text>
            <Text style={styles.kpiValueBaaki} numberOfLines={1}>
              ₹{formatRupeesDecimal(todayBaakiPaise)}
            </Text>
          </View>
        </View>
      </View>

      {/* Clean integrated underline tabs */}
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
              size={15}
              color={activeTab === 'workbench' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'workbench' && styles.tabTextActive,
              ]}
            >
              Voice Orders
            </Text>
          </View>
          <View
            style={[
              styles.tabIndicator,
              activeTab === 'workbench' && styles.tabIndicatorActive,
            ]}
          />
        </Pressable>

        <View ref={catalogTabRef} collapsable={false} style={styles.tabItemWrap}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'inventory' }}
            onPress={() => onSelectTab('inventory')}
            style={styles.tabItem}
          >
            <View style={styles.tabLabelWrap}>
              <Icon
                name="package"
                size={15}
                color={activeTab === 'inventory' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'inventory' && styles.tabTextActive,
                ]}
              >
                Catalog & Memory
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
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 1,
  },
  appTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  appSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.brandSubtitle,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  guidePill: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: SIZES.radiusPill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  guidePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  livePill: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.danger,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  livePillText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  iconPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  tabItemWrap: {
    flex: 1,
  },
  tabItem: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 9,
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
