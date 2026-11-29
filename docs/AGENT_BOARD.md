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
| Hath-Free Desk Expo MVP | Jai (Antigravity) | `feat/jai-antigravity/hath-free-desk-mvp` | Full offline-capable Expo app, 4-stage parser, deterministic paise billing, UPI QR, `wa.me` + fallback preview, Draft SKUs, Shop Memory, 10/10 unit tests & Android Metro bundle verified. |

