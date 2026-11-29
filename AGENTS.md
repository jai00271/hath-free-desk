# AGENTS.md — Hath-Free Desk

This file is the **single source of truth** for all AI coding agents (**Antigravity**, **Claude Code**, **Cursor**, and others) and human contributors working on **Hath-Free Desk**.

---

## 1. Product Context & Goal

We are building **Hath-Free Desk** for the **Scaler × Wispr Flow Hackathon ("India Runs on Voice")** in the **Small Business** track.

**Target Users:** India's hands-on micro-businesses (tailors, artisans, home bakers, local chemists, and neighborhood counters) who already run their shops on 30–100 daily Hinglish/regional WhatsApp voice notes while their hands are occupied.

**Core Differentiator:** Tools like Khatabook and Vyapar record what happened *after* the sale; Hath-Free Desk runs **the messy 10 minutes *before* the sale**:
- Turns forwarded customer WhatsApp voice notes into an actionable order/billing queue.
- Lets the owner speak hands-free mid-task (triggered via a ₹300 Bluetooth neckband button or on-screen Push-to-Talk — **never always-recording**), filtering out off-topic workshop banter in real time.
- Applies **Shop Shorthand Memory** (local customer/item nicknames).
- Runs **100% deterministic billing/stock/udhaar math** (**never LLM math**).
- Plays a **3-second spoken confirmation** with **instant Voice Undo**.
- Generates a polite **Hinglish WhatsApp bill (`wa.me`)** + **scannable UPI QR (`upi://pay`)** sent from the owner's own number at **₹0 Meta API fees**.
- Lets owners dictate new items as **Draft SKUs** (*"Add photo later"*) and publish them once a photo is attached.

---

## 2. Non-Negotiable Engineering Invariants

Every agent MUST enforce these rules across all PRs:

1. **Deterministic Math Only:** Never delegate totals, line-item math, taxes, discounts, stock decrements, or udhaar ledger updates to an LLM. LLMs extract structured intent/entities; pure deterministic code computes and validates all numbers (prefer integer paise or fixed-precision arithmetic to avoid floating-point drift).
2. **Explicit Push-to-Talk Only:** Audio capture must only activate on explicit user trigger (Bluetooth media/button event or on-screen Push-to-Talk). Never implement always-on background mic recording.
3. **Reversible State Mutations:** Every voice-triggered mutation (adding to bill, updating udhaar, adjusting stock, creating a draft SKU) must produce an undoable action snapshot for instant **Voice Undo** during/after the 3-second spoken confirmation window.
4. **Zero-Fee Output Channels:** WhatsApp billing must use standard `wa.me` deep links (pre-filled polite Hinglish text from the owner's own number) and UPI QR must use standard `upi://pay` URIs — do not introduce paid WhatsApp Business / Meta Cloud API dependencies.
5. **Banter Resilience:** Voice parsing must distinguish actionable shop commands/orders from casual Hinglish/regional workshop banter without mutating shop state on off-topic speech.
6. **No Secrets in Git:** Never commit `.env`, API keys, tokens, or credentials. Document required env vars in `.env.example`.

---

## 3. Multi-Agent Collaboration Protocol

Because **Antigravity**, **Claude Code**, **Cursor**, and human teammates work on this repo concurrently, follow this workflow strictly:

### Before Starting Any Task
1. Sync with `main`:
   ```bash
   git fetch origin
   git checkout main && git pull --ff-only origin main
   ```
2. Check [`docs/AGENT_BOARD.md`](./docs/AGENT_BOARD.md) for active claims, locked files, and recent handoff notes.
3. **Claim your slice** in `docs/AGENT_BOARD.md` before writing code — list your contributor/agent tag, branch name, and the directories/files you own.
4. **Create a feature branch** — do not push work-in-progress directly to `main`:
   - Naming convention: `<type>/<owner>-<agent>/<short-scope>`
   - Examples: `feat/jai-antigravity/voice-queue`, `feat/rohit-claude/billing-engine`, `feat/gaurav-cursor/upi-qr-ui`

### Avoiding Merge Conflicts
- **Respect module boundaries:** Do not opportunistically refactor or reformat files owned by another active task on `docs/AGENT_BOARD.md`.
- **Contract-first changes:** If you must change shared types, DB schemas, or API contracts, coordinate via `docs/AGENT_BOARD.md` (Decisions Log) and keep contract PRs small and merged quickly.
- **Keep PRs focused and small:** One logical feature or fix per PR.
- **Conventional Commits:** Use `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:` prefixes.

### Before Opening a PR / Handing Off
1. Run the project's typecheck, linter, and unit tests (especially deterministic billing/stock/udhaar tests).
2. Rebase or merge latest `main` to resolve conflicts cleanly.
3. Update [`docs/AGENT_BOARD.md`](./docs/AGENT_BOARD.md) with completion status and any handoff notes for other agents.
4. Fill out the PR template (`.github/pull_request_template.md`).

---

## 4. Architecture, Tech Stack & Commands

- **Framework:** React Native + Expo (TypeScript, Expo-safe only — **never eject**).
- **Persistence:** Offline `@react-native-async-storage/async-storage` with automatic in-memory fallback (`src/core/storage.ts`).
- **Native APIs:** `expo-audio` (mic Push-to-Talk, 10s cap), `expo-speech` (`hi-IN`/`en-IN` TTS), `expo-haptics`, `expo-image-picker`, `react-native-qrcode-svg` (offline UPI QR), `expo-clipboard`, `react-native` `Share` & `Linking`, `@expo/vector-icons`.
- **Voice Adapter:** Swappable `transcribeAudio()` in `src/voice/transcribeAdapter.ts`. Runs fully offline with zero API keys (demo mode + seeded clips); switches to real audio upload when `EXPO_PUBLIC_SPEECH_API_KEY` + `EXPO_PUBLIC_SPEECH_API_URL` are set.
- **Feature Flags (`src/core/featureFlags.ts`):** `ENABLE_BLUETOOTH_TRIGGER` and `ENABLE_ANDROID_SHARE_INTAKE` (default `false` — Expo-safe boundaries without ejecting).

### Repository Map
- `App.tsx` — Root workbench shell (Header, 2 Tabs, Slide-Up Bill Sheet, lifecycle guards).
- `src/core/types.ts` — Shared domain types (money stored strictly as integer paise).
- `src/core/seed.ts` — Seeded store (*Anjali's Patchwork & Home Counter*), 6 items, 3 Shop Memory rules, 2 WhatsApp Queue cards, 3 dock test clips.
- `src/core/parser.ts` — Pure 4-stage `parseUtterance()` (banter strip → intent → Hinglish numbers/units → Shop Memory before catalog aliases).
- `src/core/billing.ts` — Deterministic integer-paise totals, Out-of-Stock exclusion, clamped Paid/Baaki math, idempotent stock deduction, `upi://pay` URI, phone normalization & `wa.me` link/message builder.
- `src/core/storage.ts` — AsyncStorage + in-memory fallback persistence.
- `src/core/featureFlags.ts` — Optional native capability feature flags.
- `src/voice/transcribeAdapter.ts` — Swappable `transcribeAudio()` + `expo-audio` 10s PTT capture + `expo-speech` confirmation lifecycle.
- `src/components/` — High-contrast 20–24sp, 56dp+ touch target UI (`Header.tsx`, `LiveWorkbenchTab.tsx`, `InventoryTab.tsx`, `BillSheet.tsx`, `TranscriptBox.tsx`, `theme.ts`).
- `tests/` — Deterministic unit tests (`node --test`).

### Commands
```bash
npm install          # Install dependencies
npx expo start       # Start Expo dev server (Android / iOS / Web)
npm run typecheck    # TypeScript check (tsc --noEmit)
npm test             # Run deterministic parser, billing, stock & URI tests
```
