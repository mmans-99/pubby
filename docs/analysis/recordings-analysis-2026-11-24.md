# Pubby: how people and computers play (recordings 2026-11-24)

**Source:** 4 online games on 3.3.1, 5 seats each (3 people + 2 computers in three games, 4 people + 1 computer in one), 37 rounds played to the end, 2,984 cards played, 491 slaps, 33 take-cards asks, 13 forfeits. The file had only your seat's view, so each round's hands were rebuilt backwards from the public log (every card played, every slap pick-up, every take). About 80 of roughly 1,900 cards could not be tied to one owner (cards that moved in a take and were played later), and the loser's last few cards are unknown. Seat names are P1 to P5; P1 was the host each time. The computer level isn't in the recording.

## 1. Card play: people and computers are close

| | People | Computers |
|---|---|---|
| Lead the highest card of the suit (when holding 2+) | 51% | 50% |
| Lead the lowest | 32% | 46% |
| Lead from the middle | **16%** | 5% |
| Early tricks (1 to 3): lead the highest | 98% | 95% |
| Following under the top: dump the highest card that stays under | 97% | 99.6% |
| Slap with the highest-ranked card in hand | 85% | 81% |
| Median time per card | 2.0 s (p90 5.7 s) | 1.1 s (p90 3.2 s) |

- **Both** know the basics: high cards are safe early, and when you can't win a trick you throw your highest card that stays under the top.
- **People mix their leads.** They lead from the middle three times as often as computers. That hides what they hold. Computers lead highest or lowest, so their leads are easy to read.
- **People take longer and vary it.** Computers answer in about a second every time. 3.5.0's human timing is aimed at this.
- **Jokers:** people mostly lead a joker while they still hold 3+ cards (16 of 29), to hand the lead on without risk. Computers split theirs between leads and follows.

## 2. Take-cards asks: when, who and why

- **People ask late and cheaply.** They asked from trick 9 to trick 25, usually with a big hand (7 to 15 cards), and usually asked someone with 1 or 2 cards. That takes few cards and gives them the lead.
- **Computers ask on schedule.** 9 of their 13 asks came on trick 9 exactly, which is when the gate opens. People can see them coming.
- **Answers:** 29 of 33 asks were accepted. All 4 refusals came from people:
  - Each refuser held only 1 or 2 cards, and 3 of the 4 held a joker. They were going out soon anyway, so refusing cost them nothing.
  - 3 of the 4 had slapped the asker again and again that game (17 to 1, 30 to 4, and 2 slaps that round in a 17 to 16 rivalry). Refusing kept a rival stuck, and kept the refuser in a seat where they could slap the rival again.
  - The computers' refuse rule today is the opposite: it only refuses with 3+ cards.
- **Escaping the last two:** one person with 1 card asked a computer holding 4 for its cards. That moved them away from a losing bottom two.

## 3. Rivals

- **The main rivalry: P1 slapped P5 48 times in the long game.** P5 slapped P1 9 times. P1 sits right after P5, so P1 is naturally placed to slap, but P1 also refused P5's take-cards ask late in the game.
- **P3 (your seat in the long game) slapped computer P2 40 times**, and P2 slapped P1 39 times. People pile onto a computer that keeps taking tricks.
- **Watching (after going out):** people mostly watched other people's hands. Computers turned down 4 of 15 watch requests; people agreed to all 20.

## 4. Endgame: forfeits and the waste pile

- **Nobody picked up the waste pile, ever.** All 3 computer pick-up-or-forfeit choices were forfeits. The piles were 35+ cards and the other player held 7 to 16.
- **People forfeit fast when the last two is lost**, mostly 2 to 5 seconds after being slapped in it. Of their 10 forfeits:
  - **Locked out:** they had the lead, and the other player had no cards in any suit they held, so every lead was slapped back into their hand. For example, P5 held 2H 7H 8H against a player with no hearts. They forfeited with fewer cards than their opponent.
  - **Hopeless count:** for example, 8 cards against 1. Playing on only wastes time.
- **Computers never forfeit early.** They play every last two to the end.
- **Setting up for the end:**
  - Players who weren't winning a round used take-cards asks on 1-card players to get the lead back.
  - People called Deal again 29 of the 31 times it was called, and the vote passed 12 times. Computers called it twice.

## 5. Flushing out

There were 51 spots like this: the next player was known to hold a higher card of the suit (they had picked it up after a slap), and the player after them was known to have none of that suit. People played under that known card 15 times and over it 8 times. Computers went over it 13 times out of 28, which often meant taking the slap themselves. Playing just under the card makes the next player go over it, and then they get slapped.

## 6. Who did well

- **Long game (26 rounds):** P3 (person) and P4 (computer) shared the best average place (2.62). P3 had 8 wins and only 1 last place; P4 had 7 wins and 3 last places. The other computer, P2, was among the worst (3.35, 9 last places), along with P5.
- **P3's style:** leads high or mid much more than low (55 high, 16 mid, 10 low), refused 2 asks from players they kept slapping, watched other hands most (12 times), and called Deal again 9 times.
- **P5's style:** asked for cards the most (6 times), mixed their leads the most (24 from the middle), and was slapped the most (87 times, 236 cards picked up).
- **The shorter games** were too short to rank anyone. In the game with 4 people, the only computer came last in 4 of its 6 rounds.

## What goes into the plan (CODE.md 9ay)

- Computers pick up the waste pile when a rollout says they can win with it.
- They forfeit a locked or hopeless last two.
- They refuse asks only when it costs no place and they have a grudge or can keep slapping the asker.
- They flush out a card by playing just under the next player's known higher card.
- Their take-cards asks come at less predictable times and favour 1- or 2-card targets.
- Mixed leads and human timing are already in 3.4.0 and 3.5.0.
