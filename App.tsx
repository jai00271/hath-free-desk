import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { Header } from './src/components/Header';
import { Icon } from './src/components/Icons';
import { LiveWorkbenchTab } from './src/components/LiveWorkbenchTab';
import { InventoryTab } from './src/components/InventoryTab';
import { BillSheet } from './src/components/BillSheet';
import { COLORS, SHADOWS, SIZES } from './src/components/theme';
import {
  confirmBillInStore,
  formatRs,
  publishDraftSku,
  recalculateBill,
  setBillPaymentMode,
  toggleBillLineOutOfStock,
  updateBillLineQuantity,
  upsertDraftSku,
} from './src/core/billing';
import { FEATURE_FLAGS } from './src/core/featureFlags';
import { parseUtterance } from './src/core/parser';
import { createSeedState, DEMO_CLIPS } from './src/core/seed';
import { loadStoreState, resetStoreState, saveStoreState } from './src/core/storage';
import type {
  ActiveBill,
  DemoClip,
  QueueCard,
  StoreState,
  TranscriptSegment,
} from './src/core/types';
import {
  hasSpeechApiKey,
  MAX_PTT_SECONDS,
  transcribeAudio,
} from './src/voice/transcribeAdapter';
import {
  speakConfirmation,
  stopAllSpeech,
  triggerHaptic,
} from './src/voice/speechFeedback';

type ActiveTab = 'workbench' | 'inventory';

interface UndoSnapshot {
  store: StoreState;
  activeBill: ActiveBill | null;
  billSheetVisible: boolean;
  label: string;
}

function countSegmentWords(segments: TranscriptSegment[]): number {
  return segments.reduce(
    (sum, seg) => sum + seg.text.trim().split(/\s+/).filter(Boolean).length,
    0,
  );
}

function HathFreeDeskApp() {
  const [store, setStore] = useState<StoreState>(() => createSeedState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('workbench');
  const [activeBill, setActiveBill] = useState<ActiveBill | null>(null);
  const [billSheetVisible, setBillSheetVisible] = useState(false);

  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [visibleWordLimit, setVisibleWordLimit] = useState<number | null>(null);
  const [transcriptSource, setTranscriptSource] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isSpeakingConfirmation, setIsSpeakingConfirmation] = useState(false);
  const [sheetToast, setSheetToast] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);

  const demoClipIndexRef = useRef(0);
  const streamTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sheetOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordTickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordCapRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRecordingRef = useRef(false);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  // Hydrate persisted offline store (AsyncStorage with in-memory fallback)
  useEffect(() => {
    let mounted = true;
    void loadStoreState().then((loaded) => {
      if (mounted) setStore(loaded);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const persistStore = useCallback((next: StoreState) => {
    setStore(next);
    void saveStoreState(next);
  }, []);

  const clearTimersAndSpeech = useCallback(() => {
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    if (sheetOpenTimerRef.current) {
      clearTimeout(sheetOpenTimerRef.current);
      sheetOpenTimerRef.current = null;
    }
    if (confirmTimerRef.current) {
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
    stopAllSpeech();
    setIsSpeakingConfirmation(false);
    setIsStreaming(false);
  }, []);

  const stopRecordingHardware = useCallback(async (): Promise<string | null> => {
    if (recordTickRef.current) {
      clearInterval(recordTickRef.current);
      recordTickRef.current = null;
    }
    if (recordCapRef.current) {
      clearTimeout(recordCapRef.current);
      recordCapRef.current = null;
    }
    const wasRecording = isRecordingRef.current;
    isRecordingRef.current = false;
    setIsRecording(false);
    setRecordingSeconds(0);

    if (!wasRecording) return null;
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      return recorder.uri ?? null;
    } catch {
      return null;
    }
  }, [recorder]);

  // Abort active mic/TTS/timers immediately when app moves to background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        clearTimersAndSpeech();
        if (isRecordingRef.current) {
          void stopRecordingHardware();
          setStatusBanner('Mic stopped (app backgrounded).');
        }
      }
    });
    return () => {
      sub.remove();
      clearTimersAndSpeech();
      if (isRecordingRef.current) {
        void stopRecordingHardware();
      }
    };
  }, [clearTimersAndSpeech, stopRecordingHardware]);

  const playSpokenConfirmation = useCallback(
    (spokenText: string, bannerText: string) => {
      // Stop mic before any 3s spoken confirmation
      if (isRecordingRef.current) {
        void stopRecordingHardware();
      }
      stopAllSpeech();
      if (confirmTimerRef.current) {
        clearTimeout(confirmTimerRef.current);
      }
      setStatusBanner(bannerText);
      setIsSpeakingConfirmation(true);

      speakConfirmation(spokenText, () => {
        setIsSpeakingConfirmation(false);
      });

      confirmTimerRef.current = setTimeout(() => {
        stopAllSpeech();
        setIsSpeakingConfirmation(false);
        confirmTimerRef.current = null;
      }, 3200);
    },
    [stopRecordingHardware],
  );

  const runParsedUtterance = useCallback(
    (
      rawText: string,
      opts: {
        sourceLabel: string;
        fallbackCustomerName?: string | null;
        sourceQueueId?: string;
        preNotice?: string | null;
      },
    ) => {
      clearTimersAndSpeech();
      const parsed = parseUtterance(rawText, store.catalog, store.memoryRules, {
        fallbackCustomerName: opts.fallbackCustomerName,
      });

      const nextSegments = parsed.segments;
      setSegments(nextSegments);
      setTranscriptSource(opts.sourceLabel);
      setIsStreaming(true);
      setSheetToast(null);
      setStatusBanner(
        opts.preNotice
          ? `${opts.preNotice} · Transcribing...`
          : `Transcribing (${opts.sourceLabel})...`,
      );

      // Stream words quickly (~65ms per word) so filtered banter & memory tags appear live
      const totalWords = countSegmentWords(nextSegments);
      let shown = Math.min(3, totalWords);
      setVisibleWordLimit(shown);

      const finishExecution = () => {
        setVisibleWordLimit(null);
        setIsStreaming(false);

        if (parsed.intent === 'cancel') {
          if (!activeBill || activeBill.confirmed) {
            setStatusBanner('No open draft bill to cancel.');
            return;
          }
          setUndoStack((prev) => [
            ...prev.slice(-7),
            {
              store,
              activeBill,
              billSheetVisible,
              label: `Restored ${activeBill.customerName}'s bill`,
            },
          ]);
          setActiveBill(null);
          setBillSheetVisible(false);
          triggerHaptic('warning');
          playSpokenConfirmation(
            'Bill cancel kar diya.',
            'Draft bill cancelled. Tap Undo to restore.',
          );
          return;
        }

        if (parsed.intent === 'draft_sku') {
          if (!parsed.draft_sku) {
            setStatusBanner(
              parsed.ambiguity_flags[0] ?? 'Could not read new item details.',
            );
            return;
          }
          setUndoStack((prev) => [
            ...prev.slice(-7),
            {
              store,
              activeBill,
              billSheetVisible,
              label: `Removed draft ${parsed.draft_sku?.name}`,
            },
          ]);
          const { drafts, draft, deduplicated } = upsertDraftSku(
            store.draftSkus,
            parsed.draft_sku,
          );
          const nextStore: StoreState = { ...store, draftSkus: drafts };
          persistStore(nextStore);
          triggerHaptic('success');

          const bannerPrefix = opts.preNotice ? `${opts.preNotice} · ` : '';
          playSpokenConfirmation(
            `${draft.name} draft save ho gaya, ${formatRs(draft.pricePaise)}.`,
            `${bannerPrefix}${deduplicated ? 'Updated' : 'Saved'} Draft SKU: ${draft.name} (${formatRs(draft.pricePaise)}, ${draft.stock} ${draft.unit}). Add photo in Stock tab.`,
          );
          return;
        }

        if (parsed.intent === 'edit') {
          if (!activeBill || activeBill.confirmed) {
            setStatusBanner(
              'No active draft bill to edit. Tap a queue card or Counter+Banter first.',
            );
            return;
          }
          if (parsed.items.length === 0) {
            setStatusBanner('Tell me which item quantity to change.');
            return;
          }
          setUndoStack((prev) => [
            ...prev.slice(-7),
            {
              store,
              activeBill,
              billSheetVisible,
              label: `Reverted voice edit on ${activeBill.customerName}`,
            },
          ]);

          const updatesByItemId = new Map(
            parsed.items.map((item) => [item.itemId, item.quantity]),
          );
          let updatedBill: ActiveBill = {
            ...activeBill,
            items: activeBill.items.map((line) => {
              const nextQty = updatesByItemId.get(line.itemId);
              return nextQty !== undefined
                ? { ...line, quantity: nextQty, outOfStock: false }
                : line;
            }),
            segments: [
              ...activeBill.segments,
              { kind: 'text', text: ' · [Voice Undo] ' },
              ...nextSegments,
            ],
          };
          updatedBill = recalculateBill(updatedBill);
          setActiveBill(updatedBill);
          setBillSheetVisible(true);
          triggerHaptic('success');

          const editedItem = parsed.items[0];
          const bannerPrefix = opts.preNotice ? `${opts.preNotice} · ` : '';
          setSheetToast(
            `Updated ${editedItem.name} -> ${editedItem.quantity} · Total ${formatRs(updatedBill.totalPaise)}`,
          );
          playSpokenConfirmation(
            `Theek hai, ${editedItem.quantity} ${editedItem.name}. Naya total ${formatRs(updatedBill.totalPaise)}.`,
            `${bannerPrefix}Updated ${editedItem.name} -> ${editedItem.quantity}. New Total: ${formatRs(updatedBill.totalPaise)}`,
          );
          return;
        }

        // Standard order intent
        if (parsed.items.length === 0) {
          setStatusBanner(
            opts.preNotice
              ? `${opts.preNotice} · No catalog item matched.`
              : 'No matching catalog or Shop Memory item found. Try adding a rule in Stock tab.',
          );
          return;
        }

        setUndoStack((prev) => [
          ...prev.slice(-7),
          {
            store,
            activeBill,
            billSheetVisible,
            label: 'Undid last draft bill',
          },
        ]);

        const nextBill: ActiveBill = recalculateBill({
          billId: `bill-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          sourceQueueId: opts.sourceQueueId,
          customerName: parsed.customer_name ?? 'Walk-in Customer',
          phone: '',
          items: parsed.items,
          paymentStatus: parsed.payment_status,
          paidPaise: parsed.paid_amount,
          baakiPaise: parsed.baaki_amount,
          totalPaise: parsed.total_amount,
          confirmed: false,
          rawTranscript: rawText,
          segments: nextSegments,
          filteredBanter: parsed.filtered_banter,
          memoryMatches: parsed.memory_matches,
        });

        setActiveBill(nextBill);
        triggerHaptic('success');

        const statusWord =
          nextBill.baakiPaise === 0
            ? 'Paid'
            : `${formatRs(nextBill.baakiPaise)} Baaki`;
        const bannerPrefix = opts.preNotice ? `${opts.preNotice} · ` : '';
        playSpokenConfirmation(
          `${nextBill.customerName}, total ${formatRs(nextBill.totalPaise)}, ${statusWord}.`,
          `${bannerPrefix}${nextBill.customerName}: ${formatRs(nextBill.totalPaise)} (${statusWord}) — Opening bill...`,
        );

        // Let mobile users see the filtered transcript & Memory tags for 1.1s before sliding up the bill sheet
        sheetOpenTimerRef.current = setTimeout(() => {
          setBillSheetVisible(true);
          setStatusBanner(
            `${nextBill.customerName}: ${formatRs(nextBill.totalPaise)} (${statusWord})`,
          );
          sheetOpenTimerRef.current = null;
        }, 1100);
      };

      if (totalWords <= 3) {
        finishExecution();
        return;
      }

      streamTimerRef.current = setInterval(() => {
        shown += 2;
        if (shown >= totalWords) {
          if (streamTimerRef.current) {
            clearInterval(streamTimerRef.current);
            streamTimerRef.current = null;
          }
          finishExecution();
        } else {
          setVisibleWordLimit(shown);
        }
      }, 65);
    },
    [
      activeBill,
      billSheetVisible,
      clearTimersAndSpeech,
      persistStore,
      playSpokenConfirmation,
      store,
    ],
  );

  const finishLiveRecordingAndTranscribe = useCallback(async () => {
    const uri = await stopRecordingHardware();
    const clipIdx = demoClipIndexRef.current;
    demoClipIndexRef.current = (clipIdx + 1) % DEMO_CLIPS.length;

    const result = await transcribeAudio({
      audioUri: uri,
      demoClipIndex: clipIdx,
    });
    runParsedUtterance(result.transcript, {
      sourceLabel:
        result.mode === 'live'
          ? 'Push-to-Talk (Live)'
          : `Demo Clip: ${result.clipLabel ?? 'Counter'}`,
      preNotice: result.notice,
    });
  }, [runParsedUtterance, stopRecordingHardware]);

  const handlePushToTalkPress = useCallback(async () => {
    clearTimersAndSpeech();
    triggerHaptic('record');

    // If currently recording, stop and transcribe immediately
    if (isRecordingRef.current) {
      await finishLiveRecordingAndTranscribe();
      return;
    }

    // Zero-key demo mode: clearly inform user and play next demo clip immediately
    if (!hasSpeechApiKey()) {
      // If user taps Voice Undo inside an open unconfirmed bill, pick Voice Undo clip naturally
      const preferredIdx =
        billSheetVisible && activeBill && !activeBill.confirmed
          ? 1
          : demoClipIndexRef.current;
      demoClipIndexRef.current = (preferredIdx + 1) % DEMO_CLIPS.length;

      const result = await transcribeAudio({
        audioUri: null,
        demoClipIndex: preferredIdx,
      });
      runParsedUtterance(result.transcript, {
        sourceLabel: `Demo Clip: ${result.clipLabel ?? 'PTT'}`,
        preNotice: result.notice,
      });
      return;
    }

    // Live audio capture via expo-audio with 10s hard cap and permission-denied fallback
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        const clipIdx = demoClipIndexRef.current;
        demoClipIndexRef.current = (clipIdx + 1) % DEMO_CLIPS.length;
        const fallback = await transcribeAudio({
          audioUri: null,
          demoClipIndex: clipIdx,
          permissionDenied: true,
        });
        runParsedUtterance(fallback.transcript, {
          sourceLabel: `Offline Clip: ${fallback.clipLabel ?? 'Fallback'}`,
          preNotice: fallback.notice,
        });
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();

      isRecordingRef.current = true;
      setIsRecording(true);
      setRecordingSeconds(0);
      setStatusBanner('Listening... Tap Stop when done (10s max).');

      let elapsed = 0;
      recordTickRef.current = setInterval(() => {
        elapsed += 1;
        setRecordingSeconds(elapsed);
      }, 1000);

      recordCapRef.current = setTimeout(() => {
        void finishLiveRecordingAndTranscribe();
      }, MAX_PTT_SECONDS * 1000);
    } catch {
      const clipIdx = demoClipIndexRef.current;
      demoClipIndexRef.current = (clipIdx + 1) % DEMO_CLIPS.length;
      const fallback = await transcribeAudio({
        audioUri: null,
        demoClipIndex: clipIdx,
        permissionDenied: true,
      });
      runParsedUtterance(fallback.transcript, {
        sourceLabel: `Offline Clip: ${fallback.clipLabel ?? 'Fallback'}`,
        preNotice: fallback.notice,
      });
    }
  }, [
    activeBill,
    billSheetVisible,
    clearTimersAndSpeech,
    finishLiveRecordingAndTranscribe,
    recorder,
    runParsedUtterance,
  ]);

  const handleSelectQueueCard = useCallback(
    (card: QueueCard) => {
      triggerHaptic('tap');
      runParsedUtterance(card.transcript, {
        sourceLabel: `WhatsApp · ${card.customerName}`,
        fallbackCustomerName: card.customerName,
        sourceQueueId: card.id,
      });
    },
    [runParsedUtterance],
  );

  const handleTriggerDemoClip = useCallback(
    (clip: DemoClip) => {
      triggerHaptic('tap');
      runParsedUtterance(clip.transcript, {
        sourceLabel: `Clip: ${clip.label}`,
      });
    },
    [runParsedUtterance],
  );

  const handleTypedSubmit = useCallback(
    (text: string) => {
      triggerHaptic('tap');
      runParsedUtterance(text, {
        sourceLabel: 'Typed Hinglish',
      });
    },
    [runParsedUtterance],
  );

  const handleUndoLastAction = useCallback(() => {
    clearTimersAndSpeech();
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    persistStore(last.store);
    setActiveBill(last.activeBill);
    setBillSheetVisible(last.billSheetVisible);
    triggerHaptic('warning');
    setStatusBanner(`Undone: ${last.label}`);
  }, [clearTimersAndSpeech, persistStore, undoStack]);

  const handleResetDemo = useCallback(async () => {
    clearTimersAndSpeech();
    if (isRecordingRef.current) {
      await stopRecordingHardware();
    }
    const fresh = await resetStoreState();
    setStore(fresh);
    setActiveBill(null);
    setBillSheetVisible(false);
    setSegments([]);
    setVisibleWordLimit(null);
    setTranscriptSource(null);
    setUndoStack([]);
    demoClipIndexRef.current = 0;
    setActiveTab('workbench');
    triggerHaptic('tap');
    setStatusBanner('Demo reset — all seeded stock, memory, and queue restored.');
  }, [clearTimersAndSpeech, stopRecordingHardware]);

  const handleMicPillPress = useCallback(() => {
    clearTimersAndSpeech();
    if (isRecordingRef.current) {
      void finishLiveRecordingAndTranscribe();
      return;
    }
    setStatusBanner(
      'Privacy active: microphone stays OFF until you tap Push to Talk (10s cap).',
    );
  }, [clearTimersAndSpeech, finishLiveRecordingAndTranscribe]);

  const handleConfirmBill = useCallback((): ActiveBill | null => {
    clearTimersAndSpeech();
    if (!activeBill) return null;
    const result = confirmBillInStore(store, activeBill);
    persistStore(result.state);
    setActiveBill(result.bill);
    triggerHaptic('success');
    if (!result.alreadyConfirmed) {
      playSpokenConfirmation(
        `Bill confirm ho gaya. ${formatRs(result.bill.totalPaise)}.`,
        `Confirmed ${result.bill.customerName} — stock deducted once.`,
      );
    }
    return result.bill;
  }, [activeBill, clearTimersAndSpeech, persistStore, playSpokenConfirmation, store]);

  const handleAdjustStock = useCallback(
    (itemId: string, delta: number) => {
      clearTimersAndSpeech();
      triggerHaptic('tap');
      const nextStore: StoreState = {
        ...store,
        catalog: store.catalog.map((item) =>
          item.id === itemId
            ? {
                ...item,
                stock: Math.max(0, Math.round((item.stock + delta) * 100) / 100),
              }
            : item,
        ),
      };
      persistStore(nextStore);
    },
    [clearTimersAndSpeech, persistStore, store],
  );

  const handlePublishDraft = useCallback(
    (draftId: string, photoUri: string) => {
      clearTimersAndSpeech();
      triggerHaptic('success');
      const nextStore = publishDraftSku(store, draftId, photoUri);
      persistStore(nextStore);
    },
    [clearTimersAndSpeech, persistStore, store],
  );

  const handleAddMemoryRule = useCallback(
    (phrase: string, itemId: string) => {
      clearTimersAndSpeech();
      const target = store.catalog.find((c) => c.id === itemId);
      if (!target) return;
      const nextRule = {
        id: `mem-${Date.now()}`,
        phrase: phrase.trim(),
        itemId: target.id,
        itemName: target.name,
      };
      const nextStore: StoreState = {
        ...store,
        memoryRules: [nextRule, ...store.memoryRules],
      };
      persistStore(nextStore);
      triggerHaptic('success');
    },
    [clearTimersAndSpeech, persistStore, store],
  );

  const handleRemoveMemoryRule = useCallback(
    (ruleId: string) => {
      clearTimersAndSpeech();
      const nextStore: StoreState = {
        ...store,
        memoryRules: store.memoryRules.filter((r) => r.id !== ruleId),
      };
      persistStore(nextStore);
      triggerHaptic('tap');
    },
    [clearTimersAndSpeech, persistStore, store],
  );

  return (
    <View style={styles.webBackdrop}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="light" />

        <Header
          storeName={store.storeName}
          todayPaidPaise={store.todayPaidPaise}
          todayBaakiPaise={store.todayBaakiPaise}
          isRecording={isRecording}
          recordingSeconds={recordingSeconds}
          upiId={store.upiId}
          onUpdateUpiId={(nextUpi) => persistStore({ ...store, upiId: nextUpi })}
          onResetDemo={() => void handleResetDemo()}
          onMicPillPress={handleMicPillPress}
        />

        {/* Optional feature-flag strip (visible only when enabled via env) */}
        {(FEATURE_FLAGS.ENABLE_BLUETOOTH_TRIGGER ||
          FEATURE_FLAGS.ENABLE_ANDROID_SHARE_INTAKE) ? (
          <View style={styles.flagStrip}>
            <Text style={styles.flagText}>
              Expo Dev Build flags:{' '}
              {FEATURE_FLAGS.ENABLE_BLUETOOTH_TRIGGER ? 'BT Trigger ON ' : ''}
              {FEATURE_FLAGS.ENABLE_ANDROID_SHARE_INTAKE ? 'Android Share ON' : ''}
            </Text>
          </View>
        ) : null}

        {/* Modern Segmented 2-Tab Switcher */}
        <View style={styles.tabBarWrap}>
          <View style={styles.tabTrack}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'workbench' }}
              onPress={() => {
                clearTimersAndSpeech();
                triggerHaptic('tap');
                setActiveTab('workbench');
              }}
              style={[
                styles.tabBtn,
                activeTab === 'workbench' && styles.tabBtnActive,
              ]}
            >
              <Icon
                name="mic"
                size={18}
                color={
                  activeTab === 'workbench'
                    ? COLORS.primary
                    : COLORS.inkSecondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'workbench' && styles.tabTextActive,
                ]}
                numberOfLines={1}
              >
                Live Workbench
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'inventory' }}
              onPress={() => {
                clearTimersAndSpeech();
                triggerHaptic('tap');
                setActiveTab('inventory');
              }}
              style={[
                styles.tabBtn,
                activeTab === 'inventory' && styles.tabBtnActive,
              ]}
            >
              <Icon
                name="package"
                size={18}
                color={
                  activeTab === 'inventory'
                    ? COLORS.primary
                    : COLORS.inkSecondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'inventory' && styles.tabTextActive,
                ]}
                numberOfLines={1}
              >
                Stock & Memory
                {store.draftSkus.length > 0 ? ` (${store.draftSkus.length})` : ''}
              </Text>
            </Pressable>
          </View>
        </View>

        {activeTab === 'workbench' ? (
          <LiveWorkbenchTab
            queue={store.queue}
            segments={segments}
            visibleWordLimit={visibleWordLimit}
            transcriptSource={transcriptSource}
            statusBanner={statusBanner}
            isRecording={isRecording}
            isStreaming={isStreaming}
            recordingSeconds={recordingSeconds}
            isSpeakingConfirmation={isSpeakingConfirmation}
            canUndo={undoStack.length > 0}
            activeBill={activeBill}
            draftSkuCount={store.draftSkus.length}
            onSelectQueueCard={handleSelectQueueCard}
            onPushToTalkPress={() => void handlePushToTalkPress()}
            onSubmitTypedText={handleTypedSubmit}
            onTriggerDemoClip={handleTriggerDemoClip}
            onUndoLastAction={handleUndoLastAction}
            onReopenBill={() => {
              clearTimersAndSpeech();
              setBillSheetVisible(true);
            }}
            onJumpToInventory={() => {
              clearTimersAndSpeech();
              setActiveTab('inventory');
            }}
          />
        ) : (
          <InventoryTab
            catalog={store.catalog}
            draftSkus={store.draftSkus}
            memoryRules={store.memoryRules}
            onAdjustStock={handleAdjustStock}
            onPublishDraft={handlePublishDraft}
            onAddMemoryRule={handleAddMemoryRule}
            onRemoveMemoryRule={handleRemoveMemoryRule}
          />
        )}

        <BillSheet
          visible={billSheetVisible}
          bill={activeBill}
          upiId={store.upiId}
          isRecording={isRecording}
          recordingSeconds={recordingSeconds}
          visibleWordLimit={visibleWordLimit}
          sheetToast={sheetToast}
          onClose={() => {
            clearTimersAndSpeech();
            setSheetToast(null);
            setBillSheetVisible(false);
          }}
          onVoiceUndoMicPress={() => void handlePushToTalkPress()}
          onQuickVoiceCommand={(cmd) => {
            triggerHaptic('tap');
            runParsedUtterance(cmd, { sourceLabel: 'Voice Undo' });
          }}
          onToggleOutOfStock={(lineId) => {
            clearTimersAndSpeech();
            triggerHaptic('tap');
            setActiveBill((prev) => (prev ? toggleBillLineOutOfStock(prev, lineId) : null));
          }}
          onChangeLineQty={(lineId, nextQty) => {
            clearTimersAndSpeech();
            triggerHaptic('tap');
            setActiveBill((prev) => (prev ? updateBillLineQuantity(prev, lineId, nextQty) : null));
          }}
          onSetPaymentMode={(mode, paidPaise) => {
            clearTimersAndSpeech();
            setActiveBill((prev) =>
              prev ? setBillPaymentMode(prev, mode, paidPaise) : null,
            );
          }}
          onUpdatePhone={(phone) => {
            setActiveBill((prev) => (prev ? { ...prev, phone } : null));
          }}
          onConfirmBill={handleConfirmBill}
        />
      </SafeAreaView>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <HathFreeDeskApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? COLORS.webBackdrop : COLORS.brandBar,
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    width: '100%',
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? SHADOWS.floating : {}),
  },
  flagStrip: {
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: SIZES.padMd,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  flagText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  tabBarWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SIZES.padMd,
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceTrack,
    borderRadius: SIZES.radiusPill,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: SIZES.radiusPill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  tabBtnActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.card,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    flexShrink: 1,
  },
  tabTextActive: {
    color: COLORS.ink,
  },
});
