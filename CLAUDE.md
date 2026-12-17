# CLAUDE.md — Working rules for Claude on Pubby

These rules apply to every session on this repo. Read this file first.

## Core rules

1. **Plan first, code second.** Nothing is coded until the user has approved the plan (or a specific change) in writing.
2. **No code without approval.** Documentation, planning, and the MD files may be edited freely. Any source code, config, or build file needs explicit approval first.
3. **Commit and push only after approval.** Never commit or push on your own initiative.
4. **Update all MD files before every commit and push.** That means `CLAUDE.md`, `PROJECT.md`, `CODE.md`, `TODO.md`, and `DEVLOG.md`, even if only some of them changed. Each one must be checked and updated where relevant.
5. **Playable test build before every commit and push.** Before asking for approval to commit, give the user something playable that covers the new work, so they can test it themselves on their phone. Approval to commit comes only after the user has tested it.
   - The test build is a link the user can open on a phone (a published test page now; the real app on GitHub Pages once the UI exists).
   - It must let the user try every new rule or feature in the change, not just show that it loads.
   - Say exactly what to test: a short checklist of things to try and what should happen.
   - If something can't be made playable yet, say so clearly and explain why before asking to commit.
   - Doc-only changes (MD files only) don't need a test build.
6. **Don't invent game rules.** If a rule is unclear or missing, add it to the Open Questions list in `PROJECT.md` and ask the user. Do not guess and build.
7. **The game is called Pubby.** Use that name in code, UI, and docs unless the user changes it.
8. **New version number with every code change pushed (user 2026-11-12: the number itself doesn't matter).** The version is in `package.json` and shows in the app as `MAJOR.MINOR` (home screen and quick rules). Pick the next number yourself (usually the second number up: 2.5 → 2.6); no need to ask. Always tell the user the new version number when asking to push and after pushing, so they know there's a new version to test. Doc-only changes don't change the version.

## Which model does what (user 2026-11-15)

**The user stays on Opus (user 2026-12-17).** Opus never asks the user to switch models. It hands every coding or routine job to a **Haiku helper** (below) and stays in the chat itself.

**The split (user 2026-12-08): the user plans and brainstorms with Opus; Haiku does all the coding.**

- **Haiku:** all coding (from an approved plan), test builds, MD updates, commits and pushes, small fixes, routine questions.
- **Opus:** planning and brainstorming with the user; new features, phases or rule changes; design or architecture decisions; any problem that keeps coming back (Opus works out the cause and the fix, then writes it up for Haiku).
- **Opus does not write source code.** It writes the approved plan into `PROJECT.md` / `CODE.md` clearly enough for Haiku to build it without making design choices, then hands the build to a Haiku helper (below).

### Haiku helpers (user 2026-12-08; every chat since 2026-12-17)

This is a standing request from the user: in any chat that can start helpers (the Claude app included), Opus starts a **Haiku helper** (a subagent with model `haiku`) once a plan or a small fix is approved. No model switch, no new chat and no need to ask which model to use.

- **Small fixes** (for example one line of app text) go to a helper too. The user's approval of the change is enough; no section in `CODE.md` is needed, but the helper's instructions must say exactly what to change.
- **Opus does itself:** planning, MD edits that come out of the chat, reviewing helpers, test links, and commits and pushes after the user's approval.

- **The helper is told to:** read `CLAUDE.md` and the plan section, build exactly what the plan says, run the checks from "Checks" below, update the MD files for its build (plan status lines, `TODO.md`, a `DEVLOG.md` entry marked "Haiku, build of plan …"), and report back. It must **not** commit, push or publish, and must stop and report rather than guess if the code doesn't match the plan or the plan leaves a real choice open.
- **Opus then:** reviews the helper's changes against the plan, sends fixes back to the helper (or starts a new one) instead of coding them itself, publishes the test build and checklist (rule 5), and asks the user before committing and pushing (rules 3 and 4).
- One helper per plan (or per slice for big plans). Never two helpers editing the same files at once.
- **No wasted time (user 2026-12-12):**
  - Helpers never run the full check set (`testbed/run_checks.py`). They run `npm run check`, `npm test` and only the checks for the files they changed, then report. Opus runs the full set once, after reviewing.
  - A check that fails twice is reported, not retried: the helper stops and says what failed.
  - Opus checks a running helper every 10 minutes (its files and logs). If nothing has moved in 10 minutes, Opus steps in at once instead of waiting for the report. When the user asks how long, answer from what has visibly finished, not a guess.
- If a helper fails on the same problem twice, Opus works out the cause and writes the fix into `CODE.md` before starting another helper.
- The "Switch to Opus" line below is only for chats where the user has picked Haiku as the main model.

**If you are Haiku**, start your reply with this line (and stop before coding) when any of these happen:

> 🔁 **Switch to Opus** — reason: …

1. The same bug or failing test is still there after **2 fix attempts**, or the user reports the same problem a second time.
2. The user asks for a new feature, phase or rule change that has no approved plan in `PROJECT.md` / `CODE.md` yet.
3. The change touches several systems at once (for example rules engine + network sync + UI) or needs a design choice.
4. You are unsure which approach is right, or the plan is unclear or contradicts itself.

**Exception (user 2026-11-18):** if `CODE.md` has an approved plan written for Haiku (for example one Opus has reviewed and the user has answered), build it even if it touches several systems (point 3 doesn't apply). Only stop if the code doesn't match the plan or the plan leaves a real choice open.

Say in one short line what Opus should look at, then wait. Keep it to one line, no long explanation.

**If you are Opus**, don't end with a "switch back" line. Once the work is approved, start the Haiku helper. Only if this chat can't start helpers, say so and name the exact next task for a Haiku chat.

## What each file is for

| File | Purpose | Update when |
|---|---|---|
| `CLAUDE.md` | These working rules | Rules change (only with user approval) |
| `PROJECT.md` | The game spec: rules, mechanics, scoring, open questions | Any rule or design decision changes |
| `CODE.md` | Technical plan: architecture, stack, conventions, testing | Any technical decision changes |
| `TODO.md` | Task list by phase, with status | Any task starts, finishes, or is added |
| `DEVLOG.md` | Dated log of what happened in each session | Every session, before each commit |
| `docs/archive/` | Finished plans, specs, to-dos and old log entries, word for word | When something is finished (below) |

### Archive (user 2026-12-16: keep the MD files short, delete nothing)

- **Reading:** don't read the archive by default. `CODE.md` and `PROJECT.md` each have an index; open only the one file you need. "`CODE.md` 9bw.Y" in a comment or note means part Y of `docs/archive/code/9bw.md`; "`PROJECT.md` 12y" means `docs/archive/project/12y.md`.
- **Moving (after the push that finishes a plan):** move its section word for word to `docs/archive/code/<number>.md` (specs: `docs/archive/project/`), and add one line to the index. If a spec changed a game rule, the rule must also be in `PROJECT.md` sections 1 to 13 or marked **Rule** in the index.
- **TODO:** open items only. Finished lines go to `docs/archive/todo/done.md`.
- **DEVLOG:** keep the latest day with entries. Older entries go to the top of `docs/archive/devlog/<year-month>.md`.
- **Size limits (user 2026-12-16):** run `wc -c *.md` before every push. Limits: `CLAUDE.md` 12 KB, `TODO.md` 10 KB, `DEVLOG.md` 30 KB, `CODE.md` 120 KB, `PROJECT.md` 120 KB (1 KB = 1,000 bytes). Over a limit: archive the finished parts before that push. If everything left is still live, tell the user instead of cutting anything.
- Never delete text to save space: move it. Never reuse a section number.

## Pop-ups (3.3.2, CODE.md 9ay.A)

Every new pop-up goes through `layer()` in `src/ui/layers.ts`, is drawn from `popupStack` (or `gameScreen` for page-level overlays), and is added to `testbed/flash_check.py`.

## Checks (user 2026-12-02, `CODE.md` 9bh.F)

- After each small step: only the test files for what changed (and `npm run check` if types changed).
- Before the test build: `npm run check`, `npm test` (fast set), `testbed/run_checks.py --since origin/main`, and one 600-game arena run only if the way computers choose cards changed (a report, not a gate).
- Before asking to push: `npm run test:all` once, only if the change touches the rules, the computer players or the online game (`src/rules/`, `src/session/`, `src/ai/`, `src/net/`). Otherwise the fast set from before the test build is enough (user 2026-12-12). On Windows run it as `PUBBY_SLOW=1 npx tsx --test "tests/**/*.test.ts"` (the npm script's env syntax fails in cmd).
- Never 2000-game arena runs or `--bars` unless the user asks. Never two heavy jobs at once.

## Session checklist

- [ ] Read `CLAUDE.md`, `TODO.md`, and the latest `DEVLOG.md` entry. Then only the parts of `PROJECT.md` and `CODE.md` (or the archive file) that the task touches.
- [ ] Confirm which tasks are approved before starting them.
- [ ] Before any commit or push: give the user a playable test build with a test checklist, and wait for them to test it.
- [ ] Before any commit or push: update all five MD files, check their sizes (`wc -c *.md`, limits under Archive), then ask for approval if not already given.
- [ ] Add a `DEVLOG.md` entry for the session.
- [ ] After a push that finishes a plan: move it to `docs/archive/` (see Archive).
