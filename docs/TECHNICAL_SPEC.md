# Hath-Free Desk — Technical Specification

> **Source:** Original technical specification (`Prompt-HathDesk.txt`), archived on 2026-11-29 for team & multi-agent history.

---

Build me a mobile application for Hath-Free Desk, a hands-free voice workbench for Indian micro-businesses. Use high-contrast UI, 20-24sp text, and 56dp+ touch targets, readable from two feet away. Open straight onto the live workbench, and leave zero dead buttons.

Stack and native features:
Use React Native with Expo (TypeScript) and offline AsyncStorage (with in-memory fallback). Use Expo-safe APIs: expo-audio for the mic (expo-av on older SDKs), expo-speech (hi-IN/en-IN TTS), expo-haptics, expo-image-picker, react-native-qrcode-svg (offline UPI QR), expo-clipboard, and Share Sheet. Avoid ejecting. The core control is a 64dp Push-to-Talk button (10s cap, never always-recording). Optional, behind a feature flag and only if Expo supports it: a Bluetooth neckband play/pause trigger and Android Share intake for WhatsApp voice notes. Fall back to offline clips if mic permission is denied.

Pre-loaded store ("Anjali's Patchwork & Home Counter"):
Seed 6 items: Patchwork Tote (Rs 350, stock 8), Blue Zip Pouch (Rs 180, stock 6), Cotton Filling (Rs 240/kg, stock 5 kg), plus 3 craft items. Seed 3 Shop Memory rules: "Meena ji ka regular" -> Blue Zip Pouch, "chota bag" -> Patchwork Tote, "kacha cotton" -> Cotton Filling. Seed no phone numbers; an optional phone field sits on the bill.

Screens (header, 2 tabs, 1 slide-up sheet):
Header: store name, "Today: Rs X Paid | Rs Y Baaki" tally, "Mic Off - Tap to Talk" privacy pill, and Reset Demo (restores all seeded data).

Live Workbench (default tab):
Top: Forwarded WhatsApp Voice-Note Queue with 2 tappable cards. Card 1 (Meena ji, Rs 880 Baaki): "Bhaiya, do patchwork tote bag rakh dena aur Meena ji ka regular wala pouch bhi. Paisa shaam ko UPI kar dungi." Card 2 (Ritu ji, Rs 180 Paid): "Didi, ek blue zip pouch bhej do, paise abhi UPI kar diye." Tapping one streams it into the transcript and opens the bill.
Middle: Live Transcript box with streaming words, red strikethrough "[Filtered: Side-talk]" tags, and green inline "Memory" badges.
Bottom Dock: Push-to-Talk button, compact "Type Hinglish" input, and 3 test clips: Counter+Banter, Voice Undo, New Draft SKU.

Stock, Drafts & Memory tab:
Live stock list, deduplicated Draft SKUs (photo picker plus 1-tap Sample Photo Publish), and Shop Memory list with "+ Add Rule".

Slide-Up Bill Sheet:
Keep the filtered transcript visible above, with an inline Voice Undo/Mic bar. Show itemized rows, Out-of-Stock toggles, Paid/Baaki split, offline UPI QR for baaki_amount with Copy UPI, and "Confirm & Send on WhatsApp" (disabled if total is 0).

Voice engine, clips, and parser:
Isolate capture inside a swappable transcribeAudio() adapter. The app must start and fully demo with no keys. If an optional key is set, Push-to-Talk sends real audio; if not, it shows "Speech key not set - demo mode" and plays the next demo clip. Typed input always runs the same parser. Cancel stale TTS/timers on any tap, stop the mic before the 3s spoken confirmation, and abort when backgrounded. Dock clips:
Counter+Banter (Ritu ji, Rs 820): "Haan Ritu ji ka bill bana do, do patchwork bag teen sau pachas wale... arey Kiran, woh blue waala thaan peeche rakh de... aur aadha kilo kacha cotton bhi jod do." (Kiran side-talk is struck through; "blue" must not leak into items.)
Voice Undo: "Ruko, do nahi ek patchwork bag karo" (plus "Cancel karo").
New Draft SKU: "Naya item save karo, indigo sling bag char sau rupaye, paanch piece, photo baad mein daalungi."
Write a pure TypeScript parseUtterance() in 4 stages: (1) strip banter first (arey, sun, peeche rakh, ellipsis -> filtered_banter[]); (2) classify intent (order, edit, cancel, draft_sku); (3) normalize Hinglish numbers/units (ek..paanch, teen sau pachas=350, char sau=400, pao=0.25, aadha kilo=0.5, dedh kilo=1.5); (4) match Shop Memory before catalog aliases. Return JSON: customer_name, items, filtered_banter, memory_matches, payment_status, paid_amount, baaki_amount, total_amount, intent, ambiguity_flags.

Billing, WhatsApp, and boundaries:
Store money as integer paise, display 2 decimals, no AI arithmetic. On every edit or Out-of-Stock toggle, keep paid between 0 and total and set baaki = total - paid. Out-of-Stock drops a line from the total but keeps it visible, struck through. Confirm locks the bill and deducts stock once per billId (idempotent, never below 0). UPI ID is an editable setting (placeholder "yourshop@upi"). Build upi://pay?pa={upi_id}&pn=AnjaliCounter&am={baaki_amount}&cu=INR, URL-encoded, am to 2 decimals; hide the QR when baaki is 0. If a phone is entered, strip +91, leading 0, and spaces and open https://wa.me/91{phone}?text={encodeURIComponent(msg)}; otherwise open https://wa.me/?text={encodeURIComponent(msg)} so the owner picks the contact, with a polite Hinglish bill ("Namaste Ritu ji, aapka bill ready hai...") listing items, paid, baaki, and the UPI link. Confirm updates header totals and opens WhatsApp via Linking, falling back to an inline WhatsApp Preview plus Copy/Share. Do not build login, onboarding, a backend, or Meta Business API setup.
