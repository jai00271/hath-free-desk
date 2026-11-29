import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSeedState } from './seed';
import type { StoreState } from './types';

const STORAGE_KEY = 'hath_free_desk_state_v1';

// In-memory fallback guarantees offline operation even if AsyncStorage fails or is unavailable.
let memoryFallback: StoreState | null = null;

export async function loadStoreState(): Promise<StoreState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      const seed = createSeedState();
      const merged: StoreState = {
        ...seed,
        ...parsed,
        catalog: Array.isArray(parsed.catalog) && parsed.catalog.length > 0 ? parsed.catalog : seed.catalog,
        draftSkus: Array.isArray(parsed.draftSkus) ? parsed.draftSkus : seed.draftSkus,
        memoryRules:
          Array.isArray(parsed.memoryRules) && parsed.memoryRules.length > 0
            ? parsed.memoryRules
            : seed.memoryRules,
        queue: Array.isArray(parsed.queue) && parsed.queue.length > 0 ? parsed.queue : seed.queue,
        confirmedBillIds: Array.isArray(parsed.confirmedBillIds) ? parsed.confirmedBillIds : [],
      };
      memoryFallback = merged;
      return merged;
    }
  } catch {
    // Fall through to in-memory fallback
  }

  if (!memoryFallback) {
    memoryFallback = createSeedState();
  }
  return memoryFallback;
}

export async function saveStoreState(state: StoreState): Promise<void> {
  memoryFallback = state;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep working seamlessly with memoryFallback
  }
}

export async function resetStoreState(): Promise<StoreState> {
  const fresh = createSeedState();
  memoryFallback = fresh;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage error; memoryFallback already updated
  }
  return fresh;
}
