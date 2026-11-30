# Hath-Free Desk

> **Scaler × Wispr Flow Hackathon — "India Runs on Voice" (Small Business Track)**

**Hath-Free Desk** is a hands-free voice workbench for India's hands-on micro-businesses — tailors, artisans, home bakers, local chemists, and neighborhood counters — who already run their business on 30–100 daily Hinglish and regional WhatsApp voice notes while their hands are physically occupied.

While tools like Khatabook and Vyapar record what happened *after* the sale, **Hath-Free Desk runs the messy 10 minutes *before* the sale**.

---

## Core Capabilities

1. **Voice Note Queue → Actionable Orders**
   Turns forwarded customer WhatsApp voice notes into a structured, actionable order and billing queue.
2. **Hands-Free Mid-Task Voice Control (Never Always-Recording)**
   Triggered strictly via a ₹300 Bluetooth neckband button or on-screen Push-to-Talk — never passive/always-on recording — while filtering out off-topic workshop banter in real time.
3. **Shop Shorthand Memory**
   Learns and applies local customer and item nicknames (e.g., shop-specific Hinglish shorthand) consistently across orders.
4. **100% Deterministic Billing, Stock & Udhaar Math**
   All monetary calculations, stock adjustments, and udhaar balances are computed strictly via deterministic application logic — **never** by an LLM.
5. **3-Second Spoken Confirmation + Instant Voice Undo**
   Reads back a brief spoken confirmation after state changes and supports instant voice-triggered undo to prevent accidental entries.
6. **₹0 Meta API Fee WhatsApp Bills + UPI QR**
   Generates polite Hinglish WhatsApp bills via `wa.me` deep links and scannable UPI payment QR codes (`upi://pay`), sent directly from the owner's own number.
7. **Voice-Dictated Draft SKUs**
   Lets shop owners dictate new catalog items hands-free as Draft SKUs (*"Add photo later"*) and publish them once a photo is attached.

---

## Multi-Agent & Team Collaboration

This repository is set up for parallel development across multiple human contributors and AI coding agents (**Antigravity**, **Claude Code**, **Cursor**, etc.):

- **Single Source of Truth:** Read [`AGENTS.md`](./AGENTS.md) before making any changes.
- **Agent-Specific Entry Points:**
  - Antigravity / Codex / Universal: [`AGENTS.md`](./AGENTS.md)
  - Claude / Claude Code: [`CLAUDE.md`](./CLAUDE.md)
  - Cursor: [`.cursor/rules/project-context.mdc`](./.cursor/rules/project-context.mdc)
- **Live Task Coordination:** Check and claim work slices in [`docs/AGENT_BOARD.md`](./docs/AGENT_BOARD.md) to avoid merge conflicts.
- **Technical Specification History:** [`docs/TECHNICAL_SPEC.md`](./docs/TECHNICAL_SPEC.md)

---

## Live Web Preview

- **Landing page (GitHub Pages):** https://jai00271.github.io/hath-free-desk/ (source: `web/landing/`)
- **Shareable demo app:** https://jai00271.github.io/hath-free-desk/app/
- Re-deploy after changes with `npm run deploy:pages`.

## Architecture & Local Setup

Built with **React Native + Expo (SDK 58, TypeScript)** — Expo-safe without ejecting, offline-first via `AsyncStorage` (with in-memory fallback), and 100% demoable with **zero API keys**.

### Quick Start
```bash
npm install
npm test          # Deterministic Hinglish parser, integer-paise billing, stock, UPI & WhatsApp tests
npm run typecheck # TypeScript strict check
npx expo start    # Scan QR in Expo Go (Android / iOS) or press 'w' for web preview
```

### Optional Environment Variables
Copy `.env.example` to `.env` only if you want live speech-to-text audio upload (`EXPO_PUBLIC_SPEECH_API_URL` + `EXPO_PUBLIC_SPEECH_API_KEY`). Without keys, Push-to-Talk runs in offline demo mode (`"Speech key not set - demo mode"`) and cycles seeded workshop clips.

### Module Layout
- `App.tsx` — Root workbench shell (Header, 2 Tabs, Slide-Up Bill Sheet, `AppState` & TTS/mic lifecycle guards)
- `src/core/parser.ts` — Pure 4-stage `parseUtterance()` (banter strip → intent → Hinglish numbers/units → Shop Memory before catalog aliases)
- `src/core/billing.ts` — Integer-paise math, Out-of-Stock exclusion, idempotent stock deduction, `upi://pay` URI & `wa.me` builder
- `src/core/seed.ts` — Seeded *Anjali's Patchwork & Home Counter* store, queue notes & dock clips
- `src/voice/transcribeAdapter.ts` — Swappable `transcribeAudio()` adapter
- `src/components/` — High-contrast 20–24sp, 56dp+ touch-target UI (`Header`, `LiveWorkbenchTab`, `InventoryTab`, `BillSheet`, `TranscriptBox`)
- `tests/core.test.ts` — Deterministic unit test suite (`node --test`)
