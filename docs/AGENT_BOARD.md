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
| _Awaiting technical prompt_ | — | — | — | Ready | Repo initialized; ready for architecture & task split |

---

## Shared Contracts & Decisions

| Date | Decision / Contract | Owner | Reference |
| :--- | :--- | :--- | :--- |
| 2026-11-29 | Initialized multi-agent repo structure (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/`) | Jai (Antigravity) | `AGENTS.md` |
| 2026-11-29 | Added Ponytail (`DietrichGebert/ponytail`) skills & rules across Antigravity (`.agents/`), Cursor (`.cursor/rules/`), and Claude (`CLAUDE.md`) | Jai (Antigravity) | `.agents/skills/ponytail/SKILL.md` |
| 2026-11-29 | Installed Impeccable (`pbakaus/impeccable`) UI/design skill, subagents & hooks for Antigravity (`.agent/`), Claude Code (`.claude/`), and Cursor (`.cursor/`) | Jai (Antigravity) | `.agent/skills/impeccable/SKILL.md` |

---

## Completed Tasks & Handoff Notes

| Task | Owner & Agent | PR / Commit | Handoff Notes |
| :--- | :--- | :--- | :--- |
| Repository bootstrap & multi-agent setup | Jai (Antigravity) | Initial commit | Base context & collaboration rules in place; awaiting technical prompt to scaffold app & update `AGENTS.md` §4. |

