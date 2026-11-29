# PRODUCT.md — Hath-Free Desk

## Platform
adaptive (React Native + Expo TypeScript, Android-first micro-business counter mobile app, Expo-safe without ejecting)

## Product Overview
**Hath-Free Desk** is a hands-free voice workbench for Indian micro-businesses (tailors, artisans, home bakers, local chemists, neighborhood counters) built for the Scaler × Wispr Flow Hackathon ("India Runs on Voice"). It handles the messy 10 minutes before the sale: turning forwarded WhatsApp voice notes and hands-free Push-to-Talk Hinglish speech into deterministic bills, stock updates, draft SKUs, and zero-fee WhatsApp + UPI QR checkout.

## Target User & Ambient Context
- **User:** Shop owner (e.g., Anjali at *Anjali's Patchwork & Home Counter*) working with occupied hands at a noisy counter with nearby helpers/banter.
- **Usage Scene:** Bright daylight or overhead tube-lit counter, phone propped on a stand ~2 feet away, tapped with wet/fabric-busy hands.
- **Mode:** `Operate` — scanability, instant action, high legibility, and zero hesitation outrank ornament.

## Non-Negotiable UX & Engineering Constraints
- High-contrast daylight ledger aesthetic, 20–24sp primary text, 56dp+ touch targets, 64dp Push-to-Talk centerpiece.
- Opens straight onto the Live Workbench (no login, no onboarding, no backend, no Meta Business API).
- Zero dead buttons: every visible control performs a real action.
- 100% deterministic integer-paise arithmetic (never LLM math); idempotent stock deduction once per `billId`.
- Push-to-Talk only (10s cap, never always-recording) with explicit "Mic Off - Tap to Talk" privacy indicator.
- Demoable out-of-the-box with zero API keys via swappable `transcribeAudio()` adapter and seeded clips.
