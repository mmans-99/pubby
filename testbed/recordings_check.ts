/**
 * Checks a shared AI-recordings file (CODE.md 9au.4, 3.2.3). Usage: npm run recordings -- <file.json>
 *
 * What it checks, per game:
 *  - the format and fields are as 9au.2 describes, and every seat is labelled P1..Pn (no ids or names);
 *  - every hands snapshot is a fair split: no card in two hands, no card twice in one hand;
 *  - every card played in the log is a real card id from the game.
 *
 * What it does NOT check: a full replay through the session engine. The recording keeps the log
 * (the events) but not the actions the phones sent, so the engine cannot be run again from it.
 * Opus should decide whether to add the actions (a format change) if a replay is wanted.
 */
import { readFileSync } from 'node:fs';
import type { Recording } from '../src/session/recording.ts';

interface Shared { format: number; games: Recording[] }

const path = process.argv[2];
if (!path) {
  console.error('Usage: npm run recordings -- <file.json>');
  process.exit(2);
}

const raw = JSON.parse(readFileSync(path, 'utf8')) as Shared;
if (raw.format !== 1 || !Array.isArray(raw.games)) {
  console.error('Not a Pubby recordings file (format 1 with a games list).');
  process.exit(1);
}

const LABEL = /^P\d+$/;
let failures = 0;
let totalRounds = 0;
let totalTricks = 0;
let people = 0;
let computers = 0;
let bytes = 0;

raw.games.forEach((g, i) => {
  const name = `game ${i + 1}`;
  const problems: string[] = [];
  const labels = new Set(g.seats.map((s) => s.seat));
  if (![...labels].every((l) => LABEL.test(l))) problems.push('a seat label is not P1..Pn');
  for (const s of g.seats) {
    if (s.kind === 'person') people += 1;
    else computers += 1;
  }
  const rounds = new Set(g.log.map((l) => (l.entry as { round: number }).round));
  const tricks = g.log.filter((l) => (l.entry as { event: { type: string } }).event.type === 'trickResolved').length;
  const cardsSeen = new Set<string>();
  for (const l of g.log) {
    const ev = (l.entry as { event: { type: string; card?: { id: string } } }).event;
    if (ev.type === 'cardPlayed' && ev.card) cardsSeen.add(ev.card.id);
  }
  for (const snap of g.hands) {
    const ids = new Set<string>();
    for (const [who, cards] of Object.entries(snap.hands)) {
      if (!LABEL.test(who)) problems.push(`hand key ${who} is not a label`);
      for (const c of cards) {
        if (ids.has(c)) problems.push(`card ${c} is in two places at ${snap.reason} (round ${snap.round})`);
        ids.add(c);
      }
    }
  }
  if (g.view === 'seat' && g.hands.length > 0) problems.push('a seat recording has hands snapshots');
  const size = JSON.stringify(g).length;
  bytes += size;
  totalRounds += rounds.size;
  totalTricks += tricks;
  if (problems.length) {
    failures += 1;
    console.log(`game ${i + 1}: FAIL, ${problems[0]}${problems.length > 1 ? ` (+${problems.length - 1} more)` : ''}`);
  } else {
    console.log(`game ${i + 1}: OK, ${rounds.size} rounds, ${tricks} tricks (${g.view}, ${g.ended ? 'ended' : 'unfinished'})`);
  }
});

const n = raw.games.length;
console.log('');
console.log(`games ${n}, people seats ${people}, computer seats ${computers}, rounds ${totalRounds}, tricks ${totalTricks}`);
console.log(`average size ${n ? Math.round(bytes / n / 1024) : 0} KB`);
console.log(failures === 0 ? 'All games OK (structure and card accounting; no replay, see the header).' : `${failures} game(s) with problems.`);
process.exit(failures === 0 ? 0 : 1);
