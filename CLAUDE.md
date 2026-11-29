# CLAUDE.md

Read and follow [`AGENTS.md`](./AGENTS.md) as the single source of truth for **Hath-Free Desk** (Scaler × Wispr Flow Hackathon — Small Business track).

## Quick Checklist for Claude / Claude Code
1. **Sync & Coordinate first:** Run `git fetch origin && git status` and read [`docs/AGENT_BOARD.md`](./docs/AGENT_BOARD.md) before editing code so you don't collide with Antigravity, Cursor, or teammates.
2. **Use feature branches:** Never commit feature work directly to `main`. Use `<type>/<dev>-claude/<scope>` (e.g., `feat/rohit-claude/billing-engine`).
3. **Enforce core invariants from `AGENTS.md`:**
   - 100% deterministic billing/stock/udhaar math in code (never LLM math).
   - Push-to-Talk / Bluetooth button trigger only (never always-recording).
   - 3-second spoken confirmation + reversible Voice Undo for mutations.
   - ₹0 Meta API fees (`wa.me` deep links + `upi://pay` QR codes).
   - Draft SKUs ("Add photo later") publishable once a photo is attached.
4. **Update [`docs/AGENT_BOARD.md`](./docs/AGENT_BOARD.md)** when claiming a task, modifying shared contracts, or finishing a PR.
5. **Never commit secrets** (`.env`, API keys, tokens). Keep `.env.example` updated instead.
6. **Follow Ponytail (minimal, non-over-engineered code):** Read [`.agents/rules/ponytail.md`](./.agents/rules/ponytail.md) (or install the full Claude Code plugin via `/plugin marketplace add DietrichGebert/ponytail` then `/plugin install ponytail@ponytail`).

