/**
 * CODE.md 9bc.E (3.7.2): measure the computer's leads and forfeits on a shared recording.
 * Usage: npx tsx testbed/recorded_leads.ts [recording.json]
 * For every lead by a computer seat it rebuilds the position and asks Normal and Hard (Classic and Like people)
 * for their lead, then counts leads into a suit a player is known to be out of while a safe suit was held
 * (split by how the void was learned), and recorded forfeits and whether they were proven lost.
 * Approximations are marked in the output; they are for comparing builds, not a rules check.
 */
import { loadRecordings, positionFromRecording } from '../tests/ai/recorded.ts';
import { chooseCard, chooseLastTwoForfeit } from '../src/ai/moves.ts';
import { provenLost } from '../src/ai/lasttwo.ts';
import { seededRng } from '../src/rules/rng.ts';
import type { Persona } from '../src/ai/persona.ts';
import { handsAt } from '../src/session/recording_replay.ts';
import { weightedSample } from '../src/ai/read.ts';
import { leadRiskW } from '../src/ai/eval.ts';

const file = process.argv[2] ?? 'testbed/recordings/2026-11-28.json';
const rec = loadRecordings(file).games[0]!;
const computers = rec.seats.filter((s) => s.kind === 'computer').map((s) => s.seat);
const configs = [
  { level: 'normal', style: 'classic' },
  { level: 'normal', style: 'people' },
  { level: 'hard', style: 'classic' },
  { level: 'hard', style: 'people' },
] as const;

type Tally = { leads: number; voidSafeHeld: number; voidSafeHeldElimOnly: number; leaderTakesSlap: number };
const tally = new Map<string, Tally>();
const key = (c: (typeof configs)[number]) => `${c.level}/${c.style}`;
for (const c of configs) tally.set(key(c), { leads: 0, voidSafeHeld: 0, voidSafeHeldElimOnly: 0, leaderTakesSlap: 0 });

// Leads: the first standard card played after a trick ends (or the round starts), by a computer seat.
let leadNext = true;
const leadPositions: { index: number; seat: string }[] = [];
rec.log.forEach((l, i) => {
  const e = (l.entry as { event: { type: string; player?: string } }).event;
  if (e.type === 'trickResolved' || e.type === 'roundStarted') leadNext = true;
  else if (e.type === 'cardPlayed') {
    if (leadNext && e.player && computers.includes(e.player)) leadPositions.push({ index: i, seat: e.player });
    leadNext = false;
  }
});

for (const { index, seat } of leadPositions) {
  for (const c of configs) {
    const p = positionFromRecording(rec, index, seat, { level: c.level, style: c.style });
    const persona: Persona = { level: c.level, personality: 'counter', ...(c.style === 'people' ? { style: 'people' as const } : {}) };
    const id = (chooseCard(p.seen, p.memory, persona, seededRng(42)) as { cardId?: string } | null)?.cardId;
    if (!id) continue;
    const t = tally.get(key(c))!;
    t.leads++;
    const card = p.seen.view.myHand.find((x) => x.id === id);
    if (!card || !('suit' in card)) continue;
    // Only players still holding cards can slap (a player who is out is not counted, as in knownSlap).
    const others = p.seen.view.players.filter((x) => x.id !== seat && x.cardCount > 0).map((x) => x.id);
    const voidedBy = others.filter((o) => p.memory.voids[o]?.has(card.suit));
    // "Safe" is the bot's own view: no known void, and the sampled deals (the same knowledge it uses) leave it a chance of no slap.
    const deals = weightedSample(p.memory, p.seen, 200, seededRng(42), {});
    const safeHeld = p.seen.view.myHand.some((x) => 'suit' in x && !others.some((o) => p.memory.voids[o]?.has(x.suit)) && leadRiskW(p.memory, p.seen, deals, x.suit) < 1);
    if (voidedBy.length > 0 && safeHeld) {
      t.voidSafeHeld++;
      // Approximation: every holder of the void was worked out by elimination (declared, then three suits shown).
      if (voidedBy.every((o) => p.memory.deduced.has(o))) t.voidSafeHeldElimOnly++;
    }
    // Approximation: the led card is the highest of its suit in hand, so the leader takes a slap on it.
    const sameSuit = p.seen.view.myHand.filter((x) => 'suit' in x && x.suit === card.suit);
    if (voidedBy.length > 0 && sameSuit.every((x) => 'rank' in x && 'rank' in card && x.rank <= card.rank)) t.leaderTakesSlap++;
  }
}

console.log(`file ${file}; game 0; computer seats ${computers.join(' ')}; leads by computers: ${leadPositions.length}`);
for (const [k, t] of tally) console.log(`${k}: leads ${t.leads}; into a known void with a safe suit held ${t.voidSafeHeld} (elimination only ${t.voidSafeHeldElimOnly}); leader takes the slap (approx.) ${t.leaderTakesSlap}`);

// Forfeits by computer seats, at the decision point (before the forfeit entry).
rec.log.forEach((l, i) => {
  const e = (l.entry as { event: { type: string; player?: string } }).event;
  if (e.type !== 'forfeited' || !e.player || !computers.includes(e.player)) return;
  const p = positionFromRecording(rec, i, e.player, { level: 'normal' });
  const persona: Persona = { level: 'normal', personality: 'counter' };
  const wouldForfeit = chooseLastTwoForfeit(p.seen, p.memory, persona, () => 0) !== null;
  console.log(`forfeit by ${e.player} at log ${i}: proven lost ${provenLost(p.seen, p.memory)}; Normal chance-0 forfeit ${wouldForfeit}`);
});
void handsAt;
