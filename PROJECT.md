# Pubby — Game Spec

**Status:** Phase 1 (rules engine and session layer) done. Phase 2 (pass-and-play UI) in progress. Each change is play-tested by the user before it is committed (see `CLAUDE.md`). Items marked **OPEN** need a decision before they are built.

Pubby is a multiplayer shedding card game based on Bhabhi (also called Get Away). It is played as a phone-only, offline-capable web app. The goal of each round is to get rid of all your cards. The last player holding cards is the round loser (the "Bhabhi").

---

## 1. Players and sessions

- **Player count:** 2 to 8.
- **Platform:** Phones only, for now.
- **Profiles:** Each person has a saved profile with a name. This is their default name everywhere. Profiles are stored on the phone that created them (see section 10).
- **Profiles in a saved game (user 2026-11-08, version 2.2):** a profile that is in the game in progress can't be deleted ("Sam is in the game in progress. Finish or end that game first."). If a profile still goes missing another way (the phone or browser clears its storage), the saved game can't carry on: "Carry on" is off, the main menu says who is missing, and New game (tapped twice) ends it.
- **Session names:** When a game is set up, a player can choose a different name for that session only. Example: profile "Ferrari", session name "Speedy". Everyone sees the session name during that game. The profile name returns afterwards.
- **Host:** One player hosts the game. The host sets up the game (including the joker option, section 7), can pause and resume the game, moves the game on from the results screen, ends the session if needed, and decides any vote that has no majority (section 1.1).
- **Chaos scaling:** Higher player counts are meant to be more chaotic. Rules that depend on player count are listed below.

### 1.1 Voting (applies to every vote in the game)
- A vote passes with a **majority**: more than half of the players.
- If more than half vote no, the vote **fails**. The host is not asked.
- If no majority is reached either way (a tie, or too few votes), **the host decides**.
- **The asker is YES (2.32):** The player who calls a vote is an automatic YES on it. They are not asked to vote. The automatic Ultimate Round vote has no asker.
- **Counting (2.32):** A vote is not decided until everyone has voted, unless the host counts it early. If everyone has voted and more than half say yes, it passes; if more than half say no, it fails; if there is a tie, it goes to the host. When the host counts early, the players who have not voted count as not-yes, so a passing vote needs more than half of all players as yes.
- **Result pop-up:** Every vote ends with a bold pop-up on every phone showing the decision, for example:
  - "Majority says… YES!" or "Majority says… NO!"
  - "Host says… YES!" or "Host says… NO!" when the host decided.
  - It names what was decided (for example "Reshuffle!", "Target: 15 points", "Ultimate Round!").
- **Two players: no votes (decided 2026-11-07).** With 2 players, every split vote used to go to the host. Instead, one player asks and the other agrees or refuses. It only happens if both agree; the host never decides. The asker counts as a yes. If the host stops waiting for an answer, that counts as no. This covers the reshuffle, the target score, the Ultimate Round (including the automatic one when the target is reached) and the draw offer. Pop-ups say "Both agree… YES!" or "Not agreed… NO!".
- **Votes only happen outside a round.** There are two places they can happen:
  - Before a round starts: the reshuffle vote (section 2a).
  - On the results screen after a round: the target score vote and the Ultimate Round vote (section 9).
  - The target score vote can also happen before round 1 starts (section 9).

---

## 2. Round start: who shuffles, deals, and leads

A **game** is a match made of several **rounds**. Each round ends when one player is left holding cards.

- **Round 1:** The host shuffles, deals, and leads.
- **Later rounds (3.1.0, section 12aa):** the winner of the last round picks who shuffles and deals. They tap a player's seat at the table (themselves included), the same way they pick who leads, and then the shuffle and deal start. Until 3.1.0 the round loser (Bhabhi) dealt. The Ultimate Round uses the same pick.
- **Who leads after round 1:** The round winner chooses who leads, including themselves.
- **Missing-suit override:** A player who is missing a suit leads regardless of the above (section 5).

### Sequence at the start of each round
1. Deal (section 2b).
2. Every player looks at their own cards.
3. **Reshuffle vote** (section 2a). Happens before every round.
4. **Hidden swap** (section 3). 2 and 3 player games, every round.
5. Missing-suit declarations and mini-game (section 5).
6. The round begins.

The order of steps 3 and 4 does not matter to the players, so the order above is fixed.

### 2a. Reshuffle vote
- **Players:** 2 to 8. Applies to all game sizes.
- **Who can call it:** Any player.
- **When:** Before every round, after everyone has looked at their cards. Once the round has begun, it can no longer be called.
- **Passing rule:** Majority vote, once everyone has voted (2.32). The player who calls it is an automatic YES. If there is no majority, the host decides.
- **Closing the window:** If nobody calls a vote, the host taps "Start the round". After a failed vote, the round carries on by itself. After a passed vote, the cards are dealt again and the window opens again (see below).
- **If it passes:** The dealer of that round shuffles the cards again and deals them again. This includes the hidden decks.
- **Once per deal, as many deals as wanted (user 2026-11-15 23:12, section 12t; was "once per round"):** one reshuffle vote per deal. If it passes, after the new deal everyone looks at their cards again and "Deal again?" is back, so another vote can be called (no limit on how many times a round is dealt). If a vote fails, the round starts with that deal.
- **Changed back (user 2026-11-18 19:07, planned 2.38.2, `CODE.md` 9ap Part H): one "Deal again?" vote per round.** After one vote, passed or failed, it can't be called again until the next round.

### 2b. Dealing
- **The deck:** One standard 52-card deck for every player count, plus jokers when the joker rule is on (section 7).
- **Full deck every round:** Every round starts with all 52 cards and all jokers again. Cards swapped out and jokers used only leave the game for that round.
- **Hidden decks every round:** In 2 and 3 player games, hidden decks are set aside every round (so nobody can count cards), and the hidden swap is offered every round.
- **Hidden decks first (2 and 3 player games):** Before the dealer starts, the game deals the hidden decks automatically in the background. **They are never shown on any screen, not even during the deal.** There is no hidden-deck pile, count, or animation. The only sign they exist is the swap option (section 3). Each hidden deck gets one player's share: the number of cards divided by (players + hidden decks), rounded down. Example: 2 players with jokers on is 54 cards, so each hidden deck gets 13 and 28 are left for the players.
- **The dealer deals only to players.** The remaining cards go to the players, never to the hidden decks.
- **Remainder cards:** Not an issue. Hands can end up uneven, and that's fine.
- **Two deal modes.** The dealer can switch between them at any time, including during an auto deal. **The deal starts in manual mode.**

**Auto deal**
- The dealer taps the first player's name.
- Cards are dealt one at a time, **clockwise**, moving around the table until every card is dealt.
- Each card is shown with an animation as it moves to its player. During the animation, the dealer can switch to manual dealing.

**Manual deal**
- The dealer taps a player's name, and one card goes to that player.
- The dealer repeats this for each card.
- **Even deal:** once a player gets a card they are greyed out until every player has had one in that lap; then everyone opens up again, except the player who just got the last card (never two in a row). This keeps hands as even as possible. It also holds across switches: auto deal skips players who are greyed out.

---

## 3. Hidden swap (2 and 3 player games only)

- **Players:** 2 or 3 only.
- **Hidden decks:**
  - 2 players: 2 hidden decks.
  - 3 players: 1 hidden deck.
  - 4 to 8 players: no hidden decks.
  - They are dealt automatically in the background before the dealer deals the players (section 2b).
  - **Never shown.** No screen ever displays the hidden decks. Players only see a "Swap cards" option at the start of each round in 2 and 3 player games.
- **Purpose:** Players cannot work out exactly what the others hold.
- **Timing:** At the start of every round, after the reshuffle vote. Each player can swap once per round.
- **How it works:**
  1. Each player looks at their cards.
  2. The player chooses up to 4 of their own cards to swap, or none.
  3. The chosen cards leave the game. The player receives the same number of random, unknown cards from the hidden decks.
- **Given-away cards** leave the game. They do not go into the hidden decks or the waste pile.
- **Jokers can be hidden (decided 2026-11-07):** jokers can end up in the hidden decks or be swapped out, so fewer jokers than the count shown may be in play. That's fine. In 2 and 3 player games the joker count message adds a note that some jokers may be in the hidden decks, and the quick rules explain how the hidden decks work.

---

## 4. Turn structure and tricks

1. The leader plays any card face up to start a trick. There is no special opening card.
2. Clockwise, each player must play a card of the led suit if they have one.
3. **Slap (the cut):** If a player has no card of the led suit, they may play any card of any suit. This is a **slap**, and it stops the trick (see section 4.1).
4. When every player has played or the trick is stopped, the trick is resolved.
5. The player who played the highest card of the led suit leads the next trick. If that player has gone out, whoever played the **next highest** card of the led suit leads instead.
6. A player who empties their hand is **out** and can watch the rest of the round.
   - **Going-out pop-up:** Each time a player goes out, a pop-up shows their name and the place they came (for example "Ferrari is out! Came 2nd").
   - **Place badge:** Their place stays visible next to their name for the rest of the round.
   - **Last two:** When the round ends, one pop-up announces both: who came second last (with the place), and the last player, called **the loser**. In a 2-player game it says who wins and who is the loser.
   - **Wording:** The round's 1st place is called **the winner**. The round end never calls anyone "the Pubby".
7. Cards from completed tricks go to the **waste pile** (see section 6 for the exception).

**Card ranking:** Ace is high. Within a suit, 2 is lowest, then 3 to 10, J, Q, K, and A is highest.

The Ace of Spades has no special rule. It is an ordinary card.

### 4.1 Slap
- A slap happens when a player plays an off-suit card (step 3 above). That player is the **slapper**.
- **Effect:** The trick stops immediately. The player who holds the highest card of the led suit picks up **all the cards played in that trick**, including the slap card, and adds them to their hand. That player is the **slapped** player. They then lead the next trick.
- **Feedback:**
  - A comic-book style **"SLAP!"** pop-up appears on every screen. It must be big and hard to miss. Underneath, in a smaller font: who slapped who (for example "Speedy slapped Ferrari") and how many cards were picked up.
  - **The pop-up has no emoji or catch-phrase on it.** It stays up for 4 seconds (a countdown bar shows this; long enough to rub it in), then closes by itself. Nobody has to tap it.
  - **Reactions, any time:** a reactions button (a speech bubble line icon since 9bl.H.7, was 😂) on every game screen slides open a reactions bar. Everyone can spam the laughing-with-tears emoji 😂 and the catch-phrases, including while the SLAP! pop-up is up. Each tap appears, floats up and fades out. The bar stays open until it's put away. No other emoji for now.
  - **Multiplayer (later):** each reaction shows who sent it and comes from that player's side of the table.
  - Catch-phrases (tap to send). Starting set:
    - "Don't let the cards control you, you control the cards."
    - "Craftyyyy"
    - "You got slapped"
    - "You got slapped by a kiiid"
  - More catch-phrases will be added by the user later. The catch-phrase list must be easy to edit.

### 4.2 Take-cards request

- **Why:** A player who keeps getting slapped by the same person, and can't get past them, can try to take another player's cards to change their hand.
- **What it does:** The requester takes **all** of another player's cards.
  - The requester does not see the cards before taking them.
  - Nobody else is told which cards moved. Everyone can see the card counts change.
- **Who can be asked:** Any other player still holding cards. This includes the player who keeps slapping them, or someone else whose cards would help.
- **Leader only (user 2026-11-18, section 12y):** only the player about to lead can ask, before playing their first card; if they get the cards they lead the next trick. Tapping a player asks to confirm first.
- **Before a trick only:** Requests can only be made **before a trick starts**: after one trick ends and before the first card of the next trick is played. The option is not shown during a trick. It must be decided before the trick starts: the leader can't play the first card while a request is still waiting for an answer.
- **One at a time, no cost:** A player can ask only one player at a time. Once that request is answered or withdrawn, they can ask again before a later trick. Asking costs nothing.
- **Agreement:** The asked player agrees or refuses. The host does not approve (the user may add host approval back later). The requester can withdraw a request that hasn't happened yet.
- **Asked by more than one player:** If two or more players ask the same player before a trick, that player chooses who gets their cards (or refuses everyone). The others are told no.
- **Private (one-phone games):** Only the players involved see the request. In network games everyone sees who asked whom (section 12, user 2026-11-12). The cards moving is shown to everyone (who took from whom, and how many), never which cards.
- **On one phone (pass-and-play):** Before a trick, the "Pass the phone to (leader)" screen has a "Someone wants to take cards" button. Pick who is asking; the phone goes to them in private to choose a player. The leader can also ask from their own hand screen. The phone then goes to the asked player to answer.
- **The player whose cards are taken** has no cards left, so they are **out**, by the normal rules, and take the next finishing place at that moment.
- **Who it helps (confirmed 2026-11-07):** the asked player gets the advantage: they go out straight away with the next place. The asker gets a new hand (and more cards). This is intended.
- **Who leads after (changed 2026-11-18):** the player who took the cards leads the next trick.
- **Not with two left:** Not allowed when only two players hold cards (it would just be a forfeit), so never in a 2-player game. Any waiting requests are cancelled when the round gets down to two players, or when either player goes out.

---

## 5. Missing-suit declaration (before a round starts)

- After the deal, if a player holds **no cards of a suit**, they must **declare** it.
- **The missing suit is secret (user 2026-11-13):** no one else is told which suit it is. The table only sees who leads and why ("Missing a suit"). Other players find out which suit is missing only during play (a slap shows it). Computer players learn it the same way.
- A player who declares a missing suit **leads first in that round**, regardless of any other rule.
- **If more than one player is missing a suit:** a mini-game decides who leads. The **slowest** player in the mini-game leads first.

### Mini-game: Reaction Tap (chosen)
- Only the players who are missing a suit take part.
- The screen shows "Wait…", then turns green after a random delay.
- Each player taps as soon as the screen turns green. Reaction times are recorded.
- **The slowest reactor leads first.**
- **If the slowest reactors are tied,** only those tied players play Reaction Tap again. This repeats until one slowest player is decided.
- **A false start** (tapping before the screen turns green) counts as the slowest time, so that player loses.

---

## 6. Waste pile and the final two

- The waste pile is normally out of play. Cards go there after a trick and are not picked up again.
- **Exception (final two, every game size):** When only two players still hold cards, the rule applies when one of them plays their **last card**. In a 2-player game this is from the very first trick. Tricks where nobody plays their last card follow the normal rules.
- **Last card lower** than the other player's card, or **a slap** (their last card is played off-suit as a slap): that player goes out and **wins** the round. A last card that is *slapped by the other player* is picked up, and that player stays in (Decided list).
- **Last card higher** than the other player's card: that player must choose:
  - **Pick up the whole waste pile** (including this trick) and play on. They lead next. They keep the option to forfeit at any time while two players are left.
  - **Once per round (built 3.1.0, section 12aa):** the pick-up can be used once per round. If a higher last card happens again in the same round, there is no pick-up: that player comes last and the round ends (the round-end pop-up says "played higher again"). The felt shows "No pick-up left this round" once it is used.
  - **Forfeit:** they take last place (the same as a Bhabhi) and the other player takes the higher place. The round ends.
- **Forfeit at any time (user 2026-11-15 23:00, section 12s):** either of the last two players may forfeit at any time while only the two of them are left in the round: on their turn or not, mid-trick, and while the other player is choosing pick up or forfeit. This is in every game size, so in a 2-player game it is there from the first trick. They take last place and the other player takes the higher place; the round ends. It needs two taps ("Forfeit", then "Tap again to forfeit (last place)"). This is **added** to the pick-up-or-forfeit choice above, which stays as it is. **Computer players (3.6.0, section 12ab):** Easy never uses it. Normal and Hard use it only for a last two that is really lost (user 2026-11-26: "only truly lost"): Hard when it finds no way to win, Normal when it has the lead and the other player is known to be out of every suit it holds (so every lead is slapped back), and not every time.
- **Jokers in the final two:** Jokers can always be played, including against a last card. A last card that meets only a joker (no normal card from the other player) goes out unopposed and **wins** (section 7).
- **Both go out in the same trick:** the lower card, or the slapper, wins. The other takes last place.
- **Only the player who played their last card** can face the pick-up-or-forfeit choice.

---

## 7. Joker Rule

- **Setup option:** When the host sets up the game, they can turn the joker rule off. It is on by default.
- **Joker count (when on):**
  - 2 jokers for 2 to 5 players.
  - 3 jokers for 6 to 8 players.
- **Dealt from the player deck.** Jokers are part of the normal deal, not set aside.
- **Joker count shown:** The game shows the total number of jokers in the deck to all players at the start of the game. It is not updated during play. It is there to make players aware that jokers are in play somewhere.
- **Jokers are playing cards.** They count as cards in a player's hand (for card counts and taking cards).
- **You can't hold only jokers:** When a player plays their **last normal card** and only jokers are left in their hand, that normal card counts as their **last card**. This is the same when the last card is a slap. A joker is never a last card.
  - **The jokers are set aside, not thrown away straight away (user 2026-11-15 23:00, section 12s; changed from "thrown away at once"):** they stay with the player until it is settled whether that player really goes out.
  - **The player goes out** (the trick ends and their hand is empty, or the round ends): the jokers are thrown away (they leave the game).
  - **Hidden from the table (planned, section 12ab):** until it is settled, other players still see those jokers in the player's card count and fan; nothing visibly leaves or comes back.
- **The player is slapped** in that trick (they picked up the trick): the jokers **go back into their hand** with the picked-up cards.
  - **Final two, higher last card:** if they **pick up the waste pile**, the jokers go back into their hand too. If they forfeit, the jokers are thrown away.
- **Use:** A joker is a wild card. A player may play it on their own turn, even if they could follow suit. Playing it skips their turn.
- **Joker as the lead:** If the leader plays a joker as the first card of a trick, they have started the trick and are part of it, but nothing in it affects them: they can't be slapped and don't play again in that trick. The joker is gone and the next player clockwise plays any card, which sets the suit for the rest of the trick. This is the same in the final two. (Wording settled 2026-11-07: the screens say "same trick", not "starts the trick".)
- **After use:** The joker leaves the game. It does not go into the waste pile.
- **Warning (2026-11-07):** in the final two, if you pick a joker when it would hand the other player the win, the screen warns you: "Careful: if you play this joker, Ben can play their last card unopposed and win the round." It only uses what everyone can see (card counts), so it shows when you're leading and the other player holds one card, or when they've just played their last card. It doesn't show when the other player's hand is one normal card plus jokers, because that would give away that they hold a joker.
- **Last two players, jokers always allowed (2026-11-07, afternoon):** There is no block on jokers in the final two; each player plays the trick how they like. Example, both players on a joker and one normal card:
  - Joker then normal card: the player who played the normal card has played their last normal card, so their joker is thrown away and they go out and **win** (their last card met no normal card).
  - Joker then joker: missed round; the first player leads again, and both then play their last normal card.
  - Normal card then normal card: both play their last card in the same trick: the lower card, or the slapper, wins.
  - Normal card then joker: the first player's last card met no normal card, so they go out and win.
  - *Replaces* this morning's "no jokers while the other player is on their last normal card" and its joker-answers-joker exception.
- **Last two players, one joker played:** If one of the two players starts the trick with a joker, it is still the same trick: the other player may play any card they want (or a joker, see below). If they play a normal card, they lead next. The screen says it's the same trick, and the button says "Play any card".
- **Last two players, both play a joker in the same trick:** This counts as a missed round. The player who played first leads again. A "Missed round!" pop-up says so.
- *Removed 2026-11-07:* "a joker as your last card takes you out" and "both down to a single joker share second-last place". Neither can happen now, because nobody can hold only jokers.

---

## 8. Pause

- **Host** can pause and resume the game at any time during a round.
- **Other players** can request a pause. The host approves or declines.
- A pause freezes the game on every player's phone.
- **No time limit by default.** The host can optionally set a time limit for a pause.
- **No votes during a pause.** Votes only happen before a round or on the results screen, and neither is in progress during a round.
- **While paused:** Pending pause requests are cleared, and no new pause requests can be made until the game resumes.

---

## 9. Scoring, the target score, and the Ultimate Round

After each round, points are awarded by finishing position. The first player out is 1st. The last player holding cards is last. A forfeit counts as last place.

| Players | 1st | 2nd | 3rd | 4th | 5th | 6th | 7th | 8th |
|---|---|---|---|---|---|---|---|---|
| 2 | +2 | +1 | | | | | | |
| 3 | +2 | +1 | 0 | | | | | |
| 4 | +2 | +1 | 0 | −1 | | | | |
| 5 | +3 | +2 | +1 | 0 | −1 | | | |
| 6 | +3 | +2 | +1 | 0 | −1 | −2 | | |
| 7 | +3 | +2 | +1 | 0 | −1 | −2 | −3 | |
| 8 | +4 | +3 | +2 | +1 | 0 | −1 | −2 | −3 |

### Results screen
- Appears after every round.
- **No timer.** The host decides when to move on to the next round.
- **Ready up:** Players can tap "ready" to show the host they are ready. Ready status is visible to the host. The host still decides when to move on. **Changed 2026-11-13 (section 12f, version 2.20):** in Multiplayer and against the computer, the host's Next round waits until everyone is ready. One-phone pass-and-play is unchanged.
- Votes (target score, Ultimate Round) happen here, and only here, after a round.

### Target score (the points goal)
- The **target score** is a number of points that players agree on by vote. It is the goal the game is played towards.
- The vote happens on the results screen, between rounds. Majority rule.
- **Who proposes it:** Any player can propose a target number, which starts the vote.
- **When:** Before round 1 starts (during the deal, or before the host starts round 1), or on the results screen after any round.
- **Minimum (decided 2026-11-07):** a proposed target can't be lower than the current highest score. If it equals the highest score, that player has reached it, so the Ultimate Round vote starts straight away (below).
- **Once agreed, it's fixed.** After a target vote passes, no more target votes can be called for the rest of the session. A failed target vote can be tried again. No target votes once the Ultimate Round has been agreed.
- If the target score is set and a player reaches it, a vote on the Ultimate Round starts.
- If no target score is set, the game does not end because of points. The Ultimate Round can still be triggered (below).

### Ultimate Round
- **What it is:** One final round, played outside the score. It does not add or remove any points.
- **Who can trigger it:** Any player, on the results screen after a round. It is never triggered mid-round.
- **How it's decided:** Everyone votes. Majority rule. If no majority, the host decides.
- **Target reached:** When a player reaches the target score, a vote on the Ultimate Round starts automatically.
- **Session ends:** The session ends after the Ultimate Round.
- **No Deal again (planned, section 12ab):** the Ultimate Round is played with the cards dealt; no Deal again vote can be called, and in 2 and 3 player games there is no hidden swap (user 2026-11-25).
- **Titles:**
  - **Ultimate Winner:** 1st place in that round.
  - **Ultimate Loser:** Last place in that round.
- **The titles have no number, but they outweigh scores.**
  - The **Ultimate Winner** beats the highest score when deciding the game winner.
  - The **Ultimate Loser** ranks last overall, below every score.

### End of game
- **Ultimate Round played:** The session ends after it. The Ultimate Winner is the game winner. If no Ultimate Winner is recorded, the highest score wins.
- **Target reached and the Ultimate vote fails:** The session ends and the highest score wins.
- **No target, no Ultimate Round:** The host ends the session from the results screen. Scores are recorded from that point.
- **A draw for the top score (decided 2026-11-07):** whenever the game would end on points with two or more players sharing the top score, it doesn't end straight away:
  1. A pop-up says it's a draw, and **everyone votes** on an Ultimate Round to settle it (normal voting rules; with 2 players, both must agree).
  2. If it's a no: a "**No one's a winner! Coward!**" pop-up, then one more vote on the Ultimate Round.
  3. If it's a no again: the game ends and the tied players share the top score ("Draw: Amy & Ben share the top score").
  - If the target was reached and the automatic Ultimate vote failed with a drawn top score, that failed vote counts as the first offer: the "Coward!" pop-up and the second chance come next.
  - If the Ultimate Round is agreed, it's played as usual and its winner wins the game.

---

## 10. Game record and profile history

### Game record
When a session ends, the full record is saved.

- **Contents:**
  - Date and time, and the number of players.
  - Each player's profile name and session name.
  - Joker rule on or off.
  - For each round: finishing order, points awarded, and running totals.
  - Target score, if one was set.
  - Ultimate Round: whether it was played, its finishing order, and the Ultimate Winner and Ultimate Loser.
  - Final winner and final standings, with the rule that decided them.
  - The trivia stats from section 11.
- **Where it is saved:** Each player's phone keeps its own copy, so it works offline.
- **No host export.** The host does not get a separate copy.
- **On screen (built 2026-11-07):** the game over screen says the game was saved and which profiles it was added to, with a "Share game stats" button. A **Past games** screen on the home screen lists every finished game on this phone, newest first; tap one for the final standings, share, or delete it (two taps). Deleting a past game does not change the profile totals.

### Profile history (proposed)
- When a session ends, each game is added to the profile of every player on that phone. The game is stored under the profile name, and the session name stays in the game record.
- Each profile keeps running totals:
  - Games played.
  - Points scored in total.
  - Round wins and round losses (normal rounds only; the Ultimate Round has its own titles).
  - Ultimate Winner and Ultimate Loser titles.
  - Times finished in the bottom two of a round.
  - Times slapped, and times slapped others.
  - Slapped by most, and slapped most (overall, across every saved session).
- **On screen (built 2026-11-07):** tap a profile on the profiles screen to see its totals, slapped by most and slapped most, and a "Share profile stats" button.
- **Limit:** Profiles are stored on each phone. A profile's history lives only on the phone that holds that profile. There are no accounts, so one person's history on another phone is separate.
- **Confirmed.**

### Stats export (proposed)
- **What can be exported:**
  - **Session stats:** The game record and the per-player stats from the session (section 11).
  - **Profile stats:** The overall totals for one profile (above).
- **How:** A button on the results screen (session stats) or on the profile (profile stats). It opens the phone's share sheet so the stats can be saved to Files, sent to a group chat, or shared elsewhere.
- **Works offline.** Nothing is uploaded by Pubby. The phone's share sheet does the sending.
- **Format:** CSV only (opens in a spreadsheet). Confirmed.
- **If the phone can't share a file** (some browsers, and the private test link): the CSV is shown as text with Copy and Download buttons instead.

### Accounts (not in v1)
- Accounts would let one person's history follow them across phones. This needs a hosted backend, a sign-in method, and cloud storage.
- Sign-in needs internet. Local play over Wi-Fi or a hotspot would still work offline, and profile history would sync when online.
- Trade-offs are listed in `CODE.md`, section 6b. Decision deferred.

---

## 11. Results screen trivia

The trivia shows on the results screen after every round. It has no effect on scores.

### Core trivia
- **Most slapped:** The player who has been the slapped player the most times in the session so far.
- **Most slapper** (shown as "Top slapper"): The player who has made the most slaps in the session so far.
- **Rivals:** For each pair where one player (the slapper) has slapped another player (the slapped) more often than any other pair, shown by session name. If several pairs tie, all of them are shown. Example: "Speedy slaps Ferrari most."
- **Per player, this session:**
  - **Slapped by most:** The player who has slapped this player the most times.
  - **Slapped most:** The player this player has slapped the most times.
  - Shown for every player on the results screen, so each person can see who gets them and who they get.
- **Overall (profile history):** The same two stats, across every session saved on that phone, shown on each profile (section 10).

### Other fun stats
- **Always fighting for survival:** The player who has finished in the bottom two of a round the most times in the session so far. The Ultimate Round is not counted.
- **Biggest pick-up:** The most cards picked up in a single slap.
- **Most forfeits** in the session.
- **Most reshuffle votes** called.
- **Slowest reaction** in a Reaction Tap.

---

## 12. Multiplayer and offline

- **Platform:** Phones only. Web app, installable and usable offline (PWA).
- **Offline play:** Single-device "pass and play" needs no network at all.
- **Version number:** shown at the bottom of the home screen and the quick rules ("Version 1.0"). Big changes bump the first number (1.x → 2.0), small changes the second (1.0 → 1.1).
- **Touch:** no pinch or double-tap zoom, and no pull-down-to-refresh.
- **Back gesture (Android):** closes an open sheet (quick rules, share text, game menu) first. Profiles, past games and new game setup go back one screen. During a game it does nothing (use the game menu to go home). On the main menu it asks "Exit Pubby?" (Stay / Exit); a second back gesture exits. Phones only let a web app catch the back gesture after the screen has been touched once, so swiping back straight after opening Pubby still closes it.
- **Exit Pubby (version 1.4, user's request 2026-11-07):** an "Exit Pubby" button on the main menu works on every phone (iPhones have no back gesture). It asks "Exit Pubby?" (Stay / Exit). Pubby tries to close; phones often don't let a web app close itself (iPhones never do), so it then shows "See you next time!" with how to leave on that phone (iPhone: swipe up from the bottom edge, or close the Safari tab; Android: swipe back or tap Home) and an "Open Pubby again" button. Coming back from the app switcher shows the main menu. A saved game is kept.
- **Installing (Phase 3):** Pubby is hosted on GitHub Pages. Open it once with internet, then add it to the home screen (Samsung Internet, the user's browser: menu ☰ > Add page to > Home screen; Chrome: menu > Add to home screen or Install app; iPhone Safari: Share > Add to Home Screen). It opens full screen with the Pubby icon and works with no signal from then on. Updates download by themselves and show the next time Pubby is opened; saved games and profiles are kept.
- **Multiplayer:** Players join from their own phones on the same local network (Wi-Fi or a phone hotspot). No internet is needed.
- **Joining:** Phones connect directly (WebRTC), with no server and no internet (decided 2026-11-07: phones only). For each player: the host's phone shows a QR code, the joining phone scans it and shows its own QR code, and the host's phone scans that back (two scans per player). See `CODE.md` section 4a.
- **Pass-and-play** stays as its own mode on one phone.
- **Online play (planned 2026-11-13):** rooms with a name and passcode over the internet, through a free relay server; Nearby stays. See section 12d.
- **Connection test (versions 1.3 to 2.1, removed in 2.2 at the user's request 2026-11-08):** a "Connection test (two phones)" link on the home screen that linked two phones with the two scans and showed the round trip time. It proved the WebRTC plan (user's test 2026-11-07: worked flawlessly Android + Android and Android + iPhone on a phone hotspot, mobile data on and off). The lobby now does the same job.
- **No zoom (version 1.5):** pinch zoom is blocked on every part of the screen. If Samsung Internet's "Manual zoom" setting (Settings › Accessibility) is on, the browser allows zoom on every site and Pubby can't stop it.
- **Network lobby (version 2.1, Phase 4 slice 1):** "Multiplayer" on the main menu (the one-phone game is now "New game · one phone"). Host a game or Join a game, then "Who's on this phone?" (a saved profile or a new name). The host taps "Add player" for each phone and the two phones scan each other (the host's code is also a link for a Camera app). Every phone sees the same seat list and settings, with Host and You tags. Each player can set a name for this game on their own phone. The host orders the seats, removes a player (asks first), sets the joker rule and pause limit, and starts. Start needs at least 2 players and no two players with the same name. Phones on different Pubby versions can't join each other. Leaving or closing asks first. **Quiet phone (user confirmed 2026-11-08 13:30):** a phone the host hasn't heard from for 20 seconds (screen locked, switched app, out of Wi-Fi range, Pubby closed) loses its lobby seat and is added again with two scans; rejoining a seat during a game is slice 4. **Still to confirm:** the hosting phone is always the host (no "Make host" in a network game; asked again 2026-11-08, no answer yet, so it stays this way). Start begins the game on every phone (version 2.3).
- **Network play (version 2.3, Phase 4 slice 2):** every phone shows its own cards and the table; no pass-the-phone screens. The dealer deals from their own phone (the others watch "X is dealing"); each phone plays its own cards on its turn, and the glowing seat shows whose turn it is. Slaps, the final two (pick up or forfeit), HAHAHA!, going out, round over and every other pop-up show on every phone, with each phone's own sounds. Each phone does its own hidden swap and Reaction Tap at the same time, and answers votes on its own phone (YES / NO; the host decides with no majority). After the deal everyone looks at their own cards and the host starts the round. After a round every phone shows the podium; the host taps Next round or End the game. At the end the game is saved on every phone, each to its own player's profile. A phone can't make a move for someone else or out of turn: the host's phone refuses it and says why.
  - **Version 2.5 (slice 3, built 2026-11-12, awaiting the user's phone test):** any player can call the reshuffle vote, propose a target and ask for the Ultimate Round from their own phone (votes are open; a reshuffle, target or Ultimate vote needs the same rules as in pass-and-play). Take-cards requests show who asked whom on every phone (never the cards). The host pauses straight away; other players ask, and only the host resumes or sets the time limit. A timed pause counts down on the host's clock, so every phone shows the same time. Ready-up: each phone readies its own player, and every phone shows who is ready. **Slice 4:** rejoining after a lost connection, and saving the game to carry on later. Until then, if a phone loses its link or leaves, every phone says so and the host closes the game.
  - **Version 2.4:** reactions sent to every phone (they rise from the sender's seat with their name; the sender sees its own as before); the 😂 button shows from the start of the game until game over. Other phones see a gold "host" line wherever the host decides: in the lobby "Cat is adding a player…" / "Cat is setting up the game"; in the game "Cat (host) is deciding: when to start the round", "…: next round or end the game", "…: when to start the Ultimate Round", "Cat (host) is deciding the vote" (no majority). The shuffle now shows at the start of a network game.
  - **Decided for 2.4 (user 2026-11-08 17:55):** players sit around the table (you at the bottom; in one-phone games, whoever holds the phone), in network and one-phone games. Reactions (emoji and catch-phrases) show on every phone, from the start of the game until it ends. Other phones see a "host is deciding / setting up" line wherever the host makes a decision.
  - **Menu in a network game:** the host has "Close the game" (closes it on every phone), other phones "Leave the game" (both ask with a second tap). A network game is not saved on the phone and never replaces a one-phone game saved there.
- **Own phones only:** in a network game every player uses their own phone (no shared seats). New players can only join in the lobby; after the start, only a dropped player can rejoin their own seat.
- **Dropped phone:** the game pauses for everyone until the player rejoins with the two scans. If they don't come back, the host can remove them: their cards leave play (not into the waste pile), they take last place in that round, and later rounds carry on with fewer players (scoring table for the new count; one player left ends the game).
- **Host's phone drops:** no host transfer. The game is saved on the host's phone; the host opens Pubby, taps "Carry on", and everyone rejoins with the two scans.
- **Votes in network games are open:** everyone sees who voted what. **Live (user 2026-11-12):** each player's YES or NO shows on every phone the moment it's cast. One-phone votes stay secret.
- **Take-cards in network games are public (user 2026-11-12):** every phone sees who asked whom and the answer (agreed, refused, withdrawn), so the leader knows why the trick can't start yet. Which cards moved is still never shown. One-phone games keep the request private (section 4.2).
- **What's shown on screen:** Each phone shows only its own hand and public information, including the host's phone. The host's screen never displays other players' hands.
- **What's held in memory:** The host's phone holds every hand in memory, because it runs the game. This is accepted for v1 (see `CODE.md`, section 5).
- **Reactions in multiplayer:** 😂 and catch-phrases sent from one phone appear on every phone, showing who sent them and floating in from that player's side of the table (section 4.1).

---

## 12a. Look and feel (target for the real game UI)

The user wants a polished card-table look, like popular online card games:
- A green felt table filling the screen.
- Other players placed around the table, with their cards shown face down as card backs, their name, and a score badge.
- Your own hand at the bottom, fanned, with big readable cards. Cards you can't play are greyed out.
- The current trick in the middle of the table, each card in front of the player who played it.
- Round icon buttons for home, quick rules (?), and sound.
- Animations: dealing cards out to each player, cards sliding to the middle when played, the trick sweeping to the waste pile or to the slapped player, the SLAP! pop-up, and vote result pop-ups.
- Pubby's own design: no copying another game's artwork, logos or card designs.

**Round table (version 2.4, user approved the mockup https://claude.ai/artifact/RBHyfJN8dkByCmMG9aCe6B on 2026-11-08 18:43):** during the shuffle, the deal, play, the end of a trick and picking who leads, the players sit around an oval table. The bottom seat is this phone's player in a network game; in a one-phone game it's whoever holds the phone (the dealer while dealing, the player whose cards are shown, the next player on a pass-the-phone screen). The others sit clockwise in play order. Each seat shows the name, a small fan of card backs with the count (or the place once out), the host star and the Deals tag; the glowing seat is whose turn it is. Cards played this trick lie in front of whoever played them; the waste pile (or the deck while dealing) is in the middle. Other screens (swap, votes, results) keep the row of names.

**Less text, more visual (decided 2026-11-08 09:27, all 25 changes in the mockup https://claude.ai/artifact/FdJS1U4j3LroH7G9SZuYej):**
- **One icon style:** thin line icons everywhere, no emoji on buttons (9bl.H.7: the reactions button is a speech bubble; it was the only emoji button). Places are coloured badges: 1st gold, 2nd silver, 3rd bronze, Last red.
- **Top bar:** menu, round number ("R1", or Ultimate) and pause as icons on one line; the take-cards button sits there too, before a trick, when someone can ask. Sound and ? on the right.
- **Explanations live in the ? rules**, which open at the card for the screen on show (dealing, playing a trick, the last two, votes, scoring…).
- **Pop-ups:** a line icon, one big word and a short line; they close by themselves after about 2.5 seconds with a timer bar (tap to skip). SLAP! and HAHAHA! keep their cartoon look and 4 seconds.
- **Dealing:** two chips ("2 jokers", "1 hidden deck" with an i that opens the rules), the deck with its count, "Tap a name to deal", and Manual / Auto / Deal all chips.
- **Before the round:** three picture buttons: Look at cards, Deal again? (reshuffle vote), Start (host).
- **Target score:** one slim row "Target score · none · Propose" on the before-the-round screen (round 1) and the results screen; not in the top bar or on the dealing screen. Propose opens the points picker, then who is proposing.
- **Votes:** the question with its icon ("Deal again?", "Play to 20?", "Ultimate Round?"), who asked, "secret vote", big YES / NO.
- **Swap:** "Swap up to 4?", your cards, Swap / Keep.
- **Pass the phone:** phone and arrow, the name big, one "I'm Dan" button.
- **Playing:** the led suit as a big faint symbol on the felt; the glowing seat shows whose turn it is; the last trick as tiny cards (the slapped player's ringed in red); the Play button says "Play 2♥"; only playable cards are bright; no "X's cards" heading.
- **Results:** the points table (see the 2.34.2 note in section 12p; the podium was removed); trivia as small award cards (Most slapped, Top slapper, Rivals) with More for the rest and the slapped-by table; Ready name chips with a tick; Next round with an Ultimate button beside it.

The testbed (`CODE.md` section 8a) is only a rules test tool and does not use this look.

---

## 12b. Sound and music (Phase 5, built in version 2.0)

Chosen from a sample page the user listens to on their phone: **Pubby sound samples**, https://claude.ai/artifact/Q54YRtsC8xME6LN7uAHzvZ (a private Claude artifact owned by the user; open it, or read it in a new chat, to hear and reuse every sound). All sounds are made live in the browser (Web Audio), so there are no audio files, nothing is borrowed, and it all works offline.

**Feel:** a cosy, warm pub card night: cheeky and fun, never sentimental. Music sits quietly under the game; effects are comic.

**Music (decided 2026-11-08 00:12): "Fireside Piano" soundtrack.** One instrument theme for every screen (soft felt piano, upright bass, brushes) and one shared Pubby tune in every track, so it all sounds like one game:
- **Menu and lobby:** slow and settled (66 bpm), the Pubby tune played slowly.
- **During play:** a softened boogie woogie (112 bpm), two 12-bar choruses, the Pubby tune in the second chorus, a turnaround before it loops.
- **Ultimate Round:** heartbeat kick and a minor-key piano pattern, the tune in a minor key from the second half.
- **Results:** light and bouncy (104 bpm), the tune again. Not sentimental.

**Fireplace crackle (decided 2026-11-08 07:29):** yes, kept quietly under the music, as on the sample page.

**Sound effects (all decided 2026-11-08 07:29):**
- **SLAP!:** the **Huge** version.
- **Paused:** Click (one soft click down). **Resumed:** the matching click up.
- **Take-cards request:** Knock knock (two knocks on a door).
- **Every other effect exactly as on the sample page:** tap, shuffle, deal, play a card, picked up the pile, trick done, joker, got away, last place (sad trombone; 3.0.5: at the round end each phone plays only its own sound, the trombone for the loser and the fanfare or bells for everyone else), round winner, Ultimate Winner, Coward!, vote result, Reaction Tap countdown, 😂 reaction, your turn, not allowed.

**Sound at start (decided 2026-11-08 07:29, changed 08:56):** music starts switched off, effects on; both start at a lower volume than the sample page.

**After the first test (2026-11-08 08:22, approved 08:24):** no "ding" after a card (the your-turn chime is dropped); effects play one at a time instead of piling up, and the music dips under the big ones; buttons in the game don't click (the move has its own sound).

**Animations (2026-11-08 08:24):** when a trick ends, it stays on the table for a moment, then the cards slide to the waste pile, or, after the SLAP! pop-up, into the slapped player's seat. Before every deal (game start, new round, after a reshuffle vote) the dealer's deck is shown being shuffled, with the shuffle sound.

**HAHAHA! (2026-11-08 08:56):** in the final two, when a player's last card is higher and they must pick up the waste pile or forfeit, a pop-up in the SLAP! style shows a big "HAHAHA!" and "[lower player] played a lower card than [higher player]!", with a cartoon laugh sound; it closes by itself like SLAP!. The choice panel then just says "Pick up or forfeit" with the two buttons (the explanation lines are gone).

**Less text:** decided 2026-11-08 09:27, see section 12a.

**New sounds (decided 2026-12-04 19:30 to 20:01, plan `CODE.md` 9bj, 3.11.0).** Chosen on the sound board https://claude.ai/artifact/Q1Bf71Xg86U84g2Y5W8KcZ. Pubby now also plays a few short recorded files (bundled into the page, so it still works offline):
- **Card sounds are recorded:** play a card, deal, trick done and picking up cards.
- **Shuffle:** a recorded deck shuffle, played **once** before each deal (was twice).
- **Tap:** a soft "felt tap", a card landing on the table (was the blip).
- **SLAP!:** a recorded hard slap (replaces the Huge version; the SLAP! pop-up is unchanged).
- **Street Fighter Easter egg (changed 2026-12-04 20:07):** a slap made by a player with a Street Fighter name (Ryu, Ken, Chun-Li, Guile, Sagat and so on; whole names only, so "Kenny" doesn't count) plays one of five Street Fighter clips at random (Hadouken, Shoryuken, Yoga Fire, Tiger, Sonic Boom). A slap by anyone else plays the normal hard slap. Everyone at the table hears the same sound for every slap. It is secret: no setting and no mention in the quick rules.
- **Which names count (decided 2026-12-04 20:50, `CODE.md` 9bk.H):** every Street Fighter character's name from all the games (Street Fighter 1 to 6), for example Ryu, Ken, Zangief, Dhalsim, Fei Long, Adon, Juri, Rashid, A.K.I. Names that are also ordinary first names (Dan, Mike, Joe, Alex, Lily and so on) and guest fighters from other games (Terry Bogard, Mai, Tifa) do not count, so real friends don't set it off by accident. Ken and Sakura still count.
- **Street Fighter round end (decided 2026-12-04 20:33, plan `CODE.md` 9bk, 3.12.0):** when a player with a Street Fighter name comes **1st** in a round, every phone hears "Perfect" instead of the usual sound. When the round ends with a Street Fighter-named player **second to last** (they got away from the last player in the final two), every phone hears "You Lose" instead of its own round-end sound. If both happen at once (a 2-player round won by a Street Fighter name), Perfect plays, then You Lose. Also secret.
- Every other effect and all the music stay as they are.
- Some files are not Pubby's own (KPatience card sounds, two downloaded clips, and Capcom's Street Fighter clips). Their licences must be checked, and the Street Fighter clips cleared with Capcom or removed, before Pubby is published anywhere public (`CODE.md` 9bj.H).

**Splash screen (user idea 2026-12-12; planned 2026-12-15, see 12aq, which replaces the answers below):** when the app starts, a splash shows, then the menu appears. While it shows, the app loads what the first screens need: the menu music of the current set and the current style's cards. Aim: the menu music starts straight away, with no silent start.
User answers (2026-12-12):
1. **Look:** the Pubby logo. A deck of cards (in the current style) shuffles, then moves out of the way to reveal the logo.
2. **Length:** 2 to 3 seconds, enough to load what the menu needs.
3. **When:** every start.
4. **Sound:** undecided (open).
5. **Joining by link or QR code:** a short version, the logo only.
Still open before a plan:
- 4 above: a sound on the splash (for example the riffle sound already used for shuffling), or silent until the menu music?
- The very first start on a phone has nothing saved yet, and on a slow connection the menu music (about 0.8 MB) may take longer than 3 s. Stay on the splash a little longer that one time (up to a cut-off), or go to the menu at 3 s and fade the music in when it arrives (as now)?
- Which logo: the app icon (`src/pwa/icon.svg`), or a new logo made for the splash?

**Picture card decks (2026-12-12, plan `CODE.md` 9bs, built and pushed in 4.4.0 on 2026-12-12):** every card face, joker and back becomes a picture from the user's six AI-made decks (one per table style), used exactly as made: the app draws nothing on them. The drawn cards stay in the repo but are not used in the game (user: "keep the old ones in the repo but not in game"). All 324 pictures (3.9 MB) download once, like the music.

**Theme music from Gemini (2026-12-12, built in 4.3.0, `CODE.md` 9br; no old piano at all since 9br.I, silence until a file is ready):** 16 tracks, four sets (80s, Rock, Synth, Techno) of four parts (menu, playing, ultimate, results), on branch `theme-music-assets` in `src/audio/themes/<Set>/<part>.mp3` (not on main). None loops cleanly as uploaded (each ends in about 2.5 s of fade and silence), so each part plays from `startAt` once, then repeats `loopStart` to `loopEnd`. **Loop times chosen by the user** on the loop board (https://claude.ai/artifact/KoKur9KhswxC3yNmUpKt3c) and saved in `design/music-styles/loops.json`; Synth menu and Synth Ultimate were moved by the user. **Rock voices (user):** Rock menu starts at 2.0 s and Rock results at 4.75 s to cut the talking at the start (to confirm by ear). `gainDb` evens the loudness (about 8 dB apart as uploaded).
- **Proposed pairing (mock-ups https://claude.ai/artifact/Xca2GPswQt9gunvZhCM4JP, `design/music-styles/`):** Modern pub + Rock, Clean modern + Synth, two new table styles **Neon 80s** + 80s and **Warehouse** + Techno; Classic and Speakeasy keep Fireside Piano. A **Music** row in Settings with "Match table style" first, then each set by name.
- **Colour check (same rule as 9bl):** every style passes, apart from Classic's four known misses (the 3.12 look, kept on purpose). Found on the way: red danger text on sheets (Remove, lost points) is one fixed red, too faint on Modern pub (3.6:1) and Clean modern (4.3:1); proposed fix is a per-style `--t-danger-ink` (values in `design/music-styles/new-styles.css`).
- **Answered by the user (2026-12-12):** Q1 music follows the table style, and can be changed in Settings (Music row, "Match table style" first). Q2 Classic and Speakeasy keep Fireside Piano; the user may make better versions in Gemini (recordings and prompts: `design/music-styles/fireside-piano-prompts.md`). Q3 add Neon 80s and Warehouse. Q4 fix the danger-red text (per-style `--t-danger-ink`) in the same change. Q5 the Rock start points (2.0 s, 4.75 s) are fine. The user made a Gemini Fireside Piano set (2026-12-12) and picked its loops; it replaces the code-made Fireside Piano for Classic and Speakeasy (the code-made one stays only as the stand-in while a file is not downloaded yet). The music files are kept outside the app page (about 16 MB at 80 kbps). **Option 2 (user 2026-12-12):** all five sets download once, in the background, the first time Pubby opens with internet, into their own store on the phone; after that every set works offline and app updates don't download the music again. Build plan `CODE.md` 9br (target 4.3.0), waiting for approval.

**New soundtrack mock-ups (2026-12-11, nothing decided):** six sets of four tracks (synthwave, two techno, pop, rock, 8-bit synth), each with its own tune, on a sound board saved in `design/music-board/` (https://claude.ai/artifact/9x3DMnDfxtLCVcszUwKRav). The game still plays Fireside Piano. Next steps and licence notes are in `TODO.md` ("Music: new soundtrack sets").

**Sound controls (decided 2026-11-08 07:29):** the sound settings can be changed at any time, including in the middle of a game, not only from the menu: music on/off and volume, effects on/off and volume. They open from the round sound button (🔊, 🔇 when both are off) next to the quick rules button, on every screen, also over pop-ups and the pause screen. Changing them never pauses the game or affects other players' phones. Settings are kept on the phone.

**Earlier samples the user turned down:** Pub Piano, Knees-Up, Saloon Rag, Skank Night, Darts Night (menu: wanted slower and cosier); Back Room, Bossa Table, Smoky Corner (play); Last Orders (results: "I don't need it sentimental"), Scoreboard, Closing Time Shuffle, Victory Lap; the two other cosy sets (Snug Guitar, Lamplight Keys). The user liked the original Ultimate Round track and Boogie Woogie; both live on in the Fireside Piano set. Paused three-note bells and the first take-cards sound were turned down.

---

## 12c. Single player: computer players (PLAN, 2026-11-12; answers given, build plan in `CODE.md` 9m; slice A, the AI brain, pushed as 2.6.0; slice B, Normal level on the phone, pushed as 2.7.0; slice C, Easy, Mixed and names, built as 2.9.0)

**Goal:** one person plays Pubby on their own phone against computer players that play like real people: they think for a moment, make human-sized mistakes on easier levels, react to slaps, and **never cheat**. A computer player only ever knows what a person in its seat could know.

In multiplayer a computer thinks while pop-ups are up, so it plays soon after they close (3.6.1, CODE.md 9ba).

### What a computer player may know (the "fair play" rule)
A computer player knows exactly what a person sitting in its seat could see or remember, and nothing else:
- **Its own hand.** Never anyone else's, never the deck still to deal, never the hidden decks, never the waste pile order beyond what it saw.
- **Every card played face up** in a trick (everyone at the table sees these).
- **Cards a player picked up after a slap.** The trick was face up, so everyone saw which cards went into the slapped player's hand. A sharp person remembers that "Ben is holding the K♥ he picked up".
- **Missing suits:** only shown by a slap (a player who slaps on hearts had no hearts at that moment, until they pick up hearts). The declaration at the start of the round is secret (section 5): it says who is missing a suit, never which, so a computer player doesn't learn the suit from it. **From 3.7.2 (user 2026-11-28, section 12ae):** Normal and Hard also work it out the way a person can. Someone who announced a missing suit and has since played the other three suits must be missing the fourth, unless they have picked some of it up. Easy still learns from slaps only.
- **Card counts, scores, places, votes, take-cards requests and answers** (all public in a game with computer players, see below), and how many cards moved in a take.
- **The joker count** shown at game start, and every joker seen played.
- **Not known:** which cards were swapped out or swapped in (hidden swap), which cards moved in a take-cards request (only how many), and anything in the hidden decks.

How much of this it remembers depends on its level (Easy forgets a lot, Hard remembers everything a good card counter would).

### Levels
| Level | Remembers | Plays like |
|---|---|---|
| **Easy** | Its hand, the current trick, missing suits shown by slaps. Forgets most played cards after a trick or two. | A casual player. Follows the obvious rules of thumb (play low when a slap could come), sometimes gets it wrong, holds jokers too long or wastes them. |
| **Normal** | Every card played this round, who picked up what, who is out of which suit. | A decent regular. Plays safe when a slap is likely, dumps high cards when it's safe, saves jokers for dangerous moments, chooses slap cards sensibly. |
| **Hard** | Everything Normal remembers, plus careful counting of what's still out. | A strong player. Before each move it imagines many possible ways the unknown cards could be spread (only ones that fit what it knows) and picks the move that works best across them. It still can't see cards; it can only guess well. |

**Choosing levels (user 2026-11-12: "Mixed"):** in setup, pick **All Easy**, **All Normal**, **All Hard** or **Mixed**. Mixed gives each computer player a random level; tap a computer player's level chip to change just that one. Each computer player keeps its level for the whole game. *Status (slice C, 2.9.0):* All Easy, All Normal and Mixed are on the setup screen. All Hard is on the setup screen, and Mixed includes Hard (slice D, pushed as 2.13.0). Hard beats Normal in the arena by 0.242 places over 2000 games; it still needs the phone test (`CODE.md` 9m.9).

### How they play (rules of thumb used by every level, tuned by level and personality)
- **Following suit:** if someone still to play might be out of the led suit (known missing suit, or that suit is nearly gone), play your **lowest** card of the suit so you're not the one who picks up the slap. If everyone still to play surely has the suit (or you're last), it's safe to get rid of a **high** card.
- **Leading:** lead a suit nobody is known to be out of, preferably one with plenty of cards still out; lead high when it's safe to clear big cards, low when it's risky. Avoid leading into a known missing suit (every level except Easy's slips; Hard's search may not override this, 12r).
- **Slapping (when out of the led suit):** pick the card you most want rid of: usually a high card, or the last card of a short suit (to become out of that suit and slap again later).
- **Jokers:** played instead of following when following would very likely make you the one who picks up a slap, or to get through a dangerous trick near the end. Kept, not wasted, early in the round. In the final two, used the way a good player would (section 7 cases), including the "missing round" case.
- **Final two:** aims for its last card to be lower than the other player's. When its last card was higher: **pick up** the waste pile if it's small or it still has a good chance; **forfeit** if the pile is huge and the scores make last place acceptable.
- **Hidden swap (2 and 3 players):** swaps away high cards and tries to empty a short suit (to slap later and lead first). Keeps a good hand.
- **Reshuffle vote:** calls or votes yes when its hand is bad (lots of high cards, no short suits); votes no with a good hand. (2.38.2 plan, `CODE.md` 9ap: calls with a rubbish hand about 1 hand in 20, votes yes with a worse-than-average hand.)
- **Target score and Ultimate Round votes:** says yes when it helps it (ahead for a target, behind for an Ultimate Round), with some personality on top.
- **Take-cards requests:** answering, it almost always agrees (giving your cards takes you out with the next place); asking, it only asks when it is stuck and (Normal and Hard, plan 9as) it expects the other player's cards to help, judged only from what it has seen (card counts, cards played, missing suits shown by slaps); Easy keeps the simpler rule. Taking adds the other player's cards to its own hand (section 4.2).
- **Choosing who leads** (as last round's winner): usually picks the round loser or whoever has the most points, to keep the pressure on.
- **Dealing (when it's the dealer):** auto deal from a random first player, so you watch the cards fly round as usual.
- **Reaction Tap:** a human-like reaction time (about 0.2 to 0.45 seconds, sometimes slower, now and then a false start). It never sees your time first.

### Feeling like real people
- **Thinking time (Easy; Normal and Hard see item 9 of section 12ab):** each computer player waits before playing, about 0.6 to 2.5 seconds: quick when there's only one card it can play, longer for hard choices. A speed setting (Relaxed / Normal / Fast) scales it.
- **Personalities:** each computer player gets one: *Careful* (plays safe, hoards jokers), *Reckless* (dumps high cards early, takes risks), *Counter* (plays the odds closely), *Wind-up* (sends the most reactions). Personality nudges choices; it never lets a player see cards.
- **Reactions (on by default, user 2026-11-12):** computer players sometimes send 😂 and catch-phrases after a slap (more when they did the slapping, or when you got slapped), from their seat, like a network game. An off switch in setup.
- **Names (user 2026-11-12):** each computer player gets a random name from a fixed list of names from many cultures (South Asian, Arabic, African, East Asian, European, Latin American and more, not just Western names), never the same as another player in the game. You can edit any computer player's name in setup. A small computer icon sits next to the name so it's never mistaken for a person.
- **Mistakes (Easy, a little on Normal):** forgetting played cards, misjudging who is out of a suit, now and then a careless card. Never an illegal move.

### How a single-player game runs
- **Main menu:** "Play against the computer". Pick your profile, how many computer players (1 to 7, so 2 to 8 players in all), level, speed, joker rule and pause limit. You are the host and sit at the bottom of the table.
- **Screens:** like a network game on your phone: your cards always shown (no pass-the-phone screens), the round table, glowing seat for whose turn it is, "Ben is thinking…" while a computer player decides.
- **Votes** are open (live ballots, as in network games): you see each computer player's vote appear.
- **Take-cards requests** between any players are shown to you (who asked whom, never which cards), as in network games.
- **Pause:** you pause straight away (you're the host); the computer players freeze. Ready-up: they're always ready; you move on.
- **Saved and carry on:** the game is saved on the phone as you go, like a one-phone game, so you can close Pubby and carry on.
- **History and stats (user 2026-11-12: separate):** finished games appear in Past games marked "vs computer". They never change your normal profile totals; each profile gets separate "Vs computer" totals, shown in its own section of the profile screen. Computer players never become profiles.
- **Offline:** works with no signal; nothing is sent anywhere.

### Computer players with other people (user 2026-11-12: "put it in the plan")
Built after single player works (`CODE.md` 9m slices E and F):
- **One phone, people and computer players:** the one-phone setup gets "Add computer player". The phone is only passed between the people; computer players act on their own while the table shows "Ben is thinking…". Votes stay secret, as in every one-phone game; computer players vote secretly too. Take-cards requests stay private to the two players, as in one-phone games.
- **Network games with computer players:** in the lobby the host can add computer players to empty seats. They run on the host's phone, see only what a joining phone would see, and follow the network rules (open votes, public take-cards). If the host's phone leaves, the game ends as now.
- In both, a game with any computer player counts as a "vs computer" game for stats.

### Decided (single player, user 2026-11-12)
1. Levels: Mixed is offered (plus All Easy / All Normal / All Hard), and each computer player's level can be changed.
2. Names: fixed list of names from many cultures, picked at random, editable. *Status (slice C, 2.9.0):* each computer player's name is editable on the setup screen, and Start is blocked while two players share a name (the person's name included).
3. Reactions from computer players: on by default, with an off switch.
4. Stats: separate "vs computer" totals; normal profile totals are never changed by these games.
5. Mixed games: computer players with people on one phone, and in network games, are in the plan (built after single player).
6. Order: single player (this whole section) is built **before** network slice 4 and the multiplayer release.
7. Version numbers: the user doesn't mind which number; every pushed code change gets a new version and the user is told the new number (`CLAUDE.md` rule 8).

- **Computer players, two styles (3.7.0, section 12ac, CODE.md 9az):** Settings › Computer players shows **Classic** (the default: the computer players as in 3.6.1) and **Like people**. Like people changes Normal and Hard (and Easy's manners on Deal again and watching) toward the recorded games: they sometimes lead from the middle of a safe suit, gang up on the player who is winning, use a joker to escape a bad lead, call Deal again with a weak hand, refuse watch requests only from rivals, and take about as long as a person to play. Easy stays a beginner. The style is kept with each game (Carry on plays the same way) and sent to every phone in a network game (the host's choice).

## 12d. Online play: rooms over the internet (PLAN, user 2026-11-13; build guide `CODE.md` 9r; slice O1, the server, pushed as 2.17.0 and fixed in 2.17.1, deployed; slice O2, the screens, on main as 2.18.0; Cloudflare set up and `/health` checked by the user 2026-11-15; phone test on two networks still to do)

**User 2026-11-13:** wants to play with people who aren't on the same network, free to run if possible, and "something like: click multiplayer, then host makes a room with a name and code, other people click join, find the room and pass and then start together."

How it works: a small relay server on Cloudflare's free plan passes the messages between phones. The host's phone still runs the game, exactly as in Nearby play; each phone still only receives its own cards. Nothing about the rules changes.

### What the player sees

1. **Main menu → Multiplayer** now asks: **Online** ("Anywhere, needs internet") or **Nearby (no internet)** ("Same room, scan QR codes"). Nearby is today's QR-code flow, unchanged.
2. **Online → Host a room or Join a room**, then "Who's on this phone?" as now.
3. **Host a room:** a room name (up to 20 characters; starts as "<name>'s table") and a 4-digit passcode (Pubby picks one; "New code" picks another; it can be typed over). **Make the room** → the lobby. The top of the lobby shows the room name and passcode, and **Share invite** (sends a link plus the passcode, e.g. by WhatsApp). There is no Add player button: phones appear in the seat list as they join ("Waiting for players… 3 of 8"). Everything else in the lobby is as now (seat order, remove a player, joker rule, pause limit, Start).
4. **Join a room:** a list of open rooms that updates by itself: room name, host's name, players (3/8), newest first. Rooms that have started or are full aren't listed. A room made on a different Pubby version shows greyed with how to update. Tap a room → type the passcode → the lobby.
5. **Invite link:** opens Pubby straight at that room's passcode screen.
6. **Start** plays the game exactly as a Nearby network game (section 12). The room leaves the list.
7. **Messages:** no internet ("Couldn't reach the Pubby server…"), wrong passcode, too many wrong tries (wait a few minutes), room closed, already started, full, busy (the free daily limit is used up: "Online play is busy right now. Try again later, or play Nearby"). Full list in `CODE.md` 9r.6.

### Rules for rooms
- Up to 8 people per room (the host plus 7), as in every game.
- Passcode: 4 digits. Wrong tries are limited (5 per phone per 5 minutes, 20 per room per 10 minutes).
- A room with no activity for 30 minutes, or older than 12 hours, closes by itself.
- If the host's phone loses its connection, the others see it straight away; until slice O3 the game ends as in Nearby. Slice O3 (rejoin) brings phones back to their seats automatically, following the Nearby slice 4 rules (section 12: a dropped phone pauses the game for everyone; the host can remove a player who doesn't come back).
- Online and Nearby players can't be mixed in one game.

### Defaults used in the plan (agreed by the user 2026-11-13; slice O2 can start)
- Nearby (no internet) is kept alongside Online. **Agreed by the user 2026-11-13.**
- Joining phones see a list of open rooms (rather than typing the room name). **Agreed by the user 2026-11-13.**
- The passcode is 4 digits. **Agreed by the user 2026-11-13.**
- The server is Cloudflare Workers with Durable Objects on the free plan (rather than the user's Chromebox). **Agreed by the user 2026-11-13.** The server address is `https://pubby-rooms.mmans99.workers.dev`.

---

### 12e. Everyone at the table before a game starts (BUILT and PUSHED as 2.19.0 on 2026-11-13, Option A, f487bd8; user: "Maybe have all players at table before a game begins. Have something to say waiting for x player."; build guide `CODE.md` 9s)

- **Status:** pushed as 2.19.0. User's phone test (2026-11-13 17:10): after both players swapped, the host was in the game while the other phone was still on the Done screen. This is the known gap below; fixed by 12f (plan). Known gap: under Option A the cards screen is still inside the game, so a slow player's cards screen does not hold others back (the user chose Option A knowing this).

- Before any game starts (Nearby, Online, or a game with computer players and people on one phone where it applies), every player must be at the table before the game begins. No phone moves into the game while another player is still on the cards screen.
- While someone is missing, every phone says who it is waiting for, e.g. "Waiting for Fay", or "Waiting for Ben and Fay" for two.
- The host can start only when everyone is at the table.
- A player who leaves or loses the connection is shown as missing. When they come back, they must be at the table again before the game can start.
- **Decided (user 2026-11-13, answers to the four questions; build not yet approved):**
  1. "At the table" = arriving at the table screen (automatic). Option A.
  2. The host cannot start without a player who has left (recommended option).
  3. "Waiting for" shows in the lobby before Start and after Start, from the same list (recommended option).
  4. The quick rules do not mention the wait.
- **Former open questions (answered above):**
  1. What "at the table" means: arriving at the table screen (automatic, recommended), or pressing Done on the cards screen.
  2. Can the host start without a player who has left? Recommended: no.
  3. Show "Waiting for" in the lobby before the host taps Start, or only after? Recommended: both, from the same list.
  4. Should the quick rules (section 13) mention the wait?

### 12f. Lobby scroll place, everyone has seen their cards before play, and Next round waits for everyone ready (BUILT and PUSHED as 2.20.0 on 2026-11-13, user: "Push it"; build guide `CODE.md` 9t)

User, 2026-11-13: "When setting up a game, when I change host options, the screen goes back to the top why" and "I swapped cards both players and as host I was in game but other player was on the done screen, still not at table. I thought that was corrected. Can you check properly and make a detailed plan as well as the above about scrolling so I can code this with haiku."

**A. Lobby scroll place.** Changing a host option (or any lobby change) keeps the Multiplayer lobby where it was. It does not jump up.

**B. Cards seen before play.**
- In a round with the hidden swap (2 and 3 players), after everyone has swapped or kept, each player sees their new hand and presses Done.
- Play does not start (no leader, no Reaction Tap, no "who leads" choice) until **every** player has pressed Done.
- A player who has pressed Done sees "Waiting for Fay" (or "Waiting for Ben and Fay"), with the same wording as the lobby.
- Applies to Multiplayer (Nearby and Online) and to games against the computer (computer players press Done straight away). One-phone pass-and-play is unchanged (the phone is passed, so nobody is ahead).
- Every round with a swap, not only the first.
- With 4 to 8 players there is no swap and no new-hand screen, so nothing changes.

**Decided (user 2026-11-13, 17:20):**
1. The host cannot stop waiting for a slow player.
2. The quick rules do not mention this wait.

**C. Next round waits for everyone (user 2026-11-13, 17:24: "Yes").** In Multiplayer and against the computer, the host's Next round and Start the Ultimate Round stay off until every player has tapped "I'm ready", and show "Waiting for X". The host can still End the game at any time. One-phone pass-and-play is unchanged (ready stays a signal). This changes section 6 "Ready up" for those modes.

**Test checklist (phones):**
1. Multiplayer, 2 players (Nearby). Both swap. Host presses Done first: host sees "Waiting for <other>", nobody can play. Other presses Done: both phones go to play together.
2. Same with 3 players, one of them pressing Keep.
3. Same on Online.
4. Next round (results → next round with a swap): the wait happens again.
5. Play against the computer, 2 players: after your swap, the computer does not lead before you press Done.
6. Multiplayer lobby: scroll down, change the joker rule and the pause limit: the screen stays where it was.
7. One-phone pass-and-play with 2 players: swap works as before.
8. Multiplayer results screen: one player doesn't tap "I'm ready". Host's Next round is off and says "Waiting for <name>". They tap ready: Next round turns on. End the game still works at any time.
9. Against the computer: Next round works after the computer players have readied (a moment).

### 12g. Classic cards, see-through reactions, staying connected, computer players in Multiplayer (PLAN, user 2026-11-13 19:07; build guide `CODE.md` 9u; mockup https://claude.ai/artifact/Vi55KTC1TtVWwiktGXVqnM; built as 2.24.0 to 2.26.0 on 2026-11-13, not yet pushed)

From the user's Multiplayer test of 2.23:
- **Leaving the screen:** "as soon as the screen is left, it times out, so can never share a code through messages." A phone that leaves the screen (to send the invite, read a message) is **away**, not gone. Its seat is kept for 10 minutes, in the lobby and in a game; every phone shows "Away" with the time left; the host can still remove it; Start waits for it ("Waiting for X"); in a game play waits when it's the away player's turn. Online, the room stays on the room list while the host is away ("Host away") and friends can still join. A Nearby phone whose link really dropped still needs slice 4 (rejoin) to come back.
- **Reactions sheet:** see-through, so the game shows behind it.
- **Computer players in Multiplayer (Nearby and Online):** host only, in the lobby: "Add computer player", remove, level Easy / Normal / Hard per player, rename; computer speed and reactions options. Same brain and same no-cheating rule as single player (they only know what a person in that seat would know). They run on the host's phone. Their reactions and live votes show on every phone. Games with them count as vs-computer games. Not addable after Start.
- **Cards:** the classic look from the user's screenshot: cream cards, rank and suit in the top-left corner, a large suit in the bottom-right corner, Pubby's own simple court cards (not copied art), and the hand as an overlapping fan (two rows for big hands). Cards you can't play are darker.
- **Table (user 19:18 to 19:26, table mockup https://claude.ai/artifact/1EPeaQaijP1bwD1oPQjoyC, approved):** other players hold a fan of card backs at the edge of the felt (top and sides), sized by their card count, with the number on their name. The trick is thrown into the middle as a messy pile, each card at a random tilt, newest on top with a gold edge; every card underneath still shows its top-left corner. No names on trick cards (the order tells who played what). The waste pile sits in the bottom-right corner.
- Open questions (defaults used in the plan unless the user says otherwise): 10 minutes away limit; host + only computer players allowed in Multiplayer; computer players added only before Start.

### 12h. Fast forward and skip to end of round when only computer players are left (PLAN, user 2026-11-13 19:58; answers 19:59; build guide `CODE.md` 9v; BUILT as 2.27.0, pushed as 469d086 on 2026-11-13)

**Request (user 2026-11-13 19:58):** "When there's only computer bots playing, there should be an option to fast forward or skip to end."

**What it does:** while the game is waiting only on computer players and the person is out of the round, the game menu offers **Fast forward** (computer players move faster, every move still shows) and **Skip to end of round** (the rest of the round is played at once, and it stops at the round-over pop-up for the person's tap). A **Stop** button ends either. The options are hidden while the person is still in the round. Network games: only the host's phone shows them.

**Rules that do not change:** computer hands stay hidden; a person's hand is shown only on their own phone; the result of a skipped game is the same as a normal game with the same cards; history saves each game once.

**Answers (user, 2026-11-13 19:59):**
1. Only when the person is out of the round.
2. Skip to end of the round only.
3. Reactions off while skipping.
4. Not asked. Default: joining phones show one line, "Host is skipping to the end".
5. Round-over pop-ups still shown and wait for a tap; no other pop-ups added during a skip.

**Former open questions (kept for the record):**
1. **"Only computer players playing":** (a) the options show whenever the game is waiting on computer players, even while the person is still in the round (recommended, because it also covers the short gaps between their turns), or (b) only when the person is out of the round and watching?
2. **Skip scope:** (a) skip to the end of the game (recommended, as asked), or (b) skip to the end of the round only, or (c) both, as two separate items?
3. **Reactions while skipping:** (a) off (recommended, so it's quick), or (b) on at the normal rate?
4. **Network:** should joining phones show a note "Host is skipping to the end" (recommended: yes, one line), or nothing?
5. **Pop-ups while skipping:** (a) none, with one Game over screen at the end (recommended), or (b) round-end pop-ups still shown and waited on?

**Version:** 2.27.0 (after 2.26.0). Build guide `CODE.md` 9v has the steps, files and tests.

### 12i. Quiet seats ("the fan is the seat") and a table that fits any screen (PLAN, user 2026-11-13 20:16; build guide `CODE.md` 9w; mockup https://claude.ai/artifact/GkFLKsbdpWnqocf1zf61Jp; BUILT as 2.28.0 on 2026-11-13, not pushed, phone test to do)

**Request (user 2026-11-13 20:06 to 20:16):** names on the table are in the way: make them more minimal and away from the centre. From the mockup the user chose **Option C, "the fan is the seat"**, and asked that it fits **any size screen, portrait or landscape**.

**What changes:**
- Each other player is shown as their fan of card backs, with a small cream **count bubble** on it and their **name in small text** under it: no box. Computer icon, host ★, dealer "D", "Away" and the place badge ("1st") stay, made small.
- **Whose turn:** the fan glows gold and the name turns gold.
- **Computer thinking:** three fading dots after the name (no word).
- Nothing covers the middle of the table, where the trick lands.
- Your own seat stays a small "You · 6" pill at the bottom of the felt.
- Tapping a seat (choose who leads, take-cards) still works: the whole fan is the button.
- **Any screen:** the table and your hand size themselves from the screen, on phones and tablets, in portrait and landscape. Turning the phone re-fits the table. The installed app may turn (iPhone follows its own rotation lock). In landscape more players sit along the top.

**Rules that do not change:** no game rule changes; nothing new is sent between phones; hidden cards stay hidden.

**Assumptions written into the plan (say if any is wrong):** landscape keeps one column (top bar, table, hand), with no side panel; the "D" dealer marker replaces the "Deals" tag; "thinking" becomes dots only.

**Version:** 2.28.0. Phone checklist in `CODE.md` 9w.8.

### 12j. The game fits on one screen, and the full version number (PLAN, user 2026-11-13 20:48; build guide `CODE.md` 9x; NOT BUILT)

**Request (user 2026-11-13 20:48):** "can't it all fit on the screen in game, I don't want to have to scroll." Also could not tell whether 2.28.1 had arrived: the app shows only "2.28".

**What changes:**
- The game screen is exactly one screen high at every stage of a round. Nothing scrolls; pop-ups and panels sit on top.
- Top bar, then the table (as big as it can be), then your hand (fixed height, never jumps when it goes from two rows to one), then a bottom bar with 😂 and the main button.
- The last trick moves into a corner of the table (tap to see it big). The "X's turn" line goes (the gold fan shows it). The hand heading goes (the "You · 12" pill shows it). The jokers chip moves into the top bar.
- The home screen shows the full version (2.29.0). When a new version arrives, Pubby says "Pubby updated. Tap to reload."

**Rules that do not change:** no game rule changes; nothing new is sent between phones; hidden cards stay hidden.

**Open questions (defaults in brackets):**
1. Results and scoreboard screens: may they scroll if there are many players? [yes: only the in-round screens are fixed]
2. The jokers chip: top bar or quick rules only? [top bar, small]
3. Last trick: corner of the table, or remove it and show it only on tap from the menu? [corner of the table]

**Version:** 2.29.0. Phone checklist in `CODE.md` 9x.6.

### 12k. Missing-suit notices that stay until everyone taps OK (PLAN, user 2026-11-13 20:54; build guide `CODE.md` 9y; NOT BUILT)

**Request (user 20:52 to 20:54):** it's hard to tell who is missing a suit because the pop-up goes too quickly. At the start of the round the pop-up should say the player is missing a suit and will go first, and stay until everyone has tapped it (then it leaves each phone). With more than one player, show that pop-up, then another saying they will play Reaction Tap.

**What changes:**
- One missing: "Bilal is missing a suit · Bilal leads first", OK.
- Several missing: "Bilal and Rohan are missing a suit", OK; then "Reaction Tap: Bilal and Rohan play. The slowest leads first.", OK; then after the tap "Rohan leads first · Slowest in Reaction Tap" with the times, OK.
- Each notice stays until that phone taps OK; play waits for every person. Computer players don't hold it up. A shared phone needs one tap.

**Rules that do not change:** which suit is missing stays secret (section 5); who leads is decided exactly as now.

**Assumptions (say if any is wrong):** the Reaction Tap result also gets a notice; a shared phone needs one tap, not one per person; the host can't skip a phone that hasn't tapped.

**Version:** 2.30.0. Phone checklist in `CODE.md` 9y.5.

### 12l. Computer players that learn from the people they play against (PLAN, user 2026-11-13 21:25; build guide `CODE.md` 9z; DECIDED 2026-11-15: option 1, within a game; plan approved 2026-11-15; target 2.35.0; NOT BUILT)

**Replaced 2026-11-22 (user 09:11):** the habit counters below are dropped in favour of table reading, `CODE.md` 9at: computers work out from each player's plays which hands are likely (only public information), trust those reads more for players whose plays give things away, adjust to the round and score situation, hold grudges within a game (small effect on close choices, rival taunts), and take longer over close or big decisions. Always on for Normal and Hard; Easy unchanged. The section below is kept for history.

**Request (user 21:23 to 21:25):** "Can I make the AI learn by me playing against it?" Then: write it up as a plan, push, and build later.

**Answer given:** not today. Computer players start fresh each round. Learning is possible in three ways (see `CODE.md` 9z.0):
1. **Within one game** (recommended first step): bots nudge their weights toward your public habits; nothing saved; resets at game end.
2. **Across games on the same phone:** the same habits kept in profile history, with a reset button.
3. **Offline tuning:** the arena tunes `persona.ts` from your saved game records; the app itself doesn't change.

**Fairness:** a learning bot may use only what a person at the table could see. Hidden cards and the secret missing suit are never used.

**Decided 2026-11-15:** option 1 (within one game). The bots nudge their `risk` and `jokerSave` weights toward each person's public habits, by at most ±20%, never outside 50–150% of the base. Nothing is saved; it resets when the game ends. Target version 2.35.0. Build guide `CODE.md` 9z.

**Open questions settled in the Opus plan review (2026-11-15, approved by the user; details `CODE.md` 9z.1 to 9z.3):**
1. **Off by default.** A setup switch "Computer players learn as they play", next to Reactions. Turning it on by default is a later decision, after the phone test.
2. **Normal and Hard only.** Easy never learns (also in Mixed).
3. **Fairness confirmed:** only public events and the public computer tag. Hands, hidden decks, the secret missing suit and swapped cards are never read. A test shows that changing a hidden card changes no learned value.
4. **Habits counted:** bold follow (playing over the top card when someone still has to play after you), high lead (leading J, Q, K or A), and early joker (a joker played in the first 5 tricks of a round). **6 public chances** per habit before it counts, **except jokers, 3** (only 2 or 3 jokers a round, so 6 would almost never be reached in one game). Dropped from the draft: slaps (forced by the rules, and one leaned on the secret missing suit), "led low while holding high" (needs the hidden hand), cards picked up (not a choice).
5. **The bots imitate** the people at the table (they don't counter them), and learn only from people, never from other computer players.

### 12m. Scroll place, Fast forward where your cards were, buttons that fit, neater last-trick stack (PLAN, user 2026-11-13 21:33; build guide `CODE.md` 9aa; BUILT 2.31.0, not committed; user's phone test pending)

User's phone test of 2.30 (six screenshots):
1. Results screen jumps to the top each time someone taps "I'm ready". Wanted: no screen jumps back to the top when something changes; only a new screen starts at the top.
2. When you are out and only computer players are left, Fast forward and Skip to end of round go where your cards were, instead of only in the ☰ menu. (Read as Fast forward and Skip to end of round; End this game stays in the menu only, because it ends the whole game.)
3. "Deal again?", "Start the round" and the "2 jokers" chip are cut off. Wanted: they fit. "Start the round" becomes "Start"; the jokers chip moves to the top bar.
4. The "last" trick stack in the table corner looks off. Wanted: each card's number and suit shows in its own corner, lined up with the card.
No rule changes.

### 12n. Votes: the person who asks is a YES, and everyone votes before it is decided (BUILT 2.32.0, not committed; build guide `CODE.md` 9ab; rule text in section 1.1 and 2a)

User's phone-test comment (2026-11-13): the person who proposes a vote should not also have to vote (otherwise why choose it), and votes end too quickly.

Answers (user, 2026-11-13, through the question card):
1. **The asker is an automatic YES** for every vote a player calls: reshuffle ("Deal again?"), target score and Ultimate Round. The two-player rule already does this and does not change. The automatic Ultimate Round vote (when a target is reached, or after a draw) has no asker, so it has no automatic YES.
2. **Everyone votes first.** A vote is not decided until every player has voted. Then: more than half YES passes; more than half NO fails; a tie goes to the host (as now). The host can still close a vote early (as now) if someone won't vote.

Confirmed by the user ("Count early is fine", 2026-11-13): when the host closes early, a vote with some votes missing is decided by the same majority rule over all players (more than half of everyone, the missing votes count as no votes). If no majority, the host decides. The host's close button stays.

Not changed: two-player votes (both must agree, the asker counts as yes); computer players vote as before; the result pop-up; the target score minimum and the one-target rule.

Section 1.1 (the rule text) and section 2a are updated when the change is built, not now.

### 12o. Seat discs with initials (BUILT 2.33.0, not committed; user 2026-11-13 22:46; build guide `CODE.md` 9ac)

User (phone test, 2026-11-13): doesn't like where the other players' names sit at the table. From the mock-ups (options A to G), the user chose **option D**:
- Each other player's seat shows a **round disc with their initial**, beside their fan of cards (where the count bubble is now).
- The **card count** is a small dark badge on the disc.
- The **name** is under the disc, with the computer icon and the usual tags (host, dealer, away, place, thinking).
- The player whose turn it is has a **gold ring** on the disc.
- **Same initial (user):** if two or more players' names start with the same letter, those players show the **first two letters** (Mikhail and Maya → "Mi" and "Ma"). Defaults chosen in the plan (the user can change them): if two letters are still the same, three letters; if still the same, the first letter and a number (M1, M2). Every player in the game is compared, so a player's tag is the same on every phone.
- Your own seat (the "You" pill) does not change.
- The user asked for Haiku to build it.

### 12p. Points table, typed messages, away notice, seats over fans, cards on "who leads?" (PLAN, user 2026-11-14 00:09; build guide `CODE.md` 9ad; BUILT 2.34.0 and pushed; 2.34.1 removed the recent-message chips, nothing saved from the message box; phone test pending)

User (network game test of 2.33, three screenshots) asked for:
- **Points table** on the results screen: every player's points for each round and the total. Also on the game-over screen. Since 2.34.2 it is the only results table: the podium, the "Last" row and the "Round · total" caption are gone on every screen (results, game over, network play, and the pass-the-phone vote summary).
- **Typed messages** during the game, as well as the 😂 and catch-phrases. Defaults chosen in the plan (user can change): 60 characters; float from the sender's seat on every phone like a catch-phrase; last 5 sent kept on the phone as quick chips; not saved in the game record; no word filter; computer players don't answer.
- **Away notice** must not push the game screen down or cut off the board: it becomes a small box floating over the table.
- **Names, initials and card counts** must not be covered by the fans of card backs.
- **"Who leads?"** (last round's winner picks): the winner sees their own cards while choosing. Default for one-phone games: hidden until "Show my cards" is tapped, since everyone can see the screen.
- **Profiles must survive updates, and stats can be backed up and restored** (00:11). Pubby never clears profiles on a new version (fixed storage keys); the phone or browser does (iPhone Safari after 7 days unvisited unless on the Home Screen; each address, test link, browser and Home Screen app has its own storage). Plan: ask the browser to keep storage, a backup file (profiles, vs-computer profiles, game records; not the game in progress) to save and restore on the Profiles screen, merged without doubling games; old saved profiles fill in missing fields. CSV export stays for spreadsheets.
- The user asked for a plan to code with Haiku.

### 12q. Android app on the Google Play Store (FUTURE PLAN, user 2026-11-14 10:15: "put it in the plan for the future"; build guide `CODE.md` 9ae; TODO Phase 7; NOT STARTED)

**Goal:** Pubby as a free Android app on Google Play, the same game as the web app (one codebase), with no ads and no account.

**When:** only after the game is finished and solid. Before any Play Store work, these must be done and phone-tested: network slice 4 (drops, rejoining, screen kept awake), online rooms (Phase 4c, after the Cloudflare setup), slice E (people and computer players on one phone), the accessibility pass, every pending phone test in `TODO.md`, and the "solid red or white box" card glitch explained or gone.

**How (suggested, to confirm when the time comes):** wrap the existing web app in **Capacitor**. The app's files go inside the Android app, so it works offline from the first open and doesn't depend on GitHub Pages. The other option is a **Trusted Web Activity** (PWABuilder): quicker, updates reach players straight away, but it is the website running in Chrome and needs a separate `mmans-99.github.io` repo for the verification file. Not a rewrite in another language.

**What changes in the app (in the build guide):** the online-rooms server also accepts the app's address; QR and join links open the app (or players use the in-app scanner only); the Android back button works with Pubby's back handling; Exit Pubby really closes the app; the screen stays awake in a game; optional small vibration on SLAP!.

**Play Store needs:** a Google Play developer account ($25 once, ID check). New personal accounts must run a **closed test with at least 12 testers, opted in for 14 days in a row**, before the app can go public (sign up 15 to 20 people, since one dropping out restarts the 14 days). Also: a privacy policy page (Pubby collects nothing, but the page is still needed), the Data safety form (no data collected or shared), the content rating questions, an app icon (512×512), a feature graphic (1024×500), phone screenshots, a short and a full description. Check that no other Play app is already called "Pubby".

**Marketing (ideas, user to choose later):**
- **Audience:** people who already know the game as Bhabhi, Thulla or Get Away: South Asian families, the diaspora, students. Use all three names in the store title and description so searches find it.
- **Selling points:** no ads, no account, works offline, phones link by QR with no internet, computer players that never cheat.
- **Short videos:** SLAP!, HAHAHA! and "No one's a winner! Coward!" moments, real people round a table, on TikTok, Reels and Shorts.
- **First fans:** the 12+ closed testers are family and friends who will really play; ask them for honest reviews at launch.
- **Where to share:** Pakistani and Indian university societies, Reddit (r/ABCDesis, r/cardgames).
- **Launch timing:** just before a family get-together season (Eid, Diwali, Christmas).
- **Price:** free; an optional tip later, never ads.

**Open questions for later:** Capacitor or Trusted Web Activity; store name and title (Pubby alone or "Pubby: Bhabhi card game"); is the name free on Play; tip button or nothing; an iPhone App Store version later (Capacitor can also build iOS, needs a Mac or a cloud build and $99 a year).

### 12r. Computer players stop leading into a known missing suit (PLAN, user 2026-11-15 20:31: "Yes, and then code it with haiku"; build guide `CODE.md` 9af; PUSHED 2.34.3 as effd0fd on 2026-11-15; phone test pending)

**Problem (user 2026-11-15):** after a slap, computer players often lead the same suit again and get slapped again, as if they forgot. They do remember (memory keeps every missing suit shown by a slap). Measured over 30 four-player games per level (scratch script, 2026-11-15):
- **Hard:** led into a known missing suit in 552 of 2523 leads; in 262 of them it held a safer suit. Cause: the Hard search (imagined deals, 3 tricks ahead) often scores "lead low into the missing suit, pick up 2 cards" as cheapest and overrides Normal's choice. Also about 1 in 8 imagined deals (235 of 1840) broke known missing suits, which makes those leads look safe.
- **Normal:** 155 of 2110 leads, nearly all forced (every suit it held was a known slap). The rest came from the final-two rule "the other player has one card left: lead my lowest card", which ignores missing suits.
- **Easy:** forgets 15% of missing suits after each trick and plays a random card 20% of the time. This is by design and **is not changed**.

**Decisions (user 2026-11-15: fix options A and B; Claude's suggestion for the final-two case included):**
1. **Hard never swaps a safe lead for a known slap.** If Normal's lead is a suit no one still holding cards is known to be missing, Hard may not switch to a lead in a suit someone is known to be missing.
2. **Hard's imagined deals keep to what it knows.** An imagined hand never holds a suit that player is known to be missing, unless no such deal is possible.
3. **Final two, other player on one card:** lead the lowest card of a suit they are not known to be missing; only if every suit I hold is a known missing suit, lead my lowest card.

**"Known missing" (as built, 2.34.3):** a player is known to be missing a suit when a slap showed it, or when the public cards leave them no way to hold one (no unknown card of that suit is left, or all their cards are known and none is of that suit). The second part is a deduction from cards already seen, so a computer player can use it without seeing any hidden card. The plan first counted only slap-shown suits; the bar then measured the wrong thing (see `CODE.md` 9af.6).
4. Fair play is unchanged: only missing suits shown by slaps are used (never the secret declaration).
5. **Pass bars:** Hard and Normal lead into a known missing suit while holding a suit no one is known to be missing: 0 times in the check games. Hard still beats Normal in the arena. All old arena bars pass.

### 12s. Forfeit any time in the last two, jokers kept when slapped, iPad landscape fixes (PLAN, user 2026-11-15 22:55, answers 23:00; build guide `CODE.md` 9ag; target **2.34.5**; BUILT and PUSHED in 2.34.6, 35db1aa)

**User (22:55):** "Need a forfeit in the last two, because sometime one player might not have a suit then get trapped in getting slapped the whole match if the other player plays it right." "If you have two cards left, one is a joker, and you play your normal card and then get slapped, joker should stay in hand, not disappear." "There's some UI issues in iPad on landscape mode." Photos: the hand covers the Play button and the waste pile label, the 😂 button sits on the cards, the Manual / Auto / Deal buttons and a side player's cards are cut off.

**Decisions (user 23:00):**
1. **Forfeit any time in the last two** (section 6): either of the two players, at any time while only they are left, every game size (2-player games from the first trick). Added to, not replacing, the pick-up-or-forfeit choice.
2. **Computer players are left as they are:** they never use the new forfeit; only their existing pick-up-or-forfeit choice.
3. **Jokers set aside with the last normal card** (section 7): thrown away only if the player goes out. Slapped: back into the hand. Final two, picks up the waste pile: back into the hand. Forfeit: thrown away.
4. **iPad landscape (and tablets in portrait):** nothing on the game screen may be cut off or covered:
   - the hand fits its row (width and height) at any number of cards, and never reaches the Play button or the 😂 button;
   - the Play button keeps its normal size (not a tall box);
   - the 😂 button never sits on the cards;
   - the deal controls (Manual / Auto / Deal) are whole;
   - the side players' fans of card backs sit inside the table;
   - phones look the same as now.

**This is a bug fix for the joker (it was found in the code: the jokers were thrown away the moment the last normal card was played, before the slap), a rule addition for the forfeit, and a layout fix.**

### 12t. Last trick shown before the results, Deal again more than once, "Ultimate Badboy" for four aces (PLAN, user 2026-11-15 23:11, answers 23:12; build guide `CODE.md` 9ah; target **2.34.6**, after 12s; BUILT and PUSHED as 2.34.6, 35db1aa)

**Added 2026-11-15 23:54 (user, mid-build):**
- **"PATHETIC!!!"** (capitals) pop-up on every phone when a player forfeits: SLAP!-style, "<name> forfeited · Last place." Shown with the round-over pop-up.
- **Catch-phrases:** added "HIGHER!!!" and "LOWER!!!"; removed "Slap him!!", "Slap her!!", "Get them!!" and "Pick them up!!" (they tell another player what to do). The user's "like" was read as these four; say if others should go too.

**User (23:11):** "When it's last cards, it goes straight to results without showing what the last trick was." "The deal again seems to disappear after using it once in the later rounds." "When someone holds all 4 aces at the start of the round, on that player's screen, a pop up should show You are the Ultimate Badboy!!"

**1. The last trick of a round is shown (bug, found in the code):** the round usually ends in the final-two check, which ends the round without the "trick over" step the screens wait for, so the last trick's cards are never drawn and the results come at once. Also "Last trick" in the corner is not updated.
- **Decided (user 23:12): the last trick stays on the table until tapped.** A line on the felt says "Tap to see the results". Tapping it moves the cards away and then the round-over pop-up and results show, as now.
- Each phone taps its own in network games; it doesn't hold anyone else up. On one phone, one tap. With only computer players left (Fast forward or Skip), there is no wait.
- This is the same for any trick that ends the round (a slap, a forfeit in the middle of a trick, the last two going out together).

**2. Deal again more than once in a round (user 23:12: "Gone after one use" → wants more):** see section 2a: one vote per deal, as many deals as wanted. After a deal again, the before-the-round screen (Look at cards / Deal again? / Start) comes back instead of the round starting by itself. Computer players follow the same rule (they call a vote only when their hand is bad, at most once per deal).

**3. "You are the Ultimate Badboy!!" (user 23:12: after the deal and the swap; a sound):**
- When a player holds **all four aces** at the start of a round, a big comic pop-up (SLAP! style) says **"You are the Ultimate Badboy!!"** with an **epic sound**. It closes by itself after about 4 seconds, or on a tap.
- **Only that player's screen.** Nobody else is told, nothing is logged, nothing is sent to other phones, and computer players don't react (it would give the aces away).
- **When:** the first time the player sees the hand they were dealt (after each deal, so a deal again can show it again), and in 2 and 3 player games also after the hidden swap if the swap gives them the fourth ace. At most once per deal.
- On one phone (pass-and-play) it shows on that player's own private hand screen, never on the shared table. Computer players never get it.

**Asked, not part of this plan (23:12): rejoining a multiplayer game after a dropped connection.** Not built yet: Nearby slice 4 and Online slice O3 (`TODO.md`). What exists: a phone that leaves the screen or loses signal for a short while is "Away" and its seat is kept for 10 minutes while Pubby stays open (online reconnects by itself). A phone that closes Pubby or drops for good can't get back into the game. Needs its own plan (Opus).

### 12u. Clearer pop-ups, votes, take-cards and whose turn (BUILT 2026-11-16 as 2.36.0, not committed; user 2026-11-16 07:54 to 08:17; mockups https://claude.ai/artifact/2KAaj6Lkc2aCDsM3os6TXo; build guide `CODE.md` 9ai)

**User (07:54):** "when clicking on voting, or deal again or take cards etc, it's not clear enough what's going… get rid of timer where it says x wanted to shuffle… pops up on everyone's screen then they can click off of it, then give in a list rather than next to one another with the buttons underneath. Taking cards off someone, the pop up needs to be solid rather than transparent." **(08:07):** "each time a pop up comes up, until everyone has clicked off screen, it should make everyone wait… a little waiting symbol next to player name… Keep the alert… get rid of the timer, and when someone gets rid of their cards, don't say x player is out, just have what position they've come in." **(08:13):** "I don't like the big ok buttons on some of those pop ups that have no decision… clicking on the screen should make it disappear… rather than having a [line] saying x is waiting, just put a little hourglass symbol next to the name… turning upside down… how can I highlight better who's turn it is?" **(08:17):** turn ideas "1 and 3"; "the pop ups are now fine".

**1. Pop-ups: no timers, tap anywhere to close**
- Every pop-up stays until it is tapped. No countdown bars. A tap anywhere on the screen closes it. A small "Tap anywhere to close" line sits at the bottom of the pop-up.
- **Changed (user 2026-11-18 19:07, planned 2.38.2, `CODE.md` 9ap Part G):** pop-ups with no choice close by themselves after **5 seconds**, at the same moment on every phone, with a countdown bar; no tap to close. Pop-ups that need an answer are unchanged.
- **Changed again (user 2026-11-19, planned 2.39.0, `PROJECT.md` 12z, `CODE.md` 9aq Part B):** on one phone (single player, pass-and-play) no-choice pop-ups stay until tapped anywhere, with no timer. In network games they close after **3.5 seconds** at the same moment on every phone, or sooner on your phone when you tap. Play carries on as soon as every person has tapped.
- No OK buttons on pop-ups that need no decision. Pop-ups with a decision keep their buttons (the vote alert's **Vote now**, YES/NO, Give/Refuse).
- This covers every pop-up: SLAP!, HAHAHA!, PATHETIC!!!, Ultimate Badboy, "picked up", who leads, places, round over, vote result, jokers thrown away, and the rest.
- **Exception (Claude's call, tell the user):** with Fast forward or Skip on (only computer players left), pop-ups still close by themselves after their old time, because there is no person to wait for.

**2. Everyone waits until everyone has closed their pop-up (network games)**
- While any person still has a pop-up open, nobody can play a card and computer players don't move.
- A small gold **hourglass** sits next to that player's name on the table and slowly flips over. No "Waiting for…" line or card.
- **Claude's calls (tell the user):** computer players are never "busy"; a player marked **Away** doesn't hold the table up (otherwise one closed phone would freeze the game). On one phone (pass-and-play) and in single player nothing changes: your own pop-up is already in your way.

**3. Places instead of "is out"**
- When a player gets rid of all their cards the pop-up says **"Amy came 1st!"** with the place badge (1st gold, 2nd silver, 3rd bronze, then plain). On your own phone: **"You came 2nd!"**. The round-over pop-up for last place is unchanged.

**4. Votes (Deal again, Target, Ultimate Round)**
- **Alert (kept):** when someone asks, a solid card pops up on every other phone: icon, "Amy wants to deal again" (or "…a target of 300 points", "…the Ultimate Round"), one line on what happens, "Amy has voted YES" with her disc, and a gold **Vote now** button. No timer; tapping anywhere also closes it. Not shown to the asker.
- **Vote card:** a solid cream card (not see-through) with the question and "Amy asked · majority decides" (2 players: "Amy asked · you decide"). Under it **everyone in a list, one row each**: disc with initials, name, and a pill: **Asked · YES**, **YES**, **NO**, **Waiting**, or **Your vote** (gold). A bar says "3 of 5 voted". **YES** and **NO** sit underneath, side by side, full width. For Deal again your hand stays visible and bright under the card.
- On one phone (secret vote) the rows show only **Voted** or **Waiting**, never YES or NO.
- **After you vote:** the buttons are replaced by "You voted YES · waiting for Ben" (green). The host still has "Host: count the votes now".
- **Result pop-up:** "Deal again?", a big **YES!** or **NO!**, what happens ("Ben shuffles and deals again"), then a row "YES 4" with the discs of who said yes and a row "NO 1" with who said no. Tap anywhere to close. On one phone: counts only, no discs.

**5. Taking cards**
- **Asking:** a solid panel slides up from the bottom: "Take whose cards?" and a **list** of the players you may ask, one row each with disc, name, card count and an **Ask** button; Cancel at the bottom.
- **Being asked:** a solid cream card with a gold border over a much darker screen: the asker's disc, "Amy wants your cards", "Give them and you go out 3rd.", a "Private · only you see this" tag, then full-width **Give my cards to Amy** (green) and **Refuse** (red outline). Asked by two or more: one row per asker with its own **Give** button, then **Refuse everyone**.
- **Everyone else:** solid cream status cards near the top: "Amy asked Ben for his cards" with a Waiting pill. Your own request shows "You asked Dev · waiting for an answer" with **Withdraw**.
- The rules of asking don't change.

**6. Whose turn it is (user chose ideas 1 and 3)**
- **Someone else's turn (idea 1):** their seat disc is bigger with a slowly pulsing gold ring, their name tag turns gold and says **"Ben's turn"**, and the other seats fade to half brightness.
- **Your turn (idea 3):** the edge of the table glows gold, your hand sits in a softly pulsing gold frame, the cards you may play lift up a little with a gold edge, and a gold pill above the hand says **"Your turn · lead"**, **"Your turn · play a ♥"** (when you have that suit), or just **"Your turn"**. The phone buzzes once when it becomes your turn, where the phone supports it and sound effects are on (iPhones don't buzz from a web page).
- With "reduce motion" on, nothing pulses or flips; the gold stays.

**7. Fixes after the first phone test (user 2026-11-16 09:32 to 09:49; mockups https://claude.ai/artifact/LB2XMzmUPUB6oJuCEic4uG; build guide `CODE.md` 9aj; BUILT 2026-11-16 as 2.36.0, not yet re-tested on a phone)**
- **Target score (user chose A):** the see-through "Target score · none · Propose" bar goes. Instead, a round **target button** in the top bar, the same size as R1 and pause, with a gold ring and no words. It shows whenever a target can be proposed: before round 1 (round 1 starts in the dealing phase, so the button is not hidden while dealing), the reshuffle screen, and the results screen. Tap it: a solid cream sheet from the bottom (same style as "Take whose cards?") with − / number / +, quick 5 · 10 · 15 · 20, **Propose 10 points**, a muted line "Everyone votes. First to 10 points wins." and Cancel. On one phone, after Propose the same sheet asks "Who is proposing?". Once a target is agreed the button goes and the round button gets a small gold badge with the target icon and the number (like the card counts on seats); tapping the round button shows a small note "Round 3 · first to 10 points". The take-cards button never shares the bar with the target button (take-cards is only during play), so it keeps its place.
- **Your turn (user chose option 1):** no box around the hand. A soft gold glow sits under the cards, whatever the fan's shape (one row or two). The separate pill above the hand goes; your name pill on the table ("You · 14") becomes the turn pill: **"Your turn · lead"**, **"Your turn · play a ♥"**, or **"Your turn"**, gold. Playable cards keep their gold edge and lift; the table edge glow and the one buzz stay.
- **Tie vote:** when a vote has no majority and the host decides, the card says so clearly: "It's a tie · you're the host, you decide" (other phones: "It's a tie · Mo decides"), a gold band "2 YES · 2 NO: it's a tie", and the host's buttons say what happens (deal again: **Deal again** / **Keep these cards**; target: **Play to 10** / **No target**; Ultimate: **Play it** / **No**). The "who asked" line on every vote card is readable (it was cream on cream). Rules unchanged: the host still decides a tie.
- **Stop fast forward** works while pop-ups are showing (it sits above them).
- **Take cards:** the hand never shows through the "Take whose cards?" sheet or the Give/Refuse card.

### 12v. Tidy-ups after the 2.36.0 phone test, landscape B and results B (PLAN, approved 12:00; user 2026-11-16 11:49 and 12:00; mockups https://claude.ai/artifact/H3ByTnjYM9haJE5sTLJpbY; build guide `CODE.md` 9ak; target **2.37.0**)

**User (11:49):** the target pop-up flashes when changing points; is the gold badge where the target is meant to be; the menu pushes the table down; the star covers "lead" on your pill and isn't needed; Cancel on "Take whose cards?" looks odd; on another player's turn drop the word "turn"; landscape on Android doesn't look pro; Forfeit floats in the middle; the results screen jumps back to the top each time someone readies up, and there's no way to un-ready; the "0 D" pill isn't one height; the results screen is too text heavy. **(12:00):** chose **landscape B** and **results B**.

1. **Target sheet doesn't flash.** Changing the number (− / + / 5 · 10 · 15 · 20) only changes the number; the sheet slides up only when it first opens.
2. **Agreed target as a chip, not a badge.** The gold badge on the round button covered "R1". Once a target is agreed, a small gold-outlined chip sits in the top bar after pause: target icon + **"First to 10"** (narrow phones: icon + "10"). Tapping it, or the round button, shows the "Round 3 · first to 10 points" note. The propose button (gold ring) shows only while no target is agreed, as now.
3. **Menu floats over the table.** The menu opens as a drop-down card under the menu button, over a dimmed screen; the table doesn't move. The menu button turns into a close (×) while open; tapping outside closes it.
4. **No host star on your own pill.** Your pill reads "You · 14" (or "Murshed · 0" while dealing). Other players' seats keep the host star (it matters in multiplayer). The dealer "D" badge is sized to sit inside the pill, same height.
5. **Cancel on sheets is plain text:** no outline, no shadow (it's the least important button). Same on the target sheet.
6. **Someone else's turn:** the name tag says just the name and the three dots ("Zainab •••"), keeping the gold ring. When a person (not a computer) is thinking, the gold name and ring alone show it.
7. **Forfeit sits in the bottom bar**, to the left of the main button: red outline, flag icon, the word Forfeit; tap twice as now ("Tap again to forfeit"). It never floats over the table. Same in landscape (above or beside Play in the column).
8. **Results screen doesn't jump.** While your finger is on the screen or the list is still scrolling, the screen waits; changes (someone readies) show when you stop.
9. **Un-ready:** on the results screen, tapping your ready button again takes your ready back ("You're ready · tap to undo"). Only before the host starts the next round. The host has no ready button (Next round readies them), so nothing changes for the host. Rules otherwise unchanged.
10. **Landscape on phones (option B).** On a phone held sideways (window height 500 px or less): the top bar becomes a thin dark rail down the left edge (menu, round, pause, target or take-cards, sound, help, and 😂 at the bottom). The table gets the full height above the hand; the hand runs along the bottom; the turn pill sits on the table; **Play** (gold) and the second action (Take cards, Forfeit, Deal again…) are stacked at the bottom right beside the hand. **Claude's call:** tablets in landscape keep the 2.34.5 layout (it passed the iPad checks); say if you want B there too.
11. **Results screen (option B).** Top: a winner card (trophy, "Round 1 · Diego wins", "You came 4th · −1"). Under it three tabs: **Places** (default: one row per player, place, disc, name, this round's points and total; your row outlined gold), **Points** (the points table), **Awards** (the award cards and the slapped-by table). One short line under Places names the award that involves you, if any. A dark panel fixed at the bottom: discs of every player with a gold tick when ready and a dashed ring when not, "3 of 4 ready" / "Waiting for Arjun"; your **I'm ready** button (turns into "You're ready · tap to undo"); **Ultimate vote** and, for the host, **Next round** (waits for everyone, as now) and **End the game**. The panel never scrolls; only the tab content does. This is for network games and single player (the hidden one-phone mode keeps its screen).


### 12w. Fixes after the 2.37.0 phone test (PLAN, user 2026-11-16 13:15; build guide `CODE.md` 9al; target **2.37.1**)

**User (13:15), Android phone, 2.37.0 test build:** tapping the round chip pushes everything down (like the menu did); the target sheet's 5 / 10 / 15 chips are invisible until selected, remove them; "X is missing a suit" should be a pop-up that isn't see-through; the last two with Forfeit and two rows of cards looks wrong (Play squeezed into four lines); the PATHETIC pop-up should say "You" not your name; the 😂 button covers buttons on the results screen and elsewhere.

1. **Round note** floats under the top bar; nothing moves.
2. **Target sheet:** no quick chips; − and + clearly visible; title beside the icon.
3. **Lead notice** ("missing a suit", "leads first"): a solid cream pop-up over a dimmed screen.
4. **Your own pop-ups say "You"** ("You forfeited"), on your phone only.
5. **😂 button (user chose 13:15):** sits in the bottom row, at the left of the action buttons and of the results footer, so it never covers anything. Landscape phones keep it in the rail; tablets above the action column.
6. **Last two:** Forfeit and Play side by side on one line, nothing cut off.
Claude's calls: the target sheet's header and stepper fixes; "Pick a card" (not "to lead") when Forfeit is shown; the notice dims the whole screen. No rule changes.

### 12x. Stop fast forward and the reactions sheet (PLAN, user 2026-11-16 13:50; build guide `CODE.md` 9am; target **2.37.2**)

**User (13:50), Android phone, 2.37.1 test build:** Stop fast forward still doesn't work (second report: also 09:49); on the results screen the reactions sheet covers the footer and can't be closed (screenshot).

1. **Stop fast forward** (and the Fast forward and Skip buttons, and ☰) work with one tap while only computer players are playing.
2. **Reactions:** the sheet and the typing bar always sit above the 😂 / ✕ button, so ✕ can always be tapped; on the results screen the sheet is solid (nothing to watch behind it). In play it stays see-through (12g).
3. **Tap-off:** waiting on the user (see `CODE.md` 9am.2 item 4).
No rule changes.

### 12y. Take-cards on your lead, watching a hand, Keep or Deal again, pop-ups that hold the game, online rejoin, removing a player, a real card table (PLAN, user 2026-11-18 11:34; answers 11:38; build guide `CODE.md` 9an; mockups https://claude.ai/artifact/YaDGaLmzRAkyucWD9hiH37; target **2.38.0**; plan APPROVED 11:49, table B; Parts A–D built 2026-11-18, not pushed; E–J to build)

**User (11:34):** confirm the person when asking to take cards and show the ask on every screen; ask only on your turn; after finishing, ask to see another player's cards (one at a time, they can refuse); computer players sometimes refuse a take just to annoy the player they keep slapping; whoever takes cards goes first next trick; computer players should ask for a reason, not at random; an AI card showed in the game but not on every screen; a real card table that fits everyone's cards; Deal again disappears too quickly when the host starts; pop-ups left open let the game run on and then it all catches up at once (sounds overlap); bring forward rejoining an online game, and let the host remove players (disconnected or inactive) with their cards just disappearing. **(11:38) answers:** leader only, before leading; watch until the round ends, the shown player can stop; everyone taps Keep or Deal again; table: show mockups first.

1. **Take-cards (rule change to 4.2):** only the player about to lead can ask, before playing their first card. Tapping a player asks "Take all of Ben's cards?" first (Ask / Back). In network games and single player every other player gets a pop-up "Amy is asking Ben for their cards" and then the answer. If the cards are taken, the taker leads the next trick. The rest of 4.2 is unchanged (agree or refuse, one at a time, not with two left). One phone: still private.
2. **Computer players and take-cards:** they ask only when stuck (planned 2.38.2, `CODE.md` 9ap: not before trick 6, picked up at least three times this round, and either slapped twice by the same player or holding at least twice the others' average and 8 or more cards; at least 5 tricks between asks, never a second player straight after a refusal, and not at every chance), and choose the player they can't get past, or one whose hand is missing suits, using only what anyone at the table could know. Asked by a person they keep slapping, they sometimes refuse just to annoy them, most of all the wind-up personality, with a taunt.
3. **Watching a hand (new, network games and single player):** once you're out and the round is still going, you can ask one player to show you their hand. They can refuse. If they agree you see their cards live until the round ends; either of you can stop it, then you may ask someone else. Others see a small eye on that player's seat. Computer players never watch; asked, they usually agree. Not on one phone.
4. **Keep or Deal again (network games):** after the deal everyone taps **Keep my cards** or **Deal again?**. The host can't start the round until everyone has chosen (hourglass beside those still choosing); an Away player can be skipped with **Start without Ben**. *(Built 2026-11-18: "network games" means two or more people on their own phones; single player against computers and one shared phone are unchanged. Computer players keep straight away unless they call a reshuffle.)*
5. **Pop-ups hold the game (fix to 12u.2):** the host now knows a pop-up is coming before the other phone has drawn it, so no card is played, by a person or a computer, while any person's pop-up is open. If moves still arrive while one is open (Away players, Fast forward), the phone shows the current state calmly: one sound, no replay of every missed move.
6. **Removing a player (network games; host only; was decided in section 12 "Dropped phone"):** the host taps a seat → Remove from game (asks first). Their cards leave the game, not into the waste pile. They take last place in that round; later rounds carry on without them with the scoring table for the new count; one player left ends the game. Their phone is told and can't rejoin. The host gets a hint when someone has been Away for over 2 minutes or hasn't moved for 90 s on their turn. **Claude's calls (tell the user):** the 2-minute and 90-second hints; if removal leaves one player holding cards, the round ends with them as the round's loser and the removed player last. **Decided by the user 2026-11-18 13:18 (`CODE.md` 9an.8 H-q):** both hints (2 min away, 90 s idle on their turn); one player left holding cards is the round's loser (second-last points, deals next, Ultimate Loser in the Ultimate Round) and the removed player is last; their cards already on the felt this trick leave too; a player already out this round keeps their place; if the next dealer or the leader-chooser is removed on the results screen, the job passes to the next player in that round's finishing order who is still in; a dealer removed mid-deal: the rest of the deal goes out by itself; a removed player keeps their points in the record but can't win and is listed below everyone who stayed, in removal order (one player left wins).
7. **Rejoining online (slice O3 brought forward):** closing or reloading Pubby during an online game no longer ends it. Within 10 minutes the home screen offers **Rejoin** (other phones) or **Carry on** (host) and puts you back in your seat with your cards. Nearby (QR) games are unchanged for now.
8. **Missing card on one screen (bug):** a phone that missed one update could leave a played card off its table. The table is now always drawn from the game itself, and a phone that notices a missed update asks for the whole game again.
9. **A real card table:** the page around the table goes dark so the table stands out; the table gets a rail and a felt; every player's fan sits on the rail and fits for 2 to 8 players, upright and sideways. **User chose B (11:49):** rounded-end (stadium) table with a dark leather padded rail and a stitched line.

### 12z. One pop-up at the round end, tap or 3.5 s pop-ups, small notices, voice chat online (PLAN, user 2026-11-19 16:15 to 16:38; mockups https://claude.ai/artifact/EtHkCqc94hdHkajLMwB44S; build guide `CODE.md` 9aq; build 1 = **2.39.0** pop-ups, build 2 = **3.0.0** voice; APPROVED 16:38)

**User (16:15):** asked for voice chat (mic on or off from the lobby to the end of the game; mute single players or mute all; where to put it); too many pop-ups at the end of a game (slapped, pathetic, end of round, one after another); single player: tap anywhere, no timer; multiplayer: 3.5 seconds, without phones falling out of step. **(16:27):** voice in Online rooms only; mutes remembered; network pop-ups close early if everyone taps; mockups wanted. **(16:38):** happy with the mockups; nothing may flash or overlap; plan it for Haiku.

1. **One pop-up at the end of a round.** The round's events become one pop-up. Its big word is the biggest thing that happened: PATHETIC!!! (a forfeit), then SLAP! (a slap that ended the round), then HAHAHA!, otherwise "Round over" (or "Game over"). Under it, at most two small lines: "Round over · Amy came last" and, if it happened too, "Ben: HAHAHA!". Places are left to the results screen. "Came 1st" earlier in the round is unchanged.
2. **Pop-up timing.** One phone (single player, pass-and-play): no timer; a tap anywhere closes it; a small "Tap anywhere" line. Network games: 3.5 seconds with a countdown bar, closing together on every phone; a tap closes it on your phone; play carries on once every person has tapped (or the time is up), with the hourglass on anyone still looking. A row of initials under the bar turns gold as players finish. Fast forward and Skip still close pop-ups by themselves, faster. Pop-ups that need an answer are unchanged.
3. **Small notices.** Joker, Picked up, "X leads", No pause, Pause over, "Ben said no" and "removed by the host" become a small strip on the felt for 2.5 seconds. Play doesn't stop for them.
4. **What happened.** The round note (tap the round chip) lists the last few events, newest first.
5. **Voice chat, Online rooms only** (Nearby players sit together and phones on speaker would echo). Your mic is off until you tap the mic button, every game; the phone asks for permission once. The mic and Voice buttons are in the lobby (next to Start or Ready), the top bar (Voice moves into the menu when the bar is full), the landscape rail and the results panel. A green ring shows who is talking; a badge shows players you muted or whose mic is off. Mute a player from their lobby row, by tapping their seat, or in the Voice sheet (Mute all, Unmute all, a switch per player, voice volume on Android). Muting only stops you hearing them. Mutes are remembered on the phone by player name; the mic never starts on. The mic turns off by itself when the screen goes off or you switch app. Music dips while someone talks. Computer players have no voice.
6. **Cost (16:27 answer):** voice goes phone to phone. When phones can't reach each other (often on mobile data), it goes through Cloudflare's relay. The first 1,000 GB a month is free and resets each month; the room server stops handing out relay logins after 3000 in a month, so it can't go over (voice then still works where phones connect directly). The user creates a TURN key in Cloudflare and adds two GitHub secrets (`CODE.md` 9aq Part L).
7. **No flashing or overlapping (user rule):** nothing new may replay its animation on a redraw or cover another control; the build guide lists the screen sizes and checks.
8. **Build status (2026-11-19, Haiku):** build 2 (3.0.0) is built, not committed or pushed. Voice runs as specified in items 5 and 6. Not built: the landscape rail (CODE.md 9aq.11 item 2). Not checked by eye: the screen sizes and the seat card. See CODE.md 9aq.6 (build 2) and TODO.md Phase 4z.

### 12aa. Fixes and changes after the 3.0.5 test (PLAN, user 2026-11-21 03:35, answers 03:40; build guide `CODE.md` 9ar; builds 3.0.6, 3.1.0, 3.2.0; APPROVED 03:49)

**Status (2026-11-21):** builds 1 (3.0.6, 3d27c10), 2 (3.1.0, c7a98c5) and 3 (3.2.0, 6313be3) are committed and pushed to main. Waiting for the phone tests; the iPad check is the user's. Build notes: `CODE.md` 9ar.5. **11:18:** Haiku's review points answered (`CODE.md` 9ar.6, build 3.2.1; partly built 11:30, not pushed, see DEVLOG and `CODE.md` 9ar.5); no rule changes: the 03:40 rules stand as built, the computer dealer pick stays weighted to total score + 1, Stats "This round" adds "Out so far".

**User (03:35):** Skip to end of round in multiplayer shows every pop-up at once; iPad landscape still doesn't fit and the typing bar covers the ✕; portrait buttons can be cut off ("any way to fully fix any screen size"); time to look at cards before a Deal again vote; a joker sits on top of the trick whenever it's played; confirm before an Ultimate Round vote; the 😂 button goes after typing a message; the take-cards list goes when someone plays; the last-two pick-up only once per round; the winner picks the next dealer; the watch button is a dark circle; stats for players who are out; the take-cards "no" stays on screen; are re-deals random; phrases to add and remove.

**Rule changes (answers 03:40):**
1. **Last two, one pick-up per round** (section 6): the first higher last card in a round may pick up the waste pile, as now. If it happens again in the same round there is no choice: the player with the higher last card comes last and the round ends. Forfeit any time is unchanged.
2. **The winner picks who deals** (round 2 on, Ultimate Round too): at the start of the next round, at the table, the winner taps any player to deal, the same way they pick who leads; they still pick who leads, as now. Round 1: the host deals.
3. **Phrases:** add "Thank you", "Sorry", "It's ok", "Pathetic", "It's about the friends we make along the way". Fourteen phrases leave the reactions sheet (list in `CODE.md` 9ar.1 I); computer players keep saying them.

**Deal again (03:48):** no lock; when someone calls it, the alert has "Look at my cards" and the vote screen shows your cards above YES / NO. **Claude's calls (say if wrong):** a computer winner picks a dealer at random, weighted to whoever is ahead; "Stats" for players who are out shows the game so far and this round's public events only.

**Checked, no change:** re-deals after a passed vote are a fresh, properly random shuffle (a test will prove it).


### 12ab. Pop-ups that never flash, hidden jokers, no Deal again in the Ultimate Round, smarter endgame computers (PLAN, user 2026-11-24 19:20 and 2026-11-25 11:00; build guide `CODE.md` 9ay; builds 3.3.2 and 3.6.0, with 3.4.0 and 3.5.0 between; APPROVED 2026-11-25 11:17; 3.6.0 built 2026-11-26 and pushed to main as 9910a61 on the user's word; Normal 0.013 to 0.025 behind 3.5.0 in the arena, a known miss)

Status 2026-11-25: 3.3.2 built locally (pop-ups, hidden jokers, no Deal again or hidden swap in the Ultimate Round). 3.5.0 built locally (item 5 refusals, and items 8 and 9 below, from `CODE.md` 9at.4 with 9ay.F). Status 2026-11-26: 3.6.0 pushed to main (9910a61) on the user's word; phone checklist 9ay.J still to run. Quick rules: one line under the Ultimate Round (still to do with 3.6.0).

1. **Pop-ups never flash or vanish** while cards are played or tricks end, on any phone, in any game mode. Every pop-up (take cards, Stats and its tabs, Watch, Last trick, target, voice, menu, rules, sound, pause, notes) stays exactly as it is until it is closed. New pop-ups follow the same rule (checked by a test).
2. **Jokers held with the last normal card stay hidden.** The rule (section 7) is unchanged, but other players keep seeing those cards in the player's count and fan until it is settled whether the player goes out. Only the owner sees that the joker can't be played.
3. **No Deal again in the Ultimate Round.** It is played with the cards dealt: no Deal again and, in 2 and 3 player games, no hidden swap (user 2026-11-25 11:13).
4. **Computer players in the final two:** they sometimes pick up the waste pile when they think they can win with it (they know which cards are in it), and they forfeit a last two that is really lost (user 2026-11-26: only truly lost, since a forfeit is always last place and can only lose places). This changes section 6's "computer players do not use it".
5. **Refusing take-cards asks:** Normal and Hard computers sometimes refuse a player they hold a grudge against, or one they can keep slapping, but only when refusing doesn't cost them a place.
6. **Flushing out:** when the next player is known to hold a higher card of the suit and the player after them will slap, a computer plays just under that card, so the next player is forced over and slapped.
7. **Take-cards asks** by computers come at less predictable times, and favour asking a player with one or two cards.
8. **Grudges and a rival (3.5.0, `CODE.md` 9at.4).** A computer keeps score against each player: +1 when that player's slap made it pick up, +2 when that player refused its take-cards ask, +0.5 when that player took its cards while it had 2 or fewer. Each new round the scores fade to 70%. The rival is the player with the highest score, if it is at least 2. For a Normal or Hard computer, the rival changes only close choices: between leads that are about equally safe, it leads the suit the rival holds high in; and it talks to the rival. A rival line (for example "Payback, {name}!!") replaces the usual line when the rival is a person and the event involves them (my slap on them, they pick up, they lose the round, they refuse my ask), with chance 0.4 plus 0.1 per point of grudge, at most 0.8. A computer refusing the rival's ask says "Not a chance, {name}!!" or "Keep them, {name}". Easy has no grudges. *Not built:* a rival choice when slapping, because the slapped player is the one holding the highest card of the led suit (section 4.1), so my off-suit card cannot choose them.
9. **Thinking time for Normal and Hard (3.5.0, `CODE.md` 9at.4).** Each move takes longer when there was more to weigh: 0.5 to 2.8 seconds, a little longer again when the move is a stake (my last card, the final two, a take-cards ask, my lead into a suit everyone else is known to be out of), and occasionally a 3 to 4 second pause on a hard stake. Easy and the reaction tap keep their times. The longest is 4 seconds before the speed setting is applied.

### 12ad. Computer players don't keep people waiting (PLAN, user 2026-11-26 12:07; build guide `CODE.md` 9ba; target 3.6.1, before 12ac; APPROVED 12:07)
No rule change. In multiplayer a computer thinks while pop-ups are up, so it plays soon after they close (at most about 1.2 s later). Watch asks and ready taps don't make it start thinking again. A phone that keeps a pop-up open for more than 8 s no longer holds the game for everyone.

### 12ac. Two kinds of computer player: Classic and Like people (BUILT 3.7.0 on 2026-11-26, on main as dbcb0c7; plan approved by the user 2026-11-25 11:17; build guide `CODE.md` 9az; after 12ab)

- **Settings → Computer players:** Classic (default) or Like people. The phone remembers the choice. In network games the host's choice is used and shown in the lobby. A saved game keeps the style it started with.
- **Classic:** the computer players as they are after 12ab (3.6.0).
- **Like people:** Normal and Hard computers play more like the people in the recorded games: they mix their leads, gang up on whoever is winning, use a joker to escape a bad lead, get one of three new personalities (Bold, Chancer, Quick quitter), call Deal again more with bad cards, refuse watch requests only from rivals, and take about as long as a person to play. Easy stays a beginner.
- New recordings can be run through a stats script to keep tuning Like people to how the group plays.
- **Built (3.7.0):** the plan said the style change applies from the next round. The build applies it from the next game; a game in progress keeps the style it started with. The recording stats script and the arena's people-seat option are deferred until the 2026-11-24 recordings file is on the build machine.

### 12ad. Like people, closer to the recordings; a clear style switch (PLAN 2026-11-26, build guide `CODE.md` 9bb, target 3.7.1; after 12ac)

- **Switch:** in Settings the chosen style is filled green with a check and the other is an outline; the line under it describes the chosen style.
- **Like people** (Normal and Hard) gets three more habits from the recorded games: asks for cards later and only with a smaller hand; now and then leads a low card into a suit someone is known to be missing, hoping a later player goes higher and takes the slap; mixes in more middle leads later in a round.
- **Classic** does not change. Easy stays a beginner.
- The anonymous recordings are kept in the repo (`testbed/recordings/`) so the stats script can run in any build chat.
- **Built (3.7.1, not pushed):** the switch, the ask rule, the attack lead and the later middle leads are in. The average-place bars pass on both Normal and Hard (within 0.03 of Classic). The rates are below the recorded ones (middle leads, attack leads, Hard asks). The stats script is not built yet.

### 12ae. Missing suits by elimination; forfeit the last two only when proven lost (PLAN, user 2026-11-28 00:42, answers 00:50; build guide `CODE.md` 9bc; target 3.7.2)

**User:** with the computer, "if someone starts with no suit and every other suit is played but the one with no suit, the AI will just play the missing suit even though he's guaranteed to get slapped"; and "in the bottom 2 ... the opposition player is playing lower cards each time whilst hiding a higher card, but the AI forfeits before it flushes it out". Both seen in the 27 Nov recording (project doc `claude/pubby-recordings-analysis-2026-11-28.md`).

- **Missing suit by elimination (Normal and Hard, both styles):** a player who announced "missing a suit" and has then played three different suits is taken to be missing the fourth, until they pick some of it up. This is only what a person counting could know (section 8.x fair play). Easy is unchanged.
- **Forfeit in the last two (Normal and Hard):** a computer forfeits while the last two are still playing only when it is **proven lost**. That means the other player's hand is known exactly from the cards seen (4+ players; never with hidden decks), and every line loses whatever either player plays (changed 2026-11-28 13:13, `CODE.md` 9bc.J; first built as "against their best play", which forfeited about 60% more often). Otherwise it plays on and tries to flush cards out. A computer on its last card never forfeits: if the other player can't follow, the slap makes it win. The pick-up-or-forfeit choice is unchanged.
- **Recordings (user 2026-11-28 01:00):** each person seat gets a fixed anonymous tag from their profile (no name), so the same friend can be recognised across games and their play style studied. Computer seats also record their level and style.
- No game rule changes.

### 12af. Random seats per game or every round (PLAN, user 2026-11-28 00:42, answers 00:50; build guide `CODE.md` 9bd; target 3.8.0; BUILT 3.8.0 on 2026-11-29, pushed; each-round mode confirmed in a 5-person Online game 2026-11-29)

- **Two setup switches**, off by default: **Random seats each game** (seats drawn once when the game starts) and **Random seats each round** (drawn again at the start of every round, the Ultimate Round included, before the winner picks the dealer). Only one can be on. Both off: the host's seat order, as now.
- **Every game type:** single player, one-phone, Nearby and Online. Shown for 3 or more players.
- A new seating is always a different table, not just the same seats turned round.
- **"New seats" pop-up** each time the seats are drawn, with the order clockwise from you. It closes like other no-choice pop-ups: tap in single player; 3.5 s in multiplayer, or sooner when everyone taps.
- The host still deals round 1.

### 12ag. Lock breaker (PLAN, user 2026-12-02 00:30 "Yes"; build guide `CODE.md` 9be; target 3.8.1; APPROVED)
- **What:** a computer player (Normal or Hard, Classic or Like people) about to lead, holding no joker, can be certain that every card it holds will be slapped by the next player. It then asks that player for their cards. This skips its usual hand-size and chance limits, once or twice a round as now.
- **Why:** in the 1 Dec game (round 6) the computer was slapped six times in a row by the next player, with no way out except take-cards.
- Uses only what everyone at the table could know (played cards, slaps, missing suits worked out). No game rule changes.
- **Status (2026-12-02):** built in 3.8.1 (`CODE.md` 9be). Not committed; the user's phone test is pending.

### 12ah. Attitude: grudges, payback and taunts (PLAN, user 2026-12-02 00:30; build guide `CODE.md` 9bf; target 3.9.0; APPROVED 2026-12-02 00:37)
- **User:** "If it slaps someone make it call them a loser, or taunt them more. If it gets slapped by someone it tries to screw them over later, and makes them deal if it wins. Act all arrogant when winning, sore loser when losing."
- **Mood:** cocky (won the last round, or first on points), sore (lost the last round, or last on points), or level.
- **Taunts:** new computer-only lines for slapping ("Loser!!", "Get slapped, {name}!!"), cocky lines ("Bow down!!"), sore lines ("This game is broken!!"), grudge lines ("You'll pay for that, {name}!!") and making someone deal ("Your turn to deal, {name}!!"). At most 2 computer lines a trick; the reactions switch still turns them off.
- **Payback:** grudges last longer. In close choices the computer leans harder against its rival, aims attack leads at the rival, refuses the rival's take-cards asks more often, and as round winner usually makes the rival deal (the dealer usually gets one card fewer; the user wants it anyway). Mood never changes votes or card play.
- No game rule changes; public information only.
- **Status (3.9.0, built 2026-12-03):** mood, taunt lines, payback and tests are in; phone checklist (CODE 9bf.E) pending.

### 12ai. Small refinements to Like people (PLAN, user 2026-12-02 00:30 and 00:37; build guide `CODE.md` 9bg; target 3.10.0; APPROVED)
- **User (00:37):** no changes to make the numbers match people; the computer already plays well. Deal again depends only on the cards: a bad hand votes yes (and a rubbish one calls), a good hand votes no, with no random rolls.
- Like people no longer snaps its follow cards down instantly (at least 0.6 to 1.4 s), and after going out it may ask to watch someone (what it sees is never used).
- **Status (3.10.0, built 2026-12-03):** built as written. Deal again votes and calls follow the cards only (worse than average votes yes; a weak hand in the worst quarter always calls). Like people's one-card moves take 0.6 to 1.4 s, and a follow with a real choice takes at least 0.9 s. An out Like people computer asks to watch its rival, or else the player with fewest cards, once per player per round; it stops after 3 to 6 tricks. The watched hand is never read by the computer.

### 12aj. Table styles: Modern pub, Clean modern, Speakeasy (PLAN, user 2026-12-08 13:16 to 14:10; build guide `CODE.md` 9bl; target 4.0.0; APPROVED 2026-12-08 14:12; fix round 9bl.G APPROVED 2026-12-08 "Yes to both", built on branch `table-styles`, not pushed)
- **Why:** the user wants Pubby to look polished and less like an AI-made app. The system fonts (Georgia, Impact, system-ui) and the stock greens and reds were the main give-aways.
- **Chosen (13:58)** from the design canvas https://claude.ai/artifact/MvLWSTJzvf4eoe9AFWhSUj (seven styles and a font board were shown): **Modern pub** (bottle-green felt, leather rail, brass, cream cards; Fraunces with Figtree), **Clean modern** (dark teal, amber, white cards with big numbers; Bricolage Grotesque with Figtree; the logo keeps a capital P) and **Speakeasy** (1920s black and gold Art Deco; Limelight with Josefin Sans).
- **All three** can be picked in Settings › Table style; each phone keeps its own choice, and it is never sent to other phones. **Modern pub is the default** for new players and after the update. The old green look is replaced.
- Only the look changes: colours, fonts, borders, card faces and backs, pop-up styling. Layout, sizes, animations, timings and rules stay the same. Court cards: crown, letter and suit in Modern pub and Clean modern (option A, user 15:05; the big letter alone looked off); gold letter on a black tile in Speakeasy.
- Fonts are free (SIL Open Font License) and bundled in the app, so they work offline.
- **First phone test (14:40 to 14:43, user):** colours clash or are too dark, pop-ups included ("check all of them and get the colours right"); court letters look off in Modern pub and Clean modern; the Settings title scrolls with the sheet; the Settings button should be a gear. Opus checked every screen in all three styles and found the same: hard-coded colours left over (white rows with light names, cream on cream, dark on dark menus, old greens, the old red card back). Fix plan `CODE.md` 9bl.G.
- **Decided (15:05):** court cards option A (crown, letter, suit; mockup https://claude.ai/artifact/QDmhEmnEvUDshmG1AwxNUY). The free and paid card packs found online didn't fit the look. The Settings button becomes a gear and the sheet is called **Settings**.
- **Branch (user 14:43):** all 9bl work stays on branch `table-styles` until the user is happy; nothing goes to main (the live app) before that.
- **12aj-Q1 (answered 2026-12-08, "Yes to both"):** Clean modern keeps the mockup red `#e5484d` for pips and the SLAP! box; red text (card numbers, court letters) uses `#cf3a40` (4.85:1 on white). Built in 9bl.G.8.
- **Second phone test (2026-12-08 22:11, user):** Modern pub and Clean modern fine; Speakeasy SLAP! hard to read and the round note (tap R1) has no background. User decisions (22:15): keep the original 3.12 look as a 4th style, **Classic**, and make it the **default** (players who already picked a style keep it); a "Show all pop-ups" button in **test builds only** so rare pop-ups can be checked. Plan `CODE.md` 9bl.H.
- **Second phone test, built (9bl.H, Haiku, branch `table-styles`, not pushed):** Speakeasy SLAP! letters are gold with no dark stroke or grey ghost, its SLAP! border is gold, and the round note has a solid background. **Classic** (the 3.12 colours and look, with main's shapes and fonts) is the fourth choice and the **default** for a phone with no saved choice; a phone that already picked a style keeps it. The Settings sheet has a test-only button, **Show all pop-ups (test build)** (only in builds made with `PUBBY_TEST=1`), that shows SLAP!, HAHAHA!, PATHETIC!!!, the Ultimate Badboy, Round over, a place, the vote alert, the vote sheet with YES/NO and the YES! result one after another with sample names; nothing is saved or counted.
- **Released 4.0.0 (2026-12-09):** Classic (default), Modern pub, Clean modern, Speakeasy; merged into main after the user's phone test.
- **Status (history):** first build on branch `table-styles` (5c3ca2b, 4.0.0); fix round 9bl.G BUILT on `table-styles` (not pushed, not on main). Every text piece on the screens the check reaches passes the reading rule in all three styles (`testbed/theme_check.py`).

- **Card faces are pictures (9bs, 4.4.0, user 2026-12-12):** every card, joker and card back is the table style's own picture from the user's six decks (`src/pwa/cards/<style>/`, 400 x 560). Nothing is drawn on top of a picture. If a picture can't load, the card shows its short label as text. The drawn cards of 4.3 are kept in the repo, not used. Each style's card back shows in its Settings preview too.

### 12ak. Play styles: computer players that play like real people (PLAN, user 2026-12-11; names approved; build guide `CODE.md` 9bm, target 4.1.0; plan approved 2026-12-12; BUILT by Haiku 2026-12-12, not pushed)
- **Why:** the user wants computer players that play like the people in the shared recordings, each with its own style, rather than one blended "Like people".
- **Settings → Computer players** gets a third choice: **Classic / Like people / Styles** (user 2026-12-11).
- **A style** copies one real player's habits **and their skill** (user: "Style and skill"), worked out from their recorded games: how they lead, follow and slap, when they use jokers, when they ask for cards, how they vote, how fast they play, how often they react, and the mistakes they tend to make.
- **Style names** describe the play, not the person (e.g. "The Gambler", "The Counter"). No real names in the app or the repo. Opus proposes each name from the data; the user approves it.
- **Setup (user 2026-12-11):** when adding a computer player you set its name as now, then choose a **style** from the list or **Random style**. More than one computer player can have the same style.
- **Telling people apart in recordings (user 2026-12-11: hidden stable ID):** **already built** as player tags (3.7.2, `CODE.md` 9bc.D.5): each person seat carries an 8-character tag made from the profile id. The 29 Nov and 1 Dec games have tags; the user matched tags to people in earlier claude.ai chats (project doc `claude/pubby-recordings-analysis-2026-12-02.md`, not in the repo). Friends' tags changed between 29 Nov and 1 Dec (only the host's stayed the same), so a tag is stable only while the profile is kept. The tag-to-person list is never put in the repo.
- **Older recordings** (23 Nov to 27 Nov) have no tags; the user matched seats to people in an earlier chat too.

**Answered (user 2026-12-11):**
1. **Level chip:** hidden when a computer has a style; the style sets how well it plays. Random style picks only the style.
2. **Games per person:** start with the recordings there are now. The user has matched players to seats in these recordings before (in an earlier chat; not in the repo) and will add more games over time.
3. **No styles yet:** the Styles choice only appears in Settings once at least one style exists.
4. **Online games:** the host's choice and each computer's style apply, as with Like people today (default, not asked).
5. **Re-tuning:** when new recordings come in, Opus re-runs the stats and shows what changed; a style is updated only with the user's OK, and it keeps its name.

**Data used (2026-12-11):** players are named Host (the user), A, B, C, D here; the real names stay out of the repo.
- 29 Nov and 1 Dec: matched by player tag (user confirmed 2026-12-02).
- 27 Nov (every hand) and 23 Nov 22:26 (recording phone's hand only): matched by play habits (Opus 2026-12-11; the same method named every player in both tagged games correctly). User: "try and guess, it's normally the same players".
- Left out for now: 25 Nov 23:35 (C is clear, the rest don't fit unless the recording phone wasn't the user's; the user will check) and five short games (3 to 7 rounds).
- Rounds: Host 80, A 80, B 80, C 55, D 14 (with every hand: 55, 55, 55, 55, 14). D waits for more games.

**Styles (names approved by the user 2026-12-11):**
| Style | Player | Habits (from the recordings) |
|---|---|---|
| The Schemer | Host | most high leads early and late (29%, 14% late); watches hands most (90); jokers and asks with a big hand (10, 9 cards); slaps with the highest card least (74%); best average place of the four (2.8) |
| The Speedster | A | fastest (leads 2.6 s, follows 1.1 s); leads low; watches a lot (80); most likely to go over the top when someone after is known void and a lower card was safe (23%) |
| The Folder | B | most forfeits (13) and Deal again yes votes (68%); high leads early then few; never went over the top in danger; always lets people watch |
| The Tortoise | C | slowest (leads 7.6 s); fewest high leads, most low leads (62%); slaps with the highest card (98%); leads into a known missing suit most (23%); jokers early; last most often (35%) |

### 12al. Computers stop getting slapped on the same lead; computers never ask to watch (BUILT 2026-12-12, on branch `play-styles` with 4.1.0, not on main; user 2026-12-12; build guide `CODE.md` 9bn; nothing to main yet)
- **User (2026-12-12, seen in 4.0):** "they just keep playing the same card to get slapped over and over, rather than playing the card they're getting slapped with that may get them through." Also: "stop ai from asking to see cards." And: "don't push anything to main yet."
- **Found (Opus, 100 five-player computer games):** about 4% of leads go into a suit someone is known to be missing when a safer lead was possible, in every computer type. Causes: the last two (a computer leads into the other player's missing suit while holding a suit they still have), attack leads that keep failing, and the styles' copied mistakes repeating.
- **Normal and Hard, every style (Classic, Like people, Styles):**
  1. In the last two, a computer never leads into the other player's known missing suit while it holds a suit they are not known to be missing. The existing exception stays: when the other player has one card left.
  2. Once a suit has got a computer slapped on its own lead this round, it doesn't lead that suit again into someone known to be missing it while it holds another suit nobody is known to be missing. It leads the suit of the card it was last slapped with if it can (the user's idea), otherwise its safest other suit, lowest card first.
  - A first attack lead or a style's one-off mistake can still happen. A repeat can't.
- **Easy** stays a beginner (unchanged).
- **Watching:** computers never ask to watch a hand. They still answer people's watch requests as before.

### 12am. Reminder when recording is off (user 2026-12-12; build guide `CODE.md` 9bo.B; BUILT in 4.2.0, not pushed; branch `play-styles`)
- **Why:** the user forgot to switch recording on for the 11 Dec game; the recording only started in round 12.
- **What:** in the host's lobby, with two or more people and recording off, a quiet line "Recording is off" with **Turn on**. No pop-up, nothing blocks Start, never shown on guests' phones or in single player.
- **Rename (user 2026-12-12):** the play style "The Folder" is now called **"The Wildcard"** (shown name only; build guide `CODE.md` 9bo.C; BUILT in 4.2.0, not pushed). Older notes above still say Folder: same style.
- **11 Dec recording** (`testbed/recordings/2026-12-11.json`): findings per style in `CODE.md` 9bo.A, for re-tuning the styles (12ak answer 5: a style changes only with the user's OK). The Tortoise didn't play.

## 13. Quick rules (in-game help)

- **What it is:** A short, simplified rules guide inside the app.
- **When:** Any player can open it at any time: in the lobby, during the deal, mid-round, during a vote, or on the results screen.
- **Private and real time:** It opens only on that player's own phone. It does not pause the game, notify anyone, or change anything for other players. The game carries on underneath, and the player's turn prompt still appears if it becomes their turn.
- **Layout:** One short card per topic, so a player can jump straight to what they need. Topics:
  - How to win a round
  - Playing a trick and following suit
  - Slaps
  - Jokers
  - Missing a suit and Reaction Tap
  - The last two players and the waste pile
  - Hidden decks and the swap (2 and 3 player games only): how the hidden decks work, and that jokers can be in them
  - Votes (and asking instead of voting with 2 players), the target score minimum, the Ultimate Round, and a draw at the end
  - Scoring table
- **Content:** Kept in `src/content/quick-rules.md` so it is easy to edit. It must match this spec.

**Build status (2026-12-12, Haiku helper, 4.1.0, not pushed):** built as `CODE.md` 9bm. Checks: `npm run check` clean; `npm test` 889 pass, 1 fail (the watch roll, see below), 13 skipped (slow); `style_check.py` 23 of 23; `run_checks.py --since origin/main` see DEVLOG.

**Watch roll (fixed 2026-12-12, `CODE.md` 9bm.G item 1):** plain FNV-1a gave the Folder 30.4% of rounds under its 25% chance (±5 points allowed). A murmur3 finaliser is now applied after the FNV loop; `tests/ai/playstyles.test.ts` passes.

**Arena figures (`npx tsx testbed/ai_arena.ts --games 600 --players 5 --plays schemer,speedster,folder,tortoise --rotate`, 600 games, 1800 seat-rounds per style; 0 refused, 0 crashed, 600 of 600 finished):**

| Measure (per styled seat) | Schemer | Speedster | Folder | Tortoise |
|---|---|---|---|---|
| Average place (1 = first out; lower is better) | 2.797 | 3.058 | 3.010 | 3.091 |
| High leads, early / mid / late (target from the table above) | 26.0 / 11.3 / 11.1 (34 / 15 / 14) | 20.9 / 11.8 / 8.4 (31 / 15 / 10) | 19.9 / 13.0 / 11.0 (25 / 19 / 9) | 16.7 / 10.6 / 9.6 (16 / 14 / 10) |
| High leads overall (no single recorded target; the phase targets above) | 21.2% | 17.4% | 17.4% | 14.6% |
| Low leads (6 or lower; target 43 / 52 / 57 / 62) | 52.6% | 56.2% | 56.5% | 59.2% |
| Slap with my highest card (recorded: Schemer 74%, Tortoise 98%) | 79.6% | 88.2% | 88.0% | 97.8% |
| Over the top when someone after is known void (recorded: Speedster 23%, Folder never) | 3.4% | 9.7% | 1.7% | 2.4% |
| Leads into a known missing suit (recorded: Tortoise 23%) | 21.5% | 26.2% | 26.2% | 29.5% |
| Median hand size when a joker is played | 6 | 7 | 7 | 7 |
| Asks per round | 0.127 | 0.077 | 0.083 | 0.082 |
| Forfeits per round | 0.102 | 0.146 | 0.198 | 0.162 |

Re-tune (`CODE.md` 9bm.E.4): the Schemer's low-lead rate was 9.6 points over its target (52.6% against 43%), so `STYLE_HABIT` was set to 0.6 and the 600 games run again. The second run gave Schemer low 51.5%, high overall 21.5%, average place 2.884 (other styles similar; see DEVLOG). It did not bring the Schemer into line, so the shipped value stays at the plan's 0.35. Opus to decide.

**Skill order (not a gate):** wanted Schemer best, then Speedster, Folder and Tortoise last. Measured average places: Schemer best (2.797); Speedster, Folder and Tortoise are within 0.1 of each other (3.010 to 3.091), so the order of the last three is not clear.

Target notes: the slap, over-the-top and void rates in the table are the recorded rates from above. The style's own parameters are the extra chance on top of Like people (`playstyles.ts`), so the arena rates are not the same numbers.

---

## Open questions (summary)

Answer these in any order. Each one unblocks part of the build.

- **Online play defaults (section 12d, asked 2026-11-13):** answered 2026-11-13: keep Nearby, room list, 4-digit passcode, Cloudflare. Slice O2 can start.
- **Everyone at the table before a game starts (section 12e, asked 2026-11-13):** decided 2026-11-13 (arrival at the table; no start while someone is missing; "Waiting for" in the lobby and after Start; quick rules unchanged). Built and pushed as 2.19.0 with Option A (`CODE.md` 9s).
- **Lobby scroll and cards seen before play (section 12f, asked 2026-11-13):** decided: host can't skip a slow player; no quick-rules line. Decided: the results screen's Next round waits for everyone to be ready (Multiplayer and against the computer). Plan in `CODE.md` 9t (version 2.20). Nothing built.

- **Hidden swap in the Ultimate Round (section 12ab):** answered 2026-11-25 11:13: off, like Deal again.


- **Android app on Google Play (section 12q, future, 2026-11-14):** not urgent; decide when the game is finished: Capacitor or Trusted Web Activity, store name, tip button or nothing, iPhone later.

(2026-11-07 20:38: the multiplayer questions were answered; see section 12 and Decided.)


### 12an. 4.2.0: computers, recording, colours and sounds (user 2026-12-12; build guide `CODE.md` 9bp; BUILT 4.2.0; tested by the user and merged to main 2026-12-12)
- **Recording is on by default.** A phone records unless someone switches it off.
- **One chip per computer:** Random style, The Schemer, The Speedster, The Wildcard or Hard (Classic Hard). New computers start on Random style. Computers can be mixed in one game.
- **Every shown style plays on the Hard brain with its recorded habits** (user 2026-12-12).
- **Hidden for now, kept in the code:** Easy, Normal, Like people, the Tortoise (not enough data) and the Settings › Computer players row. No way to turn them on in the game.
- **The 11 Dec game is blended into the styles** (weighted by rounds); Opus shows the numbers first.
- **Fixes:** Stats sheet tabs colours (Modern pub clash, all themes checked); the hum before card play, deal and trick sounds (the recorded files have a low swell before the hit); the shuffle is one riffle so it matches the sound.
- **4.2.1 (2026-12-12):** the steady 240 Hz hum recorded under the card play, deal, trick-done and pick-up sounds is filtered out (`CODE.md` 9bq). Tested by the user ("Yep it works").
- **Slap card, strategy idea from the user (2026-12-12, not planned):** with no cards of the led suit and A and Q of spades (plus low spades), the user slaps with the Q (keeping the A) when the order of play shows the next lead will most likely be low again, so the A is safe; if the player before had played higher, they would slap with the A. Computers cannot reason like this yet (it needs a guess at what the player before will lead next). Fix for silly slaps (APPROVED by the user 2026-12-12 and BUILT by Haiku as 4.2.0, `CODE.md` 9bp.N): every Hard computer, Classic Hard included, slaps only with a card that does not have two higher cards of its suit in hand; measured 1 to 2 in about 600 slaps broke this before (Opus 2026-12-12).

### 12ao. The slap trap, smarter jokers, and a new style: The Crafty One (BUILT 4.5.0; tested by the user and pushed to main 2026-12-13 ("It's fine push it"); PLAN, user 2026-12-13; build guide `CODE.md` 9bt; target **4.5.0**; APPROVED by the user 2026-12-13 ("start coding it"))
- **User (2026-12-13, 12 Dec games on 4.4.0):** "They kept playing a card and getting slapped for no reason. They sometimes played joker when they didn't need to. ... The slapping trap is the worst." Also: "when someone was missing a suit and they played all the suits they had and made it obvious which one they didn't, ai decided to play that ... that happens quite often."
- **Found (Opus, both 12 Dec games replayed with every hand, and the positions fed to the 4.4.0 AI code):**
  - **The trap:** the Schemer led the 5♥ eleven times in a row into the player sitting straight after it, who had shown no hearts. Each time it picked up 2 cards (its 5♥ came back) and that player threw a card away for free, and went out first that way. Every suit was known to be missing by someone, so the 12al guard switched itself off (it only steps in when a fully safe suit exists). Hard's look-ahead then chose the lead, because picking up 2 cards scores as cheap for 3 tricks and it never counts the slapper getting closer to going out. This is Hard's own choice (10 of 12 seeds without the style), not the play style.
  - Computers led straight into the **next player's** known missing suit 81 times in two games. Being slapped on your lead means leading again, so computers made 119 to 133 leads each against 43 to 93 for people, and every computer finished below every person (Schemer last 37% of rounds).
  - **Obvious missing suits:** 19 computer leads into a suit a player had declared missing and then shown the other three. The computers had worked it out every time (memory said "certainly missing"). In 17 every suit they held was a known slap (the trap above); in 2 they held a safe suit and led the obvious one anyway (the 12al rule still let a first lead or a style slip through).
  - **Jokers:** twice a computer answered a joker lead with its own joker; once a joker was used to follow a K♠ while holding the 3♠ and 7♠; the Schemer used 9 jokers in one game (its "jokers early" habit), the user used 1.
  - **A low card when nothing was at risk:** in the last two, after a joker lead, the Wildcard played the 2♦ and kept the 10♦. Nothing could slap that card and it led next either way, so it should have got rid of the 10♦. Cause: the card after a joker lead goes through the normal lead rule, which prefers a low card.
- **The rules (Normal and Hard, every style; Easy unchanged):**
  1. **No lead into a known missing suit while holding a suit nobody still in is known to be missing.** No exceptions: no first "attack" lead, no style slip. (Replaces 12al's "a first attack lead or a style's one-off mistake can still happen".) The existing last-two exception stays: the other player has one card left.
  2. **When every suit held is a known slap (more than two players still in):** lead the suit where a player between you and the missing player is most likely to hold a higher card, with your lowest card of it, so they have to go over and take the slap. A suit whose missing player sits straight after you is the last choice. A lead that already got you slapped this round comes after one that didn't, when they are about equal.
  3. **Nothing at risk, same result either way:** after a joker lead, when you are the only one left to play in that trick (the last two), play your highest card. Following suit as the last to play, when every card you hold of the suit is above the top card (you take the trick anyway), play your highest of the suit.
  4. **Jokers:**
     - Answer a joker lead with a joker only when every suit you hold looks likely to be slapped (user: "sometimes that can help if you might get slapped because of rubbish cards"). Otherwise play a card.
     - Never use a joker to follow when you hold a card of the led suit under the top card: play your highest card under the top instead.
     - The Schemer's "jokers early" chance goes to 0 (Opus's recommendation; the user used 1 joker in 19 rounds on 12 Dec).
- **Not changed (user 2026-12-13):** going over the top when a later player is known to be missing the suit stays a judgement ("taking the slap might be better, but it's obviously down to chance").
- **Noted, not planned:** when last to play and able to stay under, computers go over the top and take the lead 30% of the time (people 9%). Left as a judgement for now.

**New play style: The Crafty One (user 2026-12-13: "Someone completely new. Call them the crafty one").** Copied from the new player in the 12 Dec games (seat P4 in both; 31 rounds), the same way as the other styles (12ak):
- **Slowest at the table:** thinks about 5.2 s before leading, 2.0 s to follow, 2.6 s to slap.
- **Best results:** average place 2.55 (best at the 23:14 table with 2.37), last 16%.
- **Leads low** (62% of leads are 6 or lower); high leads early (21%), hardly ever later (8% mid, 0% late).
- **Slaps with their highest card** (87%), getting rid of big cards.
- **Barely uses jokers** (3 in 31 rounds), rarely asks for cards (with 7 or 8 cards), rarely forfeits (2).
- **Likes Deal again:** called it 6 times in 31 rounds and voted yes 70% (the computer only votes yes on the worst 25% of hands, like the other styles since 4.2.0).
- Shown as a fourth style chip: Random style → The Schemer → The Speedster → The Wildcard → The Crafty One → Hard. Random style can pick it.

### Decided (for reference)
- 2026-11-18 (13:18), removing a player: all seven points in section 12y.6 decided (hints, round loser, felt cards, already out, dealer/chooser, mid-deal, game result).
- 2026-11-13: missing suits are secret: no one is told which suit a player is missing until they find out during play (a slap). The leader pop-up shows who leads and "Missing a suit", not the suit (section 5).
- 2026-11-12, single player (section 12c): Mixed levels plus All Easy / Normal / Hard; fixed random names from many cultures, editable; computer reactions on by default; separate vs-computer stats; computer players with people on one phone and in network games are in the plan; single player is built before network slice 4; version numbers: any new number per pushed change, just say it.
- 2026-11-12, network slice 3: votes in network games show live (each ballot on every phone as it's cast); take-cards requests in network games show who asked whom on every phone (answers too), never which cards.
- 2026-11-08 (09:27), look: all 25 less-text changes approved (section 12a): line icons, no emoji, explanations in ? rules, self-closing pop-ups, target score row on the before-the-round and results screens, podium results.
- 2026-11-08 (07:29), sound: Huge SLAP!; fireplace crackle kept; every other effect as on the sample page (Resumed = click up); sound on by default with music and effects both quieter; music and effects on/off and volume can be changed during a game from the sound button (section 12b).
- 2026-11-07 (20:36), multiplayer: every player uses their own phone (no shared seats); a dropped phone pauses the game for everyone and can rejoin its seat; the host can remove a player who doesn't come back, and their cards leave play (not into the waste pile); no new players once the game has started, only rejoining; votes are open (everyone sees who voted what).
- 2026-11-07 (20:38), multiplayer: a removed player gets last place in that round (only if they don't rejoin); later rounds carry on with fewer players, using the scoring table for the new number of players, and the game ends if only one player is left; no host transfer: if the host's phone drops, the game is saved on it, the host opens Pubby and taps "Carry on", and everyone rejoins with the two scans.
- 2026-11-07 (late afternoon): take-cards help goes to the asked player (intended); jokers can be in the hidden decks (note on screen and in the quick rules); 2-player games ask instead of voting (both must agree); target can't be lower than the highest score; a drawn top score at the end gets an Ultimate Round vote, then "Coward!" and a second chance, then shared scores; joker lead is the same trick in every game size; warning before a joker that hands the other player the win in the final two.
- Take-cards request (section 4.2): take all of another player's cards, unseen; only before a trick starts and decided before it starts (not shown during a trick); one request at a time per player; the asked player agrees or refuses (no host approval for now); if several ask the same player, that player chooses who gets them; no cost; the giver goes out with the next place; not with only two players left. (Changed 2026-11-07: was "any time, unlimited, moves between tricks".)
- If nobody calls a reshuffle vote, the host taps "Start the round". After a reshuffle vote, the round carries on by itself.
- A vote is decided as soon as more than half agree. The host can close a vote early; with no majority, the host decides.
- Any player can propose a target score. It can be voted on before round 1 starts or on any results screen. Once agreed it is fixed, and no more target votes appear (also none once the Ultimate Round is agreed).
- The Ultimate Round is not counted in round wins, round losses, or bottom-two stats.
- Final two (all game sizes): the pick-up-or-forfeit choice only applies to a player whose last card is higher than the other player's. A lower last card or a slap wins. After picking up, the forfeit option stays. Since 2026-11-15 (12s): either of the last two players can forfeit at any time; computer players don't use this.
- Jokers are played on your own turn, even if you could follow suit.
- If nobody who played the led suit still holds cards, the next player clockwise still holding cards leads.
- Going out is checked at the end of the trick: a player who played their last card and is then slapped picks up and stays in.
- Both final players go out in the same trick: lower card or slapper wins.
- Nobody can hold only jokers: playing your last normal card throws away any jokers left, and that card is your last card (also when picking up the waste pile afterwards). A joker is never a last card. (2026-11-07: replaces "a joker as your last card takes you out" and the shared second-last place on jokers.)
- Final two: jokers are always allowed; a joker led is still the same trick; both jokers is a missed round and the first player leads again; a last card that meets only a joker wins. (2026-11-07, afternoon: replaces "no jokers while the other player is on their last normal card".)
- Dealing starts in manual mode. Manual deal is even: a player who has had a card is greyed out until everyone has one, then all open up (never two in a row). (2026-11-07)
- The hidden swap is offered every round in 2 and 3 player games.
- Every round starts with the full deck. Hidden decks (2 and 3 players) are set aside every round, and the swap is offered every round.
- If the highest card's player is out, the next highest card of the led suit leads.
- A joker led as the first card of a trick: the next player clockwise starts the trick with any card.
- A majority of no votes fails the vote; the host only decides on a tie or too few votes. Every vote result shows a "Majority says… / Host says…" pop-up.
- Hidden decks are never shown on any screen. Only the swap option appears.
- Any player can open the quick rules at any time, on their own phone only (section 13).
- One standard 52-card deck for every player count. Ace is high.
- Hidden decks are dealt first, automatically and face down, one player's share each. The dealer deals only to players.
- The old "peek and take-cards" wording was confusing and was removed. The real idea is the take-cards request (section 4.2).
- Votes happen only before a round (reshuffle) or on the results screen (target score, Ultimate Round). No votes during a round or a pause.
- The results screen has no timer. The host moves on. Players can ready up.
- The target score is a points goal agreed by vote. Reaching it starts an Ultimate Round vote.
- If the target is reached and the Ultimate vote fails, the session ends and the highest score wins.
- With no target and no Ultimate Round, the host ends the session from the results screen. Scores are recorded from that point.
- The Ultimate Round is one final round, outside the score. It ends the session.
- Ultimate Loser ranks below all scores. Ultimate Winner outranks the highest score.
- Auto deal runs clockwise. The dealer can switch to manual during the animation.
- Any player can call a reshuffle vote. Only one reshuffle vote per round.
- A false start in Reaction Tap counts as the slowest time.
- Jokers are dealt from the player deck. The total is shown at game start. The host can turn the joker rule off at setup.
- The order of the reshuffle vote and the hidden swap does not matter.
- Pending pause requests are cleared while paused.
- No host export. Each phone keeps its own game record.
- Profile history confirmed: per-phone, including overall slapped-by-most and slapped-most stats.
- Per-session stats for every player: slapped by most, slapped most.
- Local profiles for v1. Accounts deferred to a later phase.
- Stats export is CSV only, via the phone's share sheet.
- The host's phone holds all hands in memory. Accepted for v1.
- Slap emoji: 😂 only. Catch-phrases are random.
- Trivia: most slapped, most slapper, rivals (all tied pairs shown), always fighting for survival, biggest pick-up, most forfeits, most reshuffle votes, slowest reaction.

---

### 12ap. Play styles re-tuned from every recording; computers give up a hopeless last two sooner (PLAN, user 2026-12-14; build guide `CODE.md` 9bu; target **4.6.0**; ON HOLD, user 2026-12-14: no coding until more rounds are recorded)
- **User (2026-12-14):** re-tune the styles from all the recordings "only if it doesn't make them worse". Also: "there's times when they're bottom two and just keep getting slapped and have 0 way of winning but wait until the last card or so to forfeit."
- **Who's who (user 2026-12-14):** six people so far: the Schemer (the user), the Speedster, the Wildcard, the Tortoise, the Crafty One and the Chosen One (one game, 29 Nov; too few rounds for a style). Tags matched to people stay in the claude.ai Project, not the repo.
- **Found (Opus):**
  - Most style numbers still fit. The gaps: the three regulars refuse watch requests much more often than their styles do; real players vote yes to Deal again 40 to 70% of the time (the styles use the worst quarter of hands, 25%); the Wildcard almost never calls Deal again (1 call in 143 rounds); several lead and slap rates moved with more data.
  - **Speed:** the user always picks Fast. Fast halves every think time and follows have a 0.9 s minimum, so on Fast the styles look alike. Not a bug.
  - **Hopeless last two:** a computer only forfeits once it can prove the round lost, and that needs the other player's exact hand, which it rarely knows until a few cards are left. A forfeit is last place like a loss, so giving up sooner never costs places; it stops the dragging.
- **Plan:**
  1. Style numbers re-tuned from all the data (Schemer, Speedster, Wildcard, Tortoise; the Crafty One unchanged). Kept only if the arena shows no style getting worse. First arena run (600 games): Speedster, Wildcard and Tortoise better; the Schemer's riskier "go over the top" change made it slightly worse, so it is left out. Head to head (old and new version of each style at the same table, 600 games each): every new version finished ahead of or level with its old one (Schemer and Wildcard clearly, Speedster probably, Tortoise level).
  2. Computers (Normal and Hard, every type) give up a last two when it is lost in every one of 24 imagined hands of the other player, not only when proven with the exact hand. They still play on whenever any imagined hand has a winning line. Checked in the arena against the real hands: at most 2% of give-ups may be rounds that could still have been won.
- **Answered (user 2026-12-14):** 1. Deal again stays as it is (computers vote yes only on the worst quarter of hands). 2. New shown lines OK: Schemer "Saves high cards for late, slaps from short suits, guards its hand." Wildcard "Big leads early, then plays it safe. Never calls Deal again."
- **Status:** plan written 2026-12-14; **on hold** (user: "Keep it in the plan for now, no coding. I want to get more rounds in before I change anything"). 2026-12-14: one more game recorded (`testbed/recordings/2026-12-14.json`, 11 rounds). Checked against the 4.5.0 numbers in `playstyles.ts`: the Tortoise and the Speedster AI are close on timing and on the share of low leads (the AI's low-lead share 58% against 52%); no change is indicated by this game alone. When more recordings come in, Opus re-runs the per-person numbers and the head-to-head arena, updates 9bu, and asks again before any build.

### 12aq. Splash screen, raised logos and game animations (PLAN, user 2026-12-15; build guide `CODE.md` 9bw; targets **5.0.0**, **5.1.0**, **5.2.0**; APPROVED by the user 2026-12-15 12:59)
- **Main menu (user 2026-12-15, 5.0.1):** the whole menu fits on one phone screen with no scrolling. Buttons: Single player (was "Play against the computer", user 15:15), Multiplayer, Profiles and Past games, each with an icon and (for the last two) a count; then one row of Settings, Rules and Exit, in the same style. On every other screen Settings and Help stay in the top corner. The old "Test build" line is gone.
- **Status (2026-12-15, Haiku):** build 1 (5.0.0, 9bw.A to C and K to O) built, phone-tested and pushed 2026-12-15; multiplayer not yet tested on phones. Build 2 (9bw.D to G, with fixes 9bw.P to R) phone-tested and pushed 2026-12-15 as 5.1.3. Open: Bangers licence file, Carry on shuffle, scene buttons (build later).
- **Concepts (playable):** opening https://claude.ai/artifact/WMi1DXYEQtxaZcNH6pMRur, game moments https://claude.ai/artifact/17yArHmxcVCAyzAkHibntC. Source in `design/animations/`.
- **Splash (replaces the 2026-12-12 idea in 12b):** fades in, cards fan out, a slap scatters the deck, the logo lands with the A♠, K♥ and joker above it, then slides to the top as the menu buttons rise. 3.8 s, silent, every start, in the style saved on the phone (Classic for a new visitor). A tap skips to the menu. Joining by link or QR code: the logo only.
- **Tap to start (9bx, 5.3.0; 9bx.G, 5.3.1):** every opening that plays in full (not a join link, not reduced motion) stops after the logo rises a little and "Tap to start" comes in under it, whether the music is on or off. A tap slides the logo to the top and the menu comes in; the menu's music starts with the slide (nothing plays before the tap). A tap before the slide skips the wait, as before. A join link keeps its short opening with no wait.
- **Logos:** one raised logo per table style; all read "Pubby". No tagline.
- **Normal card:** travels from the player's hand or seat to the trick (0.3 s); other players' cards turn over on the way.
- **Slap and joker:** full for the first of each round, short after that. A slap that ends the round is always full. Fast forward and Skip: always short.
- **Short slap:** no tap, the game carries on by itself. The full slap waits as it does now.
- **The slapping card stays large and readable during the slap** (user: "no one can really see what card is the player slapping with").
- **Ultimate Round intro, winner, last place:** always full; a tap skips them.
- **Menus and the deal (concept approved by the user 2026-12-15 13:26, https://claude.ai/artifact/U2EKkYFoE5pQsvXJkaveJb; `CODE.md` 9bw.K to O, in build 1):** pages deal in and out; sheets rise and drop; tab highlights slide; a strip of cards wipes in a new table style and goes fully off the screen; rows of cards cover the screen into and out of a game, and the shuffle starts only once they are gone; a fuller shuffle (1.25 s); solid cards dealt into each fan; your cards build up face down, then turn over; seats don't flicker. The gap above the Settings header is a bug and gets fixed.
- **Opus's picks, confirmed by the user 2026-12-15 ("Yes they're fine now"):**
  1. Computer speed Fast does **not** force the short versions. The user always plays on Fast, so otherwise they would never see the full ones.
  2. PATHETIC!!! now shows for everyone who comes last, not only after a forfeit. A round that ends on a slap shows SLAP!, and one that ends on a lower last card shows HAHAHA!, as now.

*Build 3 status (Haiku, 2026-12-15): built as 5.2.0, pushed to main in 5.2.3, 2026-12-16. Ultimate Round intro, winner and last place are built to this section; the Stats sheet keeps its place on a redraw (CODE.md 9bw.S item 11). Phone checklist not done yet. See DEVLOG.*

*Fixes (Haiku, 2026-12-16, still 5.2.0, pushed to main in 5.2.3, 2026-12-16; CODE.md 9bw.T and 9bw.U): the words on last place are dark on cream pills in every style; the words come in after the stamp; the menu music starts when the opening ends (with no tap where the browser allows it); a style change keeps the Settings switches and bars; the menu logo comes back after the browser drops its canvases. Phone checklist still to do. See DEVLOG.*


## Recording games for AI tuning (user 2026-11-22 09:27; build `CODE.md` 9au, 3.2.3)

- An off-by-default switch in Settings, "Record games for AI tuning".
- Records any game with at least two people (computer players may be at the table too): Online, Nearby and pass-and-play. Not single player.
- The phone that runs the game (host, or the pass-and-play phone) records every hand and every move; a phone that joined records only what it saw.
- Names are replaced by P1, P2 …; typed messages are dropped; no voice.
- Written to the phone only when the game ends or is left, so nobody can look at other hands mid-game. Computer players never use recordings during play.
- The lobby shows "Recorded (anonymous)" to everyone when the host records, and on the host's own lobby and the pass-and-play setup screen too (3.2.4).
- Past games → AI recordings (3.3.1, `CODE.md` 9ax): **Share recordings** (two taps) hands one plain `.txt` file to the share menu (the content is the same JSON, to give to Opus for tuning). "Shared" is only shown when the share menu really opened and an app was picked; if the phone won't open the menu, the note says to use **Save to phone** instead. Nothing is deleted by sharing.
- **Save to phone** downloads the same `.txt` file(s) into Downloads (split into parts when large). In a Claude chat, tap + then Files to attach it.
- **Delete recordings** (two taps) moves the games to a bin for 14 days, with a date shown and a **Restore** button. After 14 days in the bin they are removed for real. Keeps the newest 200 games.
- Kept across app updates and across days (user 2026-11-22 09:29); the app asks the browser to protect its storage. Clearing the site data or uninstalling the app deletes them, so share every 10 games or so as a backup.

- **Round end and slaps (user 2026-12-16 14:31; built as 5.2.1, CODE.md 9bw.V and 9bw.W; replaces the 2026-12-15 slap and round-end lines above):** every slap is short, the first of a round too: the burst alone, no pop-up, no words to tap away, no "Tap anywhere". The first joker of a round stays full. A slap on one phone with reduced motion keeps the boxed SLAP! pop-up for 2.5 s, and it is not shown over an open sheet.
- **Last place's words (user 2026-12-16, 5.2.2):** the loser's name is the big word, in the style's logo font and the red stamp, with "IS PATHETIC!!!" in the slap font under it ("Ken is pathetic"). The name is cut after 14 letters, as the winner's is. The same for every ending that has the scene (forfeit, round-ending slap, HAHAHA!, plain end); the player's own phone shows the name too, not "You". The lines under the words (who did it, and the box with "Round over" or "Game over") come in at 1.25 s, below the words.
- **The order at the end of every round (the Ultimate Round too):** the last trick stays on the felt → (a slap: its short scene) → last place over the table (PATHETIC!!!, or HAHAHA!, or for a slap the words "X slapped Y" with the box "Round over · Y came last") → (game over: the winner over the table) → "Tap to see the results" → the results or game-over screen, with no round-end pop-up on it. Last place closes by itself after 3.5 s (1.75 s in Fast forward), and a tap closes it sooner. Fast forward and Skip have no tap: the results follow by themselves. A forfeit with no cards on the felt has the same order.
- **Skip to end of round** shows the new last place and the winner too; a Stats, Watch or other sheet open at the round's end closes so last place is seen.
- **The Ultimate Round intro** plays before "New seats" and before the winner picks who deals, then the shuffle and deal. A tap ends it on that phone. It does not play on a reload.
- *Status (Haiku, 2026-12-16, 5.2.1, pushed to main in 5.2.3, 2026-12-16): the rules above are built (9bw.V items 1 to 9, 9bw.W items 1 to 4). Phone test not done.*

*HAHAHA! and the pick-up panel (Haiku, 2026-12-16, 5.2.3, pushed to main in 5.2.3, 2026-12-16; CODE.md 9bw.Y): HAHAHA! is now a scene over the table, not the boxed pop-up: three HA! words stamp in, two jokers rise from the bottom corners, and only its line sits on the cream pill, with the timer. It plays over an open sheet too (the sheet stays open under it). The loser's pick-up panel shows after it closes. The pick-up panel is solid in every style.*
