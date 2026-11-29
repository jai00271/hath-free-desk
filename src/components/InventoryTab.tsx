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
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { formatQty, formatRs } from '../core/billing';
import { SAMPLE_PRODUCT_PHOTO_URI } from '../core/seed';
import type { CatalogItem, DraftSku, ShopMemoryRule } from '../core/types';
import { COLORS, SIZES, TYPE } from './theme';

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
          'Photo permission denied — use 1-Tap Sample Photo Publish instead.',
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
        setPhotoFeedback('Draft SKU published to live stock with photo.');
      }
    } catch {
      setPhotoFeedback(
        'Image picker unavailable on this device — use 1-Tap Sample Photo Publish.',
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
    >
      {/* Draft SKUs */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Draft SKUs (Add Photo Later)</Text>
          <Text style={styles.countText}>{draftSkus.length}</Text>
        </View>

        {photoFeedback ? (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>{photoFeedback}</Text>
          </View>
        ) : null}

        {draftSkus.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No draft items yet. Tap "New Draft SKU" on the workbench or dictate a new item.
            </Text>
          </View>
        ) : (
          draftSkus.map((draft) => (
            <View key={draft.id} style={styles.draftRow}>
              <View style={styles.rowTop}>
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
                  <MaterialCommunityIcons
                    name="image-plus"
                    size={20}
                    color={COLORS.ink}
                  />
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
                  <MaterialCommunityIcons
                    name="check-decagram"
                    size={20}
                    color={COLORS.primaryTextOnDark}
                  />
                  <Text style={styles.samplePublishText}>Sample Photo Publish</Text>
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
          <Text style={styles.countText}>{catalog.length} items</Text>
        </View>

        {catalog.map((item) => {
          const step = item.unit === 'kg' ? 0.5 : 1;
          const isLow = item.stock <= 2;
          const isRealPhoto =
            Boolean(item.photoUri) &&
            item.photoUri !== SAMPLE_PRODUCT_PHOTO_URI;

          return (
            <View key={item.id} style={styles.stockRow}>
              <View style={styles.stockLeft}>
                {isRealPhoto && item.photoUri ? (
                  <Image
                    source={{ uri: item.photoUri }}
                    style={styles.thumb}
                  />
                ) : item.photoUri === SAMPLE_PRODUCT_PHOTO_URI ? (
                  <View style={styles.sampleThumb}>
                    <MaterialCommunityIcons
                      name="shopping-outline"
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>
                ) : null}

                <View style={styles.rowTitleWrap}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemMeta}>
                    {formatRs(item.pricePaise)}
                    {item.unit === 'kg' ? '/kg' : ''} ·{' '}
                    <Text style={isLow ? styles.lowStockText : styles.okStockText}>
                      {formatQty(item.stock, item.unit)} in stock
                    </Text>
                  </Text>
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
                  <MaterialCommunityIcons
                    name="minus"
                    size={22}
                    color={COLORS.ink}
                  />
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
                  <MaterialCommunityIcons
                    name="plus"
                    size={22}
                    color={COLORS.ink}
                  />
                </Pressable>
              </View>
            </View>
          );
        })}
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
            <MaterialCommunityIcons
              name={showAddRule ? 'close' : 'plus'}
              size={20}
              color={COLORS.primaryTextOnDark}
            />
            <Text style={styles.addRuleBtnText}>
              {showAddRule ? 'Close' : '+ Add Rule'}
            </Text>
          </Pressable>
        </View>

        {showAddRule ? (
          <View style={styles.addRuleForm}>
            <TextInput
              value={rulePhrase}
              onChangeText={setRulePhrase}
              placeholder='Nickname (e.g. "bada pillow")'
              placeholderTextColor={COLORS.inkSecondary}
              style={styles.ruleInput}
            />
            <Text style={styles.pickLabel}>Maps to item:</Text>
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

        {memoryRules.map((rule) => (
          <View key={rule.id} style={styles.memoryRow}>
            <View style={styles.rowTitleWrap}>
              <Text style={styles.memoryPhrase}>"{rule.phrase}"</Text>
              <Text style={styles.memoryTarget}>Maps to: {rule.itemName}</Text>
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
              <MaterialCommunityIcons
                name="trash-can-outline"
                size={22}
                color={COLORS.danger}
              />
            </Pressable>
          </View>
        ))}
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
    gap: 22,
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
  },
  sectionTitle: {
    fontSize: TYPE.heading,
    fontWeight: '800',
    color: COLORS.ink,
    flex: 1,
  },
  countText: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  noticeBox: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 1.5,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radius,
    padding: 12,
  },
  noticeText: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
  },
  emptyText: {
    fontSize: TYPE.label,
    lineHeight: 24,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  draftRow: {
    backgroundColor: COLORS.warningSoft,
    borderWidth: 2,
    borderColor: COLORS.warningBorder,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 12,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTitleWrap: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.ink,
  },
  itemMeta: {
    fontSize: TYPE.label,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  lowStockText: {
    color: COLORS.danger,
    fontWeight: '800',
  },
  okStockText: {
    color: COLORS.successDark,
    fontWeight: '800',
  },
  draftActions: {
    flexDirection: 'row',
    gap: 10,
  },
  pickPhotoBtn: {
    flex: 1,
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  pickPhotoText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.ink,
  },
  samplePublishBtn: {
    flex: 1.4,
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.success,
    borderRadius: SIZES.radius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  samplePublishText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
  },
  stockRow: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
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
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sampleThumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepper: {
    flexDirection: 'row',
    gap: 6,
  },
  stepBtn: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addRuleBtn: {
    minHeight: SIZES.minTarget,
    paddingHorizontal: 14,
    backgroundColor: COLORS.ink,
    borderRadius: SIZES.radius,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addRuleBtnText: {
    fontSize: TYPE.label,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
  },
  addRuleForm: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    gap: 12,
  },
  ruleInput: {
    minHeight: SIZES.minTarget,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    fontSize: TYPE.body,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
  },
  pickLabel: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.ink,
  },
  itemChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemChip: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
  },
  itemChipActive: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  itemChipText: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.ink,
  },
  itemChipTextActive: {
    color: COLORS.successDark,
    fontWeight: '800',
  },
  saveRuleBtn: {
    minHeight: SIZES.minTarget,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveRuleBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  saveRuleText: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.primaryTextOnDark,
  },
  memoryRow: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 1.5,
    borderColor: COLORS.successBorder,
    borderRadius: SIZES.radius,
    padding: SIZES.padMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  memoryPhrase: {
    fontSize: TYPE.body,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  memoryTarget: {
    fontSize: TYPE.label,
    fontWeight: '700',
    color: COLORS.ink,
  },
  deleteRuleBtn: {
    width: SIZES.minTarget,
    height: SIZES.minTarget,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.dangerBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
