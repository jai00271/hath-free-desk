import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFonts } from 'expo-font';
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
import { Header, type ActiveTab, type SettingsPanel } from './src/components/Header';
import { LiveWorkbenchTab } from './src/components/LiveWorkbenchTab';
import { InventoryTab } from './src/components/InventoryTab';
import { BillSheet } from './src/components/BillSheet';
import {
  GuidedSpotlight,
  type MeasurableView,
  type MeasurableViewRef,
  type SpotlightTargetId,
} from './src/components/GuidedSpotlight';
import { StationBoard } from './src/components/StationBoard';
import { COLORS, FONT, FONT_ASSETS, SHADOWS, SIZES } from './src/components/theme';
import { money } from './src/components/view';
import { STR } from './src/copy/strings';
import {
  addBillLine,
  confirmBillInStore,
  formatQty,
  formatRs,
  formatRupeesDecimal,
  getBillStockShortages,
  newBillLine,
  publishDraftSku,
  recalculateBill,
  removeBillLine,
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
  DraftSku,
  QueueCard,
  StoreState,
  TranscriptSegment,
} from './src/core/types';
import {
  hasSpeechApiKey,
  MAX_PTT_SECONDS,
  transcribeAudio,
} from './src/voice/transcribeAdapter';
import { clipStreamStepMs, playClipAudio, stopClipAudio } from './src/voice/clipAudio';
import {
  speakConfirmationCapped,
  stopAllSpeech,
  triggerHaptic,
} from './src/voice/speechFeedback';

// Scoped undo snapshots ensure undoing a voice action never wipes unrelated stock, memory, or confirmed bills.
type UndoSnapshot =
  | {
      kind: 'bill';
      activeBill: ActiveBill | null;
      billSheetVisible: boolean;
      label: string;
    }
  | {
      kind: 'draft_sku';
      draftSkus: DraftSku[];
      label: string;
    };

const clipName = (label: string | undefined) =>
  STR.clipNames[label ?? ''] ?? label ?? '';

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
  const [confirmedQueueBills, setConfirmedQueueBills] = useState<Record<string, ActiveBill>>({});
  const [tourVisible, setTourVisible] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [settingsPanel, setSettingsPanel] = useState<SettingsPanel>(null);
  const [unsentBillId, setUnsentBillId] = useState<string | null>(null);

  const shellRef = useRef<MeasurableView | null>(null);
  const queueRef = useRef<MeasurableView | null>(null);
  const dockRef = useRef<MeasurableView | null>(null);
  const kpiRef = useRef<MeasurableView | null>(null);
  const catalogTabRef = useRef<MeasurableView | null>(null);
  const spotlightRefs = useRef<Record<SpotlightTargetId, MeasurableViewRef>>({
    queue: queueRef,
    dock: dockRef,
    ledger: kpiRef,
    catalogTab: catalogTabRef,
  });

  const demoClipIndexRef = useRef(0);
  const lastPttTapRef = useRef(0);
  const streamTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingFinishRef = useRef<(() => void) | null>(null);
  const sheetOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelConfirmRef = useRef<(() => void) | null>(null);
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
    pendingFinishRef.current = null;
    if (sheetOpenTimerRef.current) {
      clearTimeout(sheetOpenTimerRef.current);
      sheetOpenTimerRef.current = null;
    }
    cancelConfirmRef.current?.();
    cancelConfirmRef.current = null;
    stopClipAudio();
    stopAllSpeech();
    setIsSpeakingConfirmation(false);
    setIsStreaming(false);
  }, []);

  // If the user switches tabs mid-transcription, complete the pending parse cleanly instead of losing the order.
  const flushPendingTranscription = useCallback(() => {
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    const finish = pendingFinishRef.current;
    pendingFinishRef.current = null;
    if (finish) {
      finish();
    }
    stopClipAudio();
    if (sheetOpenTimerRef.current) {
      clearTimeout(sheetOpenTimerRef.current);
      sheetOpenTimerRef.current = null;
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
          setStatusBanner(STR.app.appBackgrounded);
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
      // Stop mic before any spoken confirmation
      if (isRecordingRef.current) {
        void stopRecordingHardware();
      }
      cancelConfirmRef.current?.();
      setStatusBanner(bannerText);
      setIsSpeakingConfirmation(true);

      cancelConfirmRef.current = speakConfirmationCapped(spokenText, () => {
        setIsSpeakingConfirmation(false);
        cancelConfirmRef.current = null;
      });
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
        // Seeded clip whose recording plays while its transcript streams.
        clipId?: string;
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
      setStatusBanner(opts.preNotice ?? null);

      // Stream words quickly (~65ms per word) so filtered banter & memory tags appear live
      const totalWords = countSegmentWords(nextSegments);
      let shown = Math.min(3, totalWords);
      setVisibleWordLimit(shown);

      const finishExecution = () => {
        pendingFinishRef.current = null;
        // The clip always ends before the app's spoken confirmation starts.
        stopClipAudio();
        setVisibleWordLimit(null);
        setIsStreaming(false);

        if (parsed.intent === 'query') {
          if (parsed.items.length > 0) {
            const first = parsed.items[0];
            const catItem = store.catalog.find((c) => c.id === first.itemId);
            const stock = catItem ? formatQty(catItem.stock, catItem.unit) : null;
            const per = first.unit === 'kg' ? '/kg' : '';
            playSpokenConfirmation(
              `${first.name}: ₹${formatRupeesDecimal(first.unitPricePaise)}${per}${stock ? ` (${stock} in stock)` : ''}`,
              `${first.name}: ${money(first.unitPricePaise)}${per}${stock ? ` (${STR.app.queryStock(stock)})` : ''}`,
            );
          } else {
            setStatusBanner(STR.app.queryNotFound);
          }
          return;
        }

        if (parsed.intent === 'undo') {
          if (undoStack.length === 0) {
            setStatusBanner(STR.app.nothingToUndo);
            return;
          }
          const last = undoStack[undoStack.length - 1];
          setUndoStack((prev) => prev.slice(0, -1));
          if (last.kind === 'bill') {
            setActiveBill(last.activeBill);
            setBillSheetVisible(Boolean(last.activeBill));
          } else {
            persistStore({ ...store, draftSkus: last.draftSkus });
          }
          triggerHaptic('warning');
          playSpokenConfirmation('Wapas kar diya.', STR.app.undone(last.label));
          return;
        }

        if (parsed.intent === 'cancel') {
          if (!activeBill || activeBill.confirmed) {
            setStatusBanner(STR.app.nothingToCancel);
            return;
          }
          setUndoStack((prev) => [
            ...prev.slice(-7),
            {
              kind: 'bill',
              activeBill,
              billSheetVisible: true,
              label: STR.app.undoCancel(activeBill.customerName),
            },
          ]);
          setActiveBill(null);
          setBillSheetVisible(false);
          triggerHaptic('warning');
          playSpokenConfirmation('Bill cancel kar diya.', STR.app.cancelled);
          return;
        }

        if (parsed.intent === 'draft_sku') {
          if (!parsed.draft_sku) {
            setStatusBanner(STR.app.newItemUnclear);
            return;
          }
          setUndoStack((prev) => [
            ...prev.slice(-7),
            {
              kind: 'draft_sku',
              draftSkus: store.draftSkus,
              label: STR.app.undoNewItem(parsed.draft_sku?.name ?? ''),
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
            `${bannerPrefix}${STR.app.newItemSaved(draft.name, money(draft.pricePaise), `${draft.stock} ${draft.unit}`, deduplicated)}`,
          );
          return;
        }

        if (parsed.intent === 'edit') {
          if (!activeBill || activeBill.confirmed) {
            setStatusBanner(STR.app.noBillToEdit);
            return;
          }
          if (parsed.items.length === 0) {
            setStatusBanner(STR.app.whichItem);
            return;
          }

          const updatesByItemId = new Map(
            parsed.items.map((item) => [item.itemId, item]),
          );
          let matchedExisting = false;
          const nextItems = activeBill.items
            .map((line) => {
              const edit = updatesByItemId.get(line.itemId);
              if (!edit) return line;
              matchedExisting = true;
              if (edit.removeRequested || edit.quantity <= 0) {
                return null;
              }
              return { ...line, quantity: edit.quantity, outOfStock: false };
            })
            .filter((line): line is NonNullable<typeof line> => line !== null);

          if (!matchedExisting) {
            const targetName = parsed.items[0].name;
            const msg = STR.app.notOnBill(targetName);
            setSheetToast(msg);
            setStatusBanner(msg);
            triggerHaptic('warning');
            return;
          }

          setUndoStack((prev) => [
            ...prev.slice(-7),
            {
              kind: 'bill',
              activeBill,
              billSheetVisible: true,
              label: STR.app.undoEdit(activeBill.customerName),
            },
          ]);

          let updatedBill: ActiveBill = {
            ...activeBill,
            items: nextItems,
            segments: [
              ...activeBill.segments,
              { kind: 'text', text: STR.app.voiceFixMarker },
              ...nextSegments,
            ],
          };
          updatedBill = recalculateBill(updatedBill);
          setActiveBill(updatedBill);
          setBillSheetVisible(true);
          triggerHaptic('success');

          const editedItem = parsed.items[0];
          const bannerPrefix = opts.preNotice ? `${opts.preNotice} · ` : '';
          const summaryMsg = editedItem.removeRequested
            ? STR.app.removed(editedItem.name, money(updatedBill.totalPaise))
            : STR.app.updated(editedItem.name, editedItem.quantity, money(updatedBill.totalPaise));
          setSheetToast(summaryMsg);
          playSpokenConfirmation(
            editedItem.removeRequested
              ? `${editedItem.name} hata diya. Naya total ${formatRs(updatedBill.totalPaise)}.`
              : `Theek hai, ${editedItem.quantity} ${editedItem.name}. Naya total ${formatRs(updatedBill.totalPaise)}.`,
            `${bannerPrefix}${summaryMsg}`,
          );
          return;
        }

        // Standard order intent
        if (parsed.items.length === 0) {
          setStatusBanner(
            opts.preNotice ? `${opts.preNotice} · ${STR.app.noItem}` : STR.app.noItem,
          );
          return;
        }

        // "Add 1 cushion cover" extends the draft; naming another customer starts a new bill.
        if (
          parsed.add_to_bill &&
          !opts.sourceQueueId &&
          activeBill &&
          !activeBill.confirmed &&
          (!parsed.customer_name ||
            parsed.customer_name.toLowerCase() === activeBill.customerName.toLowerCase())
        ) {
          setUndoStack((prev) => [
            ...prev.slice(-7),
            {
              kind: 'bill',
              activeBill,
              billSheetVisible,
              label: STR.app.undoAddItem(parsed.items.map((item) => item.name).join(', ')),
            },
          ]);
          const extendedBill = parsed.items.reduce(addBillLine, {
            ...activeBill,
            segments: [
              ...activeBill.segments,
              { kind: 'text' as const, text: STR.app.voiceFixMarker },
              ...nextSegments,
            ],
          });
          setActiveBill(extendedBill);
          setBillSheetVisible(true);
          triggerHaptic('success');

          const addedList = parsed.items
            .map((item) => `${formatQty(item.quantity, item.unit)} × ${item.name}`)
            .join(', ');
          const addedMsg = STR.app.added(addedList, money(extendedBill.totalPaise));
          setSheetToast(addedMsg);
          playSpokenConfirmation(
            `${parsed.items.map((item) => item.name).join(', ')} jod diya. Naya total ${formatRs(extendedBill.totalPaise)}.`,
            opts.preNotice ? `${opts.preNotice} · ${addedMsg}` : addedMsg,
          );
          return;
        }

        setUndoStack((prev) => [
          ...prev.slice(-7),
          {
            kind: 'bill',
            activeBill,
            billSheetVisible,
            label: STR.app.undoOrder,
          },
        ]);

        const deterministicBillId = opts.sourceQueueId
          ? `bill-${opts.sourceQueueId}`
          : `bill-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const alreadyConfirmedQueue = Boolean(
          opts.sourceQueueId && store.confirmedBillIds.includes(deterministicBillId),
        );

        const nextBill: ActiveBill = recalculateBill({
          billId: deterministicBillId,
          sourceQueueId: opts.sourceQueueId,
          customerName: parsed.customer_name ?? 'Walk-in Customer',
          phone: '',
          items: parsed.items,
          paymentStatus: parsed.payment_status,
          paidPaise: parsed.paid_amount,
          baakiPaise: parsed.baaki_amount,
          totalPaise: parsed.total_amount,
          confirmed: alreadyConfirmedQueue,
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
            : `₹${formatRupeesDecimal(nextBill.baakiPaise)} due`;
        const bannerPrefix = opts.preNotice ? `${opts.preNotice} · ` : '';
        playSpokenConfirmation(
          `${nextBill.customerName}, total ${formatRs(nextBill.totalPaise)}, ${statusWord}.`,
          `${bannerPrefix}${STR.app.openingBill}`,
        );

        // Let mobile users see the filtered transcript & Memory tags for 1.1s before sliding up the bill sheet
        sheetOpenTimerRef.current = setTimeout(() => {
          setBillSheetVisible(true);
          // The board already shows name, tag and total; keep only the notice.
          setStatusBanner(opts.preNotice ?? null);
          sheetOpenTimerRef.current = null;
        }, 1100);
      };

      if (totalWords <= 3) {
        finishExecution();
        return;
      }

      pendingFinishRef.current = finishExecution;
      const startStreaming = (stepMs: number) => {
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
        }, stepMs);
      };
      if (opts.clipId) {
        // Pace words to the recording; without one (missing/blocked) stream text-only as before.
        playClipAudio(
          opts.clipId,
          (remainingMs) => startStreaming(clipStreamStepMs(totalWords, remainingMs, shown)),
          () => startStreaming(65),
        );
      } else {
        startStreaming(65);
      }
    },
    [
      activeBill,
      billSheetVisible,
      clearTimersAndSpeech,
      persistStore,
      playSpokenConfirmation,
      store,
      undoStack,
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
          ? STR.app.sourceLive
          : STR.app.sourceDemo(clipName(result.clipLabel)),
      preNotice: result.notice ? STR.app.liveFallback(clipName(result.clipLabel)) : null,
      clipId: result.clipId,
    });
  }, [runParsedUtterance, stopRecordingHardware]);

  const handlePushToTalkPress = useCallback(async () => {
    // Guard against rapid accidental double-taps skipping clips in demo mode
    const now = Date.now();
    if (!isRecordingRef.current && now - lastPttTapRef.current < 450) {
      return;
    }
    lastPttTapRef.current = now;

    clearTimersAndSpeech();
    triggerHaptic('record');

    // If currently recording, stop and transcribe immediately
    if (isRecordingRef.current) {
      await finishLiveRecordingAndTranscribe();
      return;
    }

    // Zero-key demo mode: clearly inform user and play a contextually valid clip (never a dead-end Voice Undo)
    if (!hasSpeechApiKey()) {
      const hasOpenDraft = Boolean(billSheetVisible && activeBill && !activeBill.confirmed);
      let preferredIdx: number;
      if (hasOpenDraft) {
        preferredIdx = 1;
      } else {
        const homeClips = [0, 2];
        preferredIdx = homeClips[demoClipIndexRef.current % homeClips.length];
        demoClipIndexRef.current = (demoClipIndexRef.current + 1) % homeClips.length;
      }

      const result = await transcribeAudio({
        audioUri: null,
        demoClipIndex: preferredIdx,
      });
      runParsedUtterance(result.transcript, {
        sourceLabel: STR.app.sourceDemo(clipName(result.clipLabel)),
        preNotice: STR.app.demoMode,
        clipId: result.clipId,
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
          sourceLabel: STR.app.sourceDemo(clipName(fallback.clipLabel)),
          preNotice: STR.app.micDenied(clipName(fallback.clipLabel)),
          clipId: fallback.clipId,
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
      setStatusBanner(null);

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
        sourceLabel: STR.app.sourceDemo(clipName(fallback.clipLabel)),
        preNotice: STR.app.micDenied(clipName(fallback.clipLabel)),
        clipId: fallback.clipId,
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
      // Prevent double-billing an already-confirmed WhatsApp voice note
      if (card.processed || store.confirmedBillIds.includes(`bill-${card.id}`)) {
        const existing = confirmedQueueBills[card.id];
        if (existing) {
          clearTimersAndSpeech();
          setActiveBill(existing);
          setSheetToast(STR.app.alreadyBilled);
          setBillSheetVisible(true);
          return;
        }
      }
      runParsedUtterance(card.transcript, {
        sourceLabel: STR.app.sourceWhatsApp(card.customerName),
        fallbackCustomerName: card.customerName,
        sourceQueueId: card.id,
        clipId: card.id,
      });
    },
    [clearTimersAndSpeech, confirmedQueueBills, runParsedUtterance, store.confirmedBillIds],
  );

  const handleTriggerDemoClip = useCallback(
    (clip: DemoClip) => {
      triggerHaptic('tap');
      runParsedUtterance(clip.transcript, {
        sourceLabel: STR.app.sourceDemo(clipName(clip.label)),
        clipId: clip.id,
      });
    },
    [runParsedUtterance],
  );

  const handleTypedSubmit = useCallback(
    (text: string) => {
      triggerHaptic('tap');
      runParsedUtterance(text, {
        sourceLabel: STR.app.sourceTyped,
      });
    },
    [runParsedUtterance],
  );

  const handleUndoLastAction = useCallback(() => {
    clearTimersAndSpeech();
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    if (last.kind === 'bill') {
      setActiveBill(last.activeBill);
      setBillSheetVisible(Boolean(last.activeBill && last.billSheetVisible));
    } else {
      persistStore({ ...store, draftSkus: last.draftSkus });
    }
    triggerHaptic('warning');
    setStatusBanner(STR.app.undone(last.label));
  }, [clearTimersAndSpeech, persistStore, store, undoStack]);

  // Hand edits on the bill sheet that get their own undo step.
  const applyManualEdit = (edit: (bill: ActiveBill) => ActiveBill, label: string) => {
    if (!activeBill || activeBill.confirmed) return;
    clearTimersAndSpeech();
    triggerHaptic('tap');
    setSheetToast(null);
    setUndoStack((prev) => [
      ...prev.slice(-7),
      { kind: 'bill', activeBill, billSheetVisible: true, label },
    ]);
    setActiveBill(edit(activeBill));
  };

  const handleResetDemo = useCallback(async () => {
    clearTimersAndSpeech();
    if (isRecordingRef.current) {
      await stopRecordingHardware();
    }
    const fresh = await resetStoreState();
    setStore(fresh);
    setActiveBill(null);
    setBillSheetVisible(false);
    setConfirmedQueueBills({});
    setSegments([]);
    setVisibleWordLimit(null);
    setTranscriptSource(null);
    setUndoStack([]);
    setSheetToast(null);
    setUnsentBillId(null);
    demoClipIndexRef.current = 0;
    setActiveTab('workbench');
    triggerHaptic('tap');
    setStatusBanner(STR.app.resetDone);
  }, [clearTimersAndSpeech, stopRecordingHardware]);

  const handleConfirmBill = useCallback((): ActiveBill | null => {
    clearTimersAndSpeech();
    if (!activeBill) return null;
    const result = confirmBillInStore(store, activeBill);
    persistStore(result.state);
    setActiveBill(result.bill);
    // Once a bill is confirmed & sent on WhatsApp, clear draft undo history so Undo cannot erase sent udhaar.
    setUndoStack([]);
    if (result.bill.sourceQueueId) {
      const qId = result.bill.sourceQueueId;
      setConfirmedQueueBills((prev) => ({ ...prev, [qId]: result.bill }));
    }
    triggerHaptic('success');
    if (!result.alreadyConfirmed) {
      playSpokenConfirmation(
        `Bill confirm ho gaya. ${formatRs(result.bill.totalPaise)}.`,
        STR.app.confirmed(result.bill.customerName),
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
        <View ref={shellRef} collapsable={false} style={styles.shellInner}>
          <StatusBar style="light" />

          <Header
            storeName={store.storeName}
            todayPaidPaise={store.todayPaidPaise}
            todayBaakiPaise={store.todayBaakiPaise}
            upiId={store.upiId}
            activeTab={activeTab}
            draftSkuCount={store.draftSkus.length}
            panel={settingsPanel}
            kpiRef={kpiRef}
            catalogTabRef={catalogTabRef}
            onChangePanel={setSettingsPanel}
            onSelectTab={(tab) => {
              flushPendingTranscription();
              setTourVisible(false);
              setSettingsPanel(null);
              triggerHaptic('tap');
              setActiveTab(tab);
            }}
            onUpdateUpiId={(nextUpi) => persistStore({ ...store, upiId: nextUpi })}
            onResetDemo={() => void handleResetDemo()}
            onStartTour={() => {
              clearTimersAndSpeech();
              setBillSheetVisible(false);
              setActiveTab('workbench');
              setTourStep(0);
              setTourVisible(true);
            }}
          >
            <StationBoard
              bill={activeBill}
              unsentBillId={unsentBillId}
              isRecording={isRecording}
              isStreaming={isStreaming}
              recordingSeconds={recordingSeconds}
              isSpeaking={isSpeakingConfirmation}
              canUndo={undoStack.length > 0}
              message={statusBanner}
              sourceLabel={transcriptSource}
              onTalk={() => void handlePushToTalkPress()}
              onUndo={handleUndoLastAction}
              onOpenBill={() => {
                clearTimersAndSpeech();
                setBillSheetVisible(true);
              }}
            />
          </Header>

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

          {activeTab === 'workbench' ? (
            <LiveWorkbenchTab
              queue={store.queue}
              segments={segments}
              visibleWordLimit={visibleWordLimit}
              transcriptSource={transcriptSource}
              isRecording={isRecording}
              isStreaming={isStreaming}
              recordingSeconds={recordingSeconds}
              hasOpenDraft={Boolean(activeBill && !activeBill.confirmed)}
              draftSkuCount={store.draftSkus.length}
              queueRef={queueRef}
              dockRef={dockRef}
              onSelectQueueCard={handleSelectQueueCard}
              onPushToTalkPress={() => void handlePushToTalkPress()}
              onSubmitTypedText={handleTypedSubmit}
              onTriggerDemoClip={handleTriggerDemoClip}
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

          <GuidedSpotlight
            visible={tourVisible}
            stepIndex={tourStep}
            containerRef={shellRef}
            targetRefs={spotlightRefs.current}
            onChangeStep={setTourStep}
            onClose={() => setTourVisible(false)}
          />

          <BillSheet
            visible={billSheetVisible}
            bill={activeBill}
            upiId={store.upiId}
            catalog={store.catalog}
            isRecording={isRecording}
            recordingSeconds={recordingSeconds}
            heardNow={isStreaming ? { segments, visibleWordLimit } : null}
            sheetToast={sheetToast}
            stockShortages={activeBill ? getBillStockShortages(store.catalog, activeBill) : {}}
            sendFailed={Boolean(activeBill && activeBill.billId === unsentBillId)}
            onSendResult={(billId, opened) => setUnsentBillId(opened ? null : billId)}
            onEditUpi={() => {
              clearTimersAndSpeech();
              setSheetToast(null);
              setBillSheetVisible(false);
              setSettingsPanel('upi');
            }}
            onClose={() => {
              clearTimersAndSpeech();
              setSheetToast(null);
              setBillSheetVisible(false);
            }}
            onVoiceUndoMicPress={() => void handlePushToTalkPress()}
            onQuickVoiceCommand={(cmd) => {
              triggerHaptic('tap');
              runParsedUtterance(cmd, { sourceLabel: STR.app.sourceVoiceFix });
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
            onTypeLineQty={(lineId, quantity) => {
              const line = activeBill?.items.find((item) => item.id === lineId);
              if (!line) return;
              applyManualEdit(
                (bill) => updateBillLineQuantity(bill, lineId, quantity),
                STR.app.undoQty(line.name),
              );
            }}
            onAddItem={(item) =>
              applyManualEdit(
                (bill) => addBillLine(bill, newBillLine(item)),
                STR.app.undoAddItem(item.name),
              )
            }
            onRemoveLine={(lineId) => {
              clearTimersAndSpeech();
              triggerHaptic('tap');
              setActiveBill((prev) => (prev ? removeBillLine(prev, lineId) : null));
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
            onUpdateCustomerName={(name) => {
              setActiveBill((prev) => (prev ? { ...prev, customerName: name } : null));
            }}
            onConfirmBill={handleConfirmBill}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

// Render with the system font if the bundled faces have not arrived by now.
const FONT_WAIT_MS = 3000;

export default function App() {
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const [fontWaitOver, setFontWaitOver] = useState(false);

  useEffect(() => {
    // Without this the browser fakes extra bold on top of the real bold faces.
    if (Platform.OS === 'web') {
      document.documentElement.style.setProperty('font-synthesis', 'none');
    }
    const timer = setTimeout(() => setFontWaitOver(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!fontsLoaded && !fontError && !fontWaitOver) return null;

  return (
    <SafeAreaProvider>
      <HathFreeDeskApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? COLORS.webBackdrop : COLORS.slate,
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    // Slate behind the status bar, so the app bar runs to the top edge.
    backgroundColor: COLORS.slate,
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    width: '100%',
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? SHADOWS.floating : {}),
  },
  shellInner: {
    flex: 1,
    position: 'relative',
    backgroundColor: COLORS.ground,
  },
  flagStrip: {
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: SIZES.padMd,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  flagText: {
    ...FONT.semi,
    fontSize: 16,
    color: COLORS.inkSecondary,
  },
});
