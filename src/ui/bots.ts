/**
 * The computer players in the app (CODE.md 9m.5, slice B). This phone runs the
 * game and the computer players take their turns here, one at a time.
 *
 * - Each computer player only ever gets `seenBy()` (the one door in, 9m.1) and
 *   remembers only the public log (`remember`).
 * - One move at a time: the first player in seat order (after the last one
 *   that moved) with a decision is scheduled after a thinking time. Its seat
 *   shows "thinking…" meanwhile (thinking.ts).
 * - When the timer ends, the move is sent through `runActions`, the same path as
 *   a person's move. If the game moved on in the meantime, the move is dropped.
 * - Nothing moves while a pop-up, the end-of-trick animation, the shuffle or an
 *   auto deal is on screen, or while the game is paused or the screen isn't the game.
 * - Reactions (😂 and the catch-phrases) come from `reactionFor`, with limits.
 *
 * `botsTick()` runs after every draw (game.ts afterRender), so the driver
 * never needs its own loop: each move's redraw asks for the next one.
 *
 * 2.27 (CODE.md 9v): Fast forward shortens thinking times. Skip to end of round
 * plays the rest of the round in chunks from `skipChunk()`, with no thinking time,
 * no reactions and no pop-ups except the round-over one.
 */

import { decide, type Decision } from '../ai/decide.ts';
import { attitudeFor, reactionFor, rivalReactionFor } from '../ai/react.ts';
import { grudgesFrom, moodOf, rivalOf, type GrudgeMap } from '../ai/grudge.ts';
import { rebuild, remember, type Memory } from '../ai/memory.ts';
import { afterWaitMs, onlyQuiet, styleThinkMs, thinkMs, type Level, type Persona } from '../ai/persona.ts';
import { isPeoplePlay } from '../ai/people.ts';
import { playStyle, type PlayStyleId } from '../ai/playstyles.ts';
import { seenBy, type AiSeen } from '../ai/seen.ts';
import { anyoneBusy, onBusyStuck } from '../net/busy.ts';
import {
  botsOnlyNow, fastForwardMs, fastForwardOn, personsOut, resetFastForward, setFastForward,
  setInstantSkipping, setSkipNote, setSkipping, skipping,
} from '../ai/fastforward.ts';
import { defaultRng } from '../rules/rng.ts';
import type { PlayerId, Session, SessionAction, SessionEvent } from '../session/types.ts';
import { actorOf, CATCH_PHRASES, introOn, runActions, runsSession, shuffling, showReaction, trickAnimating } from './game.ts';
import { fxHolding } from './fx/moments.ts';
import { setThinking } from './thinking.ts';
import { trustFrom } from '../ai/trust.ts';
import { hostSendReaction, hostSendSkipping } from './netplay.ts';
import type { BotsInfo, SavedGame } from './storage.ts';
import { getState, update } from './store.ts';

const rng = defaultRng();
/** A computer player reacts at most once in this many milliseconds. */
const REACT_GAP_MS = 2500;
/** At most this many computer players react to one event. */
const REACT_PER_EVENT = 3;
/** 9v.4: computer moves per chunk of a skip, and the pause between chunks. */
const SKIP_CHUNK = 20;
const SKIP_CHUNK_GAP_MS = 30;
/** 9v.4: a skip stops after this many moves (a safety cap against a loop). */
const SKIP_CAP = 2000;
/** 9v.4: how long a skip waits while a trick or the shuffle animates. */
const SKIP_WAIT_MS = 60;

interface Pending {
  bot: PlayerId;
  /** The log length when the move was decided: if it changed (other than by quiet events, 9ba.B), the move is stale. */
  logLen: number;
  actions: SessionAction[];
  /** 9ba.A: the timer that runs the thinking time, then the wait checks. */
  timer: ReturnType<typeof window.setTimeout> | null;
  /** 9ba.A: when the thinking time is over (ms since the epoch). */
  dueAt: number;
  /** 9ba.A.2: the table was waiting (pop-up, animation, shuffle, busy phone) the last time it was checked. */
  waiting: boolean;
}

/** Driver state for one saved game (keyed by the game's `bots` object). */
interface Driver {
  readonly key: BotsInfo;
  readonly memory: Map<PlayerId, Memory>;
  /** Log events below this index have been learnt by every computer player. */
  seenUpTo: number;
  /** 9ba.A.5: log events below this index have been reacted to (reactions wait for the table to be free). */
  reactUpTo: number;
  /** A player whose move was refused waits until the log changes again. */
  readonly skipAt: Map<PlayerId, number>;
  last: PlayerId | null;
  readonly lastReact: Map<PlayerId, number>;
  /** 3.4.0 (9at.3 step 2): each computer player's trust in the people, cached by the log length it was made at. */
  readonly trust: Map<PlayerId, { len: number; map: Record<PlayerId, number> }>;
  /** 3.5.0 (9at.4 step 1): each computer player's grudges, cached by the log length it was made at. */
  readonly grudges: Map<PlayerId, { len: number; map: GrudgeMap }>;
  /** 9bf.B.3 (3.9.0): computer lines shown in the current trick (at most 2 across all computer players). */
  trickLines: number;
}

let driver: Driver | null = null;
let pending: Pending | null = null;
/** 9v.4: identifies the current skip, so an old chunk timer does nothing after a restart. */
let skipToken = 0;

function isBot(s: Session, id: PlayerId): boolean {
  return s.players.find((p) => p.id === id)?.computer === true;
}

/**
 * 9ba.A.1: the hard stops. No move is made at all (not on the game screen, paused, ended, won, or an
 * auto deal still dealing). The driver then stops and forgets its move.
 */
function hardStop(g: SavedGame): boolean {
  const st = getState();
  const s = g.session;
  if (st.screen !== 'game' || s.paused || s.ended || s.phase === 'gameOver') return true;
  if (s.phase === 'dealing' && s.deal?.mode === 'auto' && s.deal.nextSeat !== null) return true;
  return false;
}

/**
 * 9ba.A.1: the waits. The move is decided and its thinking time runs, but it is played only when
 * nothing is waiting: a pop-up on this phone, the trick animation, the shuffle, or a busy phone.
 */
function waitingToMove(): boolean {
  return getState().popups.length > 0 || trickAnimating() || fxHolding() || shuffling() || introOn() || anyoneBusy();
}

/** 9ba.A.3: the settle gap after a wait ends, so a move never lands on the frame the pop-up closes. */
function settleMs(): number {
  return 300 + rng() * 300;
}

/** Something on screen (or a request) is waiting for a person (CODE.md 9v.2). 9ai.3: a busy phone counts too. */
function waitingForPerson(s: Session): boolean {
  return getState().popups.length > 0
    || anyoneBusy()
    || s.vote !== null
    || s.tap !== null
    || s.pauseRequests.length > 0
    || s.takeRequests.some((r) => !r.agreed && !isBot(s, r.target));
}

/**
 * 3.3.0 (9at.2 step 5): the computer players' memories for this game, for the hidden readout only
 * (?learnlog=1). Null when the driver is not running this game. Read-only: the readout never writes.
 */
export function thinkingMemories(g: SavedGame): ReadonlyMap<PlayerId, Memory> | null {
  if (!driver || !g.bots || driver.key !== g.bots) return null;
  return driver.memory;
}

/**
 * CODE.md 9v.2: the game is waiting only on computer players and the person is
 * out of the round. The menu's Fast forward and Skip items are offered only then.
 */
export function botsOnlyFor(g: SavedGame): boolean {
  const s = g.session;
  if (s.phase !== 'playing' || !s.play) return false;
  return botsOnlyNow({
    actor: actorOf(s),
    isComputer: (id) => isBot(s, id),
    waitingForPerson: waitingForPerson(s),
    personOut: personsOut(s),
    paused: s.paused,
    ended: s.ended !== null,
  });
}

/** Fast forward and skip end when a person must act (the rule's "a person must act"). */
function mustAct(g: SavedGame): boolean {
  const s = g.session;
  const actor = actorOf(s);
  return s.phase !== 'playing' || s.paused || s.ended !== null || !personsOut(s)
    || (actor !== null && !isBot(s, actor));
}

function stop(): void {
  if (pending) {
    if (pending.timer !== null) window.clearTimeout(pending.timer);
    pending = null;
  }
  setThinking(null);
}

/**
 * The driver for this game. A new game (or a game loaded again after a page
 * reload) starts with every computer player's memory rebuilt from the public
 * log of the current round (`rebuild`).
 */
function driverFor(g: SavedGame): Driver {
  const info = g.bots!;
  if (driver && driver.key === info) return driver;
  stop();
  const s = g.session;
  const memory = new Map<PlayerId, Memory>();
  for (const id of s.order) {
    const seat = info.seats[id];
    // 3.3.0 (9av.A): the rebuilt memory gets the same view a live bot has, so its play history matches.
    if (seat && isBot(s, id)) memory.set(id, rebuild(id, seat.level, s, rng, seenBy(s, id, s.log.length)));
  }
  driver = {
    key: info,
    memory,
    seenUpTo: s.log.length,
    reactUpTo: s.log.length,
    skipAt: new Map(),
    last: null,
    lastReact: new Map(),
    trust: new Map(),
    grudges: new Map(),
    trickLines: 0,
  };
  return driver;
}

/**
 * 3.4.0 (9at.3 step 2): the trust computer player `id` has in each player's plays, replayed from the
 * whole game log (trust.ts). Cached until the log grows, so it is worked out once per new event.
 */
function trustOf(d: Driver, s: Session, id: PlayerId, seen: AiSeen): Record<PlayerId, number> {
  const hit = d.trust.get(id);
  if (hit && hit.len === s.log.length) return hit.map;
  const map = trustFrom(s.log.map((entry) => entry.event), id, s.order, seen);
  d.trust.set(id, { len: s.log.length, map });
  return map;
}

/**
 * 3.5.0 (9at.4 step 1): the grudges computer player `id` holds against each player, replayed from the whole
 * game log (grudge.ts), cached until the log grows like trustOf.
 */
function grudgesOf(d: Driver, s: Session, id: PlayerId): GrudgeMap {
  const hit = d.grudges.get(id);
  if (hit && hit.len === s.log.length) return hit.map;
  const map = grudgesFrom(s.log.map((entry) => entry.event), id, s.order);
  d.grudges.set(id, { len: s.log.length, map });
  return map;
}

/** Shows reactions from the computer players for the events just learnt (CODE.md 9m.3 react.ts). */
function reactTo(d: Driver, s: Session, events: readonly SessionEvent[], bots: readonly PlayerId[], seats: BotsInfo['seats']): void {
  const humans = s.players.filter((p) => !p.computer).map((p) => p.id);
  const now = Date.now();
  // 9v.3: with Fast forward on, the reaction delay is shorter (the gap between reactions is not changed).
  const fast = fastForwardOn();
  for (const e of events) {
    let shown = 0;
    for (const id of bots) {
      if (shown >= REACT_PER_EVENT) break;
      // 9bf.B.3 (3.9.0): at most 2 computer lines per trick across all computer players.
      if (d.trickLines >= 2) break;
      if (now - (d.lastReact.get(id) ?? 0) < REACT_GAP_MS) continue;
      // 3.5.0 (9at.4 step 1): a rival line replaces the normal one, with chance 0.4 + 0.1 × grudge.
      const rival = seats[id]!.level === 'easy' ? null : rivalOf(grudgesOf(d, s, id), s.order);
      const rivalLine = rivalReactionFor(e, id, humans, rng, CATCH_PHRASES, rival, rival ? (grudgesOf(d, s, id)[rival] ?? 0) : 0);
      // 9bf.B (3.9.0): attitude lines (taunts, mood, grudge, the rival's deal) before the normal line.
      const attitude = rivalLine === null ? attitudeFor(e, id, humans, seats[id]!, rng, CATCH_PHRASES, { mood: moodOf(s, id), rival }) : null;
      const r = rivalLine ?? attitude?.index ?? reactionFor(e, id, humans, seats[id]!, rng, CATCH_PHRASES);
      if (r === null) continue;
      const about = rivalLine !== null ? rival ?? undefined : attitude?.about;
      d.lastReact.set(id, now);
      d.trickLines += 1;
      shown += 1;
      const delay = fast ? Math.random() * 300 : 300 + Math.random() * 900;
      window.setTimeout(() => {
        showReaction(id, r, about);
        // CODE.md 9u C4: in a network game the host's phone sends it to the other phones.
        if (getState().game?.net?.role === 'host') hostSendReaction(id, r, about);
      }, delay);
    }
    // 9bf.B.3: a new trick (or round) starts a new count of computer lines.
    if (e.type === 'trickResolved' || e.type === 'roundStarted') d.trickLines = 0;
  }
}

/**
 * Learns what has happened since the last look (every computer player), and
 * finds the first computer player with a move. Schedules nothing. Reactions
 * are shown only when `react` is true (9v.4: none while skipping).
 */
function learnAndPick(g: SavedGame, d: Driver, react: boolean): { id: PlayerId; decision: Decision; level: Level; people: boolean; play?: PlayStyleId } | null {
  const s = g.session;
  const bots = s.order.filter((id) => isBot(s, id) && g.bots!.seats[id]);

  // Everyone learns what has happened since the last look (public events only).
  const seens = new Map<PlayerId, AiSeen>();
  for (const id of bots) {
    const seen = seenBy(s, id, d.seenUpTo);
    remember(d.memory.get(id)!, seen.events, rng, seen);
    seens.set(id, seen);
  }
  d.seenUpTo = s.log.length;
  // 9ba.A.5: reactions wait for the table to be free (no bubble over a pop-up). The cursor stays put
  // while they wait; skipping (react false) moves it on without showing anything.
  const hold = react && waitingToMove();
  if (react && !hold && bots.length && g.bots!.reactions) {
    reactTo(d, s, seenBy(s, bots[0]!, d.reactUpTo).events, bots, g.bots!.seats);
  }
  if (!hold) d.reactUpTo = s.log.length;

  // The first computer player in seat order (after the last one that moved) with a move.
  const start = d.last ? (bots.indexOf(d.last) + 1) % Math.max(1, bots.length) : 0;
  for (let k = 0; k < bots.length; k++) {
    const id = bots[(start + k) % bots.length]!;
    if (d.skipAt.get(id) === s.log.length) continue;
    // 9az: the style of this game rides along with the seat (undefined or classic is the 3.6.1 play).
    // 9bm.C.4 (4.1.0): a 'styles' game plays as Like people; the seat's play style (if any) rides along.
    // 9bp.B (4.2.0): a seat's own style (Hard = classic, styled = people); old saves have none, so the game's style is used.
    const seatStyle = g.bots!.seats[id]!.style ?? (g.bots!.style === 'styles' ? 'people' : g.bots!.style);
    const seat: Persona = { ...g.bots!.seats[id]!, style: seatStyle };
    let decision: Decision | null;
    try {
      decision = decide(seens.get(id)!, d.memory.get(id)!, seat, rng, trustOf(d, s, id, seens.get(id)!), grudgesOf(d, s, id));
    } catch (err) {
      console.error('Computer player could not decide', id, err);
      d.skipAt.set(id, s.log.length);
      continue;
    }
    if (decision) return { id, decision, level: seat.level, people: isPeoplePlay(seat.style, seat.level), play: seat.play };
  }
  return null;
}

/**
 * Called after every draw. Learns the new public events, then schedules the
 * next computer move (if one is ready). Safe to call at any time.
 */
export function botsTick(): void {
  const g = getState().game;
  if (!g?.bots) {
    // No computer players in this game: the options can't be on (9v.1).
    resetFastForward();
    stop();
    return;
  }
  if (!runsSession(g) || hardStop(g)) {
    stop();
    return;
  }
  if (mustAct(g)) resetFastForward();
  const s = g.session;
  if (pending) {
    // 9ba.B.2: quiet events keep the move's timer; anything else makes the move stale.
    if (pending.logLen !== s.log.length) {
      if (movedOn(pending, s)) stop();
      else pending.logLen = s.log.length;
    }
    if (pending) {
      // 9ba.A.2: a wait that started since the last look is watched, so its end can be capped (A.4).
      if (!pending.waiting && waitingToMove()) {
        pending.waiting = true;
        arm(pending, WAIT_POLL_MS);
      }
      return;
    }
  }
  // 9ba.A.2: a wait does not stop the decision: it is made and its thinking time runs.
  const d = driverFor(g);
  const found = learnAndPick(g, d, !skipping());
  if (!found) {
    setThinking(null);
    return;
  }
  // While skipping, the skip loop plays the move itself (CODE.md 9v.4).
  if (skipping()) return;
  schedule(d, found.id, found.decision, s.log.length, g.bots.speed, found.level, found.people, found.play);
}

function arm(p: Pending, ms: number): void {
  if (p.timer !== null) window.clearTimeout(p.timer);
  p.timer = window.setTimeout(() => step(p), ms);
}

function schedule(d: Driver, id: PlayerId, decision: Decision, logLen: number, speed: BotsInfo['speed'], level: Level, people: boolean, play?: PlayStyleId): void {
  // 9bm.B.4 (4.1.0): a styled seat's card move takes its style's time (styleThinkMs; no TIMING_CAP_MS).
  // 3.5.0: Normal and Hard think like people (effort and stakes); Easy and the reaction tap keep their times.
  const styled = play !== undefined && decision.move !== undefined ? playStyle(play).think[decision.move] : undefined;
  const base = styled !== undefined
    ? styleThinkMs(styled, speed, rng)
    : level !== 'easy' && decision.effort !== undefined
      ? thinkMs(decision.think, speed, rng, decision.effort, decision.stakes ?? false, people)
      : thinkMs(decision.think, speed, rng);
  // 9bg.B (3.10.0): a decision can ask for a minimum (Like people following suit with a choice).
  const ms = Math.max(base, decision.minMs ?? 0);
  const wait = fastForwardMs(ms, fastForwardOn());
  const p: Pending = { bot: id, logLen, actions: decision.actions, timer: null, dueAt: Date.now() + wait, waiting: false };
  pending = p;
  d.last = id;
  setThinking(id);
  arm(p, wait);
}

/** 9ba.A.2 (poll while waiting, ms). */
const WAIT_POLL_MS = 100;

/**
 * The move's timer. The thinking time runs even during a wait. When the table is waiting, the
 * move is held (9ba.A.2); when the wait ends with the thinking time still to go, the time left is
 * capped (9ba.A.4) and a settle gap is added (9ba.A.3). Otherwise the move is played.
 */
function step(p: Pending): void {
  if (pending !== p) return;
  const g = getState().game;
  if (!g?.bots || !driver || movedOn(p, g.session) || hardStop(g)) {
    pending = null;
    setThinking(null);
    botsTick();
    return;
  }
  const now = Date.now();
  if (waitingToMove()) {
    p.waiting = true;
    p.timer = window.setTimeout(() => step(p), WAIT_POLL_MS);
    return;
  }
  if (p.waiting) {
    // 9ba.A.4: the wait just ended. Thinking time still to go is capped; a settle gap is added.
    p.waiting = false;
    const delay = afterWaitMs(p.dueAt - now, settleMs());
    p.dueAt = now + delay;
    arm(p, delay);
    return;
  }
  if (now < p.dueAt) {
    arm(p, p.dueAt - now);
    return;
  }
  play(p);
}

/** 9ba.B: the game moved on in a way that changes the pending move (anything but quiet events). */
function movedOn(p: Pending, s: Session): boolean {
  return !onlyQuiet(s.log.slice(p.logLen).map((entry) => entry.event), p.bot);
}

/** Sends the move, unless the game has moved on in a way that changes it (then the driver decides again). */
function play(p: Pending): void {
  pending = null;
  setThinking(null);
  const g = getState().game;
  if (!g?.bots || !driver) return;
  const err = runActions(p.actions);
  if (err) {
    // Should never happen (decide() only returns legal moves): skip that player until the log changes.
    console.error('Computer move refused:', err);
    driver.skipAt.set(p.bot, g.session.log.length);
    botsTick();
  }
  // A move that worked redraws the game, which calls botsTick for the next one.
}

// 9ba.C.3: a busy phone that is now stuck no longer holds the game; redraw so the computers carry on.
onBusyStuck(() => {
  if (getState().screen === 'game') update({});
});

// ---------------------------------------------------------------------------
// CODE.md 9v (2.27): Fast forward and Skip to end of round
// ---------------------------------------------------------------------------

/** Tells the joining phones (network game, host only): the host is skipping or has stopped. */
function setSkippingNow(on: boolean): void {
  setSkipping(on);
  if (getState().game?.net?.role === 'host') hostSendSkipping(on);
}

/**
 * Fast forward (the menu item and the bottom button). 2.32.1: the visible quick play
 * (what Skip used to show), in chunks, so the table still shows each trick. It stays on
 * until Stop or a person must act. Stop is the one button at the bottom.
 */
export function startFastForward(): void {
  const g = getState().game;
  if (!g?.bots || !runsSession(g) || !botsOnlyFor(g)) return;
  stop();
  setSkipNote(null);
  setFastForward(true);
  setSkippingNow(true);
  skipMoves = 0;
  const token = ++skipToken;
  skipChunk(token);
}

/**
 * Skip to end of round (the menu item and the bottom button). 2.32.1: plays every
 * computer move left in the round in one go, with nothing shown on the way. The
 * round-over pop-up then names the winner (`popupsFor` in game.ts).
 */
export function startSkip(): void {
  const g = getState().game;
  if (!g?.bots || !runsSession(g) || !botsOnlyFor(g)) return;
  stop();
  setFastForward(false);
  setSkipNote(null);
  skipToken++; // any Fast forward chunk still waiting does nothing
  setInstantSkipping(true);
  // 3.0.6 (9ar.1 A): tell the joining phones the host is skipping, so their pop-ups stay quiet too.
  setSkippingNow(true);
  let moves = 0;
  try {
    while (moves < SKIP_CAP) {
      const cur = getState().game;
      if (!cur?.bots || !runsSession(cur) || !botsOnlyFor(cur)) break;
      const found = learnAndPick(cur, driverFor(cur), false);
      if (!found) break;
      const err = runActions(found.decision.actions);
      if (err) {
        console.error('Computer move refused during skip:', err);
        break;
      }
      moves += 1;
    }
    if (moves >= SKIP_CAP) {
      console.error('Skip to end of round stopped: too many moves');
      setSkipNote('Stopped: too many moves');
    }
  } finally {
    setInstantSkipping(false);
    setSkippingNow(false);
  }
  update({});
}

/** The Stop button: ends Fast forward or a skip at the next move. */
export function stopFastForward(): void {
  setFastForward(false);
  if (skipping()) {
    skipToken++; // any chunk already waiting does nothing
    setSkippingNow(false);
  }
  update({});
}

let skipMoves = 0;

/** Ends a skip and hands the game back to the normal driver. */
function endSkip(): void {
  skipToken++;
  setSkippingNow(false);
  update({}); // redraws (the banner goes) and runs botsTick
}

/**
 * 9v.4: plays up to SKIP_CHUNK computer moves, then returns to the browser so
 * Stop still works. Every move goes through `runActions`, as in normal play.
 */
function skipChunk(token: number): void {
  if (token !== skipToken || !skipping()) return;
  const g = getState().game;
  if (!g?.bots || !runsSession(g) || !botsOnlyFor(g)) {
    endSkip();
    return;
  }
  // A trick or the shuffle is still animating: wait for it (its redraw does not restart a skip).
  if (trickAnimating() || fxHolding() || shuffling() || introOn()) {
    window.setTimeout(() => skipChunk(token), SKIP_WAIT_MS);
    return;
  }
  let moved = 0;
  while (moved < SKIP_CHUNK) {
    const cur = getState().game;
    if (!cur?.bots || !botsOnlyFor(cur) || trickAnimating() || fxHolding() || shuffling() || introOn()) break;
    const found = learnAndPick(cur, driverFor(cur), false);
    if (!found) {
      endSkip();
      return;
    }
    if (skipMoves >= SKIP_CAP) {
      console.error('Skip to end of round stopped: too many moves');
      setSkipNote('Stopped: too many moves');
      endSkip();
      return;
    }
    const err = runActions(found.decision.actions);
    if (err) {
      console.error('Computer move refused during skip:', err);
      endSkip();
      return;
    }
    skipMoves += 1;
    moved += 1;
    if (token !== skipToken) return; // a Stop during the move
  }
  window.setTimeout(() => skipChunk(token), SKIP_CHUNK_GAP_MS);
}
