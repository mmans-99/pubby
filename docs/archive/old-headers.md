# Lines replaced on 2026-12-16

The old status lines of `PROJECT.md` and `CODE.md`, kept word for word.

**Status:** Phase 1 (rules engine and session layer) done. Phase 2 (pass-and-play UI) in progress. Each change is play-tested by the user before it is committed (see `CLAUDE.md`). Items marked **OPEN** need a decision before they are built.

**Status:** Plan approved. Stack: plain TypeScript, no framework (section 3, changed 2026-11-07). Phase 1: rules engine built (section 9a), session layer built (section 9b). Phase 2: UI in progress (section 9c). Items marked **DECIDE** need the user's choice.

The old intro line of `DEVLOG.md` and the old first checklist line of `CLAUDE.md`:

Newest entries at the top. One entry per session, added before each commit.

- [ ] Read `CLAUDE.md`, `PROJECT.md`, `TODO.md`, and the latest `DEVLOG.md` entry.

# `CLAUDE.md` lines replaced on 2026-12-17 (model switching)

The user keeps **Haiku as the default** to save usage, and switches to **Opus** by hand in the model picker. Claude can't switch models itself, so it must tell the user when to switch.

### Haiku helpers in Claude Code (user 2026-12-08)

In Claude Code the user can stay on Opus. **No model switch is needed.** Once a plan is approved, Opus starts a **Haiku helper** (a subagent with model `haiku`) to do the coding.

- The "Switch to Opus" / "Switch back to Haiku" lines below are only for chats where the user is on Haiku as the main model (for example outside Claude Code).

**If you are Opus**, when the plan is approved and written into the MD files (or the fix for a stuck problem is worked out and written up), end your reply with:

> ✅ **Switch back to Haiku** — next: …

Name the exact next task (for example "build slice 4 from `CODE.md` 9m") so Haiku can start straight away. If a fresh chat is better (the current one is long), say so.
