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

## Run with Docker

**Prerequisites:** Docker with Compose v2 (Docker Desktop, or Docker Engine with the Compose plugin), an internet connection for the first build, and free port `8080`. **No API keys or `.env` file are needed.**

```bash
git clone https://github.com/jai00271/hath-free-desk.git
cd hath-free-desk
docker compose up --build     # plain `docker compose up` also builds on the first run
```

Then open **http://localhost:8080** (landing page) or **http://localhost:8080/app/** (the app). The build runs `npm ci` and the Expo web export in a Node container, then serves the files with nginx. The app keeps its records in your browser.

- **Stop:** press `Ctrl+C`, then `docker compose down`.
- **Rebuild** after changing code or any environment variable: `docker compose up --build`.

## Environment Variables and API Keys

**The app needs no keys to run.** Every variable below is optional. Without speech keys, Push-to-Talk runs in offline demo mode (`"Speech key not set - demo mode"`) and cycles seeded workshop clips.

| Variable | Required | Default | Effect |
| :--- | :--- | :--- | :--- |
| `EXPO_PUBLIC_SPEECH_API_URL` | Optional | empty | Speech-to-text endpoint for Push-to-Talk audio. The app sends a `POST` with multipart fields `file` and `language=hi`, and reads `text` or `transcript` from the JSON reply. Used only when the API key is also set. |
| `EXPO_PUBLIC_SPEECH_API_KEY` | Optional | empty | API key for that endpoint, sent as `Authorization: Bearer <key>`. Used only when the URL is also set. |
| `EXPO_PUBLIC_ENABLE_BLUETOOTH_TRIGGER` | Optional | `false` | `true` shows the "BT Trigger ON" flag strip. It does not add a native Bluetooth integration. |
| `EXPO_PUBLIC_ENABLE_ANDROID_SHARE_INTAKE` | Optional | `false` | `true` shows the "Android Share ON" flag strip. It does not add a native share integration. |
| `EXPO_BASE_URL` | Optional | empty (served from `/`) | Path prefix for the web export. The `Dockerfile` sets it to `/app` and the Pages deploy script sets its own, so you do not need to set it for either. |

- **Where to set them:** copy `.env.example` to `.env`. Expo and Docker Compose both read it (Compose also reads your shell environment) and pass on the four `EXPO_PUBLIC_*` values.
- **Build time only:** `EXPO_PUBLIC_*` values are baked into the JavaScript bundle, so rebuild after changing them. Anyone who can load a web build can read them, so never publish a build that contains a real key.
- **Web limitation:** the audio upload is written for the native app. The web build (including Docker) does not attach the recording to the request, so keep the speech variables empty there and use demo mode.

## Architecture & Local Setup

Built with **React Native + Expo (SDK 58, TypeScript)** — Expo-safe without ejecting, offline-first via `AsyncStorage` (with in-memory fallback), and 100% demoable with **zero API keys**.

### Quick Start
```bash
npm install
npm test          # Deterministic Hinglish parser, integer-paise billing, stock, UPI & WhatsApp tests
npm run typecheck # TypeScript strict check
npx expo start    # Scan QR in Expo Go (Android / iOS) or press 'w' for web preview
```

### Module Layout
- `App.tsx` — Root workbench shell (Header, 2 Tabs, Slide-Up Bill Sheet, `AppState` & TTS/mic lifecycle guards)
- `src/core/parser.ts` — Pure 4-stage `parseUtterance()` (banter strip → intent → Hinglish numbers/units → Shop Memory before catalog aliases)
- `src/core/billing.ts` — Integer-paise math, Out-of-Stock exclusion, idempotent stock deduction, `upi://pay` URI & `wa.me` builder
- `src/core/seed.ts` — Seeded *Anjali's Patchwork & Home Counter* store, queue notes & dock clips
- `src/voice/transcribeAdapter.ts` — Swappable `transcribeAudio()` adapter
- `src/components/` — High-contrast 20–24sp, 56dp+ touch-target UI (`Header`, `LiveWorkbenchTab`, `InventoryTab`, `BillSheet`, `TranscriptBox`)
- `tests/core.test.ts` — Deterministic unit test suite (`node --test`)
