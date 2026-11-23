/**
 * Checks a shared AI-recordings file (CODE.md 9au.4 and 9av.B, 3.2.4). Usage: npm run recordings -- <file.txt or file.json>
 * The 3.3.1 share and save files are .txt (CODE.md 9ax.1); the content is the same JSON either way.
 *
 * What it checks, per game:
 *  - the format and fields are as 9au.2 describes, and every seat is labelled P1..Pn (no ids or names);
 *  - every hands snapshot is a fair split: no card in two hands, no card twice in one hand;
 *  - a replay: from each round's first snapshot, the log's card moves (plays, slaps, pick-ups,
 *    takes, discards) are applied, and each later snapshot must equal the replayed hands
 *    (src/session/recording_replay.ts). Deals and swaps are not replayed (the log does not name
 *    their cards), so the replay restarts at the next round's snapshot. Jokers are checked by count.
 *
 * Seat recordings (joined phones) have no hands, so only the structure is checked for them.
 */
import { readFileSync } from 'node:fs';
import type { Recording } from '../src/session/recording.ts';
import { replayRecording } from '../src/session/recording_replay.ts';

interface Shared { format: number; games: Recording[] }

const path = process.argv[2];
if (!path) {
  console.error('Usage: npm run recordings -- <file.txt or file.json>');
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
let totalReplayed = 0;
let people = 0;
let computers = 0;
let bytes = 0;

raw.games.forEach((g, i) => {
  const problems: string[] = [];
  const labels = new Set(g.seats.map((s) => s.seat));
  if (![...labels].every((l) => LABEL.test(l))) problems.push('a seat label is not P1..Pn');
  for (const s of g.seats) {
    if (s.kind === 'person') people += 1;
    else computers += 1;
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

  const replay = replayRecording(g);
  if (!replay.ok && replay.problem) problems.push(`replay: ${replay.problem}`);

  const size = JSON.stringify(g).length;
  bytes += size;
  totalRounds += replay.rounds;
  totalTricks += replay.tricks;
  totalReplayed += replay.replayed;
  if (problems.length) {
    failures += 1;
    console.log(`game ${i + 1}: FAIL, ${problems[0]}${problems.length > 1 ? ` (+${problems.length - 1} more)` : ''}`);
  } else if (g.view === 'seat') {
    console.log(`game ${i + 1}: OK, ${replay.rounds} rounds (seat recording: structure only, ${g.ended ? 'ended' : 'unfinished'})`);
  } else {
    console.log(`game ${i + 1}: OK, ${replay.rounds} rounds, ${replay.tricks} tricks; replayed ${replay.replayed} stretches, ${replay.skipped} skipped (${g.ended ? 'ended' : 'unfinished'})`);
  }
});

const n = raw.games.length;
console.log('');
console.log(`games ${n}, people seats ${people}, computer seats ${computers}, rounds ${totalRounds}, tricks ${totalTricks}, stretches replayed ${totalReplayed}`);
console.log(`average size ${n ? Math.round(bytes / n / 1024) : 0} KB`);
console.log(failures === 0 ? 'All games OK (structure, card accounting and replay).' : `${failures} game(s) with problems.`);
process.exit(failures === 0 ? 0 : 1);
