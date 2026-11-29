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

---

## Architecture & Local Setup

> **Status:** Repository initialized and awaiting the technical specification prompt. Architecture, folder layout, environment variables, and run commands will be populated here once the technical spec is finalized.
