/**
 * Game screens for pass-and-play (one phone). See CODE.md section 9c.
 *
 * The phone moves between three stages (storage.ts `GameStage`):
 * - table: the shared screen (dealing, round start, results). No hands shown.
 * - handoff: "Pass the phone to X". Public information only.
 * - hand: X's own cards, during play or when everyone looks at their cards.
 *
 * Every move goes through `send()`, which runs the session layer, turns the
 * events into pop-ups and the "last trick" record, and decides who should
 * hold the phone next.
 *
 * Slice 2: dealing (auto with animation, manual, switchable), trick play,
 * slaps, jokers, the final two, going-out and last-two pop-ups, winner picks
 * the leader, and a basic results screen. Slice 3 (roundstart.ts): votes,
 * the hidden swap and Reaction Tap.
 */

import { dealAfterPaint, shuffleSoon, SHUFFLE_FX_MS } from './fx/deal.ts';
import { jokerPace, slapPace, trickNumberOf, type Pace } from './fx/pace.ts';
import { attachFlights, cardKey, cardRectOf, noteFlight, rectOf, startOf, type Rect } from './fx/flights.ts';
import { cardGeo, jokerRunning, landJoker, placeOf, playJoker, playSlap, type Piece, type Place } from './fx/moments.ts';
import { motionOn } from './fx/ghost.ts';
import { bigActive, bigAllowed, currentGeo, finishBig, playHaha, playLast, playUlt, playWin, preloadBig, sceneAllowed } from './fx/bigplay.ts';
import { nextFinalEnd, type FinalEnd } from './fx/finalstage.ts';
import { lastAllowed } from './fx/bigmoments.ts';
import { theme as currentTheme } from './theme.ts';
import { layer } from './layers.ts';
import { removeSheet } from './removesheet.ts';
import catchPhrasesMd from '../content/catch-phrases.md';
import type { Card } from '../rules/cards.ts';
import { defaultRng } from '../rules/rng.ts';
import { applyAction, handOf } from '../session/session.ts';
import type { LeadNotice, PlayerId, Session, SessionAction, SessionEvent } from '../session/types.ts';
import { playerView, type PlayerView } from '../session/view.ts';
import { cardFace, cardFaceFromId, fanCards, fanLayout, fitFan, hasFourAces, ordinal, shortLabel, sortHand, SUIT_NAME, SUIT_SYMBOL, trickFromPlay } from './cards.ts';
import { h, type Child } from './dom.ts';
import type { GameStage, LastTrick, SavedGame, TrickPlay } from './storage.ts';
import { getState, say, update, type Notice, type Popup } from './store.ts';
import { addLogLines, ageText, clearLog, recentLines, type LogLine } from './eventlog.ts';
import { saveFinishedGame } from './history.ts';
import { miniDisc, reshuffleStage, resetTap, roundStartHolder, roundStartScreen, voteAlertBody, voteOutcome, voteResultBody } from './roundstart.ts';
import { lockedSeats } from '../rules/deal.ts';
import { cardSound, eventSounds, setCalm, sfx, type EggContext, type SfxOpts } from '../audio/sfx.ts';
import { soundSettings } from '../audio/settings.ts';
import { eggClip } from '../audio/egg.ts';
import type { SampleName } from '../audio/engine.ts';
import { icon, type IconName } from './icons.ts';
import { botsOnlyFor, botsTick, startFastForward, startSkip, stopFastForward } from './bots.ts';
import { fastForwardOn, hostIsSkipping, instantSkipping, skipNote, skipping } from '../ai/fastforward.ts';
import { fillRivalName } from '../ai/react.ts';
import { anyoneBusy, isBusyPlayer, reportMyBusy } from '../net/busy.ts';
import { isAwayPlayer } from '../net/away.ts';
import { seatInitials } from './initials.ts';
import { hostBroadcast, hostClock, joinSend, sendMessage, sendReaction } from './netplay.ts';
import { cleanMessage } from '../net/lobby.ts';
import { handH, noticeFading, roundTable, wastePile } from './table.ts';
import { joinNames } from '../session/names.ts';
import { BAR_NARROW_MAX_W, barFit, gameLayout, railFit, type GameLayout } from './layout.ts';
import { forfeitLine } from './popuptext.ts';
import { statsButton, statsSheet } from './stats.ts';
import { scheduleTableFit } from './fit.ts';
import { mergeRoundEnd } from './roundend.ts';
import { watchAskCard, watchEyeButton, watchingBlock, watchPill, watchSheet } from './watch.ts';
import { netGameBody, netMenu } from './netscreens.ts';
import { thinkLayer, thinkMenuItems } from './thinklog.ts';
import { seatCardLayer, tableMicButton, tableVoiceButton, voiceSheetOverlay } from './voicetable.ts';
import { voicePlayer } from './voiceglue.ts';
import {
  askPausePanel, gameOverStage, netPauseButton, notesPanel, passOnButton, pauseButton, pausePanel, pauseRequestsBanner,
  pauseTick, resultsStage, sheetSeen, takeButton, takeControls, takeHolder, takePrompts, takeStatus, targetButton, targetSheet,
} from './between.ts';
import { viewSize } from './viewsize.ts';
import { noteLeft, noteStep } from './recorder.ts';

const rng = defaultRng();
const AUTO_DEAL_MS = 140; // 9bw.N: 150 → 140 ms (5.0.0)

// 3.0.6 (CODE.md 9ar.1 I): the phrase file has two lists. "Everyone" is the 😂 sheet (and the computers' list too);
// "Computer players only" is said by the computers. A reaction index runs over both, Everyone first, so the
// sheet's index equals the wire index on every phone.
function phraseSection(md: string, heading: 'everyone' | 'computer'): string[] {
  const out: string[] = [];
  let mode: 'everyone' | 'computer' | null = null;
  for (const raw of md.split('\n')) {
    const l = raw.trim();
    if (/^##\s+Everyone\b/i.test(l)) { mode = 'everyone'; continue; }
    if (/^##\s+Computer/i.test(l)) { mode = 'computer'; continue; }
    if (l.startsWith('## ')) { mode = null; continue; }
    if (mode === heading && l.startsWith('- ')) {
      const text = l.slice(2).trim();
      if (text) out.push(text);
    }
  }
  return out;
}
/** The 😂 reactions sheet's phrases (the "Everyone" list). */
export const SHEET_PHRASES: string[] = phraseSection(catchPhrasesMd, 'everyone');
/** Both lists in the order a reaction index uses: Everyone first, then the computer-only phrases. */
export const CATCH_PHRASES: string[] = [...SHEET_PHRASES, ...phraseSection(catchPhrasesMd, 'computer')];

/**
 * 9ap.G (user 2026-11-18 19:07, 2.38.2): every pop-up closes by itself after this long, on every phone at the
 * same moment (its host-clock start, `popupAt`). There is no tap to close. Fast forward and Skip use half.
 */
const POPUP_SHOW_MS = 5000;
/**
 * 9aq.2 (2.39): a pop-up on a network game closes by itself after this long (every phone at the same moment),
 * or as soon as this phone taps it. Fast forward and Skip use half.
 */
const POPUP_NET_MS = 3500;
const POPUP_QUICK_NET_MS = 1750;
/** 9aq.2 (2.39): one phone (pass-and-play, single player) has no timer; during Fast forward or Skip it closes after this. */
const POPUP_QUICK_ONE_PHONE_MS = 2500;
/** 9aq.2 (2.39): a pop-up that asks for an answer (the vote alert) keeps its own 5 s and is not closed by a tap. */
function needsAnswer(p: Popup): boolean {
  return p.kind === 'voteAlert';
}
/**
 * How long a pop-up stays up on this phone, or null for no timer (a no-choice pop-up on one phone: it stays until
 * tapped). Half time while Fast forward or Skip runs.
 */
function popupMs(p: Popup): number | null {
  const quick = quickMode();
  if (needsAnswer(p)) return quick ? POPUP_SHOW_MS / 2 : POPUP_SHOW_MS;
  // 9bw.V item 1 (5.2.1): a slap's pop-up (reduced motion: the boxed one) closes by itself on one phone after 2.5 s.
  if (!getState().game?.net && p.kind === 'slap') return quick ? POPUP_QUICK_ONE_PHONE_MS / 2 : POPUP_QUICK_ONE_PHONE_MS;
  // 9bw.V item 4 (5.2.1): last place closes by itself after 3.5 s on every phone (1.75 s in Fast forward, 3.5 s in Skip).
  // 9bw.Y item 3 (5.2.3): the HAHAHA! pop-up closes by itself after 3.5 s on every phone, the same rule.
  if (p.kind === 'haha' || (p.kind === 'roundEnd' && !p.end.shared)) return fastForwardOn() && !skipping() && !instantSkipping() ? POPUP_NET_MS / 2 : POPUP_NET_MS;
  if (!getState().game?.net) return quick ? POPUP_QUICK_ONE_PHONE_MS : null;
  return quick ? POPUP_QUICK_NET_MS : POPUP_NET_MS;
}
/** Host-clock start of each pop-up on screen (`at`). Set when it is made, or when it first shows on this phone. */
const popupAt = new WeakMap<Popup, number>();
/** 9aq.2 (2.39, item 6): the local time each pop-up first showed on this phone, and who has finished looking at it. */
const popupShownAt = new WeakMap<Popup, number>();
/** 9bw.X item 3 (5.2.2): last place's lines come in at 1.25 s after the pop-up first showed, and are whole by 1.45 s. */
const LAST_WORDS_IN_MS = 1250;
const LAST_WORDS_END_MS = 1450;
/** 9bw.Y item 3 (5.2.3): the HAHAHA! line comes in at 1.0 s after the pop-up first showed, and is whole by 1.2 s. */
const HAHA_LINE_IN_MS = 1000;
const HAHA_LINE_END_MS = 1200;
const popupDone = new WeakMap<Popup, Set<PlayerId>>();
/** A person counts as done this long after the pop-up first shows, so a late busy report doesn't flash them gold. */
const DONE_AFTER_MS = 600;
/** A finished trick stays on the felt this long before its cards move. */
const TRICK_HOLD_MS = 700;
/** Cards sliding to the waste pile or into the slapped player's seat. */
const TRICK_FLY_MS = 480;
/** 9v.3: with Fast forward on, the end-of-trick animation runs at half its normal time (steps unchanged). */
function trickMs(ms: number): number {
  return fastForwardOn() ? ms / 2 : ms;
}
/** Shuffle animation before the deal: one riffle (9bp.E, 4.2.0). */
const SHUFFLE_MS = SHUFFLE_FX_MS; // 9bw.N (5.0.0): 900 → 1250 ms, twenty backs (deal.ts)

/**
 * End-of-trick animation (user, 2026-11-08): the finished trick stays on the
 * felt, then (after the SLAP! pop-up, if there was a slap) its cards slide to
 * the waste pile or into the slapped player's seat. Taps wait until it is done;
 * the other pop-ups and sounds come after it.
 */
interface TrickAnim {
  plays: TrickPlay[];
  slapped: PlayerId | null;
  slapPopup: Popup | null;
  /** 'slam': a slap's scene is running (9bw.F); 'wait': it holds for its pop-up. */
  step: 'hold' | 'wait' | 'fly' | 'slam';
  timer: number | null;
  flying: boolean;
  /** Events of the move that ended the trick: their sounds play when the animation is done. */
  after: readonly SessionEvent[];
  /** 2.34.6 (CODE.md 9ah.1): the round's last trick. It stays on the felt until the player taps. */
  final: boolean;
  /** The player tapped the final trick away. */
  tapped: boolean;
  /** 9bj.E (3.11.0): the Street Fighter clip for this slap, or null (the hard slap). */
  slapClip: SampleName | null;
  /** 9bk.D (3.12.0): the egg context for the round-end sounds played after the animation. */
  egg: EggContext;
  /** 9bw.F (5.1.0): a slap's pace (full or short), or null: no slap, or reduced motion (the old animation). */
  pace: Pace | null;
  /** 9bw.F: the slapping player and where the slapping card starts (its hand, or the middle of the seat). */
  slapper: PlayerId | null;
  slapFrom: (Rect & { seat: boolean }) | null;
  /** 9bw.F: the scene has started (it runs once). */
  started: boolean;
  /** 9bw.F: the host-clock time (ms) the trick ended: a phone that is late starts the scene part-way, so all match. */
  at: number;
  /** 9bw.E: the card keys of this trick on the felt are `base:index`. */
  base: string;
  /** 9bw.V item 3 (5.2.1): the final stage of a round's last trick (finalstage.ts). Only a final trick leaves 'none'. */
  end: FinalEnd;
  /** 9bw.W item 1 (5.2.1): quick play (Fast forward, Skip, a host's skip) when the round ended: fixed then. */
  quick: boolean;
  /** 9bw.V: the hold of a final trick without a slap scene is over. */
  holdDone: boolean;
  /** 9bw.V: a final trick's slap scene has ended (its cards are at the slapped seat; the felt is empty). */
  slapDone: boolean;
  /** 9bw.V: the round-end pop-up of this batch (last place), or null. The pop-ups before it in the queue show first. */
  lastPop: Popup | null;
}
let trickAnim: TrickAnim | null = null;

/** 9bw.G (5.1.0): the joker card that was played in the move being shown: it flies once the page is drawn. */
interface PendingJoker {
  readonly key: string;
  readonly from: (Rect & { seat: boolean }) | null;
  readonly pace: Pace;
  readonly at: number;
}
let pendingJoker: PendingJoker | null = null;
/** 9bw.E/F/G: the cards the page must keep hidden while a scene plays (by key; redrawn with the page). */
const fxHidden = new Set<string>();

function fxHide(key: string): void {
  fxHidden.add(key);
  document.querySelector(`[data-fx-key="${key}"]`)?.classList.add('fx-hide');
}

function fxShow(key: string): void {
  fxHidden.delete(key);
  document.querySelector(`[data-fx-key="${key}"]`)?.classList.remove('fx-hide');
}

/** After a redraw: the cards that are hidden for a scene stay hidden. */
function applyFxHidden(): void {
  for (const key of fxHidden) document.querySelector(`[data-fx-key="${key}"]`)?.classList.add('fx-hide');
}

/** True while a finished trick is still being shown or moved. */
export function trickAnimating(): boolean {
  return trickAnim !== null;
}

let shuffleUntil = 0;

/** Shuffle animation and sound before the deal (game start, new round, after a reshuffle vote). */
export function startShuffle(hold = 0): void {
  // 9bw.M: a hold lets the shuffle start under a card cover (a single-player start: 430 ms; a network start: 900 ms).
  shuffleUntil = Date.now() + hold + SHUFFLE_MS;
  window.setTimeout(() => sfx('shuffle'), hold);
  shuffleSoon(hold);
  window.setTimeout(() => { if (getState().screen === 'game') update({}); else afterRender(); }, hold + SHUFFLE_MS + 30);
}

/**
 * 9bw.S item 4 (5.2.0): the Ultimate Round's intro. Set when the round starts with `ultimate` (and the intro may play);
 * `startedAt` is null until the scene plays. `net`: a network game, where the shuffle waits for the scene's full length.
 */
let ult: { net: boolean; startedAt: number | null } | null = null;
/** The intro's scene is on the stage. */
let ultOnStage = false;
/** 9bw.S item 4: a network game's shuffle follows the intro after this long (the phones stay in step). */
const ULT_NET_MS = 3100;

/** Shuffle and deal wait: the shuffle is on (its own time only). */
export function shuffling(): boolean {
  return Date.now() < shuffleUntil;
}

/** 9bw.V item 8 (5.2.1): the Ultimate Round's intro is on or pending: the computers and the auto deal wait for it. */
export function introOn(): boolean {
  return ult !== null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** The trick was started with a joker (or jokers) and nobody has played a normal card yet. */
export function jokerLed(s: Session): boolean {
  const t = s.play?.trick;
  return !!t && t.acted.length > 0 && t.plays.length === 0;
}

/**
 * Final two: would playing a joker now hand the other player the win?
 * Uses only what everyone can see (card counts), never the other hand:
 * - leading, and the other player holds one card (a single card is always
 *   normal: nobody holds only jokers), so they can play it unopposed;
 * - the other player has just played their last card in this trick.
 */
export function jokerGivesWin(s: Session, me: PlayerId): PlayerId | null {
  const play = s.play;
  if (!play || play.turn !== me) return null;
  const t = play.trick;
  if (t.participants.length !== 2 || !t.participants.includes(me)) return null;
  const other = t.participants.find((p) => p !== me)!;
  // 3.3.2 (9ay.B): jokers set aside still count as cards the other player holds (no reveal).
  const count = (play.hands[other]?.length ?? 0) + (play.asideJokers?.[other]?.length ?? 0);
  const otherActed = t.acted.includes(other);
  if (!otherActed && t.acted.length === 0 && count === 1) return other;
  if (otherActed && t.plays.some((x) => x.player === other) && count === 0) return other;
  return null;
}

export function nameOf(s: Session, id: PlayerId | null | undefined): string {
  if (!id) return '';
  return s.players.find((p) => p.id === id)?.sessionName ?? id;
}

export function nextClockwise(s: Session, id: PlayerId): PlayerId {
  const i = s.order.indexOf(id);
  return s.order[(i + 1) % s.order.length]!;
}

/** Who must hold the phone during play: the player choosing in the final two, or whose turn it is. */
export function actorOf(s: Session): PlayerId | null {
  if (s.phase !== 'playing' || !s.play) return null;
  return s.play.pendingFinalTwo ?? s.play.turn;
}

/**
 * The one player this phone shows (its own seat): a network game's player, or
 * the person in single player against the computer (CODE.md 9m.6). Null when
 * the phone shows the whole table (pass-and-play with one phone).
 */
export function ownSeat(g: SavedGame): PlayerId | null {
  return g.net?.me ?? g.bots?.me ?? null;
}

/** Runs the game's moves on this phone: everything except a joining network phone. */
export function runsSession(g: SavedGame): boolean {
  return !g.net || g.net.role === 'host';
}

/** This phone's player is the host (network game or single player). */
export function isHostSeat(g: SavedGame): boolean {
  return g.net ? g.net.role === 'host' : ownSeat(g) === g.session.hostId;
}

export function publicView(s: Session): PlayerView {
  // Any player's view has the same public parts. The host's is used for table
  // screens; a network phone uses its own (its copy only has its own hand).
  const g = getState().game;
  const me = g ? ownSeat(g) : null;
  return playerView(s, me && s.order.includes(me) ? me : s.hostId);
}

/**
 * Redraws rebuild the screen, so entry animations would replay on every tap.
 * These remember what was last shown, so only new things animate.
 */
let shownHandKey = '';
let shownTrickCount = 0;

// ---------------------------------------------------------------------------
// Sending actions
// ---------------------------------------------------------------------------

/**
 * Run actions through the session layer. All or nothing: if one is not
 * allowed, nothing changes and the reason is shown.
 */
export function send(actions: readonly SessionAction[], opts: SendOpts = {}): boolean {
  const g = getState().game;
  if (!g) return false;
  // Network game, joining phone: the host runs the move and sends the result back.
  if (g.net?.role === 'join') return joinSend(actions);
  const why = runActions(actions, { ...opts, mine: true });
  if (why) {
    sfx('notAllowed');
    say(why);
    return false;
  }
  return true;
}

type SendOpts = {
  stage?: GameStage;
  holder?: PlayerId;
  /** The move was made on this phone (so its raised card and "tap again" are done with). */
  mine?: boolean;
  /** 9ap.G (2.38.2): the host's clock when these events happened (a joining phone gets it with the update). */
  hostAt?: number;
};

/**
 * Run moves on this phone (pass-and-play, or the host's phone in a network
 * game, including moves sent by other phones). Returns why they weren't
 * allowed, or null. The host then sends every other phone its copy.
 */
export function runActions(actions: readonly SessionAction[], opts: SendOpts = {}): string | null {
  const g = getState().game;
  if (!g) return 'No game.';
  let session = g.session;
  const events: SessionEvent[] = [];
  try {
    for (const a of actions) {
      const r = applyAction(session, a, rng);
      session = r.session;
      events.push(...r.events);
    }
  } catch (e) {
    return e instanceof Error ? e.message : 'Not allowed.';
  }
  absorb(g, session, events, opts);
  if (g.net?.role === 'host') hostBroadcast(session, events);
  return null;
}

/** Network game, joining phone: the host sent the game after a move (`hostAt`: the host's clock for that update). */
export function receive(session: Session, events: readonly SessionEvent[], hostAt?: number): void {
  const g = getState().game;
  if (!g) return;
  absorb(g, session, events, { hostAt });
}

/**
 * 9ap.G (item 3, 2.38.2): stamps each new pop-up with the host-clock time it starts. The first one starts at the
 * host's time for these events; one queued behind another starts when that one ends, so the queue runs in step on
 * every phone. Behind a pop-up that has no stamp yet, a new one is left unstamped and starts when it first shows.
 */
function stampPopups(existing: readonly Popup[], fresh: readonly Popup[], hostAt: number): Popup[] {
  const last = existing[existing.length - 1];
  let tail: number | null = last === undefined ? hostAt : popupAt.has(last) ? Math.max(hostAt, popupAt.get(last)! + (popupMs(last) ?? 0)) : null;
  for (const p of fresh) {
    if (tail !== null) {
      popupAt.set(p, tail);
      tail += popupMs(p) ?? 0;
    }
  }
  return [...existing, ...fresh];
}

/** 9aq.3 (2.39): a notice before it has an id and a time. */
type NoticeDraft = Omit<Notice, 'id' | 'at'>;
let noticeSeq = 0;
/** A notice stays on the felt this long (half in Fast forward and Skip). At most NOTICES_MAX show at once. */
const NOTICE_MS = 2500;
const NOTICE_QUICK_MS = 1250;
const NOTICES_MAX = 2;
/** Notices on their last quarter second, which fade out (a redraw sets the class, never a new animation). */
const FADE_MS = 250;

/** The notices after `made` is added: the newest NOTICES_MAX, each removed by its own timer. */
function noticesWith(existing: readonly Notice[] | undefined, made: readonly NoticeDraft[]): Notice[] {
  const now = Date.now();
  const life = quickMode() ? NOTICE_QUICK_MS : NOTICE_MS;
  const added: Notice[] = made.map((m) => ({ ...m, id: ++noticeSeq, at: now }));
  for (const n of added) {
    window.setTimeout(() => { noticeFading.add(n.id); update({}); }, life - FADE_MS);
    window.setTimeout(() => dropNotice(n.id), life);
  }
  return [...(existing ?? []), ...added].slice(-NOTICES_MAX);
}

function dropNotice(id: number): void {
  const cur = getState().notices ?? [];
  if (cur.some((n) => n.id === id)) update({ notices: cur.filter((n) => n.id !== id) });
  noticeFading.delete(id);
}

/**
 * 9aq.4 (2.39): this batch's pop-ups and notices, as lines for the round note's "What happened". A new game
 * clears the list first; a round does not.
 */
function logWhatHappened(s: Session, fresh: readonly Popup[], made: readonly NoticeDraft[], events: readonly SessionEvent[]): void {
  if (events.some((e) => e.type === 'gameStarted')) clearLog();
  const lines: Omit<LogLine, 'at'>[] = [];
  for (const p of fresh) {
    switch (p.kind) {
      case 'roundEnd': {
        const e = p.end;
        const last = nameOf(s, e.order[e.order.length - 1]);
        if (p.head === 'pathetic' && p.forfeiter) lines.push({ text: `PATHETIC!!! ${nameOf(s, p.forfeiter)} forfeited`, strong: true });
        else if (p.head === 'slap' && p.slap) lines.push({ text: `SLAP! ${nameOf(s, p.slap.slapper)} slapped ${nameOf(s, p.slap.slapped)}`, strong: true });
        else if (p.head === 'haha' && p.haha) lines.push({ text: `HAHAHA! ${nameOf(s, p.haha.laugher)} laughed at ${nameOf(s, p.haha.loser)}`, strong: true });
        lines.push({ text: `${p.gameOver ? 'Game over' : 'Round over'} · ${last} came last`, strong: true });
        break;
      }
      case 'slap':
        lines.push({ text: `SLAP! ${nameOf(s, p.slapper)} slapped ${nameOf(s, p.slapped)}`, strong: true });
        break;
      case 'pathetic':
        lines.push({ text: `PATHETIC!!! ${nameOf(s, p.player)} forfeited`, strong: true });
        break;
      case 'out':
        lines.push({ text: `${nameOf(s, p.player)} came ${ordinal(p.place)}`, strong: false });
        break;
      case 'voteAlert':
        lines.push({ text: `${nameOf(s, p.by)} called a vote`, strong: false });
        break;
      case 'vote':
        lines.push({ text: `${p.result ? 'YES' : 'NO'} · ${p.text}`, strong: false });
        break;
      case 'take':
        lines.push({ text: p.answer ? (p.answer.accepted ? `${nameOf(s, p.target)} gave ${nameOf(s, p.requester)} their cards` : `${nameOf(s, p.target)} said no to ${nameOf(s, p.requester)}`) : `${nameOf(s, p.requester)} asked ${nameOf(s, p.target)} for cards`, strong: false });
        break;
      case 'info':
        lines.push({ text: p.text ? `${p.title} · ${p.text}` : p.title, strong: false });
        break;
      case 'seats':
        lines.push({ text: `New seats · ${p.order.map((id) => nameOf(s, id)).join(', ')}`, strong: false });
        break;
      default:
        break;
    }
  }
  for (const m of made) lines.push({ text: m.text ? `${m.title} · ${m.text}` : m.title, strong: false });
  addLogLines(lines, Date.now());
}

/** Whether any card was dealt since the last draw, from the hand counts (the deal sound). */
function dealtTo(before: Session, after: Session): { seat: PlayerId | null; any: boolean } {
  if (before.phase !== 'dealing') return { seat: null, any: false };
  const up = after.order.filter((p) => handOf(after, p).length > handOf(before, p).length);
  return { seat: up.length === 1 ? up[0]! : null, any: up.length > 0 };
}

/**
 * After a move: the last-trick record, private notes, who holds the phone,
 * saving a finished game, pop-ups, sounds and animations, then redraw.
 */
/**
 * 9an.5 (E-a): this phone's busy state, the same rule the game screen reports to the host. An ack
 * must send this, or a phone that is auto-closing pop-ups could leave the host waiting for a change
 * that never comes.
 */
export function phoneBusyNow(): boolean {
  return getState().popups.length > 0 && !quickMode() && !(trickAnim && trickAnim.step !== 'wait');
}

/** 9an.5 (E-f): this phone took moves while pop-ups were still open; it catches up calmly. */
let catchingUp = false;

function absorb(g: SavedGame, session: Session, events: readonly SessionEvent[], opts: SendOpts): void {
  // 9an.5 (E-f): pop-ups already open before these moves means a catch-up: calm sounds, a fade after.
  if (getState().popups.length > 0) { catchingUp = true; setCalm(true); }
  const dealt = dealtTo(g.session, session);

  // Last trick record.
  let trickLog = g.trickLog.slice();
  let lastTrick: LastTrick | null = g.lastTrick;
  let slap: LastTrick['slap'] = null;
  let finished: { plays: TrickPlay[]; slapped: PlayerId | null; slapper: PlayerId | null } | null = null;
  // 9bw.E/G (5.1.0): each card played in this move, with its place in the trick (its key on the felt).
  const played: Array<{ idx: number; player: PlayerId; id: string | null }> = [];
  for (const e of events) {
    if (e.type === 'roundStarted') { trickLog = []; lastTrick = null; }
    if (e.type === 'cardPlayed') {
      trickLog.push({ player: e.player, card: e.card.id, label: shortLabel(e.card) });
      played.push({ idx: trickLog.length - 1, player: e.player, id: e.card.id });
    }
    if (e.type === 'jokerPlayed') {
      trickLog.push({ player: e.player, card: 'joker', label: 'Joker' });
      played.push({ idx: trickLog.length - 1, player: e.player, id: null });
    }
    if (e.type === 'slapped') slap = { slapper: e.slapper, slapped: e.slapped };
    if (e.type === 'trickResolved') {
      if (trickLog.length) {
        lastTrick = { plays: trickLog, slap, nextLeader: e.nextLeader };
        finished = { plays: trickLog, slapped: slap?.slapped ?? null, slapper: slap?.slapper ?? null };
      }
      trickLog = [];
      slap = null;
    }
    // 2.34.6 (CODE.md 9ah.1): the final-two end, a forfeit mid-trick and "both went out" end the round
    // with no trickResolved: the cards on the felt are still the last trick, so show it.
    if (e.type === 'roundEnded' && trickLog.length) {
      lastTrick = { plays: trickLog, slap, nextLeader: null };
      finished = { plays: trickLog, slapped: slap?.slapped ?? null, slapper: slap?.slapper ?? null };
      trickLog = [];
      slap = null;
    }
  }
  const roundOver = events.some((e) => e.type === 'roundEnded');
  // 9bw.V item 3 (5.2.1): a round that ends with no cards on the felt (a forfeit between tricks) still has its final stage.
  if (roundOver && !finished) finished = { plays: [], slapped: null, slapper: null };
  // 9bk (3.12.0): the names and round the Street Fighter egg needs, fixed when these moves happened.
  const eggContext: EggContext = { nameOf: (id) => nameOf(session, id as PlayerId), round: session.round };

  // Private notes (take-cards answers): only the requester sees them, on their own hand screen.
  const notes: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(g.notes ?? {})) notes[k] = v.slice();
  const note = (p: PlayerId, text: string): void => { (notes[p] ??= []).push(text); };
  const taken = new Set(events.filter((e) => e.type === 'cardsTaken').map((e) => e.type === 'cardsTaken' ? `${e.requester}>${e.target}` : ''));
  // 3.0.6 (9ar.1 G): a phone with a seat gets the answer in its pop-up, so no note there. A shared phone
  // keeps the note until the requester plays a card or the trick ends (it used to stay for the whole round).
  const seated = ownSeat(g) !== null;
  for (const e of events) {
    if (e.type === 'roundStarted') for (const k of Object.keys(notes)) notes[k] = [];
    if (e.type === 'cardPlayed' || e.type === 'jokerPlayed') notes[e.player] = [];
    if (e.type === 'trickResolved') for (const k of Object.keys(notes)) notes[k] = [];
    if (e.type === 'takeAnswered' && !e.accepted && !seated) {
      const gaveTo = events.find((x) => x.type === 'cardsTaken' && x.target === e.target);
      note(e.requester, gaveTo && gaveTo.type === 'cardsTaken'
        ? `${nameOf(session, e.target)} gave their cards to ${nameOf(session, gaveTo.requester)} instead.`
        : `${nameOf(session, e.target)} said no to your take-cards request.`);
    }
    if (e.type === 'takeAnswered' && e.accepted && !seated && !taken.has(`${e.requester}>${e.target}`)) {
      note(e.requester, `${nameOf(session, e.target)} agreed. You take their cards when this trick is over.`);
    }
    if (e.type === 'takeCancelled' && e.reason === 'notPossible') {
      note(e.requester, `Your request for ${nameOf(session, e.target)}'s cards was cancelled: it can't happen any more.`);
    }
  }

  // Who holds the phone next.
  let stage: GameStage = opts.stage ?? 'table';
  let holder = opts.holder ?? g.holder;
  const seat = ownSeat(g);
  if (seat) {
    // Network game or single player: this phone always shows its own player.
    stage = 'hand';
    holder = seat;
  } else if (!opts.stage) {
    const rs = roundStartHolder(session);
    const next = rs ?? takeHolder(session) ?? actorOf(session);
    if (next) {
      // During play the same player keeps their cards up; private round-start steps always pass the phone.
      stage = !rs && session.phase === 'playing' && g.stage === 'hand' && next === g.holder ? 'hand' : 'handoff';
      holder = next;
    }
  }

  // 9an.6 (F-1, 2.38): the session is the truth for the trick in progress; events only drive the animation.
  // A card missed in a gap (a full update has no events) still shows. Not while a trick is resolving.
  if (session.play && session.phase === 'playing' && !events.some((e) => e.type === 'trickResolved')) {
    const want = trickFromPlay(session.play.trick.plays, trickLog.filter((t) => t.card === 'joker'), session.play.trick.acted);
    const same = want.length === trickLog.length && want.every((w, i) => w.player === trickLog[i]?.player && w.card === trickLog[i]?.card);
    if (!same) trickLog = want;
  }

  // Game over: save the game record and add it to the profiles on this phone (once).
  let recordId = g.recordId;
  if (session.ended && !recordId && events.some((e) => e.type === 'sessionEnded')) {
    const saved = saveFinishedGame(session, seat ?? undefined);
    if (saved.ok) recordId = saved.recordId;
  }
  // 9bw.S item 5 (5.2.0): a live game end plays the winner once the last pop-up has closed (a reopened game has no event).
  const ended = events.find((e): e is Extract<SessionEvent, { type: 'sessionEnded' }> => e.type === 'sessionEnded');
  if (ended && sceneAllowed()) {
    winPending = { ids: [...ended.winners], youWin: seat !== null && ended.winners.length === 1 && ended.winners[0] === seat };
  }

  // 9v.4 / 2.32.1: while Fast forward or Skip runs, only the round-over pop-up (and the game-over one) is shown.
  // The round-over one names the round's winner (1st in the finishing order).
  // 3.0.6 (9ar.1 A): a joining phone is quiet too while the host skips (hostIsSkipping).
  const quiet = skipping() || instantSkipping() || hostIsSkipping();
  const made: NoticeDraft[] = [];
  const fresh0 = popupsFor(session, events, seat ?? null, made)
    // 9ai.4: the asker doesn't get the vote alert (they already said YES).
    .filter((p) => !(p.kind === 'voteAlert' && p.by === seat))
    .filter((p) => !quiet || p.kind === 'lastTwo' || p.kind === 'roundEnd' || (p.kind === 'slap' && p.over !== undefined))
    .map((p) => (quiet && p.kind === 'lastTwo' && !p.shared ? { ...p, winner: p.order[0] } : p))
    // 9aq.1 (2.39): the round-end pop-up names the winner in Fast forward and Skip, the same as the last-two one.
    .map((p) => (quiet && p.kind === 'roundEnd' && !p.end.shared ? { ...p, end: { ...p.end, winner: p.end.order[0] } } : p));
  // 9bw.D/F (5.1.0): a slap's pace comes from the log (every phone agrees). A short slap has no pop-up: it is dropped
  // here, before the queue is stamped, so the queue's times stay the same on every phone. Its line still goes to
  // "What happened" (logWhatHappened gets the list before the drop).
  const slapPop = fresh0.find((p) => p.kind === 'slap' || (p.kind === 'roundEnd' && p.slap !== undefined));
  const slapOver = slapPop ? slapPop.kind === 'roundEnd' || (slapPop.kind === 'slap' && slapPop.over !== undefined) : roundOver;
  const finishedSlap = finished as { slapped: PlayerId | null; slapper: PlayerId | null; plays: TrickPlay[] } | null;
  const trickPace: Pace | null = finishedSlap?.slapped && motionOn() && !instantSkipping() ? slapPace(session.log, quickMode(), slapOver) : null;
  const shortSlap = trickPace === 'short' && !!slapPop && slapPop.kind === 'slap' && slapPop.over === undefined;
  const fresh = fresh0.filter((p) => !(shortSlap && p === slapPop));
  // 9bw.V item 8 (5.2.1): an Ultimate Round that starts in this batch has its intro first (state-based, not roundStarted).
  // The round can't start in the same batch (a dealer is picked first), so an intro here means no roundStarted.
  const rsNow = events.some((e) => e.type === 'roundStarted');
  const ultNow = !rsNow && session.ultimateRound && session.round === g.session.round + 1 && session.phase !== 'results' && bigAllowed();
  // 9bw.V item 8: a network game's pop-ups of this batch start when the intro ends (ULT_NET_MS later) on every phone.
  let popups = stampPopups(getState().popups, fresh, (opts.hostAt ?? hostClock()) + (ultNow && g.net ? ULT_NET_MS : 0));

  // 9bw.S item 4: a card dealt to this phone ends an Ultimate Round intro still waiting (a late phone): no shuffle.
  if (dealt.any) dropUlt();
  // Sound effects and animations for what just happened (PROJECT.md 12b). 2.32.1: none for an instant Skip.
  if (!instantSkipping()) {
    if (dealt.any) sfx('deal');
    cardSound(events);
    // Network game: the host moved on (next round, end of the game) before this phone tapped the last trick.
    if (!finished && trickAnim?.final && events.some((e) => e.type === 'roundStarted' || e.type === 'sessionEnded')) {
      if (trickAnim.timer) window.clearTimeout(trickAnim.timer);
      // 9bw.W item 2 (5.2.1): the round's last pop-ups (up to last place) go with it, so none shows over the next screen.
      if (trickAnim.lastPop) { const i = popups.indexOf(trickAnim.lastPop); if (i >= 0) popups = popups.slice(i + 1); }
      trickAnim = null;
      shownTrickCount = 0;
      finishBig();
    }
  }
  // 9bw.V item 3 (5.2.1): a round's last trick is made under an instant Skip too (its final stage has no card sounds there).
  if (finished) {
    if (trickAnim?.timer) window.clearTimeout(trickAnim.timer);
    const lastPlay = finished.plays[finished.plays.length - 1];
    trickAnim = {
      plays: finished.plays, slapped: finished.slapped, step: 'hold', timer: null, flying: false, after: events,
      // 9aq.1 (2.39): a round-ending slap is the round-end pop-up (its head is SLAP! unless a forfeit came first).
      slapPopup: finished.slapped ? fresh.find((p) => p.kind === 'slap' || (p.kind === 'roundEnd' && p.slap !== undefined)) ?? null : null,
      final: roundOver, tapped: false,
      // 9bj.E (3.11.0): the seed is the round and the trick's cards in play order (the same on every phone).
      slapClip: finished.slapped && finished.slapper
        ? eggClip(nameOf(session, finished.slapper), `${session.round}:${finished.plays.map((p) => p.card).join(',')}`)
        : null,
      // 9bk.D (3.12.0): the round-end egg (Perfect, You Lose) at the end of the trick animation.
      egg: eggContext,
      // 9bw.F (5.1.0): the slapping card is the trick's last card; it starts from its hand, or the seat it came from.
      pace: trickPace,
      slapper: finished.slapper,
      slapFrom: trickPace && finished.slapped && lastPlay ? startOf(lastPlay.player as PlayerId, lastPlay.card === 'joker' ? null : lastPlay.card) : null,
      started: false,
      at: opts.hostAt ?? hostClock(),
      base: `${session.round}:${trickNumberOf(session.log)}`,
      end: 'none', quick: finalQuick(), holdDone: false, slapDone: false,
      lastPop: roundOver ? fresh.find((p) => p.kind === 'roundEnd') ?? null : null,
    };
  }
  if (!instantSkipping()) {
    if (!finished) eventSounds(events, true, seat ?? undefined, eggContext);
    if (events.some((e) => e.type === 'reshuffled') || rsNow) startShuffle();
  }
  // 9bw.V item 8 (5.2.1): the intro ends on a round moving on, and a dealt card ends it (above). No shuffle comes from it.
  if (rsNow && ult) dropUlt();
  if (ultNow) ult = { net: !!g.net, startedAt: null };

  // Network game: a move by another phone keeps this phone's raised card (drawn
  // only if still playable) and any "tap again" it is in the middle of.
  // A pause (any phone) drops a Reaction Tap under way and closes open panels (2.5).
  const pausedNow = events.some((e) => e.type === 'paused');
  if (pausedNow) resetTap();
  const keep = !!seat && !opts.mine;
  // 9aq.3 (2.39): the notices made by this batch, and the round note's "What happened" lines (9aq.4).
  const notices = made.length ? noticesWith(getState().notices, made) : getState().notices;
  logWhatHappened(session, fresh0, made, events);
  // 3.2.3 (9au): record for AI tuning, if the switch is on. Nothing here changes play.
  noteStep(session, { seat: g.net?.role === 'join', me: seat ?? undefined, net: !!g.net }, Date.now(), g.bots);
  // 9bw.E/G (5.1.0): where each card of this move starts. Read now, while the page still shows the old hand and seats.
  // The keys come from the final trick log, so the redraw finds the same cards.
  const tn = trickNumberOf(session.log);
  const at = opts.hostAt ?? hostClock();
  const cardsNow = !instantSkipping() && motionOn();
  for (const p of played) {
    if (p.id === null || !cardsNow) continue;
    noteFlight(cardKey(session.round, tn, p.idx), startOf(p.player, p.id), at, quickMode());
  }
  // 9bw.G: a card played in this move ends a joker scene still running (the next card ends it early).
  // 9bw.P.3 (5.1.1): the joker still lands (landJoker) instead of vanishing; a tap still ends it at once.
  if (jokerRunning() && played.some((p) => p.id !== null)) landJoker();
  const jokerNow = played.find((p) => p.id === null);
  pendingJoker = jokerNow && cardsNow && !quickMode()
    ? { key: cardKey(session.round, tn, jokerNow.idx), from: startOf(jokerNow.player, seat === jokerNow.player ? 'joker' : null), pace: jokerPace(session.log, false), at }
    : null;
  update({
    game: {
      session, stage, holder, trickLog, lastTrick, notes, recordId,
      ...(g.net ? { net: g.net } : {}), ...(g.bots ? { bots: g.bots } : {}),
    },
    popups,
    notices,
    ...(keep ? (pausedNow ? { armed: null } : {}) : { selected: null, armed: null }),
  });
}

/**
 * `seat`: the player whose phone this is (network game or single player), or null on one shared phone.
 * On one phone the take-cards requests stay private (9an.1), so they make no pop-up here.
 */
function popupsFor(s: Session, events: readonly SessionEvent[], seat: PlayerId | null, notices: NoticeDraft[] = []): Popup[] {
  const out: Popup[] = [];
  const end = events.find((e) => e.type === 'roundEnded');
  const lastTwo = end && end.type === 'roundEnded' ? end.finishingOrder.slice(-2) : [];
  for (const e of events) {
    switch (e.type) {
      case 'takeRequested':
        // 9an.1 item 9: everyone who isn't the asker or the asked sees the ask.
        if (seat && seat !== e.requester && seat !== e.target) out.push({ kind: 'take', requester: e.requester, target: e.target, answer: null });
        break;
      case 'peekAnswered':
        // 9an.3 (2.38, item 10): a refused watch is a pop-up for the player who asked, only.
        if (seat && seat === e.viewer && !e.accepted) notices.push({ icon: 'eye', title: `${nameOf(s, e.target)} said no`, text: '' });
        break;
      case 'takeAnswered':
        // 9an.1 item 9: the answer, on every phone with a seat (the asked player's phone included).
        if (seat) {
          const gone = events.find((x) => x.type === 'playerOut' && x.player === e.target);
          out.push({
            kind: 'take', requester: e.requester, target: e.target,
            answer: { accepted: e.accepted, place: e.accepted && gone?.type === 'playerOut' ? gone.place : null },
          });
        }
        break;
      case 'slapped':
        // 2.21: a slap that ends the round has no next trick, so no pick-up line (the round is over, the game may be too).
        out.push({ kind: 'slap', slapper: e.slapper, slapped: e.slapped, cards: e.cardsPickedUp,
          over: s.phase === 'gameOver' ? 'game' : events.some((x) => x.type === 'roundEnded') ? 'round' : undefined });
        break;
      case 'seatsShuffled':
        // 9bd.C.1 (3.8.0): "New seats" on every phone, the clockwise order from you.
        out.push({ kind: 'seats', order: e.order });
        break;
      case 'jokerPlayed': {
        // Every card in the trick was a joker: missed round.
        const resolved = events.find((x) => x.type === 'trickResolved');
        if (resolved && resolved.type === 'trickResolved' && resolved.nextLeader
          && s.play?.trick.participants.length === 2 && !events.some((x) => x.type === 'cardPlayed')) {
          notices.push({
            icon: 'joker', title: 'Missed round',
            text: `Two jokers. ${nameOf(s, resolved.nextLeader)} leads again.`,
          });
          break;
        }
        notices.push({
          icon: 'joker', title: 'Joker',
          text: `${nameOf(s, e.player)}${e.asLeader && jokerLed(s) && s.play?.turn ? ` · same trick, ${nameOf(s, s.play.turn)} plays any card` : ''}`,
        });
        break;
      }
      case 'playerOut':
        if (!lastTwo.includes(e.player)) out.push({ kind: 'out', player: e.player, place: e.place });
        break;
      case 'playerRemoved':
        // 9an.8 (H-i, item 8): every other phone sees it. The removed player's phone gets its own screen instead.
        if (seat && seat !== e.player) notices.push({ icon: 'x', title: `${nameOf(s, e.player)} was removed by the host`, text: '' });
        break;
      case 'forfeited':
        // 2.34.6: a forfeit is shown to everyone, in capitals.
        out.push({ kind: 'pathetic', player: e.player });
        break;
      case 'finalTwoChoice': {
        const v = publicView(s);
        const laugher = v.players.find((p) => p.place === null && p.id !== e.player)?.id;
        if (laugher) out.push({ kind: 'haha', laugher, loser: e.player });
        break;
      }
      case 'wastePilePickedUp':
        notices.push({
          icon: 'take', title: 'Picked up',
          text: `${nameOf(s, e.player)} · ${e.cards} cards · leads`,
        });
        break;
      case 'dealerChosen':
        // 9ar.2 (L): a small notice on every phone: "Ben deals".
        notices.push({ icon: 'shuffle', title: `${nameOf(s, e.dealer)} deals`, text: '' });
        break;
      case 'roundEnded': {
        // 9ar.2 (K): a higher last card again: HAHAHA! from the lower card, the round's end in the same pop-up.
        const higherAgain = e.reason === 'secondHigher';
        if (higherAgain) {
          const n = e.finishingOrder.length;
          out.push({ kind: 'haha', laugher: e.finishingOrder[n - 2]!, loser: e.finishingOrder[n - 1]! });
        }
        out.push({ kind: 'lastTwo', order: e.finishingOrder, shared: e.sharedSecondLast, forfeitedBy: e.forfeitedBy, higherAgain });
        break;
      }
      case 'voteCalled': {
        // 9ai.4 (2.36): the alert; the asker's own phone doesn't get it (filtered where the seat is known).
        if (!e.by) break;
        out.push({ kind: 'voteAlert', by: e.by, vote: e.kind, value: e.value, dealer: s.dealer, twoPlayers: s.order.length === 2 });
        break;
      }
      case 'drawAtEnd':
        out.push({
          kind: 'info', icon: 'equal', title: 'It\'s a draw',
          text: `${e.players.map((x) => nameOf(s, x)).join(' and ')} · Ultimate Round vote`,
        });
        break;
      case 'drawCoward':
        out.push({
          kind: 'info', icon: 'flag', title: 'No one\'s a winner! Coward!',
          text: 'One last chance: Ultimate Round?',
        });
        break;
      case 'voteNeedsHost':
        // 9aj.3 (2.36): the words say it is a tie, and who decides.
        out.push({ kind: 'info', icon: 'equal', title: 'No majority', text: `It's a tie · ${nameOf(s, s.hostId)} decides` });
        break;
      case 'voteResolved':
        out.push({ kind: 'vote', decidedBy: s.order.length === 2 ? 'both' : e.decidedBy, result: e.result, text: voteOutcome(s, e.kind, e.result, e.value), kindOf: e.kind, value: e.value, ballots: e.ballots ?? {} });
        break;
      case 'jokersDiscarded':
        out.push({
          kind: 'info', icon: 'joker', title: 'Jokers out',
          text: `${nameOf(s, e.player)} · last card played, ${e.count === 1 ? 'joker' : `${e.count} jokers`} thrown away`,
        });
        break;
      case 'targetReached':
        out.push({
          kind: 'info', icon: 'target', title: 'Target reached',
          text: `${e.players.map((x) => nameOf(s, x)).join(' and ')} · ${e.target} points · Ultimate Round vote`,
        });
        break;
      case 'cardsTaken':
        // 9an.1: with a seat, the answer pop-up above says it (one pop-up per take); one phone keeps this one.
        if (!seat) out.push({
          kind: 'info', icon: 'take', title: 'Cards taken',
          text: `${nameOf(s, e.requester)} took ${nameOf(s, e.target)}'s ${e.count} cards`,
        });
        break;
      case 'pauseDeclined':
        notices.push({ icon: 'play', title: 'No pause', text: `${nameOf(s, s.hostId)} said no to ${nameOf(s, e.requester)}` });
        break;
      case 'resumed':
        if (e.reason === 'timeLimit') notices.push({ icon: 'play', title: 'Pause over', text: 'Time limit reached' });
        break;
      case 'reactionTapReplay':
        // 2.30: the tie is a notice now (CODE.md 9y.3), so no pop-up for a shown notice.
        break;
      case 'leaderChosen': {
        // 2.30: "X leads" for a missing suit or Reaction Tap is a notice now, so no six-second pop-up.
        if (e.reason === 'missingSuit' || e.reason === 'reactionTap') break;
        const who = nameOf(s, e.leader);
        // Secret suits (2026-11-13): the pop-up never says which suit is missing.
        const why = e.reason === 'host' ? 'Host leads round 1' : '';
        notices.push({ icon: 'play', title: `${who} leads`, text: why });
        break;
      }
      default:
        break;
    }
  }
  // 9aq.1 (2.39): a batch that ends the round shows one round-end pop-up, not a run of them.
  return mergeRoundEnd(out, s.phase === 'gameOver');
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

/**
 * 2.34.6 (CODE.md 9ah.3): "You are the Ultimate Badboy!!" Each phone works it out from the hand it
 * shows (its own seat, or on one phone the player holding it on their private hand screen), after the
 * deal and after the swap, once per deal per player. Nothing is logged or sent.
 */
const badboyShown = new Set<string>();
const BADBOY_PHASES: readonly string[] = ['reshuffle', 'swap', 'cardCheck', 'leadNotice', 'reactionTap', 'chooseLeader', 'chooseDealer'];

function badboyCheck(g: SavedGame): void {
  const s = g.session;
  if (!BADBOY_PHASES.includes(s.phase)) return;
  const who = ownSeat(g) ?? (g.stage === 'hand' ? g.holder : null);
  if (!who || s.players.find((p) => p.id === who)?.computer) return;
  if (!hasFourAces(playerView(s, who).myHand)) return;
  let fromRound = 0;
  s.log.forEach((e, i) => { if (e.event.type === 'roundStarted') fromRound = i; });
  const dealIndex = s.log.slice(fromRound).filter((e) => e.event.type === 'dealComplete').length;
  const key = `${s.round}:${dealIndex}:${who}`;
  if (badboyShown.has(key)) return;
  badboyShown.add(key);
  window.setTimeout(() => update({ popups: [...getState().popups, { kind: 'badboy', player: who }] }), 0);
}

export function gameScreen(g: SavedGame): HTMLElement {
  if (g.stage !== 'hand') shownHandKey = '';
  badboyCheck(g);
  const s = g.session;
  const st = getState();
  const popups = popupStack(g);
  framePopups = popups;
  let body: Child;
  const rs = trickAnim || ownSeat(g) ? null : roundStartScreen(g);
  if (trickAnim) {
    body = trickFinishStage(g, trickAnim);
  } else if (ownSeat(g)) {
    body = netGameBody(g);
  } else if (rs) {
    body = rs;
  } else if (s.phase === 'playing') {
    body = g.stage === 'hand' ? playHandStage(g) : playHandoffStage(g);
  } else if (g.stage === 'hand' && s.phase !== 'dealing' && s.phase !== 'results' && s.phase !== 'gameOver') {
    body = lookHandStage(g);
  } else if (g.stage === 'handoff' && s.phase !== 'dealing' && s.phase !== 'results' && s.phase !== 'gameOver') {
    body = lookHandoffStage(g);
  } else {
    body = tableStage(g);
  }
  // The stack was for this frame only (it is read while the stage is built).
  framePopups = [];
  const label: Child = s.phase === 'gameOver' ? 'End'
    : s.ultimateRound && s.phase !== 'results' ? icon('bolt')  // the word would widen the chip and squeeze the bar (2.10)
    : `R${s.round}`;
  // 2.29: a fixed game screen (no scrolling) when the stage is framed; results and game over still scroll.
  // Stages that are not framed (results, round start screens not yet framed) scroll inside their own
  // box, so the page itself never scrolls during a game (2.29, CODE.md 9x.2).
  const framed = hasFrame(body);
  // 9ap.B (2.38.2): the Last trick sheet's `seen` state is tracked on every redraw (open or not), so a card played
  // while it is open doesn't replay its slide-up.
  const lastOpen = st.lastOpen === true && s.phase !== 'gameOver' && !!g.lastTrick;
  const lastSeen = sheetSeen('last', lastOpen);
  // 2.31 (CODE.md 9aa Part A): the scrolling box is named, so a redraw keeps its place (app.ts render).
  // Screens that are not framed (results, game over, waiting) scroll; the pop-up stack goes in their box too.
  const content: Child = framed ? body : h('div', { class: 'game-scroll', 'data-scroll': `game-${s.phase}-${s.round}` }, body, ...popups);
  // 9aq.15 A2 (3.0.1): every bar button, by key. In the rail the top group keeps what fits (railFit, in order of
  // importance), and the rest goes into the game menu as a shelf (menuShelf). Portrait and tablets keep every button.
  const slot: Record<BarKey, () => Child> = {
    // 9ak.1 (2.37): while the menu is open the button reads as a close (×) and stays above the menu layer.
    menu: () => h('button', {
      class: st.menuOpen ? 'icon-btn menu-btn open' : 'icon-btn menu-btn',
      'aria-label': st.menuOpen ? 'Close menu' : 'Menu',
      'aria-expanded': st.menuOpen ? 'true' : 'false',
      onclick: () => update({ menuOpen: !st.menuOpen, armed: null }),
    }, icon(st.menuOpen ? 'x' : 'menu')),
    // 9aq.11 item 1 (3.0.0): the mic, and the Voice button when the bar has room (not while dealing).
    mic: () => tableMicButton(),
    voice: () => tableVoiceButton(window.innerWidth >= 390 && s.phase !== 'dealing'),
    round: () => roundChip(s, label),
    pause: () => (ownSeat(g) ? netPauseButton(g) : pauseButton(s)),
    // 9ak.1 (2.37): once a target is agreed, a gold "First to N" chip sits right after the pause button.
    targetChip: () => (s.target !== null ? targetChip(s) : null),
    // 9aj.5 (2.36): the target score, proposed from here (gold ring); it never shares the bar with Take cards.
    targetButton: () => targetButton(s),
    // 2.31 (CODE.md 9aa Part C item 3): the jokers and hidden-deck chips sit in the top bar while dealing.
    jokers: () => (s.phase === 'dealing' ? dealJokers(s) : null),
    hidden: () => (s.phase === 'dealing' ? dealHidden(s) : null),
    take: () => takeButton(g),
  };
  const railBar = stageLayout(true, 52).rail;
  const order = railBar ? RAIL_ORDER : PORTRAIT_ORDER;
  const built = new Map<BarKey, Child>(order.map((k) => [k, slot[k]()]));
  const present = order.filter((k) => k === 'menu' || (built.get(k) ?? null) !== null);
  // 9aq.16 Fix 2: the portrait bar keeps the buttons that fit the width (barFit), the rest goes to the menu shelf.
  // Where every button fits, nothing changes from 3.0.0.
  const fit = railBar ? railFit(viewSize().h, present) : barKeysFit(viewSize().w, present);
  // The menu shelf: the rail's buttons that did not fit, as copies (the voice item is already in the menu).
  const shelfKeys = fit.overflow.filter((k) => k !== 'voice');
  const shelf = shelfKeys.length === 0 ? null : h('div', {
    class: 'menu-shelf', 'data-shelf': 'rail',
    // A tap on one of the copies closes the menu, as the bar's own buttons do.
    onclick: (e: Event) => { if ((e.target as Element).closest('button')) update({ menuOpen: false }); },
  },
    shelfKeys.filter((k) => k !== 'menu' && k !== 'jokers' && k !== 'hidden').map((k) => slot[k]()),
    shelfKeys.some((k) => k === 'jokers' || k === 'hidden') ? h('div', { class: 'menu-deal' }, slot.jokers(), slot.hidden()) : null,
  );
  return h('main', { class: framed ? 'screen game fixed framed' : 'screen game fixed' },
    h('div', { class: st.menuOpen ? 'game-bar menu-open' : 'game-bar' },
      ...fit.shown.map((k) => built.get(k) ?? null),
    ),
    // 9al.1 (2.37.1): the round note floats over the table; it never pushes the table down.
    layer('round-note', st.armed === 'roundinfo' ? noteLayer(s) : null),
    // 3.3.0 (9aw.3 step 1): the hidden "What they think" sheet, only with ?learnlog=1.
    layer('think', st.armed === 'thinking' ? thinkLayer(g) : null),
    // 9ak.1 (2.37): the menu floats as a card over the table; a tap outside it closes it.
    layer('menu', st.menuOpen ? menuLayer(withShelf(g.net ? netMenu(g) : gameMenu(g), shelf)) : null),
    layer('last', lastOpen && g.lastTrick ? lastSheet(s, g.lastTrick, lastSeen) : null),
    layer('target', targetSheet(s, { me: ownSeat(g) ?? undefined })),
    layer('seat-card', seatCardLayer()),
    layer('voice', voiceSheetOverlay(ownSeat(g) ? (voicePlayer(ownSeat(g)!)?.seat ?? '') : '', () => update({}))),
    fastBanner(g),
    layer('pause', pausePanel(g)),
    layer('pause-ask', askPausePanel(g)),
    layer('pause-requests', pauseRequestsBanner(g)),
    content,
  );
}

/**
 * 9aj.5 (2.36): the round chip. Once a target is agreed a small gold badge shows it on the chip.
 * A tap opens the round's note under the bar ("Round 3 · first to 10 points").
 */
function roundChip(s: Session, label: Child): HTMLElement {
  const open = getState().armed === 'roundinfo';
  const word = s.phase === 'gameOver' ? 'Game over' : s.ultimateRound && s.phase !== 'results' ? 'Ultimate Round' : `Round ${s.round}`;
  // 9ak.1 (2.37): the round chip no longer carries a target badge; the target chip sits beside the bar's buttons.
  return h('button', {
    class: open ? 'round-chip on' : 'round-chip',
    'aria-label': s.target !== null && s.phase !== 'gameOver' ? `${word}, first to ${s.target} points` : word,
    'aria-expanded': open ? 'true' : 'false',
    onclick: () => update({ armed: open ? null : 'roundinfo', menuOpen: false }),
  }, label);
}

/**
 * 9ak.1 (2.37): the gold "First to 10" chip in the top bar, once a target is agreed. A tap shows the round note.
 * On narrow phones the word "First to" hides (CSS `.tc-word`), so the chip keeps the number.
 */
function targetChip(s: Session): HTMLElement {
  const open = getState().armed === 'roundinfo';
  return h('button', {
    class: open ? 'target-chip on' : 'target-chip',
    'aria-label': `First to ${s.target} points`,
    'aria-expanded': open ? 'true' : 'false',
    onclick: () => update({ armed: open ? null : 'roundinfo', menuOpen: false }),
  }, icon('target'), h('span', { class: 'target-chip-text' }, h('span', { class: 'tc-word' }, 'First to '), String(s.target)));
}

/**
 * 9ak.1 (2.37): the menu as a floating card. The layer dims the table; a tap on the dim closes the menu.
 * Landscape (the rail, 9ak.6) moves the card to the right of the rail (CSS).
 */
function menuLayer(menu: HTMLElement): HTMLElement {
  return h('div', {
    class: 'menu-layer',
    onclick: (e: Event) => { if (e.target === e.currentTarget) update({ menuOpen: false, armed: null }); },
  }, menu);
}

/**
 * 9aj.5 (2.36): the small cream note under the bar; any tap closes it.
 * 9al.1 (2.37.1): it floats in a transparent full-screen layer (no dim), so the table never moves.
 */
function noteLayer(s: Session): HTMLElement {
  // 9aq.4 (2.39): "What happened", newest first, at most 6 lines. Times are worked out now, so it never ticks.
  const lines = recentLines(6);
  const now = Date.now();
  return h('div', { class: 'note-layer', onclick: () => update({ armed: null }) },
    h('div', { class: 'round-note' },
      `Round ${s.round} · ${s.target !== null ? `first to ${s.target} points` : 'no target'}`,
      lines.length ? h('div', { class: 'what-happened' },
        h('div', { class: 'what-title' }, 'What happened'),
        lines.map((l) => h('div', { class: l.strong ? 'what-line strong' : 'what-line' },
          h('span', { class: 'what-age' }, ageText(l.at, now)), ' ', l.text))) : null));
}

/** 9v.1: the Fast forward / Skip items, shown only while the game waits on computer players. */
export function fastForwardMenuItems(g: SavedGame): Child[] {
  if (!g.bots || !botsOnlyFor(g) || instantSkipping()) return [];
  return [
    fastForwardOn() ? null : h('button', { class: 'secondary', onclick: () => { update({ menuOpen: false }); startFastForward(); } }, 'Fast forward'),
    h('button', { class: 'secondary', onclick: () => { update({ menuOpen: false }); startSkip(); } }, 'Skip to end of round'),
  ];
}

/**
 * 2.31 (CODE.md 9aa Part B): with no cards left, Fast forward and Skip sit where the cards were.
 * Only the host in a network game (9v.5). While Fast forward is on the first button says Stop
 * fast forward; while a skip runs, only Stop. The ☰ menu keeps its items as before.
 */
function handFastItems(g: SavedGame): Child[] {
  if (g.net && !isHostSeat(g)) return [];
  if (instantSkipping() || fastForwardOn()) return []; // 2.32.2: while Fast forward is on, the bottom Stop button is the only control
  if (!g.bots || !botsOnlyFor(g)) return [];
  return [
    h('button', { class: 'secondary', onclick: () => startFastForward() }, 'Fast forward'),
    h('button', { class: 'secondary', onclick: () => startSkip() }, 'Skip to end of round'),
  ];
}

/** 9as.1 (3.2.2): the out-of-round controls, from one set of parts for the hand stage and the trick animation. */
interface OutOfRound {
  /** The hand area: Fast forward / Skip, or the hand I am watching. Null when neither applies. */
  hand: Child | null;
  /** Watch a hand and Stats (action row). */
  eye: HTMLElement | null;
  stats: HTMLElement | null;
}

/**
 * 9as.1 (3.2.2): out of the round (my hand empty), these controls stay on screen while a trick's cards fly to the
 * waste pile. Each sheet is drawn on every redraw, so its `seen` state never resets. Only the parts that apply.
 */
function outOfRoundParts(g: SavedGame, s: Session, v: PlayerView, lay: GameLayout): OutOfRound {
  const fastItems = v.myCount === 0 ? handFastItems(g) : [];
  const hand: Child | null = fastItems.length
    ? h('div', { class: 'hand-actions' }, ...fastItems)
    // 9an.3 (2.38, item 10): out and watching someone: their cards show where my hand was.
    : watchingBlock(s, v, { fit: lay.handH, width: lay.handW });
  return {
    hand,
    eye: watchEyeButton(s, v),
    stats: statsButton(s, v),
  };
}

/**
 * 3.3.2 (CODE.md 9ay.A item 3): the in-game pop-ups, built once per paint in gameScreen and drawn by every
 * game frame (the trick animation, my hand, the watch and out-of-round screens). A stage change can no longer
 * drop one (Remove, take cards and the Watch and Stats sheets used to vanish at each trick end). Each one goes
 * through layer(), so a redraw never replays its entrance.
 */
function popupStack(g: SavedGame): Child[] {
  const s = g.session;
  const who = ownSeat(g) ?? g.holder;
  const v = playerView(s, who);
  return [
    layer('take-status', ownSeat(g) ? takeStatus(s, v.me) : null),
    layer('take-prompts', takePrompts(s, v.me)),
    layer('take-controls', takeControls(s, v.me)),
    layer('watch-sheet', watchSheet(s, v)),
    layer('stats-sheet', statsSheet(s, v)),
    layer('watch-ask', watchAskCard(s, v)),
    layer('watch-pill', watchPill(s, v)),
    // CODE.md 9an.8: the host's "Remove from game" sheet (host only; it reads the armed state itself).
    layer('remove', g.net ? removeSheet(g) : null),
  ];
}

/** The pop-up stack for the frame being built: set by gameScreen before the stage runs, read by gameFrame. */
let framePopups: Child[] = [];

/**
 * 2.31 (CODE.md 9aa Part C item 3): the jokers chip and the hidden-deck chip, in the top bar while dealing.
 * Both are short (a number beside the icon) so they fit on a 320 px phone.
 */
function dealJokers(s: Session): HTMLElement {
  return h('span', { class: s.jokerRuleEnabled ? 'chip-info bar-chip gold' : 'chip-info bar-chip', 'aria-label': s.jokerRuleEnabled ? `${s.jokerTotal} jokers` : 'No jokers' },
    icon('joker'), s.jokerRuleEnabled ? String(s.jokerTotal) : '0');
}

/** 9aq.15 A2: the hidden-deck chip (its own slot, so the rail can count it). */
function dealHidden(s: Session): HTMLElement | null {
  return s.order.length <= 3
    ? h('button', { class: 'chip-info bar-chip', 'aria-label': `${s.order.length === 2 ? 2 : 1} hidden ${s.order.length === 2 ? 'decks' : 'deck'}: what is this?`, onclick: () => update({ rulesOpen: true, rulesTopic: 'Hidden decks' }) },
      icon('eyeoff'), String(s.order.length === 2 ? 2 : 1))
    : null;
}

/** 9aq.15 A2: the bar's buttons, by key. The rail's order is the order of importance (railFit keeps the first ones). */
type BarKey = 'menu' | 'mic' | 'voice' | 'round' | 'pause' | 'targetChip' | 'targetButton' | 'jokers' | 'hidden' | 'take';
const PORTRAIT_ORDER: BarKey[] = ['menu', 'mic', 'voice', 'round', 'pause', 'targetChip', 'targetButton', 'jokers', 'hidden', 'take'];
const RAIL_ORDER: BarKey[] = ['menu', 'mic', 'round', 'pause', 'take', 'targetChip', 'targetButton', 'jokers', 'hidden', 'voice'];

/**
 * 9aq.16 Fix 2: each bar button's width in px, as styles.css sets it. Icon buttons, the round chip and the
 * target button are 40; the jokers and hidden chips are 52 (36 when narrow); the target chip is 64 (44 when narrow,
 * where its word is hidden).
 */
function barWidth(k: BarKey, viewW: number): number {
  const narrow = viewW <= BAR_NARROW_MAX_W;
  if (k === 'targetChip') return narrow ? 44 : 64;
  if (k === 'jokers' || k === 'hidden') return narrow ? 36 : 52;
  return 40;
}

/** 9aq.16 Fix 2: the portrait bar's split: the first keys that fit (barFit) are shown, the rest overflow. */
function barKeysFit(viewW: number, keys: BarKey[]): { shown: BarKey[]; overflow: BarKey[] } {
  const n = barFit(viewW, keys.map((k) => barWidth(k, viewW)));
  return { shown: keys.slice(0, n), overflow: keys.slice(n) };
}

/** 9aq.15 A2: puts the rail's overflow shelf at the top of the game menu. */
function withShelf(menu: HTMLElement, shelf: HTMLElement | null): HTMLElement {
  if (shelf) menu.prepend(shelf);
  return menu;
}

/** 9v.1: the banner under the top bar while Fast forward or a skip runs, with Stop. */
function fastBanner(g: SavedGame): HTMLElement | null {
  if (g.net && g.net.role === 'join') {
    // 9v.5: a joining phone sees one line while the host's phone is skipping.
    return hostIsSkipping() ? h('div', { class: 'fast-banner', role: 'status' }, h('span', {}, 'Host is skipping to the end')) : null;
  }
  const note = skipNote();
  // 2.32.1: the Stop button lives only at the bottom, so the banner is text only.
  if (fastForwardOn()) return h('div', { class: 'fast-banner', role: 'status' }, h('span', {}, 'Fast forward on'));
  return note ? h('div', { class: 'fast-banner', role: 'status' }, h('span', {}, note)) : null;
}

function gameMenu(g: SavedGame): HTMLElement {
  const armed = getState().armed === 'endgame';
  return h('div', { class: 'panel menu' },
    ...fastForwardMenuItems(g),
    ...thinkMenuItems(),
    h('button', { class: 'secondary', onclick: () => update({ screen: 'home', menuOpen: false }) }, 'Home (game is kept)'),
    h('button', {
      class: armed ? 'danger' : 'secondary',
      onclick: () => {
        if (!armed) { update({ armed: 'endgame' }); return; }
        noteLeft(); update({ game: null, screen: 'home', menuOpen: false, armed: null, popups: [] });
      },
    }, armed ? 'Tap again to end the game' : 'End this game'),
  );
}

// ---------------------------------------------------------------------------
// Table pieces (public information only)
// ---------------------------------------------------------------------------

export function seatStrip(s: Session, v: PlayerView, opts: { highlight?: PlayerId | null; onTap?: (id: PlayerId) => void; tapLabel?: string; disabled?: readonly PlayerId[] } = {}): HTMLElement {
  return h('div', { class: 'seat-strip' }, s.order.map((id) => {
    const p = v.players.find((x) => x.id === id)!;
    const out = p.place !== null;
    const cls = ['seat-chip', id === opts.highlight ? 'turn' : '', out ? 'out' : '', opts.onTap ? 'tappable' : ''].join(' ');
    const inner: Child[] = [
      h('span', { class: 'seat-name' }, p.sessionName),
      h('span', { class: 'seat-count' }, out ? `${ordinal(p.place!)}` : [String(p.cardCount), h('span', { class: 'mini-back', 'aria-hidden': 'true' })]),
      id === s.dealer && s.phase === 'dealing' ? h('span', { class: 'seat-tag' }, 'Deals') : null,
      p.isHost ? h('span', { class: 'seat-host', 'aria-label': 'Host' }, '★') : null,
    ];
    return opts.onTap
      ? h('button', { class: cls, 'data-seat': id, disabled: opts.disabled?.includes(id) ?? false, 'aria-label': `${opts.tapLabel ?? ''} ${p.sessionName}`.trim(), onclick: () => opts.onTap!(id) }, inner)
      : h('div', { class: cls, 'data-seat': id }, inner);
  }));
}

/** Who sits at the bottom of the table: this phone's player, or (one phone) whoever holds it. */
function bottomSeat(g: SavedGame, holder: PlayerId): PlayerId {
  return ownSeat(g) ?? holder;
}

/**
 * The table during play: players around it and this trick's cards in front of
 * them. The last trick is a small stack in the felt's corner (CODE.md 9x.2 rule 3).
 */
function trickArea(s: Session, g: SavedGame, v: PlayerView, bottom: PlayerId, highlight: PlayerId | null, lay: GameLayout, meLabel?: Child): Child {
  const plays = g.trickLog;
  const table = roundTable(s, v, {
    bottom: bottomSeat(g, bottom),
    highlight,
    meLabel,
    plays,
    newFrom: shownTrickCount,
    waste: wastePile(v.wastePileCount),
    ledSuit: v.ledSuit,
    you: ownSeat(g) !== null,
    box: lay.box,
    last: g.lastTrick ? lastCorner(s, g.lastTrick) : null,
    lastSlap: !!g.lastTrick?.slap,
  });
  shownTrickCount = plays.length;
  return table;
}

/** The finished trick on the felt while its cards move (see TrickAnim). */
function trickFinishStage(g: SavedGame, a: TrickAnim): Child {
  const s = g.session;
  const v = publicView(s);
  // 9bw.V item 3 (5.2.1): a slap's scene sent the cards to the slapped seat, so the felt is empty after it.
  const plays = a.slapDone ? [] : a.plays;
  const waste = Math.max(0, v.wastePileCount - (a.slapped ? 0 : plays.length));
  const last = plays.length - 1;
  const firstDraw = shownTrickCount !== -1;
  shownTrickCount = -1;
  const lay = stageLayout(true, 52);
  const who = ownSeat(g) ?? g.holder;
  const pv = playerView(s, who);
  const table = roundTable(s, v, {
    bottom: bottomSeat(g, g.holder),
    highlight: a.slapped,
    plays,
    newFrom: firstDraw ? last : plays.length,
    waste: wastePile(waste),
    you: ownSeat(g) !== null,
    box: lay.box,
  });
  // 2.34.6 (CODE.md 9ah.1): the round's last trick stays until tapped; the whole table is the button.
  // 9bw.V item 3 (5.2.1): "Tap to see the results" shows only in the final stage 'tap'.
  const tapToGo = a.final && a.end === 'tap' && !a.tapped;
  // 9as.1 (3.2.2): out of the round, Watch, Stats, Fast forward / Skip and their sheets stay up during the animation.
  const out = outOfRoundParts(g, s, pv, lay);
  const action: Child = out.eye || out.stats ? h('div', { class: 'action-row' }, out.eye, out.stats) : null;
  return gameFrame(lay, {
    table: tapToGo
      ? h('div', {
        class: 'final-trick', role: 'button', tabindex: '0', 'aria-label': 'See the results',
        onclick: () => tapFinalTrick(a),
        onkeydown: (e: Event) => { const k = (e as KeyboardEvent).key; if (k === 'Enter' || k === ' ') tapFinalTrick(a); },
      }, table, h('p', { class: 'hint center final-hint' }, 'Tap to see the results'))
      : table,
    hand: out.hand ?? handBlock(s, pv, null, { head: false, fit: lay.handH, width: lay.handW }),
    action,
    // 9am.1 (2.37.2): while only computer players can move there is nothing to protect, so no block:
    // a finger reaches Stop fast forward, Fast forward / Skip and ☰ during the animations.
    // 3.0.6 (9ar.1 D): the take-cards sheet stays open while the last trick flies to the pile
    // (the animation stage used to leave it out, so it vanished until the trick ended).
    // 9as.1 (3.2.2): with my hand empty nothing of mine can be played, so there is nothing to protect: no block.
    extra: [
      tapToGo || pv.myCount === 0 || (g.bots && botsOnlyFor(g)) ? null : h('div', { class: 'anim-block', 'aria-hidden': 'true' }),
    ],
  });
}

/** Slide the trick's cards to the waste pile, or into the slapped player's seat. */
function flyTrick(a: TrickAnim, done: () => void): void {
  const target = a.slapped ? document.querySelector(`[data-seat="${a.slapped}"]`) : document.querySelector('.round-table .waste-pile');
  const cards = Array.from(document.querySelectorAll<HTMLElement>('.round-table .trick-play'));
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('animate' in HTMLElement.prototype);
  if (!target || !cards.length || still) { window.setTimeout(done, 250); return; }
  const b = target.getBoundingClientRect();
  cards.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (r.left + r.width / 2);
    const dy = b.top + b.height / 2 - (r.top + r.height / 2);
    el.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.25}px, ${dy * 0.25 - 12}px) scale(0.9)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.35)`, opacity: 0.15 },
      ],
      { duration: trickMs(TRICK_FLY_MS), delay: i * 45, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' },
    );
  });
  window.setTimeout(done, trickMs(TRICK_FLY_MS) + cards.length * 45 + 60);
}

/**
 * 9bw.V item 3 (5.2.1): the player taps "Tap to see the results": the final stage moves on (driveFinal).
 * (5.2.0 held the trick for this tap before its pop-ups; that is gone.)
 */
function tapFinalTrick(a: TrickAnim): void {
  if (trickAnim !== a || a.tapped) return;
  a.tapped = true;
  update({});
}

/** 9bw.V item 3 (5.2.1): the pop-up may show now. In a round's last trick, only the batch's pop-ups up to last place, in 'last'. */
function trickShowsPopup(p: Popup): boolean {
  const a = trickAnim;
  if (!a) return true;
  if (!a.final) return a.step === 'wait';
  const q = getState().popups;
  const i = q.indexOf(p);
  const j = a.lastPop ? q.indexOf(a.lastPop) : -1;
  return a.end === 'last' && i >= 0 && j >= i;
}

/** The pop-up the page shows at the top of the queue now (null: none, or the trick's stage keeps it back). */
function topPopup(): Popup | undefined {
  const p = getState().popups[0];
  return p && trickShowsPopup(p) ? p : undefined;
}

/**
 * 9bw.F (5.1.0): the slap scene of a trick. The slapping card (the trick's last) flies from its hand or seat to the
 * middle, the burst goes off, and every card of the trick goes to the slapped seat, which rocks. A full slap holds
 * at its last moment until its pop-up closes. Every phone starts the scene at the host's time (a.at).
 * If the page has no place to draw from, the trick uses the old animation instead.
 */
function startSlapScene(a: TrickAnim): void {
  const felt = document.querySelector<HTMLElement>('.round-table');
  const keys = a.plays.map((_, i) => `${a.base}:${i}`);
  const els = keys.map((k) => document.querySelector<HTMLElement>(`[data-fx-key="${k}"]`));
  const lastRect = els.length ? cardRectOf(els[els.length - 1] ?? null) : null;
  const slapped = a.slapped;
  const target = slapped ? rectOf(document.querySelector(`[data-seat="${slapped}"]`)) : null;
  if (!felt || !lastRect || !target || !a.slapFrom || !a.slapper || !slapped) {
    a.pace = null;
    a.step = a.tapped ? 'fly' : 'hold';
    return;
  }
  const feltRect = felt.getBoundingClientRect();
  const geo = cardGeo(feltRect, lastRect.w);
  const turn = (el: HTMLElement | null): number => (parseFloat(el ? getComputedStyle(el).getPropertyValue('rotate') : '') || 0) * (Math.PI / 180);
  const pieces: Piece[] = a.plays.map((p, i) => {
    const el = els[i] ?? null;
    const r = cardRectOf(el);
    const place: Place = r ? placeOf(r, geo, turn(el)) : { x: 0, y: 0, r: 0, s: 0.62 };
    return { id: p.card === 'joker' ? 'joker' : p.card, ...place };
  });
  const s = getState().game?.session;
  const names = (id: PlayerId): string => (s ? nameOf(s, id) : '');
  const slapOpts: SfxOpts | undefined = a.slapClip ? { clip: a.slapClip } : undefined;
  const last = keys.length - 1;
  fxHide(keys[last]!);
  a.started = true;
  a.step = 'slam';
  const rate = quickMode() ? 2 : 1;
  const elapsed = Math.max(0, (hostClock() - a.at) / 1000);
  playSlap({
    theme: currentTheme(),
    pace: a.pace!,
    geo,
    trick: pieces,
    from: { ...placeOf(a.slapFrom, geo, 0), seat: a.slapFrom.seat },
    target: placeOf(target, geo, 0),
    plate: `${names(a.slapper)} slapped ${names(slapped)}`,
    font: getComputedStyle(document.documentElement).getPropertyValue('--t-font-body') || 'sans-serif',
    // 9bw.V item 3 (5.2.1): the scene plays to its end; nothing holds it (the final stage comes after it).
    onHit: () => { if (trickAnim === a) sfx('slap', 0, slapOpts); },
    onFly: () => {
      if (trickAnim !== a) return;
      for (let i = 0; i < last; i++) fxHide(keys[i]!);
      sfx('pickUp');
    },
    onRock: () => { document.querySelector(`[data-seat="${slapped}"]`)?.classList.add('seat-hit'); },
    onEnd: () => {
      // Deferred a tick: a scene can end inside another draw or a tap, and the page is redrawn after it.
      window.setTimeout(() => {
        keys.forEach((k) => fxShow(k));
        if (trickAnim !== a) return;
        // 9bw.V item 3: a round's last trick stays on the stage; its cards are at the slapped seat (the felt is empty).
        if (a.final) { a.slapDone = true; update({}); return; }
        trickAnim = null;
        shownTrickCount = 0;
        const g0 = getState().game;
        eventSounds(a.after, false, (g0 && ownSeat(g0)) || undefined, a.egg);
        update({});
      }, 0);
    },
  }, rate, elapsed * rate);
}

/** 9bw.V item 3 (5.2.1): the quick play of the final stage (no tap): Fast forward, Skip, or a host's skip. */
function finalQuick(): boolean {
  return fastForwardOn() || skipping() || instantSkipping() || hostIsSkipping();
}

/**
 * 9bw.V item 3 (5.2.1): the end of a round's last trick, in the order of finalstage.ts: the trick (its hold, or its slap
 * scene, which runs before this), then 'last' (the batch's pop-ups up to last place, over the table, and last place's
 * scene), then 'win' (the winner over the table), then 'tap' (the trick's cards fly on the tap, then the results).
 */
function driveFinal(a: TrickAnim): void {
  if (a.end === 'tap' && a.tapped) a.end = 'done';
  if (a.end === 'done') {
    if (!a.flying) {
      a.flying = true;
      if (!a.slapDone) sfx(a.slapped ? 'pickUp' : 'trickDone');
      flyTrick(a, () => {
        if (trickAnim !== a) return;
        trickAnim = null;
        shownTrickCount = 0;
        update({});
      });
    }
    return;
  }
  if (a.end === 'tap') return;
  if (a.end === 'win' && bigActive()) return;
  // The slap scene (if any) is playing: its end sets slapDone and redraws.
  if (a.pace && a.slapped && !a.slapDone) return;
  // Hold the trick on the felt first (no hold for a slap scene, none under an instant Skip).
  if (!a.holdDone && !(a.pace && a.slapped)) {
    if (instantSkipping()) a.holdDone = true;
    else {
      if (a.timer === null) {
        a.timer = window.setTimeout(() => { a.timer = null; a.holdDone = true; update({}); }, trickMs(TRICK_HOLD_MS));
      }
      return;
    }
  }
  const next = nextFinalEnd(a.end, {
    popupsLeft: !!a.lastPop && getState().popups.includes(a.lastPop),
    winnerPending: winPending !== null,
    quick: a.quick || finalQuick(),
  });
  if (next === a.end) return;
  if (a.end === 'none' && !instantSkipping()) {
    // The round-end sounds play once, when the final stage starts (not after the tap).
    const g0 = getState().game;
    eventSounds(a.after, false, (g0 && ownSeat(g0)) || undefined, a.egg);
  }
  if (next === 'last') {
    // 9bw.V item 6: a sheet open at the round's end (Stats, Watch, Target...) closes, so last place is seen over the table.
    // 9bw.W item 3 (5.2.1): the Last trick sheet closes with the others.
    if (getState().armed !== null || getState().lastOpen) update({ armed: null, lastOpen: false });
  }
  a.end = next;
  window.setTimeout(() => { if (trickAnim === a) update({}); }, 0);
}

function driveTrickAnim(): void {
  const a = trickAnim;
  if (!a) return;
  // 9bw.G (5.1.0): a joker's scene plays first, and the trick's end waits for it.
  if (jokerRunning()) return;
  // 9bw.F (5.1.0), 9bw.V (5.2.1): a slap with a pace plays as one scene. It runs to its end (no pop-up waits for it).
  if (a.pace && a.slapped && !a.started) startSlapScene(a);
  if (a.pace && a.slapped && a.started && !a.slapDone) return;
  if (a.final) { driveFinal(a); return; }
  if (a.step === 'hold' && a.timer === null) {
    a.timer = window.setTimeout(() => {
      a.timer = null;
      if (trickAnim !== a) return;
      const slapOpts: SfxOpts | undefined = a.slapClip ? { clip: a.slapClip } : undefined;
      if (a.slapped && a.slapPopup && getState().popups.includes(a.slapPopup)) { a.step = 'wait'; sfx('slap', 0, slapOpts); }
      else { a.step = 'fly'; if (a.slapped) sfx('slap', 0, slapOpts); }
      update({});
    }, trickMs(TRICK_HOLD_MS));
  } else if (a.step === 'wait' && !(a.slapPopup && getState().popups.includes(a.slapPopup))) {
    a.step = 'fly';
    window.setTimeout(() => { if (trickAnim === a) update({}); }, 0);
  } else if (a.step === 'fly' && !a.flying) {
    a.flying = true;
    sfx(a.slapped ? 'pickUp' : 'trickDone');
    flyTrick(a, () => {
      if (trickAnim !== a) return;
      trickAnim = null;
      shownTrickCount = 0;
      const g0 = getState().game;
      eventSounds(a.after, false, (g0 && ownSeat(g0)) || undefined, a.egg);
      update({});
    });
  }
}

/** Words for who played what in the last trick (for screen readers). */
function lastLabel(s: Session, t: LastTrick): string {
  return `Last trick: ${t.plays.map((p) => `${nameOf(s, p.player)} ${p.label}`).join(', ')}${t.slap ? `. ${nameOf(s, t.slap.slapper)} slapped ${nameOf(s, t.slap.slapped)}` : ''}`;
}

/**
 * The last trick in the table's bottom-left corner (2.29): tap it to see it big. The slapped player's card is ringed.
 * 2.31 (CODE.md 9aa Part D): each card sits `--step` further along (set by the table, table.ts lastStyle), so
 * each card's corner number and suit show; the slap mark sits just past the top card.
 */
function lastCorner(s: Session, t: LastTrick): Child {
  return h('button', { class: 'lt-corner', 'aria-label': `${lastLabel(s, t)}. Tap to see it big`, onclick: () => update({ lastOpen: true }) },
    h('span', { class: 'lt-label', 'aria-hidden': 'true' }, 'last'),
    t.plays.map((p: TrickPlay, i) => {
      const el = cardFaceFromId(p.card, `tiny-card lt-card${t.slap?.slapped === p.player ? ' slapped' : ''}`);
      el.style.setProperty('--i', String(i));
      el.setAttribute('aria-hidden', 'true');
      return el;
    }),
    t.slap ? h('span', { class: 'lt-slap', 'aria-hidden': 'true', style: `left:calc(${t.plays.length - 1} * var(--step, 0px) + 3.6 * var(--u, 11px) + 2px)` }, icon('hand')) : null,
  );
}

/** The last trick, big, on a sheet (2.29): from the corner of the table. */
function lastSheet(s: Session, t: LastTrick, seen: boolean): HTMLElement {
  const close = (): void => update({ lastOpen: false });
  return h('div', { class: seen ? 'overlay seen' : 'overlay', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: seen ? 'sheet last-sheet seen' : 'sheet last-sheet', role: 'dialog', 'aria-label': 'Last trick', 'data-scroll': 'last' },
      h('div', { class: 'sheet-head' }, h('h2', null, 'Last trick'), h('button', { class: 'ghost', onclick: close }, 'Close')),
      h('div', { class: 'last-big' }, t.plays.map((p: TrickPlay) => h('div', { class: 'last-big-item' },
        cardFaceFromId(p.card, 'last-big-card'),
        h('span', { class: t.slap?.slapped === p.player ? 'slapped-name' : '' }, nameOf(s, p.player))))),
      t.slap ? h('p', { class: 'muted small center' }, `${nameOf(s, t.slap.slapper)} slapped ${nameOf(s, t.slap.slapped)}`) : null,
    ),
  );
}

/** True when a body is (or holds) a fixed game frame, so the screen must not scroll (2.29). */
function hasFrame(c: Child): boolean {
  // 9ak.4 (2.37): the results screen B is a framed column too (its own scrolling body and fixed footer).
  if (c instanceof HTMLElement) return c.classList.contains('game-frame') || c.classList.contains('results-frame');
  if (Array.isArray(c)) return (c as readonly Child[]).some(hasFrame);
  return false;
}

/** The sizes of a stage's rows for this window (layout.ts). `bar` is the action bar's height (CODE.md 9x.2). */
export function stageLayout(hasHand: boolean, bar: number): GameLayout {
  return gameLayout(viewSize().w, viewSize().h, { hand: hasHand, bar });
}

/**
 * One fixed game screen (CODE.md 9x.2, 2.29): the table row takes what is left,
 * the hand row has the height `lay` gives it, and the action bar sits at the
 * bottom. `extra` panels float over the bottom of the table and scroll inside
 * themselves, so they never push the rows.
 */
export function gameFrame(lay: GameLayout, parts: { table: Child; hand?: Child; action?: Child; extra?: Child; extraAt?: 'top' | 'bottom' }): HTMLElement {
  // 2.31 (CODE.md 9aa Part C item 5): `extraAt: 'top'` moves the floating panels to the top of the table (round start: the target row).
  // 2.34.5 (CODE.md 9ag.3 fix 3): the 😂 button lives outside the frame; in landscape it sits at the top of the
  // action column, so it needs the column's size.
  const root = document.documentElement;
  root.style.setProperty('--side-w', `${lay.sideW.toFixed(1)}px`);
  root.style.setProperty('--hand-h', `${lay.handH.toFixed(1)}px`);
  if (lay.landscape && lay.sideW > 0) root.dataset['side'] = '1'; else delete root.dataset['side'];
  // 9ak.6 (2.37): the rail (landscape phones): the top bar is a column down the left.
  if (lay.rail) root.dataset['rail'] = '1'; else delete root.dataset['rail'];
  // 9al.5 (2.37.1): the reactions sheet sits above the action row (CSS reads --bar-h on the root).
  root.style.setProperty('--bar-h', `${lay.barH.toFixed(1)}px`);
  // 9ar.3 (Q): after the draw, the table is measured and scaled to its slot (fit.ts).
  scheduleTableFit();
  return h('div', { class: 'game-frame', style: `--hand-h:${lay.handH.toFixed(1)}px;--bar-h:${lay.barH.toFixed(1)}px;--side-w:${lay.sideW.toFixed(1)}px` },
    h('div', { class: 'game-table-slot' }, parts.table,
      // 3.3.2 (9ay.A): the pop-up stack goes after the stage's own panels, so it is on top and never left out.
      // 9bw.X item 1 (5.2.2): with a sheet open (Stats, Watch...), the panel layer rises above the scene canvas (25).
      parts.extra || framePopups.length ? h('div', { class: `${parts.extraAt === 'top' ? 'game-extra at-top' : 'game-extra'}${sheetOpenNow() ? ' has-sheet' : ''}`, 'data-scroll': 'extra' }, parts.extra, ...framePopups) : null),
    h('div', { class: 'game-hand-slot' }, parts.hand ?? null),
    // 9al.5 (2.37.1): 😂 is the first item of the action row (portrait, tablet); the rail keeps its own floating one.
    // 2.32.2: while Fast forward is on, the one Stop button sits here on every screen (pop-ups and tricks don't hide it).
    h('div', { class: 'game-action-slot' },
      lay.rail ? null : reactionsToggle(true),
      h('div', { class: 'action-main' }, fastForwardOn()
        ? h('button', { class: 'secondary big', onclick: () => stopFastForward() }, 'Stop fast forward')
        : parts.action ?? null)));
}

// ---------------------------------------------------------------------------
// Table stage: dealing, round start, results, game over
// ---------------------------------------------------------------------------

function tableStage(g: SavedGame): Child {
  const s = g.session;
  switch (s.phase) {
    case 'dealing': return dealingStage(g);
    case 'reshuffle': return reshuffleStage(g);
    case 'swap':
    case 'cardCheck': // 2.20: the wait and new-hand screens come from netRoundStart
    case 'reactionTap': return roundStartScreen(g) ?? h('p', null, 'Waiting…');
    case 'leadNotice': return noticeStage(g);
    case 'chooseLeader': return chooseLeaderStage(g);
    case 'chooseDealer': return chooseDealerStage(g);
    case 'results': return resultsStage(g);
    case 'gameOver': return gameOverStage(g);
    case 'playing': return playHandoffStage(g);
  }
}

export function dealingStage(g: SavedGame): Child {
  const s = g.session;
  const v = publicView(s);
  const d = v.deal!;
  const dealer = s.dealer;
  const notStarted = d.mode === 'auto' && d.nextSeat === null;
  const manual = d.mode === 'manual';
  const total = s.order.reduce((n, id) => n + (v.players.find((p) => p.id === id)?.cardCount ?? 0), 0) + d.remaining;
  // Network game or single player: only the dealer's phone deals; the others watch.
  const seat = ownSeat(g);
  const watching = !!seat && seat !== dealer;
  const tap = watching ? undefined : notStarted
    ? (id: PlayerId) => send([{ type: 'autoDealStart', by: dealer, firstSeat: id }])
    : manual
      ? (id: PlayerId) => send([{ type: 'manualDealCard', by: dealer, seat: id }])
      : undefined;
  // 2.31 (CODE.md 9aa Part C item 4): the jokers and hidden-deck chips moved to the top bar (dealChips),
  // so the deal bar holds two rows: the hint and the deal buttons. Portrait: 76 px (was 92 with the chips).
  // 2.34 fix: on a phone the deal bar (hint + Manual/Auto/Deal all) needs about 88px to stay whole.
  const lay = stageLayout(false, viewSize().w > viewSize().h ? 64 : 88);
  if (shuffling()) {
    return gameFrame(lay, {
      table: roundTable(s, v, {
        bottom: bottomSeat(g, dealer),
        dealer,
        box: lay.box,
        middle: h('div', { class: 'deck shuffling', 'aria-label': 'Shuffling' },
          [0, 1, 2].map((k) => h('div', { class: 'card-back l', style: `--k:${k}` })),
          [0, 1, 2].map((k) => h('div', { class: 'card-back r', style: `--k:${k}` })),
        ),
      }),
      action: h('div', { class: 'deal-bar' }, h('p', { class: 'hint center' }, `${nameOf(s, dealer)} shuffles`)),
    });
  }
  const setMode = (mode: 'auto' | 'manual'): void => { if (mode !== d.mode) send([{ type: 'setDealMode', by: dealer, mode }]); };
  const hint = watching ? (notStarted || manual ? `${nameOf(s, dealer)} is dealing` : 'Dealing…')
    : notStarted ? `${seat ? 'You' : nameOf(s, dealer)}: tap who gets the first card` : manual ? 'Tap a name to deal' : 'Dealing…';
  return gameFrame(lay, {
    table: roundTable(s, v, {
      bottom: bottomSeat(g, dealer),
      dealer,
      highlight: manual || notStarted ? null : d.nextSeat,
      onTap: tap,
      tapLabel: notStarted ? 'First card to' : 'Deal a card to',
      disabled: manual && s.deal ? lockedSeats(s.deal) : [],
      box: lay.box,
      middle: h('div', { class: 'deck', id: 'deck', 'aria-label': `${d.remaining} of ${total} cards left to deal` },
        h('div', { class: 'card-back' }), h('div', { class: 'card-back' }), h('div', { class: 'card-back top' }),
        h('span', { class: 'deck-count' }, String(d.remaining))),
    }),
    action: h('div', { class: 'deal-bar' },
      h('p', { class: 'hint center' }, hint),
      notStarted || watching ? null : h('div', { class: 'seg', role: 'group', 'aria-label': 'Deal mode' },
        h('button', { class: manual ? 'seg-btn on' : 'seg-btn', 'aria-pressed': manual ? 'true' : 'false', onclick: () => setMode('manual') }, icon('hand'), ' Manual'),
        h('button', { class: manual ? 'seg-btn' : 'seg-btn on', 'aria-pressed': manual ? 'false' : 'true', onclick: () => setMode('auto') }, icon('play'), ' Auto'),
        !manual ? h('button', { class: 'seg-btn', onclick: () => send([{ type: 'autoDealAll', by: dealer }]) }, 'Deal all') : null,
      )),
  });
}

/**
 * 2.30 (CODE.md 9y.3): a notice about who leads, over the table. It stays until
 * this phone's person taps OK. Play waits for every person (CODE.md 9y.1).
 */
export function noticeStage(g: SavedGame): Child {
  const s = g.session;
  const v = publicView(s);
  const notice = s.notice!;
  const seat = ownSeat(g);
  const me = seat ?? g.holder; // a one-phone game: whoever holds the phone taps
  const seenByMe = s.noticeSeen.includes(me);
  // Persons who still have to tap OK (waitForAll only; a shared phone needs one tap).
  const waiting = s.waitForAll ? s.order.filter((p) => !s.players.find((x) => x.id === p)?.computer && !s.noticeSeen.includes(p)) : [];
  const lay = stageLayout(false, 52);
  return gameFrame(lay, {
    table: [
      roundTable(s, v, { bottom: bottomSeat(g, me), you: seat !== null, box: lay.box }),
      seenByMe ? null : h('div', { class: 'notice-overlay' }, noticeCard(s, notice, () => send([{ type: 'seenNotice', by: me }]))),
    ],
    action: seenByMe && waiting.length ? h('p', { class: 'hint center wait-line' }, `Waiting for ${joinNames(waiting.map((p) => nameOf(s, p)))}`) : null,
  });
}

/** The notice card's words and its OK button (CODE.md 9y.1). The suit is never named. */
function noticeCard(s: Session, n: LeadNotice, onOk: () => void): HTMLElement {
  const who = (ids: readonly PlayerId[]): string => joinNames(ids.map((id) => nameOf(s, id)));
  let title: string;
  let text: string;
  let times: HTMLElement | null = null;
  switch (n.kind) {
    case 'missingOne':
      title = `${who(n.players)} is missing a suit`;
      text = `${who(n.players)} leads first.`;
      break;
    case 'missingMany':
      title = `${who(n.players)} are missing a suit`;
      text = 'Reaction Tap comes next.';
      break;
    case 'tapIntro':
      title = 'Reaction Tap';
      text = `${who(n.players)} play Reaction Tap. Tap when the screen turns green. The slowest leads first.`;
      break;
    case 'tapResult':
      title = `${who(n.leader ? [n.leader] : [])} leads first`;
      text = 'Slowest in Reaction Tap';
      times = h('p', { class: 'small center' }, n.players.map((id) => {
        const t = n.times?.[id];
        return `${nameOf(s, id)} ${t?.falseStart ? 'tapped too soon' : `${t?.ms ?? '?'} ms`}`;
      }).join(' · '));
      break;
    case 'tapTie':
      title = `${who(n.players)} tap again`;
      text = 'A tie in Reaction Tap.';
      break;
  }
  return h('section', { class: 'panel notice-card', role: 'dialog', 'aria-label': title },
    h('h2', { class: 'center notice-title' }, title),
    h('p', { class: 'center' }, text),
    times,
    h('button', { class: 'big', onclick: onOk }, 'OK'),
  );
}

/**
 * 9ad.3 (2.34): one-phone game only: the round (its previous-round record) whose winner tapped
 * "Show my cards". Keyed to that record, so a new round or a new game starts hidden again.
 */
let leaderPeek: object | null = null;

export function chooseLeaderStage(g: SavedGame): Child {
  return seatPickStage(g, 'leader');
}

/** 9ar.2 (L): the winner of the last round picks who shuffles and deals, at the table. */
export function chooseDealerStage(g: SavedGame): Child {
  return seatPickStage(g, 'dealer');
}

/** The round table pick: the winner taps a seat (leads, or deals). Everyone else waits, see netscreens. */
function seatPickStage(g: SavedGame, kind: 'leader' | 'dealer'): Child {
  const s = g.session;
  const v = publicView(s);
  const winner = s.previous!.winner;
  // 9ad.3 (2.34): the winner sees their own cards before picking who leads.
  // One-phone game: everyone can see the screen, so the cards stay hidden until "Show my cards".
  const mine = ownSeat(g) === winner;
  const oneOwnPhone = ownSeat(g) === null;
  const showHand = mine || (oneOwnPhone && leaderPeek === s.previous);
  const lay = stageLayout(showHand, 52);
  const verb = kind === 'leader' ? 'who leads?' : 'who deals?';
  const question = h('h2', { class: 'center' }, `${ownSeat(g) ? 'You' : nameOf(s, winner)}: ${verb}`);
  const pick = (id: PlayerId): SessionAction => (kind === 'leader'
    ? { type: 'chooseLeader', by: winner, leader: id }
    : { type: 'chooseDealer', by: winner, dealer: id });
  return gameFrame(lay, {
    table: roundTable(s, v, { bottom: bottomSeat(g, winner), you: ownSeat(g) !== null, onTap: (id) => send([pick(id)]), tapLabel: kind === 'leader' ? 'Leads:' : 'Deals:', box: lay.box }),
    hand: showHand ? handBlock(s, playerView(s, winner), null, { head: false, fit: lay.handH, width: lay.handW }) : undefined,
    action: oneOwnPhone && !showHand
      ? h('div', { class: 'row round-buttons' }, question,
        h('button', { class: 'secondary', onclick: () => { leaderPeek = s.previous ?? null; update({}); } }, 'Show my cards'))
      : question,
  });
}

// ---------------------------------------------------------------------------
// Looking at hands before the round (pass the phone round)
// ---------------------------------------------------------------------------

/** P1: pass the phone: phone and arrow, the name big, one "I'm X" button. */
export function handoffBlock(name: string, onGo: () => void, opts: { compact?: boolean; note?: string | null } = {}): HTMLElement {
  return h('div', { class: opts.compact ? 'handoff compact' : 'handoff', 'aria-label': `Pass the phone to ${name}` },
    h('div', { class: 'handoff-icon' }, icon('phone'), icon('arrow')),
    opts.note ? h('p', { class: 'muted small' }, opts.note) : null,
    h('h1', { class: 'handoff-name' }, name),
    h('button', { class: 'big', onclick: onGo }, icon('eye'), ` I'm ${name}`),
  );
}

function lookHandoffStage(g: SavedGame): Child {
  const s = g.session;
  const who = nameOf(s, g.holder);
  return gameFrame(stageLayout(false, 0), {
    table: h('div', { class: 'frame-col' },
      handoffBlock(who, () => update({ game: { ...g, stage: 'hand' } })),
      h('button', { class: 'ghost', onclick: () => update({ game: { ...g, stage: 'table' } }) }, 'Back to the table')),
  });
}

function lookHandStage(g: SavedGame): Child {
  const s = g.session;
  const v = playerView(s, g.holder);
  const next = nextClockwise(s, g.holder);
  const lay = stageLayout(true, 0);
  return gameFrame(lay, {
    table: h('div', { class: 'frame-col' },
      h('h2', { class: 'center' }, `${nameOf(s, v.me)}'s cards`),
      h('button', { class: 'big', onclick: () => update({ game: { ...g, stage: 'handoff', holder: next } }) },
        `Hide · pass to ${nameOf(s, next)}`),
      h('button', { class: 'ghost', onclick: () => update({ game: { ...g, stage: 'table' } }) }, 'Hide · back to the table')),
    hand: handBlock(s, v, null, { head: false, fit: lay.handH, width: lay.handW }),
  });
}

// ---------------------------------------------------------------------------
// Play
// ---------------------------------------------------------------------------

function playHandoffStage(g: SavedGame): Child {
  const s = g.session;
  const v = publicView(s);
  const asked = takeHolder(s);
  const actor = asked ?? actorOf(s) ?? g.holder;
  const who = nameOf(s, actor);
  const choosing = !asked && v.pendingFinalTwo === actor;
  const lay = stageLayout(true, 52);
  return gameFrame(lay, {
    table: trickArea(s, g, v, actor, actor, lay),
    hand: handoffBlock(who, () => update({ game: { ...g, stage: 'hand', holder: actor } }), { compact: true }),
    action: choosing || asked ? h('p', { class: 'hint center' }, choosing ? 'Pick up or forfeit' : `For ${who} only`) : null,
  });
}

/**
 * A player's hand. With `onTap`, legal cards are lit and tappable (during play).
 * `opts.all` makes every card tappable (hidden swap); `opts.picked` marks cards
 * as raised; `opts.mark` puts a star on them instead (new cards after a swap).
 */
/**
 * 9ai.6 (2.36) / 9aj.4 (2.36): the words for your name pill on your turn: "Your turn · lead", "Your turn · play a ♥".
 * The pill sits on the table (it used to be a separate pill above the hand).
 */
function turnLabel(s: Session, v: PlayerView): Child {
  const led = v.ledSuit;
  let label: Child = 'Your turn';
  if (v.trick.length === 0 && !jokerLed(s)) label = 'Your turn · lead';
  else if (led && v.myHand.some((c) => c.kind === 'standard' && c.suit === led)) {
    const red = led === 'hearts' || led === 'diamonds';
    label = ['Your turn · play a ', h('span', { class: red ? 'play-red' : '' }, SUIT_SYMBOL[led])];
  }
  return label;
}

/** 9ai.6 (2.36): the phone buzzes once when a turn comes to this player (where it can, with sound effects on). */
let lastTurnKey = '';
function buzzForTurn(g: SavedGame, v: PlayerView): void {
  const key = `${g.session.round}:${g.trickLog.length}:${v.me}`;
  if (key === lastTurnKey) return;
  lastTurnKey = key;
  if (soundSettings().sfxOn) navigator.vibrate?.(60);
}

export function handBlock(
  s: Session,
  v: PlayerView,
  onTap: ((c: Card) => void) | null,
  opts: { picked?: ReadonlySet<string>; all?: boolean; mark?: boolean; head?: boolean; fit?: number; width?: number; yourTurn?: boolean } = {},
): HTMLElement {
  // 3.3.2 (9ay.B): my set-aside jokers come last, dimmed and locked (they still count, never playable).
  const aside = new Set(v.myAside.map((c) => c.id));
  const hand = [...sortHand(v.myHand), ...v.myAside];
  // The fanned hand (CODE.md 9u Part D): card size and place from the phone's width (portrait only).
  // CODE.md 9w.5: the hand uses the window's width (not the 520 px menu column); in landscape the cards fit the shorter hand area.
  const landscape = viewSize().w > viewSize().h;
  // 2.29: the hand fits its fixed row (`fit`), one row up to 15 cards; its width comes from the stage's layout.
  const width = opts.width ?? Math.min(viewSize().w, 1100) - 12;
  // 2.34.5 (CODE.md 9ag.3 fix 1): the fan fits the hand slot's real width and height; cards get smaller when needed.
  const fan = landscape
    ? fitFan(hand.length, width, opts.fit ?? handH(viewSize().w, viewSize().h), true)
    // Portrait: the 😂 button reaches 6 px up into the hand row, so the cards keep 8 px clear at the bottom (styles.css).
    : opts.fit !== undefined ? fitFan(hand.length, width, opts.fit - 8, false) : fanLayout(hand.length, width, undefined, 64, opts.fit);
  const legal = new Set(opts.all ? v.myHand.map((c) => c.id) : v.legalCardIds);
  const selected = getState().selected;
  const raised = (id: string): boolean => (opts.picked ? opts.picked.has(id) && !opts.mark : selected === id);
  const key = `${s.round}:${v.me}:${s.phase}`;
  const fresh = key !== shownHandKey;
  shownHandKey = key;
  // 9aj.4 (2.36): on your turn the hand gets a gold glow under the cards (no frame); the turn words are on your name pill.
  return h('section', { class: opts.yourTurn ? 'hand-section your-turn' : 'hand-section', 'aria-label': `${nameOf(s, v.me)}'s cards` },
    opts.head === false ? null : h('div', { class: 'hand-head' },
      h('h2', null, nameOf(s, v.me)),
      h('span', { class: 'count' }, String(hand.length)),
    ),
    hand.length
      ? h('div', { class: fresh ? 'hand fan fresh' : 'hand fan', style: `--card-w:${fan.cardW.toFixed(1)}px;--fan-h:${fan.height.toFixed(1)}px` }, fanCards(hand, fan.spots, (c) => {
        const playable = onTap !== null && legal.has(c.id);
        const el = cardFace(c, [onTap && !playable ? 'dim' : '', aside.has(c.id) ? 'dim locked' : '', raised(c.id) ? 'selected' : '', playable ? 'playable' : '', opts.mark && opts.picked?.has(c.id) ? 'new-card' : ''].join(' '));
        // 9bw.E (5.1.0): a card played from this hand flies from here (flights.ts reads data-card before the redraw).
        el.dataset.card = c.id;
        if (onTap && !playable) el.addEventListener('click', () => sfx('notAllowed'));
        if (playable) {
          el.setAttribute('role', 'button');
          el.setAttribute('tabindex', '0');
          el.addEventListener('click', () => onTap(c));
          el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') onTap(c); });
        }
        return el;
      }))
      : h('p', { class: 'empty' }, 'No cards left.'),
  );
}

export function playHandStage(g: SavedGame): Child {
  const s = g.session;
  const v = playerView(s, g.holder);
  const st = getState();
  const myTurn = v.turn === v.me && !v.pendingFinalTwo;
  const choosing = v.pendingFinalTwo === v.me;
  const selected = st.selected && v.legalCardIds.includes(st.selected) ? st.selected : null;
  const selCard = selected ? v.myHand.find((c) => c.id === selected) : undefined;

  const play = (id: string): void => { send([{ type: 'playCard', by: v.me, cardId: id }]); };
  const onTap = myTurn
    ? (c: Card) => { if (selected === c.id) play(c.id); else update({ selected: c.id }); }
    : null;
  // 9ak.2 (2.37): Forfeit is a red outline button in the bottom action row (flag icon); tap twice to forfeit.
  const forfeitArmed = st.armed === 'forfeit';
  const forfeitBtn = v.canForfeit
    ? h('button', {
      class: forfeitArmed ? 'forfeit-btn armed' : 'forfeit-btn',
      'aria-label': forfeitArmed ? 'Tap again to forfeit, you finish last' : 'Forfeit',
      onclick: () => {
        if (!forfeitArmed) { update({ armed: 'forfeit' }); return; }
        send([{ type: 'forfeit', by: v.me }]);
      },
    }, icon('flag'), forfeitArmed ? ' Tap again' : ' Forfeit')
    : null;

  // Network game (2.5): the leader can't play while a take-cards request waits; the trick waits for the answer.
  // 2.29: the "X's turn" line is gone: the gold seat on the table shows whose turn it is.
  const actor = actorOf(s);
  const takeWaiting = ownSeat(g) ? s.takeRequests.find((r) => !r.agreed) : undefined;
  const playBlocked = !!takeWaiting;
  const lay = stageLayout(true, 52);
  // 2.31 (CODE.md 9aa Part B): with no cards left, Fast forward and Skip take the hand area.
  // 9as.1 (3.2.2): the out-of-round parts are shared with the trick animation (outOfRoundParts).
  const out = outOfRoundParts(g, s, v, lay);
  // 9ai.3 (2.36): a pop-up open on any phone holds the game: Play shows only the hourglass until it is closed.
  const busyWait = anyoneBusy();
  const playButton = myTurn && !playBlocked
    ? h('button', { class: 'big grow', disabled: !selCard || busyWait, onclick: () => selected && !busyWait && play(selected) },
      busyWait ? icon('wait') : selCard ? ['Play ', h('span', { class: selCard.kind === 'standard' && (selCard.suit === 'hearts' || selCard.suit === 'diamonds') ? 'play-red' : '' }, shortLabel(selCard))]
        // 9al.6 (2.37.1): with Forfeit on the row the hint is just "Pick a card" (it must fit one line).
        : v.trick.length || jokerLed(s) || v.canForfeit ? 'Pick a card' : 'Pick a card to lead')
    : null;
  // Panels that come and go float over the table (2.29), so the rows never move.
  const extra: Child[] = [
    notesPanel(g, v.me),
    // 9bw.Y item 2 (5.2.3): the loser's panel shows after the HAHAHA! pop-up has closed, not under it.
    layer('pick-up', choosing && !hahaQueued()
      ? h('section', { class: 'panel choice' },
        h('h2', null, 'Pick up or forfeit'),
        h('button', { class: 'big', onclick: () => send([{ type: 'pickUpWastePile', by: v.me }]) },
          `Pick up the waste pile (${v.wastePileCount} cards) and lead`),
        forfeitBtn,
      )
      : null),
    // 9ar.2 (K): in the last two, once the one pick-up is used, say so on the felt.
    s.play && s.play.finalTwoPickUpUsed && !s.play.over && !choosing && s.play.order.filter((p) => !s.play!.finished.includes(p)).length === 2
      ? h('p', { class: 'note center' }, 'No pick-up left this round')
      : null,
    myTurn && jokerLed(s) && s.play
      ? h('p', { class: 'note center' }, icon('joker'), ` Joker lead by ${nameOf(s, s.play.trick.acted[0] as string)}: same trick, play any card`)
      : null,
    myTurn && playBlocked && takeWaiting
      ? h('p', { class: 'note center' }, `Waiting for ${nameOf(s, takeWaiting.target)} to answer ${nameOf(s, takeWaiting.requester)}`)
      : null,
    myTurn && selCard?.kind === 'joker' && jokerGivesWin(s, v.me)
      ? h('p', { class: 'note warn' }, `Careful: if you play this joker, ${nameOf(s, jokerGivesWin(s, v.me))} ${
        (s.play?.hands[jokerGivesWin(s, v.me)!]?.length ?? 0) + (s.play?.asideJokers?.[jokerGivesWin(s, v.me)!]?.length ?? 0) === 0 ? 'goes out with their last card unopposed and wins' : 'can play their last card unopposed and win'} the round.`)
      : null,
    !ownSeat(g) && !myTurn && !choosing && !s.takeRequests.some((r) => r.target === v.me && !r.agreed)
      ? passOnButton(g)
      : null,
  ];
  if (myTurn && ownSeat(g)) buzzForTurn(g, v);
  // 9ak.2 (2.37): the action row: Forfeit on the left, the main button (or the "Wait for" hint) on the right.
  // The final-two decision card has its own Forfeit, so the row leaves it out while choosing.
  const waitHint = !myTurn && actor && !choosing ? h('span', { class: 'action-hint' }, `Wait for ${nameOf(s, actor)}`) : null;
  const barForfeit = choosing ? null : forfeitBtn;
  // 9an.3 (2.38, item 8): out of the round, the eye (Watch a hand) sits beside Forfeit.
  // 9ar.2 (O): out of the round, Stats sits beside Watch.
  const { eye, stats } = out;
  const action: Child = barForfeit || eye || stats || playButton || waitHint
    ? h('div', { class: 'action-row' }, barForfeit, eye, stats, playButton ?? waitHint)
    : null;
  return gameFrame(lay, {
    table: trickArea(s, g, v, v.me, actor ?? v.me, lay, myTurn ? turnLabel(s, v) : undefined),
    hand: out.hand ?? handBlock(s, v, playBlocked ? null : onTap, {
      head: false, fit: lay.handH, width: lay.handW,
      yourTurn: myTurn,
    }),
    action,
    extra,
  });
}

// ---------------------------------------------------------------------------
// Pop-ups
// ---------------------------------------------------------------------------

/** Pop-ups whose start has been fixed on this phone (the first time one is drawn as the top pop-up). */
const popupStarted = new WeakSet<Popup>();

/**
 * The host-clock start of a pop-up on this phone, fixed the first time it is drawn: the later of its stamp and
 * that moment. A slap pop-up is stamped when the trick is played, but it is drawn only after the trick's animation,
 * so it starts when it appears and always gets its full 5 s; phones still close together (their clocks are the
 * host's, and the only difference is how late each phone drew it).
 */
function popupStart(p: Popup): number {
  if (!popupStarted.has(p)) {
    popupStarted.add(p);
    popupAt.set(p, Math.max(popupAt.get(p) ?? 0, hostClock()));
  }
  return popupAt.get(p)!;
}

/** How far a pop-up has been up, on the host's clock, so the countdown bar survives a redraw. */
function popupElapsed(p: Popup): number {
  const ms = popupMs(p) ?? 0;
  return Math.min(ms, Math.max(0, hostClock() - popupStart(p)));
}

/**
 * 9ap.G (2.38.2): Fast forward and Skip run the pop-ups at half time (their old shorter times). Only then, and
 * while a trick is being animated, the timing is quicker; the rule that a pop-up closes by itself is always on.
 */
function quickMode(): boolean {
  return fastForwardOn() || skipping() || instantSkipping();
}

/**
 * The countdown bar under a pop-up on a network game (9ap.G, 9aq.2): it runs out at the moment the pop-up closes.
 * None on one phone (no timer, closed by a tap).
 */
function popupTimer(p: Popup): HTMLElement | null {
  const ms = popupMs(p);
  if (ms === null) return null;
  return h('div', { class: 'slap-timer', 'aria-hidden': 'true' }, h('span', { style: `animation-duration:${ms}ms;animation-delay:-${popupElapsed(p)}ms` }));
}

/**
 * 9aq.2 (2.39): closes the top pop-up on this phone (a tap, or its timer). The pop-ups still queued behind it
 * start from now, so their countdown bars don't start late.
 */
function closePopup(p: Popup): void {
  const cur = getState().popups;
  if (cur[0] !== p) return;
  const rest = cur.slice(1);
  let t = hostClock();
  for (const q of rest) {
    popupAt.set(q, t);
    t += popupMs(q) ?? 0;
  }
  update({ popups: rest });
}

/**
 * 9aq.2 item 6 (2.39), "who's done": one small initial per person at the table on a network pop-up. Gold = done
 * (their phone is not busy, 600 ms after the pop-up first showed); dashed = still looking. Your own initial stays
 * dashed until you tap. Computer players and Away seats are not shown.
 */
function doneRow(s: Session, p: Popup, me: PlayerId | null): HTMLElement {
  const done = popupDone.get(p) ?? new Set<PlayerId>();
  popupDone.set(p, done);
  const shownAt = popupShownAt.get(p) ?? Date.now();
  const elapsed = Date.now() - shownAt;
  const people = s.players.filter((x) => !x.computer && !isAwayPlayer(x.id));
  const initials = seatInitials(s.players.map((x) => ({ id: x.id, name: x.sessionName ?? x.profileName })));
  for (const x of people) {
    if (x.id !== me && !done.has(x.id) && elapsed >= DONE_AFTER_MS && !isBusyPlayer(x.id)) done.add(x.id);
  }
  return h('div', { class: 'done-row', 'aria-label': 'Who is done' },
    people.map((x) => h('span', { class: `done-dot ${done.has(x.id) && x.id !== me ? 'done' : 'wait'}`, title: x.sessionName ?? x.profileName }, initials[x.id] ?? '?')));
}

/** Coloured place badge: 1st gold, 2nd silver, 3rd bronze, Last red. */
export function placeBadge(place: number | 'last'): HTMLElement {
  const cls = place === 'last' ? 'last' : place <= 3 ? `p${place}` : '';
  return h('span', { class: `place ${cls}` }, place === 'last' ? 'Last' : ordinal(place));
}

/** Pop-ups already on screen, so a redraw doesn't replay their entrance. */
const shownPopups = new WeakSet<Popup>();

/**
 * The body and extra classes of one pop-up, from its kind. Shared by the game's pop-up (popupLayer) and the
 * test build's "Show all pop-ups" preview (previewpops.ts), so the preview is the real pop-up. `me` is this phone's
 * player (or null). `firstShow` plays the badboy sound once. `next` is what the vote alert's "Vote now" does.
 */
export function popupParts(s: Session, p: Popup, me: PlayerId | null, firstShow: boolean, next: () => void): { cls: string; body: Child[] } {
  let cls = '';
  let body: Child[] = [];
  if (p.kind === 'pathetic') {
    cls += ' slap pathetic';
    body = [
      h('div', { class: 'slap-word pathetic-word', 'aria-label': 'Pathetic!!!' }, 'PATHETIC!!!'),
      h('div', { class: 'slap-who' }, forfeitLine(nameOf(s, p.player), me === p.player)),
      h('div', { class: 'small' }, 'Last place.'),
    ];
  } else if (p.kind === 'badboy') {
    cls += ' slap badboy';
    if (firstShow) sfx('badboy');
    body = [
      h('div', { class: 'badboy-pre' }, 'You are the'),
      h('div', { class: 'slap-word badboy-word', 'aria-label': 'You are the Ultimate Badboy!!' }, 'Ultimate', h('br'), 'Badboy!!'),
      h('div', { class: 'small' }, 'All four aces.'),
    ];
  } else if (p.kind === 'haha') {
    cls += ' slap haha';
    body = [
      h('div', { class: 'slap-word', 'aria-label': 'Ha ha ha!' }, 'HAHAHA!'),
      h('div', { class: 'slap-who' }, hahaLine(s, p)),
    ];
  } else if (p.kind === 'slap') {
    cls += ' slap';
    body = [
      h('div', { class: 'slap-word', 'aria-label': 'Slap!' }, 'SLAP!'),
      h('div', { class: 'slap-who' }, `${nameOf(s, p.slapper)} slapped ${nameOf(s, p.slapped)}`),
      h('div', { class: 'small' }, p.over === 'game' ? 'Game over.' : p.over === 'round' ? 'Round over.'
        : `${nameOf(s, p.slapped)} picks up ${p.cards} ${p.cards === 1 ? 'card' : 'cards'} and leads.`),
    ];
  } else if (p.kind === 'out') {
    // 9ai.2 (2.36): where the player came, not "is out". On your own phone: "You came 2nd!".
    const mine = me === p.player;
    const tier = p.place <= 3 ? `place-${p.place}` : 'place-rest';
    body = [
      h('div', { class: `place-icon ${tier}` }, icon('trophy')),
      h('div', { class: 'popup-title' }, `${mine ? 'You' : nameOf(s, p.player)} came ${ordinal(p.place)}!`),
      h('div', { class: `place-big ${tier}` }, ordinal(p.place)),
      h('div', { class: 'small' }, mine ? 'Sit back and watch the rest.' : 'No cards left.'),
    ];
  } else if (p.kind === 'take') {
    cls += ' take-pop';
    body = takePopBody(s, p);
  } else if (p.kind === 'roundEnd') {
    // 9aq.1 (2.39): the round's end on one pop-up: the head word, then one small box with the last two.
    const r = roundEndBody(s, p, me);
    cls += r.cls;
    body = r.body;
  } else if (p.kind === 'seats') {
    // 9bd.C.1 (3.8.0): the new clockwise order, from you (or from the first seat on one phone), as seat discs.
    cls += ' seats-pop';
    body = seatsBody(s, p, me);
  } else if (p.kind === 'lastTwo') {
    body = lastTwoBody(s, p, me);
  } else if (p.kind === 'voteAlert') {
    // 9ai.4 (2.36): solid; "Vote now" opens the vote (it closes by itself after 5 s, 9aq.2).
    cls += ' vote-alert';
    body = voteAlertBody(s, p, next);
  } else if (p.kind === 'vote') {
    // 9ai.4 (2.36): the result, with the YES and NO rows; counts only on one phone (secret vote).
    cls += ' vote-pop';
    body = voteResultBody(s, p, !!me);
  } else {
    body = [
      h('div', { class: 'popup-icon' }, icon(p.icon)),
      h('div', { class: 'popup-title' }, p.title),
      p.text ? h('div', { class: 'popup-text' }, p.text) : null,
    ];
  }
  return { cls, body };
}

/** 9bw.Q.5b (5.1.2): a sheet (Stats, Watch, Target...) is in this paint's pop-up stack. (The page is not drawn yet, so the stack is read.) */
function sheetOpenNow(): boolean {
  return framePopups.flat(4).some((c) => c instanceof HTMLElement && c.classList.contains('overlay') && !c.classList.contains('popup-overlay'));
}

/** 9bw.Y item 2 (5.2.3): a HAHAHA! pop-up is on this phone's queue (the loser's pick-up panel waits for it). */
function hahaQueued(): boolean {
  return getState().popups.some((p) => p.kind === 'haha');
}

/** 9bw.Y item 2 (5.2.3): "Maimai played a lower card than Ken!" (the HAHAHA! pop-up's line). */
function hahaLine(s: Session, p: Extract<Popup, { kind: 'haha' }>): string {
  return `${nameOf(s, p.laugher)} played a lower card than ${nameOf(s, p.loser)}!`;
}

/**
 * 9bw.Y item 2 (5.2.3): the body of a pop-up that plays its scene (last place, or HAHAHA!): last place has its lines
 * (9bw.X), HAHAHA! has only its line on the cream pill. Null for a pop-up with no scene.
 */
function sceneBodyOf(s: Session, p: Popup, me: PlayerId | null): Child[] | null {
  if (p.kind === 'roundEnd') return roundEndBody(s, p, me, true).body;
  if (p.kind === 'haha') return [h('div', { class: 'slap-who' }, hahaLine(s, p))];
  return null;
}

export function popupLayer(): HTMLElement | null {
  const st = getState();
  const p = st.popups[0];
  const g = st.game;
  if (!p || !g) return null;
  // 9bw.V item 8 (5.2.1): no pop-up while the Ultimate Round's intro is on (the batch's pop-ups come after it).
  if (ult) return null;
  // During the end-of-trick animation only the SLAP! pop-up shows, at its turn (9bw.V: last place, in the final stage).
  if (!trickShowsPopup(p)) return null;
  // 9bw.V item 2 (5.2.1): a slap's pop-up (reduced motion only) is not shown over an open sheet (Stats, Watch...).
  if (p.kind === 'slap' && sheetOpenNow()) return null;
  const s = g.session;
  const next = (): void => closePopup(p);
  let cls = shownPopups.has(p) ? 'popup seen' : 'popup';
  const firstShow = !shownPopups.has(p);
  // 9aq.2 (2.39): the time this pop-up first showed (for the who's-done row), and a redraw once the 600 ms are up.
  if (firstShow && !popupShownAt.has(p)) {
    popupShownAt.set(p, Date.now());
    if (g.net && !needsAnswer(p)) window.setTimeout(() => { if (getState().popups[0] === p) update({}); }, DONE_AFTER_MS + 20);
  }
  const tapToClose = !needsAnswer(p);
  // 9bw.S item 7 (5.2.0): last place is see-through with only its text lines; the scene draws the word and the drain.
  // 9bw.Y item 2 (5.2.3): HAHAHA! is see-through the same way (one line), and its scene draws the words.
  const sceneBody = sceneEligible(p) ? sceneBodyOf(s, p, ownSeat(g)) : null;
  const parts = sceneBody ? { cls: ' fx-last-pop', body: sceneBody } : popupParts(s, p, ownSeat(g), firstShow, next);
  cls += parts.cls;
  const fxLast = sceneBody !== null;
  const haha = p.kind === 'haha';
  // 9bw.T item 2 (5.2.0 fix): the words come in at 1.1 s, after the stamp (1.05 s). The delay counts from when the
  // pop-up first showed, so a redraw gets a negative delay and does not restart it; after 1.3 s there is no animation.
  let lastStyle: string | undefined;
  if (fxLast) {
    cls += ' fx-last';
    const geo = currentGeo();
    // 9bw.X item 3 (5.2.2): the lines under the words start at cy + 78. 9bw.Z item 2 (5.2.3): HAHAHA!'s one line at cy + 88.
    const lineY = haha ? geo.cy + 88 : geo.cy + 78;
    document.documentElement.style.setProperty('--fx-last-y', `${Math.round(lineY * geo.u)}px`);
    const elapsed = Date.now() - (popupShownAt.get(p) ?? Date.now());
    const inMs = haha ? HAHA_LINE_IN_MS : LAST_WORDS_IN_MS;
    const endMs = haha ? HAHA_LINE_END_MS : LAST_WORDS_END_MS;
    if (elapsed < endMs) lastStyle = `animation: fx-last-in 200ms ease-out both; animation-delay: ${inMs - elapsed}ms`;
  }
  const body = parts.body;
  shownPopups.add(p);
  // 9aq.2 (2.39): a no-choice pop-up closes on a tap anywhere (and by its timer on a network game); the vote alert keeps
  // its own "Vote now" button (9ai.4) and its 5 s.
  // 9aj.2 (2.36): during Fast forward the pop-ups come back to back and cover the bottom Stop button,
  // so the Stop button is drawn here, above the overlay, and its tap does not also close the pop-up.
  // 9aq.2 (2.39): a no-choice pop-up closes on a tap anywhere on this phone, in every game. One phone says so
  // ("Tap anywhere"); a network game shows the countdown bar and who is done instead (no words, less text).
  // 9bw.V item 4 (5.2.1): last place has no "Tap anywhere": "Tap to see the results" follows it.
  // 9bw.Y item 3 (5.2.3): HAHAHA! has its timer on every phone and no "Tap anywhere".
  const hint = tapToClose && !g.net && !(p.kind === 'roundEnd' && !p.end.shared) && !haha ? h('div', { class: 'tap-hint small' }, 'Tap anywhere') : null;
  const done = tapToClose && g.net ? doneRow(s, p, ownSeat(g)) : null;
  return h('div', { class: fxLast ? 'overlay popup-overlay fx-last' : 'overlay popup-overlay', 'data-skip': 'true', ...(tapToClose ? { onclick: () => closePopup(p) } : {}) },
    h('div', { class: cls, role: 'alert', style: lastStyle }, body, hint, popupTimer(p), done),
    fastForwardOn()
      ? h('button', { class: 'secondary big ff-stop', onclick: (e: Event) => { e.stopPropagation(); stopFastForward(); } }, 'Stop fast forward')
      : null);
}

/** 9bd.C.1 (3.8.0): "New seats": the seat discs (initials) and names, clockwise from `me` (or from the first seat). */
function seatsBody(s: Session, p: Extract<Popup, { kind: 'seats' }>, me: PlayerId | null): Child[] {
  const start = me && p.order.includes(me) ? p.order.indexOf(me) : 0;
  const order = [...p.order.slice(start), ...p.order.slice(0, start)];
  const initials = seatInitials(s.players.map((x) => ({ id: x.id, name: x.sessionName ?? x.profileName })));
  return [
    h('div', { class: 'popup-icon' }, icon('shuffle')),
    h('div', { class: 'popup-title' }, 'New seats'),
    h('div', { class: 'seat-order' }, order.map((id) => h('span', { class: 'done-dot done', title: nameOf(s, id) }, initials[id] ?? '?'))),
    h('div', { class: 'popup-text' }, order.map((id) => (id === me ? 'You' : nameOf(s, id))).join(', ')),
  ];
}

/** 9an.1 (2.38): the asker's disc, "Amy is asking Ben for their cards" and Waiting; then the answer. */
function takePopBody(s: Session, p: Extract<Popup, { kind: 'take' }>): Child[] {
  const who = nameOf(s, p.requester);
  const whom = nameOf(s, p.target);
  if (!p.answer) return [
    h('div', { class: 'take-pop-disc' }, miniDisc(s, p.requester, '56px')),
    h('div', { class: 'popup-title' }, `${who} is asking ${whom} for their cards`),
    h('div', { class: 'small' }, `Waiting for ${whom}`),
  ];
  if (!p.answer.accepted) return [
    h('div', { class: 'take-pop-disc' }, miniDisc(s, p.target, '56px')),
    h('div', { class: 'popup-title' }, `${whom} said no to ${who}`),
  ];
  return [
    h('div', { class: 'take-pop-disc' }, miniDisc(s, p.target, '56px')),
    h('div', { class: 'popup-title' }, `${whom} gave ${who} their cards`),
    p.answer.place !== null ? h('div', { class: 'small' }, `${whom} came ${ordinal(p.answer.place)}`) : null,
  ];
}

function lastTwoBody(s: Session, p: Extract<Popup, { kind: 'lastTwo' }>, me: PlayerId | null): Child[] {
  const n = p.order.length;
  if (p.shared) {
    return [
      h('div', { class: 'popup-icon' }, icon('joker')),
      h('div', { class: 'popup-title' }, 'Both out on jokers'),
      h('div', { class: 'popup-text' }, placeBadge(n - 1), ` ${p.shared.map((x) => nameOf(s, x)).join(' and ')}`),
    ];
  }
  const second = p.order[n - 2]!;
  const loser = p.order[n - 1]!;
  const forfeit = p.forfeitedBy ? h('div', { class: 'popup-text small' }, forfeitLine(nameOf(s, p.forfeitedBy), me === p.forfeitedBy)) : null;
  return [
    h('div', { class: 'popup-icon' }, icon('flag')),
    h('div', { class: 'popup-title' }, p.winner ? `${nameOf(s, p.winner)} wins the round` : 'Round over'),
    h('div', { class: 'popup-text places' },
      h('span', null, placeBadge(n === 2 ? 1 : n - 1), ` ${nameOf(s, second)}`),
      h('span', null, placeBadge('last'), ` ${nameOf(s, loser)}`)),
    forfeit,
  ];
}

/**
 * 9aq.1 (2.39): the round-end pop-up. The head word is PATHETIC!!!, SLAP!, HAHAHA! or (plain end) "Round over" /
 * "Game over". Under it, one small cream box with at most two lines: "Round over · Amy came last" (never names
 * places; the results screen does), and "Ben: HAHAHA!" when a HAHAHA! came with a forfeit or a slap.
 */
function roundEndBody(s: Session, p: Extract<Popup, { kind: 'roundEnd' }>, me: PlayerId | null, lastMode = false): { cls: string; body: Child[] } {
  const prefix = p.gameOver ? 'Game over' : 'Round over';
  const e = p.end;
  const n = e.order.length;
  const result = e.shared
    ? `Both out on jokers: ${e.shared.map((x) => nameOf(s, x)).join(' and ')}`
    : `${nameOf(s, e.order[n - 1]!)} came last`;
  const laughLine = p.haha && (p.head === 'pathetic' || p.head === 'slap') ? `${nameOf(s, p.haha.laugher)}: HAHAHA!` : null;
  // 9bw.S item 7: on the last-place scene the head word and the title are on the canvas or hidden (9bw.X item 3: see below).
  const box = h('div', { class: 'small round-end-box' },
    // 9bw.X item 3 (5.2.2): on last place the name is above the box, so the box says only "Round over" or "Game over".
    h('div', null, lastMode ? prefix : p.head === 'over' ? result : `${prefix} · ${result}`),
    laughLine ? h('div', null, laughLine) : null);
  if (p.head === 'pathetic') {
    const who = p.forfeiter ?? e.forfeitedBy ?? e.order[n - 1]!;
    const word = h('div', { class: 'slap-word pathetic-word', 'aria-label': 'Pathetic!!!' }, 'PATHETIC!!!');
    const whoLine = h('div', { class: 'slap-who' }, forfeitLine(nameOf(s, who), me === who));
    return {
      cls: ' slap pathetic',
      body: lastMode ? [whoLine, box] : [word, whoLine, box],
    };
  }
  if (p.head === 'slap' && p.slap) {
    // 9bw.V item 4 (5.2.1): on last place the word is PATHETIC!!! on the canvas, so the SLAP! text is left out here.
    const whoLine = h('div', { class: 'slap-who' }, `${nameOf(s, p.slap.slapper)} slapped ${nameOf(s, p.slap.slapped)}`);
    return {
      cls: ' slap',
      body: lastMode
        ? [whoLine, box]
        : [h('div', { class: 'slap-word', 'aria-label': 'Slap!' }, 'SLAP!'), whoLine, box],
    };
  }
  if (p.head === 'haha' && p.haha) {
    // 9ar.2 (K): the higher-again end names the player who played higher again.
    const who = p.end.higherAgain
      ? `${nameOf(s, p.haha.loser)} played higher again`
      : `${nameOf(s, p.haha.laugher)} played a lower card than ${nameOf(s, p.haha.loser)}!`;
    const word = h('div', { class: 'slap-word', 'aria-label': 'Ha ha ha!' }, 'HAHAHA!');
    const whoLine = h('div', { class: 'slap-who' }, who);
    return {
      cls: ' slap haha',
      body: lastMode ? [whoLine, box] : [word, whoLine, box],
    };
  }
  if (lastMode) return { cls: '', body: [box] };
  const title = e.winner ? `${nameOf(s, e.winner)} wins the round` : prefix;
  return {
    cls: '',
    body: [
      h('div', { class: 'popup-icon' }, icon('flag')),
      h('div', { class: 'popup-title' }, title),
      box,
    ],
  };
}

/**
 * Reactions: anyone can spam 😂 and the catch-phrases at any time in a game.
 * A button opens the sheet of reactions; it stays open until it's put away, and it
 * sits above pop-ups so people can react while the SLAP! is on screen. Each
 * tap floats up from where it was tapped and fades out.
 * Multiplayer (Phase 4): each reaction will show who sent it and come from
 * that player's side of the table (CODE.md section 9c).
 */
let drawerWasOpen = false;

/**
 * The reactions button (2.4; a speech bubble since 9bl.H.7). 9al.5 (2.37.1): `inline` puts it in a screen's action row, where it never covers a
 * control; otherwise it floats at the bottom left (screens with no action row, and the rail).
 * Null once the game is over (no reactions then).
 */
export function reactionsToggle(inline: boolean): HTMLElement | null {
  if (getState().game?.session.phase === 'gameOver') return null;
  const open = getState().reactionsOpen;
  return h('button', {
    class: ['reactions-toggle', open ? 'on' : '', inline ? 'react-inline' : ''].filter(Boolean).join(' '),
    'aria-label': open ? 'Put reactions away' : 'Open reactions',
    'aria-expanded': open ? 'true' : 'false',
    onclick: () => update({ reactionsOpen: !open }),
  }, icon(open ? 'x' : 'chat'));
}

/** `inline`: the page already has the 😂 button in its action row, so no floating one is added. */
export function reactionsLayer(inline = false): HTMLElement[] {
  // Reactions show from the start of the game to the end (user, 2.4).
  if (getState().game?.session.phase === 'gameOver') { hideMessageBar(); return []; }
  const open = getState().reactionsOpen;
  const opening = open && !drawerWasOpen;
  drawerWasOpen = open;
  const toggle = inline ? null : reactionsToggle(false);
  if (!open) { hideMessageBar(); return toggle ? [toggle] : []; }
  // 9am.2 (2.37.2, option a): a tap anywhere outside the sheet closes it; the ✕ and the typing bar keep working.
  const catcher = h('div', { class: 'react-catcher', 'aria-hidden': 'true', onclick: () => update({ reactionsOpen: false }) });
  // 9ad.5 (2.34): the typing bar lives outside the page, so redraws never wipe what's typed.
  ensureMessageBar().classList.add('open');
  // A sheet above the 😂 button: every phrase in a wrapping grid, scrolling up and down (2.11).
  const sheet = h('section', { class: opening ? 'reactions-sheet opening' : 'reactions-sheet', 'aria-label': 'Reactions', 'data-scroll': 'reactions' },
    h('button', { class: 'phrase-chip laugh-chip', 'aria-label': 'Laugh', onclick: (e) => react(-1, e as MouseEvent) }, '😂 Laugh'),
    SHEET_PHRASES.map((ph, i) =>
      h('button', { class: 'phrase-chip', onclick: (e) => react(i, e as MouseEvent) }, ph)),
  );
  return toggle ? [catcher, sheet, toggle] : [catcher, sheet];
}

// ---------------------------------------------------------------------------
// Typed messages (CODE.md 9ad.5, 2.34)
// ---------------------------------------------------------------------------

/** Built once, on first use, and kept on document.body: it survives every redraw. */
let messageBar: HTMLFormElement | null = null;

function ensureMessageBar(): HTMLFormElement {
  if (messageBar) return messageBar;
  const input = h('input', { type: 'text', maxlength: 60, placeholder: 'Say something…', 'aria-label': 'Your message', autocomplete: 'off', enterkeyhint: 'send' });
  messageBar = h('form', {
    class: 'msg-bar',
    onsubmit: (e: Event) => {
      e.preventDefault();
      const text = cleanMessage(input.value);
      if (!text) return;
      sendMessage(text);
      input.value = '';
      input.focus(); // keeps the keyboard up for the next one
    },
  }, input, h('button', { class: 'secondary', type: 'submit' }, 'Send'));
  document.body.appendChild(messageBar);
  return messageBar;
}

/** Hides the typing bar (the sheet is closed, or the game is over or left). */
export function hideMessageBar(): void {
  messageBar?.classList.remove('open');
}

/**
 * -1 = the laugh, else a catch-phrase number (the same list on every phone). 3.5.0: a rival line has {name}, filled
 * with the rival's table name (`about`), the same on every phone.
 */
function reactionText(r: number, about?: string): string | null {
  if (r === -1) return '😂';
  const text = CATCH_PHRASES[r] ?? null;
  return text !== null && about !== undefined ? fillRivalName(text, about) : text;
}

/** This phone's reaction: shown here where it was tapped, and sent to the other phones (network game). */
function react(r: number, e: MouseEvent): void {
  const text = reactionText(r);
  if (!text) return;
  floatText(text, e, r === -1);
  sendReaction(r);
}

/**
 * Another phone's reaction: it rises from the sender's seat with their name.
 * Returns false if it isn't a known reaction (or isn't shown now).
 */
export function showReaction(from: PlayerId, r: number, about?: PlayerId): boolean {
  const st = getState();
  const s = st.game?.session;
  const aboutName = about === undefined ? undefined : s?.players.find((p) => p.id === about)?.sessionName;
  const text = reactionText(r, aboutName);
  if (!text || !s || st.screen !== 'game' || s.phase === 'gameOver') return false;
  sfx('reaction');
  riseFromSeat(from, s, text, r === -1 ? 'float-react emoji' : 'float-react', 3200);
  return true;
}

/**
 * 9ad.5 (2.34): a typed message rises from the sender's seat with their name, like a
 * reaction, but it stays longer (4 s) and wraps to two lines. Returns false if it isn't shown now.
 */
export function showMessage(from: PlayerId, text: string): boolean {
  const st = getState();
  const s = st.game?.session;
  if (!s || st.screen !== 'game' || s.phase === 'gameOver') return false;
  sfx('reaction');
  riseFromSeat(from, s, text, 'float-react msg', 4200);
  return true;
}

/** Shows `text` above `from`'s seat, with their name under it, for `ms` milliseconds. */
function riseFromSeat(from: PlayerId, s: Session, text: string, className: string, ms: number): void {
  const seat = document.querySelector(`.round-table [data-seat="${from}"]`) ?? document.querySelector(`[data-seat="${from}"]`);
  const box = seat?.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = className;
  const t = document.createElement('span');
  t.className = 'float-react-text';
  t.textContent = text;
  const who = document.createElement('span');
  who.className = 'float-react-name';
  who.textContent = nameOf(s, from);
  el.append(t, who);
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
  const y = box ? box.top + box.height / 2 : 120;
  el.style.left = `${Math.max(70, Math.min(window.innerWidth - 70, x))}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
  window.setTimeout(() => el.remove(), ms);
}

function floatText(text: string, e: MouseEvent, emoji: boolean): void {
  sfx('reaction');
  const el = document.createElement('div');
  el.className = emoji ? 'float-emoji' : 'float-phrase';
  el.textContent = text;
  const x = e.clientX || window.innerWidth / 2;
  const y = e.clientY || window.innerHeight / 2;
  el.style.left = `${Math.max(8, Math.min(window.innerWidth - 40, x + (Math.random() * 80 - 40)))}px`;
  el.style.top = `${y - 30}px`;
  el.style.setProperty('--drift', `${Math.round(Math.random() * 80 - 40)}px`);
  document.body.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
  window.setTimeout(() => el.remove(), 2500);
}

// ---------------------------------------------------------------------------
// After each draw: auto deal timer and the flying card
// ---------------------------------------------------------------------------

let dealTimer: number | null = null;

let slapTimer: { popup: Popup; id: number } | null = null;

/**
 * 9bw.G (5.1.0): the joker of the move being shown flies from its hand or seat to its place in the trick, once the
 * page has drawn it. The place stays hidden until the joker lands (or a tap, or the next card, ends it).
 * A joker holds the computer players (fxHolding), full or short (9bw.P.3).
 */
function startPendingJoker(): void {
  const pj = pendingJoker;
  if (!pj) return;
  pendingJoker = null;
  const felt = document.querySelector<HTMLElement>('.round-table');
  const el = document.querySelector<HTMLElement>(`[data-fx-key="${pj.key}"]`);
  const r = cardRectOf(el);
  if (!felt || !el || !r || !pj.from || !motionOn()) return;
  const geo = cardGeo(felt.getBoundingClientRect(), r.w);
  const turnDeg = parseFloat(getComputedStyle(el).getPropertyValue('rotate')) || 0;
  fxHide(pj.key);
  const elapsed = Math.max(0, (hostClock() - pj.at) / 1000);
  playJoker({
    theme: currentTheme(),
    pace: pj.pace,
    geo,
    from: { ...placeOf(pj.from, geo, 0), seat: pj.from.seat },
    target: placeOf(r, geo, (turnDeg * Math.PI) / 180),
    onEnd: () => {
      // 9bw.R (5.1.3): the real joker shows at once (no gap after the scene clears the canvas). Only the redraw waits:
      // a tap that ends the joker early must still reach the page before it is redrawn.
      fxShow(pj.key);
      window.setTimeout(() => { update({}); }, 160);
    },
  }, 1, elapsed);
}

// ---------------------------------------------------------------------------
// 9bw.H (5.2.0): the Ultimate Round intro, the winner and last place (CODE.md 9bw.S items 4 to 7)
// ---------------------------------------------------------------------------

/**
 * The scene pop-ups: last place (a round end with a head word, not "Both out on jokers") and HAHAHA! (9bw.Y item 2),
 * allowed now. One path for both kinds (lastStarted, plainLast, --fx-last-y, the start in bigScenesTick).
 */
function sceneEligible(p: Popup): boolean {
  // 9bw.V item 5 (5.2.1): last place is not stopped by a Skip (sceneAllowed, not bigAllowed).
  return lastAllowed(p, sceneAllowed(), sheetOpenNow()) && !plainLast.has(p);
}

/** True for a pop-up kind that has a scene (last place, HAHAHA!). */
function isScenePop(p: Popup): boolean {
  return p.kind === 'roundEnd' || p.kind === 'haha';
}

/** Pop-ups whose last-place scene ended while they were still open: they show as the plain boxed pop-up. */
const plainLast = new WeakSet<Popup>();
/** Pop-ups whose last-place scene has started (once each). */
const lastStarted = new WeakSet<Popup>();
/** The winners, once a live game end has happened: the scene plays once the last pop-up has closed. */
let winPending: { ids: PlayerId[]; youWin: boolean } | null = null;

/** No shuffle follows an intro that is dropped (a late phone was dealt, or the game was left). */
function dropUlt(): void {
  if (!ult) return;
  ult = null;
  if (ultOnStage) finishBig();
}

/**
 * The intro's scene has ended (9bw.V item 8, 5.2.1): the intro is over, and the pop-ups it held show. No shuffle here:
 * the round's shuffle comes with its roundStarted, after the dealer is picked. A network game waits 3.1 s from the start.
 */
function ultEnded(): void {
  ultOnStage = false;
  const cur = ult;
  if (!cur || cur.startedAt === null) return;
  const after = (): void => {
    if (ult !== cur) return;
    ult = null;
    window.setTimeout(() => update({}), 0);
  };
  if (getState().screen !== 'game' || !getState().game) { ult = null; return; }
  if (cur.net) window.setTimeout(after, Math.max(0, cur.startedAt + ULT_NET_MS - Date.now()));
  else after();
}

/** Plays or ends the big scenes when their turn comes. Called after every draw. */
function bigScenesTick(): void {
  const st = getState();
  const g = st.game;
  const s = g?.session;
  if (st.screen !== 'game' || !g || !s) {
    dropUlt();
    winPending = null;
    if (bigActive()) finishBig();
    return;
  }
  if (s.ultimateRound || st.popups.some((p) => p.kind === 'roundEnd')) preloadBig(currentTheme());
  // 9bw.V item 8 (5.2.1): the intro plays once the trick's animation is over (the batch's pop-ups wait behind it).
  if (ult && ult.startedAt === null && !trickAnim && !bigActive()) {
    ult.startedAt = Date.now();
    ultOnStage = true;
    playUlt(currentTheme(), ultEnded);
  }
  // The winner: in the final stage 'win' (9bw.V item 3), or after the last pop-up when no round ended with the game.
  const winHere = trickAnim ? trickAnim.end === 'win' : st.popups.length === 0;
  if (winPending && winHere && s.phase === 'gameOver' && !bigActive()) {
    const w = winPending;
    winPending = null;
    playWin(currentTheme(), w.ids.map((id) => nameOf(s, id)), w.youWin, () => { window.setTimeout(() => update({}), 0); });
  }
  // The scene pop-up (last place, HAHAHA!): the top pop-up, once. It ends if it stops being eligible (a sheet opened over it).
  const top = topPopup();
  if (top && isScenePop(top) && lastStarted.has(top) && bigActive() && !sceneEligible(top)) finishBig();
  if (top && isScenePop(top) && !lastStarted.has(top) && !bigActive() && sceneEligible(top)) {
    lastStarted.add(top);
    const p = top;
    const isOpen = (): boolean => getState().popups.includes(p);
    const onEnd = (open: boolean): void => {
      if (open) plainLast.add(p);
      window.setTimeout(() => update({}), 0);
    };
    if (p.kind === 'haha') playHaha(currentTheme(), isOpen, onEnd, { sheetOpen: sheetOpenNow() });
    // 9bw.V item 4 (5.2.1): a round-ending slap's last place says PATHETIC!!! too.
    // 9bw.X item 2 (5.2.2): the loser's name is the last one in the round end's order.
    else if (p.kind === 'roundEnd') playLast(currentTheme(), nameOf(s, p.end.order[p.end.order.length - 1]!), isOpen, onEnd);
  }
}

export function afterRender(): void {
  pauseTick();
  applyFxHidden();
  attachFlights(document, hostClock());
  startPendingJoker();
  driveTrickAnim();
  bigScenesTick();
  const top = topPopup();
  // 9ap.G (2.38.2), 9aq.2 (2.39): a network pop-up closes by itself at its start + its time on the host's clock, so every phone closes it
  // at the same moment (the countdown bar runs on the same clock). Pop-ups queued behind one close one after another.
  if (top && slapTimer?.popup !== top) {
    if (slapTimer) window.clearTimeout(slapTimer.id);
    slapTimer = null;
    // 9aq.2 (2.39): a no-timer pop-up (one phone) waits for a tap; the others close at their time.
    const ms = popupMs(top);
    if (ms !== null) {
      const left = popupStart(top) + ms - hostClock();
      const id = window.setTimeout(() => {
        slapTimer = null;
        closePopup(top);
      }, Math.max(300, left));
      slapTimer = { popup: top, id };
    }
  } else if (slapTimer && (!top || slapTimer.popup !== top)) {
    window.clearTimeout(slapTimer.id);
    slapTimer = null;
  }
  // 9bw.N: the cards dealt since the last draw fly from the deck to their seats (deal.ts).
  dealAfterPaint();
  const st = getState();
  const s = st.game?.session;
  // 9ai.3 (2.36): this phone reports whether a pop-up of its own is up (not while Fast forward or Skip runs).
  reportMyBusy(phoneBusyNow());
  // 9an.5 (E-f): the last pop-up closed: the missed batch ends (one sound, then a 180 ms fade on the felt).
  if (catchingUp && st.popups.length === 0) {
    catchingUp = false;
    setCalm(false);
    const felt = document.querySelector('.round-table');
    if (felt) {
      felt.classList.add('catching-up');
      window.setTimeout(() => felt.classList.remove('catching-up'), 180);
    }
  }
  const dealing = st.screen === 'game' && st.game?.net?.role !== 'join' && s?.phase === 'dealing' && s.deal?.mode === 'auto' && s.deal.nextSeat !== null && !s.vote && !s.paused && !shuffling() && !introOn() && !anyoneBusy();
  if (!dealing) {
    if (dealTimer !== null) { window.clearTimeout(dealTimer); dealTimer = null; }
  } else if (dealTimer === null) {
    dealTimer = window.setTimeout(() => {
      dealTimer = null;
      const cur = getState().game?.session;
      if (!cur || cur.paused || cur.phase !== 'dealing' || cur.deal?.mode !== 'auto' || !cur.deal.nextSeat) { afterRender(); return; }
      send([{ type: 'autoDealStep', by: cur.dealer }]);
    }, AUTO_DEAL_MS);
  }
  // Computer players take their turns on this phone (CODE.md 9m.5).
  botsTick();
}

