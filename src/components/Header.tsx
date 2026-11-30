import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { STR } from '../copy/strings';
import { DEFAULT_UPI_ID } from '../core/seed';
import type { MeasurableViewRef } from './GuidedSpotlight';
import { Icon, type IconName } from './Icons';
import { COLORS, FONT, NARROW_WIDTH, SIZES, TYPE } from './theme';
import { money } from './view';

export type ActiveTab = 'workbench' | 'inventory';
export type SettingsPanel = 'menu' | 'upi' | 'reset' | null;

interface HeaderProps {
  storeName: string;
  todayPaidPaise: number;
  todayBaakiPaise: number;
  upiId: string;
  activeTab: ActiveTab;
  draftSkuCount: number;
  panel: SettingsPanel;
  kpiRef?: MeasurableViewRef;
  catalogTabRef?: MeasurableViewRef;
  /** The station board, between the app bar and the tabs. */
  children: React.ReactNode;
  onChangePanel: (panel: SettingsPanel) => void;
  onSelectTab: (tab: ActiveTab) => void;
  onUpdateUpiId: (nextUpi: string) => void;
  onResetDemo: () => void;
  onStartTour: () => void;
}

export function Header({
  storeName,
  todayPaidPaise,
  todayBaakiPaise,
  upiId,
  activeTab,
  draftSkuCount,
  panel,
  kpiRef,
  catalogTabRef,
  children,
  onChangePanel,
  onSelectTab,
  onUpdateUpiId,
  onResetDemo,
  onStartTour,
}: HeaderProps) {
  const [upiDraft, setUpiDraft] = useState(upiId);
  const narrow = useWindowDimensions().width < NARROW_WIDTH;

  useEffect(() => {
    if (panel === 'upi') setUpiDraft(upiId);
  }, [panel, upiId]);

  const handleSaveUpi = () => {
    onUpdateUpiId(upiDraft.trim() || DEFAULT_UPI_ID);
    onChangePanel(null);
  };

  const menu: Array<{ icon: IconName; label: string; onPress: () => void }> = [
    { icon: 'qr', label: STR.header.editUpi, onPress: () => onChangePanel('upi') },
    {
      icon: 'help',
      label: STR.header.guide,
      onPress: () => {
        onChangePanel(null);
        onStartTour();
      },
    },
    { icon: 'refresh', label: STR.header.reset, onPress: () => onChangePanel('reset') },
  ];

  const tab = (id: ActiveTab, icon: IconName, label: string, badge: number) => {
    const active = activeTab === id;
    const color = active ? COLORS.ink : COLORS.mutedText;
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        aria-selected={active}
        onPress={() => onSelectTab(id)}
        style={styles.tab}
      >
        <Icon name={icon} size={22} color={color} />
        <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
        {badge > 0 ? <Text style={styles.badge}>{badge}</Text> : null}
        {active ? <View style={styles.tabIndicator} /> : null}
      </Pressable>
    );
  };

  return (
    <View>
      <View style={styles.appBar}>
        <Image
          source={require('../../assets/brand/logo-mark-alpha.png')}
          style={[styles.logo, narrow && styles.logoNarrow]}
          accessibilityLabel="Hath-Free Desk"
        />
        <View style={styles.titleBlock}>
          <Text
            style={[styles.shopName, narrow && styles.shopNameNarrow]}
            numberOfLines={1}
            accessibilityRole="header"
          >
            {storeName}
          </Text>
          <View ref={kpiRef} collapsable={false} style={styles.todayRow}>
            <Text style={styles.today} numberOfLines={1}>
              {STR.header.today} · {STR.header.paid}{' '}
              <Text style={styles.todayPaid}>{money(todayPaidPaise)}</Text> ·{' '}
              {STR.header.due}{' '}
              <Text style={styles.todayBaaki}>{money(todayBaakiPaise)}</Text>
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={STR.header.settings}
          aria-expanded={panel !== null}
          onPress={() => onChangePanel(panel ? null : 'menu')}
          style={({ pressed }) => [
            styles.menuButton,
            panel !== null && styles.menuButtonOpen,
            pressed && styles.pressed,
          ]}
        >
          <Icon name={panel ? 'close' : 'more'} size={28} color={COLORS.surface} />
        </Pressable>
      </View>

      {panel === 'menu' ? (
        <View style={styles.panel}>
          {menu.map((entry) => (
            <Pressable
              key={entry.label}
              accessibilityRole="button"
              onPress={entry.onPress}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
            >
              <Icon name={entry.icon} size={24} color={COLORS.ink} />
              <Text style={styles.menuText}>{entry.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {panel === 'upi' ? (
        <View style={styles.panel}>
          <Text style={styles.panelLabel}>{STR.header.upiLabel}</Text>
          <TextInput
            value={upiDraft}
            onChangeText={setUpiDraft}
            accessibilityLabel={STR.header.upiLabel}
            placeholder={STR.header.upiPlaceholder}
            placeholderTextColor={COLORS.mutedText}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            selectTextOnFocus
            style={styles.input}
            returnKeyType="done"
            onSubmitEditing={handleSaveUpi}
          />
          <Pressable
            accessibilityRole="button"
            onPress={handleSaveUpi}
            style={({ pressed }) => [styles.panelButton, styles.saveButton, pressed && styles.pressed]}
          >
            <Text style={styles.saveText}>{STR.header.save}</Text>
          </Pressable>
        </View>
      ) : null}

      {panel === 'reset' ? (
        <View style={styles.panel}>
          <Text style={styles.panelLabel}>{STR.header.resetAsk}</Text>
          <View style={styles.resetRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onChangePanel(null)}
              style={({ pressed }) => [styles.panelButton, styles.resetButton, pressed && styles.pressed]}
            >
              <Text style={styles.menuText}>{STR.header.cancel}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onChangePanel(null);
                onResetDemo();
              }}
              style={({ pressed }) => [
                styles.panelButton,
                styles.resetButton,
                styles.resetConfirm,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.saveText}>{STR.header.resetConfirm}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {children}

      <View style={styles.tabRow} accessibilityRole="tablist">
        <View style={styles.tabWrap}>{tab('workbench', 'receipt', STR.header.tabBill, 0)}</View>
        <View ref={catalogTabRef} collapsable={false} style={styles.tabWrap}>
          {tab('inventory', 'package', STR.header.tabStock, draftSkuCount)}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  appBar: {
    backgroundColor: COLORS.slate,
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 4,
    paddingBottom: 4,
  },
  logo: {
    // The 170×118 mark at 40 high.
    width: 58,
    height: 40,
  },
  logoNarrow: {
    width: 46,
    height: 32,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  shopName: {
    ...FONT.condensed,
    fontSize: 20,
    lineHeight: 26,
    color: COLORS.surface,
  },
  shopNameNarrow: {
    fontSize: 18,
  },
  todayRow: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  today: {
    ...FONT.regular,
    fontSize: 17,
    lineHeight: 24,
    color: COLORS.onSlateMuted,
    fontVariant: ['tabular-nums'],
  },
  todayPaid: {
    ...FONT.bold,
    color: COLORS.surface,
  },
  todayBaaki: {
    ...FONT.bold,
    color: COLORS.onSlateRed,
  },
  menuButton: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuButtonOpen: {
    backgroundColor: COLORS.brandGlass,
  },
  panel: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: SIZES.boardEdge,
    borderBottomColor: COLORS.slate,
    padding: SIZES.padMd,
    gap: SIZES.padSm,
  },
  menuRow: {
    minHeight: SIZES.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.hairline,
  },
  menuText: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  panelLabel: {
    ...FONT.semi,
    fontSize: TYPE.body,
    lineHeight: 26,
    color: COLORS.ink,
  },
  input: {
    ...FONT.semi,
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    borderColor: COLORS.slate,
    paddingHorizontal: 12,
    fontSize: TYPE.body,
    color: COLORS.ink,
  },
  panelButton: {
    minHeight: SIZES.minTarget,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  saveButton: {
    backgroundColor: COLORS.slate,
  },
  saveText: {
    ...FONT.bold,
    fontSize: TYPE.body,
    color: COLORS.surface,
  },
  resetRow: {
    flexDirection: 'row',
    gap: SIZES.padSm,
  },
  resetButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: COLORS.hairlineStrong,
  },
  resetConfirm: {
    flex: 1.3,
    backgroundColor: COLORS.signalRed,
    borderColor: COLORS.signalRed,
  },
  tabRow: {
    flexDirection: 'row',
    height: 57,
    marginTop: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  tabWrap: {
    flex: 1,
  },
  tab: {
    flex: 1,
    minHeight: SIZES.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tabText: {
    ...FONT.semi,
    fontSize: TYPE.body,
    color: COLORS.mutedText,
  },
  tabTextActive: {
    ...FONT.bold,
    color: COLORS.ink,
  },
  badge: {
    ...FONT.bold,
    minWidth: 26,
    textAlign: 'center',
    fontSize: TYPE.label,
    color: COLORS.surface,
    backgroundColor: COLORS.slate,
    borderRadius: 3,
    overflow: 'hidden',
    paddingHorizontal: 5,
  },
  tabIndicator: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 0,
    height: 4,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    backgroundColor: COLORS.slate,
  },
  pressed: {
    opacity: 0.78,
  },
});
