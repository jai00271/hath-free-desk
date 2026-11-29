import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { formatRupeesDecimal } from '../core/billing';
import { SAMPLE_PRODUCT_PHOTO_URI } from '../core/seed';
import type { CatalogItem, DraftSku, ShopMemoryRule } from '../core/types';
import { Icon } from './Icons';
import { ProductSwatch } from './ProductSwatch';
import { COLORS, SHADOWS, SIZES } from './theme';

type InventoryFilter = 'all' | 'drafts' | 'stock' | 'memory';

interface InventoryTabProps {
  catalog: CatalogItem[];
  draftSkus: DraftSku[];
  memoryRules: ShopMemoryRule[];
  onAdjustStock: (itemId: string, delta: number) => void;
  onPublishDraft: (draftId: string, photoUri: string) => void;
  onAddMemoryRule: (phrase: string, itemId: string) => void;
  onRemoveMemoryRule: (ruleId: string) => void;
}

function formatQtyWithUnit(qty: number, unit: 'pc' | 'kg'): string {
  const clean = Number.isInteger(qty) ? String(qty) : Number(qty.toFixed(2)).toString();
  return unit === 'kg' ? `${clean} kg` : `${clean} pc`;
}

export function InventoryTab({
  catalog,
  draftSkus,
  memoryRules,
  onAdjustStock,
  onPublishDraft,
  onAddMemoryRule,
  onRemoveMemoryRule,
}: InventoryTabProps) {
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [showAddRule, setShowAddRule] = useState(false);
  const [rulePhrase, setRulePhrase] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string>(catalog[0]?.id ?? '');
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);

  const handlePickPhoto = async (draftId: string) => {
    setPhotoFeedback(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setPhotoFeedback(
          'Photo permission denied — tap Sample Publish instead.',
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        onPublishDraft(draftId, result.assets[0].uri);
        setPhotoFeedback('Draft SKU published to live stock.');
      }
    } catch {
      setPhotoFeedback(
        'Image picker unavailable here — tap Sample Publish instead.',
      );
    }
  };

  const handleSaveRule = () => {
    const clean = rulePhrase.trim();
    const targetId = selectedItemId || catalog[0]?.id;
    if (!clean || !targetId) return;
    onAddMemoryRule(clean, targetId);
    setRulePhrase('');
    setShowAddRule(false);
  };

  const showDrafts = filter === 'all' || filter === 'drafts';
  const showStock = filter === 'all' || filter === 'stock';
  const showMemory = filter === 'all' || filter === 'memory';

  const filterChips: Array<{ id: InventoryFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'drafts', label: `Pending (${draftSkus.length})` },
    { id: 'stock', label: `Catalog (${catalog.length})` },
    { id: 'memory', label: `Nicknames (${memoryRules.length})` },
  ];

  return (
    <View style={styles.root}>
      {/* WhatsApp-style horizontal filter pills for 1-tap access without endless scrolling */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <Pressable
                key={chip.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(chip.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {photoFeedback ? (
          <View style={styles.noticeBox}>
            <Icon name="check-circle" size={18} color={COLORS.successDark} />
            <Text style={styles.noticeText}>{photoFeedback}</Text>
          </View>
        ) : null}

        {/* Draft SKUs (Dictated items waiting for photo) */}
        {showDrafts ? (
          <View style={styles.section}>
            <View style={styles.sectionHeaderBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Dictated Items (Pending Photo)</Text>
                <View style={styles.pillCount}>
                  <Text style={styles.pillCountText}>{draftSkus.length} pending</Text>
                </View>
              </View>
              <Text style={styles.sectionSubtitle}>
                Dictate new items hands-free while busy, then attach a photo later to publish.
              </Text>
            </View>

            {draftSkus.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconWrap}>
                  <Icon name="camera" size={20} color={COLORS.inkMuted} />
                </View>
                <Text style={styles.emptyText}>
                  No pending items yet. On Voice Orders, tap "Dictate Item" to add a new item hands-free and attach its photo here.
                </Text>
              </View>
            ) : (
              draftSkus.map((draft) => (
                <View key={draft.id} style={styles.draftCard}>
                  <View style={styles.draftTop}>
                    <ProductSwatch name={draft.name} size={52} />
                    <View style={styles.rowTitleWrap}>
                      <View style={styles.draftTitleRow}>
                        <Text style={styles.itemName}>{draft.name}</Text>
                        <View style={styles.pendingPill}>
                          <Text style={styles.pendingPillText}>Add photo later</Text>
                        </View>
                      </View>
                      <Text style={styles.itemMeta}>
                        ₹{formatRupeesDecimal(draft.pricePaise)} · {formatQtyWithUnit(draft.stock, draft.unit)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.draftActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Pick photo for ${draft.name}`}
                      onPress={() => void handlePickPhoto(draft.id)}
                      style={({ pressed }) => [
                        styles.pickPhotoBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Icon name="image" size={17} color={COLORS.ink} />
                      <Text style={styles.pickPhotoText}>Pick Photo</Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Sample photo publish ${draft.name}`}
                      onPress={() => {
                        onPublishDraft(draft.id, SAMPLE_PRODUCT_PHOTO_URI);
                        setPhotoFeedback(`Published ${draft.name} to live stock.`);
                      }}
                      style={({ pressed }) => [
                        styles.samplePublishBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Icon name="check" size={17} color="#FFFFFF" strokeWidth={2.4} />
                      <Text style={styles.samplePublishText}>Sample Publish</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </View>
        ) : null}

        {/* Live Catalog */}
        {showStock ? (
          <View style={styles.section}>
            <View style={styles.sectionHeaderBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Live Catalog & Stock</Text>
                <View style={styles.pillCount}>
                  <Text style={styles.pillCountText}>{catalog.length} items</Text>
                </View>
              </View>
              <Text style={styles.sectionSubtitle}>
                Exact catalog prices used for deterministic billing — stock auto-deducts once per confirmed bill.
              </Text>
            </View>

            <View style={styles.groupedCard}>
              {catalog.map((item, idx) => {
                const step = item.unit === 'kg' ? 0.5 : 1;
                const isLow = item.stock <= 2;

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.stockRow,
                      idx > 0 && styles.rowDivider,
                    ]}
                  >
                    <View style={styles.stockLeft}>
                      <ProductSwatch
                        name={item.name}
                        photoUri={item.photoUri}
                        size={48}
                      />

                      <View style={styles.rowTitleWrap}>
                        <Text style={styles.itemName} numberOfLines={2}>
                          {item.name}
                        </Text>
                        <View style={styles.metaRow}>
                          <Text style={styles.priceText}>
                            ₹{formatRupeesDecimal(item.pricePaise)}
                            {item.unit === 'kg' ? '/kg' : ''}
                          </Text>
                          <View
                            style={[
                              styles.stockPill,
                              isLow ? styles.stockPillLow : styles.stockPillOk,
                            ]}
                          >
                            <Text
                              style={[
                                styles.stockPillText,
                                isLow ? styles.lowStockText : styles.okStockText,
                              ]}
                            >
                              {formatQtyWithUnit(item.stock, item.unit)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    <View style={styles.stepper}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Decrease stock for ${item.name}`}
                        onPress={() => onAdjustStock(item.id, -step)}
                        style={({ pressed }) => [
                          styles.stepBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Icon name="minus" size={17} color={COLORS.ink} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Increase stock for ${item.name}`}
                        onPress={() => onAdjustStock(item.id, step)}
                        style={({ pressed }) => [
                          styles.stepBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Icon name="plus" size={17} color={COLORS.ink} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Shop Nicknames (Memory Rules) */}
        {showMemory ? (
          <View style={styles.section}>
            <View style={styles.sectionHeaderBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Shop Nicknames (Memory)</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add Shop Nickname rule"
                  onPress={() => {
                    setSelectedItemId(catalog[0]?.id ?? '');
                    setShowAddRule((prev) => !prev);
                  }}
                  style={({ pressed }) => [
                    styles.addRuleBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon name={showAddRule ? 'close' : 'plus'} size={15} color="#FFFFFF" />
                  <Text style={styles.addRuleBtnText}>
                    {showAddRule ? 'Close' : 'Add Nickname'}
                  </Text>
                </Pressable>
              </View>
              <Text style={styles.sectionSubtitle}>
                Maps local customer shorthand (e.g. "kacha cotton") to the right catalog item during voice billing.
              </Text>
            </View>

            {showAddRule ? (
              <View style={styles.addRuleForm}>
                <TextInput
                  value={rulePhrase}
                  onChangeText={setRulePhrase}
                  placeholder='Customer nickname (e.g. "bada pillow")'
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.ruleInput}
                />
                <Text style={styles.pickLabel}>Maps to catalog item</Text>
                <View style={styles.itemChips}>
                  {catalog.map((item) => {
                    const active = (selectedItemId || catalog[0]?.id) === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        onPress={() => setSelectedItemId(item.id)}
                        style={[
                          styles.itemChip,
                          active && styles.itemChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.itemChipText,
                            active && styles.itemChipTextActive,
                          ]}
                        >
                          {item.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save memory rule"
                  onPress={handleSaveRule}
                  style={({ pressed }) => [
                    styles.saveRuleBtn,
                    !rulePhrase.trim() && styles.saveRuleBtnDisabled,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.saveRuleText}>Save Shop Memory Rule</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.groupedCard}>
              {memoryRules.map((rule, idx) => (
                <View
                  key={rule.id}
                  style={[
                    styles.memoryRow,
                    idx > 0 && styles.rowDivider,
                  ]}
                >
                  <View style={styles.memoryIconWrap}>
                    <Icon name="sparkle" size={17} color={COLORS.successDark} />
                  </View>
                  <View style={styles.rowTitleWrap}>
                    <Text style={styles.memoryPhrase}>"{rule.phrase}"</Text>
                    <Text style={styles.memoryTarget}>→ {rule.itemName}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove memory rule ${rule.phrase}`}
                    onPress={() => onRemoveMemoryRule(rule.id)}
                    style={({ pressed }) => [
                      styles.deleteRuleBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Icon name="trash" size={17} color={COLORS.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  filterBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
    paddingVertical: 9,
  },
  filterRow: {
    paddingHorizontal: SIZES.padMd,
    gap: 6,
  },
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 11,
    borderRadius: SIZES.radiusPill,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  filterChipTextActive: {
    color: COLORS.primary,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: SIZES.padMd,
    gap: 18,
    paddingBottom: 32,
  },
  section: {
    gap: 10,
  },
  sectionHeaderBlock: {
    gap: 3,
    paddingHorizontal: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
    flex: 1,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.inkSecondary,
    fontWeight: '500',
  },
  pillCount: {
    backgroundColor: COLORS.surfaceTrack,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusPill,
  },
  pillCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  noticeBox: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radius,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...SHADOWS.card,
  },
  emptyIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkSecondary,
    fontWeight: '500',
  },
  draftCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    padding: 14,
    gap: 12,
    ...SHADOWS.card,
  },
  draftTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  draftTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
  pendingPill: {
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: SIZES.radiusPill,
  },
  pendingPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.warning,
  },
  rowTitleWrap: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
  },
  itemMeta: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  draftActions: {
    flexDirection: 'row',
    gap: 10,
  },
  pickPhotoBtn: {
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
    paddingHorizontal: 10,
  },
  pickPhotoText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  samplePublishBtn: {
    flex: 1.25,
    minHeight: 48,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  samplePublishText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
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
  stockRow: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stockLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  priceText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  stockPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: SIZES.radiusPill,
  },
  stockPillOk: {
    backgroundColor: COLORS.successSoft,
  },
  stockPillLow: {
    backgroundColor: COLORS.dangerSoft,
  },
  stockPillText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  lowStockText: {
    color: COLORS.danger,
  },
  okStockText: {
    color: COLORS.successDark,
  },
  stepper: {
    flexDirection: 'row',
    gap: 6,
  },
  stepBtn: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addRuleBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addRuleBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addRuleForm: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 14,
    gap: 12,
    ...SHADOWS.card,
  },
  ruleInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
  },
  pickLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  itemChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusPill,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
  },
  itemChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  itemChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink,
  },
  itemChipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  saveRuleBtn: {
    minHeight: 50,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveRuleBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  saveRuleText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  memoryRow: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  memoryIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.successSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  memoryPhrase: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  memoryTarget: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.successDark,
  },
  deleteRuleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
