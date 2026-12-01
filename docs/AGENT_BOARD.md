# Multi-Agent Coordination Board

Use this board to coordinate parallel work across **Antigravity**, **Claude Code**, **Cursor**, and human teammates so no two agents edit the same files or break shared contracts at the same time.

## How to Use
1. **Before coding:** Pull `main`, add a row to **Active Work Claims** with the exact paths/modules you will edit, and commit/push or note it in your PR.
2. **When changing shared contracts** (schemas, types, API routes, deterministic math interfaces): Record the change under **Shared Contracts & Decisions** so other agents can align immediately.
3. **When done:** Move your row to **Completed** with the PR link and any handoff notes.

---

## Active Work Claims

| Task / Slice | Owner & Agent | Branch | Owned Paths / Modules | Status | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| _Open for next slices_ | — | — | — | Ready | MVP scaffold complete on `feat/jai-antigravity/hath-free-desk-mvp` |

---

## Shared Contracts & Decisions

| Date | Decision / Contract | Owner | Reference |
| :--- | :--- | :--- | :--- |
| 2026-11-29 | Initialized multi-agent repo structure (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/`) | Jai (Antigravity) | `AGENTS.md` |
| 2026-11-29 | Added Ponytail (`DietrichGebert/ponytail`) skills & rules across Antigravity (`.agents/`), Cursor (`.cursor/rules/`), and Claude (`CLAUDE.md`) | Jai (Antigravity) | `.agents/skills/ponytail/SKILL.md` |
| 2026-11-29 | Installed Impeccable (`pbakaus/impeccable`) UI/design skill, subagents & hooks for Antigravity (`.agent/`), Claude Code (`.claude/`), and Cursor (`.cursor/`) | Jai (Antigravity) | `.agent/skills/impeccable/SKILL.md` |
| 2026-11-29 | Finalized React Native + Expo (SDK 58, TS), integer-paise domain contracts, 4-stage `parseUtterance()`, and swappable `transcribeAudio()` adapter | Jai (Antigravity) | `src/core/types.ts`, `AGENTS.md` §4 |

---

## Completed Tasks & Handoff Notes

| Task | Owner & Agent | PR / Commit | Handoff Notes |
| :--- | :--- | :--- | :--- |
| Repository bootstrap & multi-agent setup | Jai (Antigravity) | `2b0a4cc` | Base context & collaboration rules in place. |
| Hath-Free Desk Expo MVP | Jai (Antigravity) | `2c4ad81` | Full offline-capable Expo app, 4-stage parser, deterministic paise billing, UPI QR, `wa.me` + fallback preview, Draft SKUs, Shop Memory, Council UX rewrite. |
| Independent QA bugfix sweep (`B1–B7`, `M1–M12`, `U6–U11`, `P2`) | Jai (Antigravity) | `main` | Fixed Paid-now typing bug (`B1`), scoped Undo & cleared on confirm (`B2/B3`), real voice `undo` (`B4`), tab-switch flush (`B5`), already-billed queue guard (`B6`), empty array persistence (`B7`), parser accuracy (`M1–M12`), strict 10-digit phone (`U7`), Reset confirm (`U8`), PTT double-tap guard (`U9`), Mic pill trigger (`U10`), remove-line (`U11`), acronym preservation (`P2`). 11/11 tests + live browser E2E verified. |
| Fix double spoken confirmation (cutoff cancel replayed in en-IN) | Gaurav (Claude Code) | `feat/gaurav-claude/hfd-double-voice` | `speakConfirmation` now falls back to en-IN only when hi-IN fails to start; callbacks from a cancelled utterance are ignored. Regression test in `tests/speechFeedback.test.ts`. |
| Zero-context UX clarity redesign + 4-part Visual Spotlight Guide | Jai (Antigravity) | `main` | Council-driven UX revamp for cold-start clarity (Hath-Free Desk identity, bilingual Paid/Due (Baaki) KPIs, explicit card `Bill →` affordance, progressive `Type` toggle removing home dock clutter, zero dead-end PTT cycling, plain-English Bill Sheet & Catalog sections) + non-blocking 4-part `GuidedSpotlight` visual preview triggered from Header `Guide`. |
| Station Board UI redesign (theme tokens, Anek fonts, `src/copy/strings.ts`, `StationBoard.tsx`) | Gaurav (Claude Code) | `feat/gaurav-claude/hfd-ui-station-board` | UI and copy only; billing, parser, stock and storage logic unchanged. New on-screen labels go in `src/copy/strings.ts`. Yellow is reserved for the board, Tap to talk and Confirm. `InventoryTab` layout and target sizes not yet redesigned. |
| Recorded audio for the five offline sample clips | Gaurav (Claude Code) | `feat/gaurav-claude/hfd-voice-clips` | Queue notes and demo clips play `assets/audio/*.m4a` while the transcript streams paced to the recording; the clip stops before the spoken confirmation and on Talk/Undo/tab switch/Reset. Mapping is `src/voice/clipAudioFiles.ts` (replace a file with the same name to swap a recording). Missing or blocked audio falls back to text-only streaming. |
| Bolke badlo: bill sheet "Suna" card showed the earlier order's words | Gaurav (Claude Code) | `feat/gaurav-claude/hfd-bolke-badlo-text` | The sheet card now streams the utterance being heard, then reads the newest voice change; "Poora dekho" still shows the full history. Rules are `sheetHeard` / `latestHeard` in `src/components/view.ts`. |
| Standard-English labels, logo + slate theme, landing page (app moves to `/app/`) | Gaurav (Claude Code) | `feat/gaurav-claude/hfd-ui-redesign-directions` | On-screen words are plain English (Paid / Due / Part paid) in `src/copy/strings.ts`; `tests/strings.test.ts` fails on Hinglish money words. The WhatsApp bill and spoken confirmation say "Due". Site root is `web/landing/`; the Expo web app is served from `/app/`. `npm run deploy:pages` now rejects unknown flags (`--build-only` builds `dist/` without pushing); it force-pushes the live site, so run it only to deploy. App icon, favicon and splash wait for a vector or 1024px logo. |
| Typed / dictated orders (e.g. Wispr Flow) in the Type box | Gaurav (Claude Code) | `feat/gaurav-claude/hfd-wispr-typed` | Parser only: unit and currency spellings, English number words and plurals, English payment, price, cancel, remove and quantity wording. Cases are in `tests/typedOrders.test.ts`. Not handled: Devanagari, adding a line to an open bill, free-form English corrections. A whole utterance like "pouch 2 kar do" is now a quantity correction, not a new order. |
| Bill sheet hand fixes: Add item, typed quantity, "add X" to a draft bill | Gaurav (Claude Code) | `feat/gaurav-claude/hfd-manual-edit` | Rules are `addBillLine` / `parseQuantityInput` in `src/core/billing.ts`. Add item and typed quantity have their own Undo step. An order worded as an addition (`add_to_bill`) extends the open draft unless it names another customer or comes from a WhatsApp card. |
