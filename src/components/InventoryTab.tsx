import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { formatQty, formatRs } from '../core/billing';
import { SAMPLE_PRODUCT_PHOTO_URI } from '../core/seed';
import type { CatalogItem, DraftSku, ShopMemoryRule } from '../core/types';
import { Icon } from './Icons';
import { COLORS, SHADOWS, SIZES, TYPE } from './theme';

interface InventoryTabProps {
  catalog: CatalogItem[];
  draftSkus: DraftSku[];
  memoryRules: ShopMemoryRule[];
  onAdjustStock: (itemId: string, delta: number) => void;
  onPublishDraft: (draftId: string, photoUri: string) => void;
  onAddMemoryRule: (phrase: string, itemId: string) => void;
  onRemoveMemoryRule: (ruleId: string) => void;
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
          'Photo permission denied — use Sample Photo Publish instead.',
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
        'Image picker unavailable here — use Sample Photo Publish.',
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

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Draft SKUs */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Draft SKUs</Text>
          <View style={styles.pillCount}>
            <Text style={styles.pillCountText}>{draftSkus.length} pending</Text>
          </View>
        </View>

        {photoFeedback ? (
          <View style={styles.noticeBox}>
            <Icon name="check-circle" size={18} color={COLORS.successDark} />
            <Text style={styles.noticeText}>{photoFeedback}</Text>
          </View>
        ) : null}

        {draftSkus.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Icon name="camera" size={22} color={COLORS.inkMuted} />
            </View>
            <Text style={styles.emptyText}>
              No draft items yet. Tap "New Draft SKU" on the workbench or dictate a new item to save it here.
            </Text>
          </View>
        ) : (
          draftSkus.map((draft) => (
            <View key={draft.id} style={styles.draftCard}>
              <View style={styles.draftTop}>
                <View style={styles.draftBadgeIcon}>
                  <Icon name="camera" size={20} color={COLORS.warning} />
                </View>
                <View style={styles.rowTitleWrap}>
                  <Text style={styles.itemName}>{draft.name}</Text>
                  <Text style={styles.itemMeta}>
                    {formatRs(draft.pricePaise)} · {formatQty(draft.stock, draft.unit)} · Photo pending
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
                  <Icon name="image" size={18} color={COLORS.ink} />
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
                  <Icon name="check" size={18} color="#FFFFFF" strokeWidth={2.4} />
                  <Text style={styles.samplePublishText}>Sample Publish</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Live Stock */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Live Stock</Text>
          <View style={styles.pillCount}>
            <Text style={styles.pillCountText}>{catalog.length} items</Text>
          </View>
        </View>

        <View style={styles.groupedCard}>
          {catalog.map((item, idx) => {
            const step = item.unit === 'kg' ? 0.5 : 1;
            const isLow = item.stock <= 2;
            const isRealPhoto =
              Boolean(item.photoUri) &&
              item.photoUri !== SAMPLE_PRODUCT_PHOTO_URI;

            return (
              <View
                key={item.id}
                style={[
                  styles.stockRow,
                  idx > 0 && styles.rowDivider,
                ]}
              >
                <View style={styles.stockLeft}>
                  {isRealPhoto && item.photoUri ? (
                    <Image
                      source={{ uri: item.photoUri }}
                      style={styles.thumb}
                    />
                  ) : item.photoUri === SAMPLE_PRODUCT_PHOTO_URI ? (
                    <View style={styles.sampleThumb}>
                      <Icon name="package" size={20} color={COLORS.primary} />
                    </View>
                  ) : null}

                  <View style={styles.rowTitleWrap}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <View style={styles.metaRow}>
                      <Text style={styles.priceText}>
                        {formatRs(item.pricePaise)}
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
                          {formatQty(item.stock, item.unit)} left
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
                    <Icon name="minus" size={18} color={COLORS.ink} />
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
                    <Icon name="plus" size={18} color={COLORS.ink} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Shop Memory Rules */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Shop Memory</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add Shop Memory rule"
            onPress={() => {
              setSelectedItemId(catalog[0]?.id ?? '');
              setShowAddRule((prev) => !prev);
            }}
            style={({ pressed }) => [
              styles.addRuleBtn,
              pressed && styles.pressed,
            ]}
          >
            <Icon name={showAddRule ? 'close' : 'plus'} size={16} color="#FFFFFF" />
            <Text style={styles.addRuleBtnText}>
              {showAddRule ? 'Close' : 'Add Rule'}
            </Text>
          </Pressable>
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
                <Icon name="sparkle" size={18} color={COLORS.successDark} />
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
                <Icon name="trash" size={18} color={COLORS.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: SIZES.padMd,
    gap: 20,
    paddingBottom: 32,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
    flex: 1,
  },
  pillCount: {
    backgroundColor: COLORS.surfaceTrack,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusPill,
  },
  pillCountText: {
    fontSize: 13,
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
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.successDark,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...SHADOWS.card,
  },
  emptyIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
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
  draftBadgeIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.warningSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowTitleWrap: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    fontSize: 18,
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
    minHeight: 52,
    backgroundColor: COLORS.bg,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  pickPhotoText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  samplePublishBtn: {
    flex: 1.25,
    minHeight: 52,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  samplePublishText: {
    fontSize: 15,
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
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stockLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  sampleThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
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
    fontSize: 13,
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
    width: 46,
    height: 46,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addRuleBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addRuleBtnText: {
    fontSize: 14,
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
    minHeight: 52,
    borderWidth: 1,
    borderColor: COLORS.hairlineStrong,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    fontSize: 17,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
  },
  pickLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  itemChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemChip: {
    minHeight: 42,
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
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },
  itemChipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  saveRuleBtn: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusPill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveRuleBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  saveRuleText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  memoryRow: {
    padding: 13,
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
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
  },
  memoryTarget: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.successDark,
  },
  deleteRuleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
