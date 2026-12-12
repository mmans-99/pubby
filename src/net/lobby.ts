/**
 * Network lobby (Phase 4 slice 1, CODE.md section 4a and 9i): the seat list
 * the host's phone keeps while players join over WebRTC, and the messages the
 * phones send each other. Pure: no DOM, no WebRTC, so it can be unit-tested.
 *
 * The host's phone owns the lobby. Joining phones only send their name and
 * changes to it; the host sends every phone the whole lobby after each change.
 */

import { jokerCount, MAX_PLAYERS, MIN_PLAYERS } from '../rules/cards.ts';
import { readGameUpdate, type GameRefused, type GameUpdate } from './netgame.ts';
import { joinNames } from '../session/names.ts';
import type { Level, Speed } from '../ai/persona.ts';
import { isPlayStyleChoice, type PlayStyleChoice, type SeatChip } from '../ai/playstyles.ts';
import { normalizeStyle, type AiStyle } from '../ai/people.ts';
import { readSeating, seatingLine } from '../session/seating.ts';
import type { SeatingMode } from '../session/types.ts';

/** Bumped when the messages change, so mixed phones refuse each other. 2: game messages (slice 2). 3: reactions, host adding (2.4). 4: online rooms (2.18). 5: ready at the table (2.19). 6: cards seen after the swap (2.20). 7: away seats and the away/back messages (2.25). 8: computer players in the lobby (2.26). 9: typed messages (2.34). 10: busy, a pop-up open (2.36). 11: un-ready on the results screen (2.37). 12: peeks, keep cards, update seq, remove player, rejoin (2.38). */
export const LOBBY_PROTOCOL = 15; // 15: the lobby says when games are recorded for AI tuning (3.2.3, 9au). 14: the dealer pick (chooseDealer, dealerChosen) (3.1.0). 13: voice chat, mic state, voice signals (3.0.0). 12: peeks, keep cards, update seq, remove player, rejoin (2.38).
export const NAME_MAX = 16;

export interface LobbySeat {
  /** Link id: "host" for the host's phone, "c1", "c2"… for joining phones. */
  id: string;
  profileName: string;
  /** Optional name for this game only. Empty means use the profile name. */
  sessionName: string;
  /** 9bc.D.5 (3.7.2): the phone's anonymous recording tag (a person seat). */
  tag?: string;
  isHost: boolean;
  /** False when a phone lost its link after the game was set (slice 4 rejoins). */
  connected: boolean;
  /** Phase 4d: this phone has reached the table screen (the host's phone is always ready). */
  ready: boolean;
  /** CODE.md 9u Part A: the phone left the screen (or lost its link) at this host time (ms). The seat is kept for AWAY_MS. */
  awaySince?: number;
  /** CODE.md 9ai.3 (2.36): this phone has a pop-up open, so the game waits for it (not set for computer players). */
  busy?: boolean;
  /** CODE.md 9an.8 (2.38): the host removed this player during a started game. The seat stays (player ids come from seat order). */
  removed?: true;
  /** CODE.md 9u Part C (2.26): a computer player, on the host's phone only. Its id is "b1", "b2"… */
  bot?: { level: Level; play?: PlayStyleChoice };
  /** CODE.md 9aq.10 (3.0.0): this phone's mic is on (voice chat, online rooms). Not set for computer players. */
  micOn?: boolean;
}

/** CODE.md 9aq.9 (3.0.0): what a voice connection carries: a session description or one ICE candidate. */
export type VoiceData =
  | { sdp: { type: 'offer' | 'answer'; sdp: string } }
  | { ice: { candidate: string; sdpMid: string | null; sdpMLineIndex: number | null } | null };

export interface Lobby {
  seats: LobbySeat[];
  jokers: boolean;
  pauseLimit: number | null;
  /** 9bd.A (3.8.0): random seats. Absent means 'host'. Sent to joining phones, read-only there. */
  seating?: SeatingMode;
  /** The host pressed Start: no more joining (no late joining). */
  started: boolean;
  /** The host is adding a player right now (2.4: shown on the other phones). */
  adding?: boolean;
  /** CODE.md 9u C2: the computer players' speed and reactions (host options; shown on every phone). */
  botSpeed?: Speed;
  botReactions?: boolean;
  /** 9az.1: the host's computer-player style (Classic or Like people), shown as "Computers: …" on every phone. */
  aiStyle?: AiStyle;
  /** 3.2.3 (9au.1): the host records this game for AI tuning (shown as "Recorded (anonymous)"). */
  recording?: boolean;
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

/** Joining phone → host. */
export type ToHost =
  | { t: 'hello'; protocol: number; version: string; profileName: string; sessionName: string; tag?: string }
  | { t: 'rename'; sessionName: string }
  | { t: 'leave' }
  | { t: 'ping' }
  /** Moves in a network game; checked with `phoneActions` (netgame.ts). */
  | { t: 'act'; actions: unknown }
  /** Send me the whole game again. */
  | { t: 'sync' }
  /** A reaction (2.4): -1 = the laugh, else a catch-phrase number. */
  | { t: 'react'; r: number }
  /** 9ad.5 (2.34): a message the player typed (cleaned by `cleanMessage`). */
  | { t: 'say'; text: string }
  /** Phase 4d: this phone has reached the table screen. */
  | { t: 'ready' }
  /** CODE.md 9u A5: this phone left the screen, and is back. */
  | { t: 'away' }
  | { t: 'back' }
  /** CODE.md 9ai.3 (2.36): this phone has a pop-up open (on) or has closed them all (off). */
  | { t: 'busy'; on: boolean; seq?: number }
  /** CODE.md 9aq.9 (3.0.0): a voice signal for player `to`; the host checks `from` is this phone's seat. */
  | { t: 'vsig'; from: string; to: string; d: VoiceData }
  /** CODE.md 9aq.10 (3.0.0): this phone's mic is on (true) or off (false). */
  | { t: 'vmic'; on: boolean };

/** Host → joining phone. */
export type ToJoiner =
  | { t: 'lobby'; you: string; lobby: Lobby }
  | { t: 'refused'; why: string }
  | { t: 'removed' }
  | { t: 'closed' }
  | { t: 'ping' }
  | GameUpdate
  | GameRefused
  /** Someone's reaction, for every other phone (2.4). 3.5.0: `about` is a rival line's player (fills {name}). */
  | { t: 'react'; from: string; r: number; about?: string }
  /** 9ad.5 (2.34): someone's typed message, for every other phone. */
  | { t: 'say'; from: string; text: string }
  /** CODE.md 9u A5: the host's phone left the screen, and is back. */
  | { t: 'hostAway' }
  | { t: 'hostBack' }
  /** 2.27 (CODE.md 9v.5): the host's phone is skipping to the end of the round, or has stopped. */
  | { t: 'skipping'; on: boolean }
  /** CODE.md 9aq.9 (3.0.0): a voice signal from `from`, passed on unchanged. */
  | { t: 'vsig'; from: string; to: string; d: VoiceData };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const isStr = (x: unknown): x is string => typeof x === 'string';

/** 9ad.5 (2.34): a typed message is at most this many characters. */
export const MESSAGE_MAX = 60;

/**
 * 9ad.5 (2.34): cleans a typed message: must be text; trimmed; runs of spaces squashed
 * to one; at most MESSAGE_MAX characters (counted as characters, so an emoji is never
 * cut in half). Returns null when nothing is left.
 */
export function cleanMessage(raw: unknown): string | null {
  if (!isStr(raw)) return null;
  const text = raw.trim().replace(/ +/g, ' ');
  if (!text) return null;
  return Array.from(text).slice(0, MESSAGE_MAX).join('');
}

/** A message from a joining phone, or null if it isn't one. */
export function readToHost(raw: unknown): ToHost | null {
  if (!isObj(raw)) return null;
  switch (raw['t']) {
    case 'hello':
      if (typeof raw['protocol'] !== 'number' || !isStr(raw['version']) || !isStr(raw['profileName']) || !isStr(raw['sessionName'])) return null;
      return { t: 'hello', protocol: raw['protocol'], version: raw['version'], profileName: raw['profileName'], sessionName: raw['sessionName'], ...(typeof raw['tag'] === 'string' ? { tag: raw['tag'] } : {}) };
    case 'rename':
      return isStr(raw['sessionName']) ? { t: 'rename', sessionName: raw['sessionName'] } : null;
    case 'leave': return { t: 'leave' };
    case 'ping': return { t: 'ping' };
    case 'ready': return { t: 'ready' };
    case 'away': return { t: 'away' };
    case 'back': return { t: 'back' };
    case 'busy': return typeof raw['on'] === 'boolean'
      ? { t: 'busy', on: raw['on'], ...(Number.isInteger(raw['seq']) ? { seq: raw['seq'] as number } : {}) }
      : null;
    case 'act': return { t: 'act', actions: raw['actions'] };
    case 'sync': return { t: 'sync' };
    case 'react': return Number.isInteger(raw['r']) ? { t: 'react', r: raw['r'] as number } : null;
    case 'say': { const text = cleanMessage(raw['text']); return text ? { t: 'say', text } : null; }
    case 'vsig': { const d = readVoiceData(raw['d']); return isStr(raw['from']) && isStr(raw['to']) && d ? { t: 'vsig', from: raw['from'], to: raw['to'], d } : null; }
    case 'vmic': return typeof raw['on'] === 'boolean' ? { t: 'vmic', on: raw['on'] } : null;
  }
  return null;
}

/** A message from the host, or null if it isn't one. */
export function readToJoiner(raw: unknown): ToJoiner | null {
  if (!isObj(raw)) return null;
  switch (raw['t']) {
    case 'lobby': {
      const l = raw['lobby'];
      if (!isStr(raw['you']) || !isObj(l) || !Array.isArray(l['seats'])) return null;
      const seats: LobbySeat[] = [];
      for (const s of l['seats'] as unknown[]) {
        if (!isObj(s) || !isStr(s['id']) || !isStr(s['profileName']) || !isStr(s['sessionName'])) return null;
        const seat: LobbySeat = { id: s['id'], profileName: s['profileName'], sessionName: s['sessionName'], ...(typeof s['tag'] === 'string' ? { tag: s['tag'] } : {}), isHost: s['isHost'] === true, connected: s['connected'] !== false, ready: s['ready'] === true };
        if (typeof s['awaySince'] === 'number') seat.awaySince = s['awaySince'];
        if (s['busy'] === true) seat.busy = true;
        if (s['removed'] === true) seat.removed = true;
        if (s['micOn'] === true) seat.micOn = true;
        const bot = s['bot'];
        if (isObj(bot) && (bot['level'] === 'easy' || bot['level'] === 'normal' || bot['level'] === 'hard')) {
          // 9bm.D.2 (4.1.0): a style choice is kept only when it is one of the five values; anything else is dropped.
          const play = isPlayStyleChoice(bot['play']) ? bot['play'] : undefined;
          seat.bot = play === undefined ? { level: bot['level'] } : { level: bot['level'], play };
        }
        seats.push(seat);
      }
      const pl = l['pauseLimit'];
      return {
        t: 'lobby', you: raw['you'],
        lobby: {
          seats, jokers: l['jokers'] !== false, pauseLimit: typeof pl === 'number' ? pl : null, seating: readSeating(l['seating']), started: l['started'] === true, adding: l['adding'] === true,
          botSpeed: l['botSpeed'] === 'relaxed' || l['botSpeed'] === 'fast' ? l['botSpeed'] : 'normal',
          botReactions: l['botReactions'] !== false,
          aiStyle: normalizeStyle(l['aiStyle']),
          ...(l['recording'] === true ? { recording: true } : {}),
        },
      };
    }
    case 'refused': return { t: 'refused', why: isStr(raw['why']) ? raw['why'] : 'The host said no.' };
    case 'removed': return { t: 'removed' };
    case 'closed': return { t: 'closed' };
    case 'ping': return { t: 'ping' };
    case 'game': return readGameUpdate(raw);
    case 'nope': return { t: 'nope', why: isStr(raw['why']) ? raw['why'] : 'Not allowed.' };
    case 'react': {
      if (!isStr(raw['from']) || !Number.isInteger(raw['r'])) return null;
      const about = isStr(raw['about']) ? raw['about'] : undefined;
      return about === undefined
        ? { t: 'react', from: raw['from'], r: raw['r'] as number }
        : { t: 'react', from: raw['from'], r: raw['r'] as number, about };
    }
    case 'say': { const text = cleanMessage(raw['text']); return isStr(raw['from']) && text ? { t: 'say', from: raw['from'], text } : null; }
    case 'hostAway': return { t: 'hostAway' };
    case 'hostBack': return { t: 'hostBack' };
    case 'skipping': return typeof raw['on'] === 'boolean' ? { t: 'skipping', on: raw['on'] } : null;
    case 'vsig': { const d = readVoiceData(raw['d']); return isStr(raw['from']) && isStr(raw['to']) && d ? { t: 'vsig', from: raw['from'], to: raw['to'], d } : null; }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX);
}

export function seatName(seat: LobbySeat): string {
  return seat.sessionName.trim() || seat.profileName;
}

// ---------------------------------------------------------------------------
// Lobby changes (host's phone). Each returns a new lobby.
// ---------------------------------------------------------------------------

export function newLobby(hostProfile: string): Lobby {
  return {
    seats: [{ id: 'host', profileName: cleanName(hostProfile), sessionName: '', isHost: true, connected: true, ready: true }],
    jokers: true,
    pauseLimit: null,
    seating: 'host',
    started: false,
    botSpeed: 'normal',
    botReactions: true,
    aiStyle: 'classic',
  };
}

/** The next computer player id ("b1", "b2"…), never used by another seat. */
export function nextBotId(lobby: Lobby): string {
  let n = 1;
  while (lobby.seats.some((s) => s.id === `b${n}`)) n += 1;
  return `b${n}`;
}

/** CODE.md 9u C1: a computer player at the end of the table. Always connected and ready. */
export function addBot(lobby: Lobby, id: string, name: string, level: Level): Lobby {
  if (lobby.seats.some((s) => s.id === id)) return lobby;
  return {
    ...lobby,
    // 9bm.D.2 (4.1.0): a new computer starts with Random style (used only in Styles mode).
    seats: [...lobby.seats, { id, profileName: cleanName(name), sessionName: '', isHost: false, connected: true, ready: true, bot: { level, play: 'random' } }],
  };
}

/** CODE.md 9u C2: a computer player's level, as the host sets it. */
export function setBotLevel(lobby: Lobby, id: string, level: Level): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && s.bot ? { ...s, bot: { ...s.bot, level } } : s)) };
}

/** 9bp.B (4.2.0): a computer player's chip, as the host sets it. 'hard' = Classic Hard (no play); a style sets play. */
export function setBotChip(lobby: Lobby, id: string, chip: SeatChip): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => {
    if (s.id !== id || !s.bot) return s;
    return { ...s, bot: chip === 'hard' ? { level: 'hard' as const } : { level: s.bot.level, play: chip } };
  }) };
}

/** 9bm.D.2 (4.1.0): a computer player's style choice, as the host sets it (Styles mode). */
export function setBotPlay(lobby: Lobby, id: string, play: PlayStyleChoice): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && s.bot ? { ...s, bot: { ...s.bot, play } } : s)) };
}

/** Why a new phone can't join right now, or null if it can. */
export function joinProblem(lobby: Lobby, hello: { protocol: number; version: string; profileName: string }, hostVersion: string): string | null {
  if (hello.protocol !== LOBBY_PROTOCOL || hello.version !== hostVersion) {
    return `The phones have different Pubby versions (host ${hostVersion}, this phone ${hello.version}). Open Pubby with internet on both phones to update, then try again.`;
  }
  if (lobby.started) return 'The game has already started. No joining once it has started.';
  if (lobby.seats.length >= MAX_PLAYERS) return `The game is full (${MAX_PLAYERS} players).`;
  if (!cleanName(hello.profileName)) return 'This phone needs a name first.';
  return null;
}

export function addSeat(lobby: Lobby, id: string, profileName: string, sessionName: string, tag?: string): Lobby {
  if (lobby.seats.some((s) => s.id === id)) return lobby;
  return { ...lobby, seats: [...lobby.seats, { id, profileName: cleanName(profileName), sessionName: cleanName(sessionName), ...(tag ? { tag } : {}), isHost: false, connected: true, ready: false }] };
}

export function removeSeat(lobby: Lobby, id: string): Lobby {
  return { ...lobby, seats: lobby.seats.filter((s) => s.id !== id || s.isHost) };
}

export function renameSeat(lobby: Lobby, id: string, sessionName: string): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id ? { ...s, sessionName: cleanName(sessionName) } : s)) };
}

export function moveSeat(lobby: Lobby, id: string, by: -1 | 1): Lobby {
  const i = lobby.seats.findIndex((s) => s.id === id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= lobby.seats.length) return lobby;
  const seats = [...lobby.seats];
  [seats[i], seats[j]] = [seats[j]!, seats[i]!];
  return { ...lobby, seats };
}

export function setConnected(lobby: Lobby, id: string, connected: boolean): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id ? { ...s, connected } : s)) };
}

/** CODE.md 9u A5: a phone left the screen (or lost its link) at host time `at`. The seat is kept. 9ai.3: an away phone is not busy. */
export function setAway(lobby: Lobby, id: string, at: number): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && !s.isHost && s.awaySince === undefined ? { ...s, awaySince: at, busy: undefined } : s)) };
}

/** CODE.md 9aq.9 (3.0.0): reads a voice payload, or null if it isn't one. */
export function readVoiceData(raw: unknown): VoiceData | null {
  if (!isObj(raw)) return null;
  if (isObj(raw['sdp'])) {
    const sdp = raw['sdp'];
    return (sdp['type'] === 'offer' || sdp['type'] === 'answer') && isStr(sdp['sdp']) ? { sdp: { type: sdp['type'], sdp: sdp['sdp'] } } : null;
  }
  if ('ice' in raw) {
    const ice = raw['ice'];
    if (ice === null) return { ice: null };
    if (!isObj(ice) || !isStr(ice['candidate'])) return null;
    const mid = typeof ice['sdpMid'] === 'string' ? ice['sdpMid'] : null;
    const idx = typeof ice['sdpMLineIndex'] === 'number' ? ice['sdpMLineIndex'] : null;
    return { ice: { candidate: ice['candidate'], sdpMid: mid, sdpMLineIndex: idx } };
  }
  return null;
}

/** CODE.md 9aq.10 (3.0.0): a phone's mic is on or off. The host's own seat counts too. */
export function setMic(lobby: Lobby, id: string, on: boolean): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && (s.micOn === true) !== on ? { ...s, micOn: on || undefined } : s)) };
}

/** CODE.md 9ai.3 (2.36): a phone has (on) or has not got (off) a pop-up open. The host's own seat counts too. */
export function setBusy(lobby: Lobby, id: string, on: boolean): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && (s.busy === true) !== on ? { ...s, busy: on || undefined } : s)) };
}

/** CODE.md 9u A5: the phone is back. */
export function setBack(lobby: Lobby, id: string): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && s.awaySince !== undefined ? { ...s, awaySince: undefined } : s)) };
}

/** True when the phone is away (its seat is kept, not judged by the normal lost-link timer). */
export function isAway(lobby: Lobby, id: string): boolean {
  return lobby.seats.some((s) => s.id === id && s.awaySince !== undefined);
}

/** Phase 4d: a joining phone has reached the table screen. */
export function setReady(lobby: Lobby, id: string, ready: boolean): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && !s.isHost ? { ...s, ready } : s)) };
}

/** Phase 4d: the seats the game is still waiting for (not at the table yet, without a link, or away). */
export function waitingSeats(lobby: Lobby): LobbySeat[] {
  return lobby.seats.filter((s) => !s.isHost && !s.removed && (!s.ready || !s.connected || s.awaySince !== undefined));
}

/** CODE.md 9an.8 (H-g): the host removed this player during a started game. Clears away and busy. The seat stays. */
export function markRemoved(lobby: Lobby, id: string): Lobby {
  return { ...lobby, seats: lobby.seats.map((s) => (s.id === id && !s.isHost ? { ...s, removed: true, awaySince: undefined, busy: undefined } : s)) };
}

/**
 * Phase 4d: "Waiting for Fay", "Waiting for Ben and Fay", "Waiting for Ann, Ben and Fay".
 * Null when nobody is missing. Names come from the seats, so the host's phone
 * and every joining phone show the same text.
 */
export function waitingText(lobby: Lobby): string | null {
  const names = waitingSeats(lobby).map(seatName);
  if (names.length === 0) return null;
  return `Waiting for ${joinNames(names)}`;
}

/** Problems that stop the host starting. Same rules as the one-phone setup. */
export function lobbyProblems(lobby: Lobby): string[] {
  const out: string[] = [];
  if (lobby.seats.length < MIN_PLAYERS) out.push(`Add at least ${MIN_PLAYERS} players.`);
  const shown = lobby.seats.map((s) => seatName(s).toLowerCase());
  const dupAt = shown.findIndex((n, i) => shown.indexOf(n) !== i);
  const dup = lobby.seats[dupAt];
  if (dup) out.push(`Two players are called ${seatName(dup)}. One of them changes their name for this game on their phone.`);
  return out;
}

/** 9bd.A (3.8.0): the random-seats line for the settings summary (read-only on joining phones). */
export function seatingSummaryLine(lobby: Lobby): string {
  return seatingLine(lobby.seating);
}

/** "3 jokers" line for the settings summary. */
export function jokerLine(lobby: Lobby): string {
  if (!lobby.jokers) return 'Joker rule off';
  const n = jokerCount(Math.max(lobby.seats.length, MIN_PLAYERS), true);
  return `Joker rule on · ${n} jokers`;
}

/**
 * The players for `createSession`, in seat order: p1, p2… Kept with the link
 * id of each phone, so slice 2 can send each phone its own player view.
 */
export function sessionPlayers(lobby: Lobby): { players: { id: string; profileName: string; sessionName?: string; computer?: boolean; tag?: string }[]; hostId: string; linkIds: Record<string, string> } {
  const linkIds: Record<string, string> = {};
  let hostId = 'p1';
  const players = lobby.seats.map((s, i) => {
    const id = `p${i + 1}`;
    // CODE.md 9u C1: a computer player has no link; its moves are made on the host's phone.
    linkIds[id] = s.bot ? 'bot' : s.id;
    if (s.isHost) hostId = id;
    return { id, profileName: s.profileName, sessionName: s.sessionName.trim() || undefined, ...(s.bot ? { computer: true } : {}), ...(s.tag && !s.bot ? { tag: s.tag } : {}) };
  });
  return { players, hostId, linkIds };
}
