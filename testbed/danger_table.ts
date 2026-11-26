/**
 * 9az.2 item 5 (3.7.0): how the "weak hand" threshold for Deal again was calibrated. For each hand size (1 to 27
 * cards), 20,000 seeded random hands from one 52-card deck (no jokers); prints the 75th percentile and the mean of
 * handDanger, as the two tables in src/ai/people.ts. Run: npx tsx testbed/danger_table.ts
 */
import { handDanger } from '../src/ai/eval.ts';
import { seededRng } from '../src/rules/rng.ts';
import { card } from '../tests/ai/position.ts';

const ids: string[] = [];
for (const s of ['hearts', 'clubs', 'spades', 'diamonds']) for (let r = 2; r <= 14; r++) ids.push(`${s}-${r}`);
const rng = seededRng(20261126);
const top: number[] = [];
const avg: number[] = [];
for (let n = 1; n <= 27; n++) {
  const sums: number[] = [];
  for (let t = 0; t < 20000; t++) {
    const deck = [...ids];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    sums.push(handDanger(deck.slice(0, Math.min(n, deck.length)).map((id) => card(id))));
  }
  sums.sort((a, b) => a - b);
  top.push(Number(sums[Math.floor(0.75 * sums.length)]!.toFixed(2)));
  avg.push(Number((sums.reduce((a, b) => a + b, 0) / sums.length).toFixed(2)));
}
console.log('DANGER_TOP =', JSON.stringify(top));
console.log('DANGER_AVG =', JSON.stringify(avg));
