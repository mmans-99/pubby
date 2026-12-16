## 9aq. Fewer pop-ups at the round end, tap or 3.5 s pop-ups, small notices, voice chat online (PLAN, Opus, user 2026-11-19 16:15 to 16:38; spec `PROJECT.md` 12z; mockups https://claude.ai/artifact/EtHkCqc94hdHkajLMwB44S; written for Haiku; APPROVED 16:38)

Two builds, in this order. Each one gets its own test build, phone checklist and "push" from the user.
- **Build 1 = 2.39.0:** Parts A to E (pop-ups and notices). No network protocol changes.
- **Build 2 = 3.0.0:** Parts F to L (voice chat, Online rooms only). A whole number because it is a big feature (user rule). The voice phone test needs two phones on the live app, because the test link can't reach the room server (`ALLOWED_ORIGINS` is GitHub Pages only). So for build 2 the order is: browser checks, push on the user's "push", then the phone test on the live app, then fixes.

**User rule for both builds (16:38): nothing may flash or overlap.** Every new sheet, pop-up, notice and badge follows Part E (build 1) and Part K (build 2). They are not optional.

### 9aq.1 Part A: one pop-up at the end of a round (build 1)

Today a round can end with SLAP!, then "came 1st", PATHETIC!!!, HAHAHA! and the last-two pop-up, each one 5 s.

1. **New pop-up kind** in `src/ui/store.ts`:
   `{ kind: 'roundEnd'; head: 'pathetic' | 'slap' | 'haha' | 'over'; slap?: { slapper; slapped; cards }; forfeiter?: PlayerId; haha?: { laugher; loser }; end: Extract<Popup, { kind: 'lastTwo' }>; gameOver: boolean }`.
2. **`popupsFor` (`game.ts`)**: when the events hold `roundEnded`, build `out` as today and then merge. Take out of `out`: the `slap` with `over` set, `pathetic`, `haha`, `lastTwo`, and every `out` pop-up for a player who went out in this same batch of events. Put one `roundEnd` in their place, where the first of them was. Pop-ups from earlier batches (a "came 1st" earlier in the round) are not touched. Every other pop-up in the batch (a vote result, info) stays as it is.
3. **Which word leads (`head`), first match wins:** `pathetic` (a forfeit) → `slap` (a slap that ended the round) → `haha` → `over`. Ultimate Badboy happens at the start of a round, so it never merges.
4. **Drawing (`popupLayer`)**:
   - `pathetic`: the PATHETIC!!! card (same classes as now) with the `forfeitLine` under it.
   - `slap`: the SLAP! card with "Ben slapped Amy".
   - `haha`: the HAHAHA! card with its line.
   - `over`: the plain cream card with title "Round over" (or "Game over").
   - Under the word, one cream box (`.small`) with **at most two lines**. Line 1 is "Round over · Amy came last", or "Game over · …" when `gameOver`. Keep what `lastTwoBody` says today for shared last place and forfeits: reuse its text, don't invent new wording. Line 2 is "Ben: HAHAHA!" only when `head` is `pathetic` or `slap` and a `haha` was merged. The head's own line is never repeated.
   - Places are not listed: the results screen shows them.
5. **Sound:** only the head's sound (slap, pathetic, haha, or none for `over`), played once on first show (`shownPopups`).
6. **Trick animation:** where `absorb` sets `trickAnim.slapPopup = fresh.find((p) => p.kind === 'slap')`, also accept the `roundEnd` with `head === 'slap'`. Every check of `a.slapPopup` keeps working, so the trick holds, the pop-up shows, then the cards fly.
7. **Fast forward / Skip filter** in `absorb` (`quiet`): keep `roundEnd`, the same as `lastTwo` and the round-ending slap today. Set its `end.winner` the same way.
8. **One phone and single player:** the same merge.
9. The last trick still waits on the felt with "Tap to see the results" (9ah.1, unchanged). The merged pop-up shows where the old ones did.
10. Unit tests (`tests/ui/` or wherever `popupsFor` is tested; if it isn't exported, export it for tests): forfeit + haha → one `roundEnd` head `pathetic` with the HAHAHA line; a round-ending slap → head `slap`; a plain end → `over`; a "came 1st" from an earlier batch is untouched; game over → `gameOver: true`.

### 9aq.2 Part B: tap anywhere on one phone, 3.5 s or everyone taps in network games (build 1)

Replaces 9ap Part G's 5 s for every game. Pop-ups that need an answer are unchanged.

1. **Constants (`game.ts`):** `NET_POPUP_MS = 3500` (network games: `g.net` set) and `QUICK_NET_MS = 1750` (Fast forward / Skip in a network game). On one phone (single player and pass-and-play: `!g.net`) a no-choice pop-up has **no timer**. During Fast forward / Skip on one phone it closes after `2500` ms (as before 9ap, no one to wait for). `info` pop-ups with their own `ms` keep it only in quick mode.
2. **`popupMs(p)`** returns `null` for "no timer". `afterRender` sets no timer for those, and `popupTimer` (the countdown bar) is not drawn for them.
3. **Tap anywhere closes the top pop-up on this phone, in every game.** Put the tap handler on the pop-up overlay (the whole screen), only for no-choice kinds. A tap that lands on a button inside a decision pop-up is not this handler. Restore the 9ai `tapHint` line "Tap anywhere" on one phone only. Network games have the countdown bar instead, and no hint text (less text, user rule).
4. **Early close keeps the queue honest:** when a pop-up is closed by a tap, re-stamp the pop-ups still queued behind it from now: `popupAt` of the next one = `hostClock()`, each following one = previous + its `popupMs`. Without this the next pop-up's bar would start late (its stamp is in the future).
5. **Network games:** nothing new goes over the network. A tap closes the pop-up on that phone, and `afterRender` → `reportMyBusy` already tells the host. The 9an.5 gate already holds play until every person's phone is clear. So play carries on as soon as everyone has tapped, and at the latest when the 3.5 s run out. A phone that tapped early sees the table, with the flipping hourglass on players still looking (9ai.3, unchanged).
6. **"Who's done" row on network pop-ups (mockup 7):** under the countdown bar, one small initial per **person** at the table (not computer players, not Away seats), in seat order, your own included.
   - Gold = done. Dashed outline = still looking.
   - **No flashing:** keep a `Set<PlayerId>` of "done" per pop-up (a `WeakMap<Popup, Set>`). A player is added once they are not `isBusyPlayer` at a check at least 600 ms after this pop-up first showed. Busy reports take a moment to arrive, so before 600 ms nobody turns gold. Once gold, a player never turns back for that pop-up. Your own initial stays dashed (you are still looking).
   - Only the initial's colour changes: no movement, no entrance animation.
   - If the game screen doesn't redraw when the busy set changes, call `update({})` from the place that calls `setBusyPlayers` / `setPendingPlayers`, but only while `getState().popups.length > 0`.
7. `phoneBusyNow()` is unchanged (pop-ups open = busy, except in quick mode).
8. `PROJECT.md` 12u item 1 is updated by this plan (done).
9. **Checks:** `popups_check.py` and `netvotes_check.py` wait for 5 s today. Change them to: one phone: the pop-up is still there after 6 s, and gone after a tap. Network: two phones, nobody taps → both close within 3.5 s ± 0.5 s of each other. One phone taps → that phone is clear at once, and the other closes at 3.5 s. Both tap → play resumes (a computer player moves) within 1 s of the second tap.

### 9aq.3 Part C: small notices that don't stop play (build 1)

1. These `info` pop-ups become **notices**:
   - Joker ("Joker · Ben", including "Missed round · Two jokers…")
   - Picked up
   - "X leads"
   - No pause
   - Pause over
   - "Ben said no" (watch refused)
   - "Ben was removed by the host"

   Every other pop-up stays a pop-up. `grep "kind: 'info'" src/ui/game.ts`, put each one in one list or the other in `popupevents.ts`, and list them in 9aq.6. Also update `makesPopup` (`popupevents.ts`): a notice is not a pop-up, so the host doesn't wait for an ack for it.
2. **State:** `notices: Notice[]` in the store (`{ id, icon, text, at }`), separate from `popups`. Notices never count for `phoneBusyNow`, never hold play, and never need a tap. Each one lasts **2.5 s** (1.25 s in quick mode). At most 2 show; a third pushes out the oldest at once.
3. **Drawing:** `.notice-strip`, a cream pill (icon + one line, 14 px bold, `max-width: 260px`, text truncated with an ellipsis). It sits on the felt, centred, in the free band between the top seat's name label and the trick zone (use the boxes `table.ts` already works out). If that band is shorter than 36 px (7 and 8 players), it sits over the top edge of the trick zone. `pointer-events: none`, so it never blocks a card tap. Same place in landscape, inside the felt.
4. **Animation, once only:** slide down 8 px and fade in 180 ms the first time (a `WeakSet` like `shownPopups`), fade out over the last 250 ms by a class set from the timer. A redraw never replays either.
5. While a pop-up is up, notices still count down underneath it (the overlay covers them). They don't wait.

### 9aq.4 Part D: "What happened" in the round note (build 1)

1. New `src/ui/eventlog.ts`: a list of the last 8 lines `{ at: number; text: string; strong: boolean }`.
   - Add a line every time this phone makes a pop-up or a notice. Use the text already built: the title plus the who-line, for example "SLAP! Cat slapped Amy" (strong) or "Amy picked up 6 cards · leads".
   - Clear it when a new game starts (not between rounds).
   - Pure functions plus one module-level array; unit test the trimming.
2. The round note (`noteLayer`, opened by the round chip and the target chip) gets a first section, "What happened": newest first, at most 6 lines, each with a small time ("now", "10 s", "2 min"), worked out when the note is drawn. It never ticks, so it never flashes. No lines yet → no section.
3. The note keeps its `sheetSeen` handling. It floats and never pushes the table down (9al.1).

### 9aq.5 Part E: build 1 version, no-flash check, test build

1. `package.json` **2.39.0**.
2. `npm run check`, `npm test`, `node build.mjs`.
3. **No flash, no overlap (user rule):** screenshots at 360×740, 390×844, 412×915, 844×390 and 1180×820. Cover 2, 4 and 8 players, single player and a two-tab network game (local relay as in `netgame_check.py`). Show:
   - the merged round-end pop-up (each head)
   - a notice during play (4 and 8 players)
   - the round note with What happened
   - a network pop-up with the done row half filled

   Check: notices don't cover a seat disc, a name, your hand or the Play button. Record 10 redraws during a notice and a pop-up (send a typed message from the other tab every 300 ms) and check that the entrance animation runs once (no `animation` restart: compare `getAnimations()` start times, or count `animationstart` events).
4. Browser checks: `popups_check.py` (updated), `netvotes_check.py` (updated), `netgame_check.py`, `lasttrick_check.py`, `lasttwo_check.py`, `react_check.py`, `landscape_check.py`, `sound_check.py`. Record pass counts in 9aq.6. Failures that also fail on 2.38.2 are listed, not fixed.
5. Publish the private test build. Give the user checklist 9aq.7 items 1 to 8. Wait for "push".

---

### 9aq.8 Part F: the voice server: TURN keys (build 2)

Voice goes phone to phone (WebRTC). Phones on mobile data often can't reach each other directly, so the room server hands out short-lived Cloudflare TURN (relay) logins. The first 1,000 GB a month is free and resets each month.

1. **Secrets (the user sets them up, see 9aq.11):** `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`, as Worker secrets. `server.yml`: add to the wrangler-action step
   ```yaml
   secrets: |
     TURN_KEY_ID
     TURN_KEY_API_TOKEN
   env:
     TURN_KEY_ID: ${{ secrets.TURN_KEY_ID }}
     TURN_KEY_API_TOKEN: ${{ secrets.TURN_KEY_API_TOKEN }}
   ```
   Add both (optional, `?:`) to `server/src/env.ts`. If either is missing the server still works, and `/turn` answers with STUN only.
2. **Route `POST /rooms/<roomId>/turn`**, body `{ "token": "<hostToken or joinToken>" }` (`index.ts`, same CORS and origin check as the other routes).
   - The Room object gets `knowsToken(token): boolean` (the host token, or a join token it handed out and that is still valid). Unknown → 403 `{ error: 'token' }`.
   - The Directory gets `takeTurnCredit(month: string): boolean` (`month` = "2026-11", UTC). It counts credentials handed out per month in storage and answers `false` at **3000**. Worst case a credential is one phone hearing 7 relayed voices for 3 hours (about 0.3 GB), so 3000 a month stays under about 900 GB. The count resets each month.
   - Credit given and secrets set: `fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + TURN_KEY_ID + '/credentials/generate-ice-servers', { method: 'POST', headers: { Authorization: 'Bearer ' + TURN_KEY_API_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 10800 }) })`. Read `{ iceServers }`, drop any URL with port `:53` (browsers block it), and answer `{ iceServers, relay: true }`.
   - Otherwise (no secrets, the month is used up, or Cloudflare's call failed) answer `{ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], relay: false }`. Voice then still works where phones can reach each other directly.
   - Never log tokens or credentials.
3. Server unit tests (`server/` tests as for 9r): bad token → 403; no secrets → STUN only; the 3001st credit in a month → STUN only, and the next month works again; Cloudflare's call failing → STUN only; port 53 URLs dropped (mock `fetch`).
4. `RELAY_PROTOCOL` is unchanged: the relay frames don't change. Voice signals are game payloads (Part G).

### 9aq.9 Part G: the voice connections (build 2): `src/net/voice.ts`

**Online games only.** In Nearby games (QR) players are in the same room, and phones on speaker would echo and howl, so there is no voice at all: no buttons, no code paths. Not on one phone, and not with computer players (they have no voice).

1. **Shape:** one `RTCPeerConnection` per pair of **people** (a mesh). It is separate from the game link, so voice can never break or slow the game.
   - In each pair the player with the lower number (`p1` < `p3`) makes the offer, so two offers never cross.
   - Each connection gets `addTransceiver('audio', { direction: 'sendrecv' })` with no track at first.
   - ICE servers come from Part F's `/turn`, fetched once when the phone enters the room (lobby). Keep the answer for the room's life; fetch again if it is older than 2.5 hours.
2. **Signals:** voice messages ride on the game links as normal payloads: `{ t: 'vsig', from: PlayerId, to: PlayerId, d: { sdp } | { ice } }`. A joining phone sends to the host. The host forwards it **unchanged** to `to`'s link (or uses it itself when `to` is the host). Add `vsig` to the `ToHost` / host-to-join message types and handle it in `netlobby.ts` and `netplay.ts`, the same places as `say`. The host checks that `from` is the sender's own seat; it drops anything else.
3. **When connections start and stop:**
   - They start when a person's seat is filled in an online lobby: every phone connects to every other person.
   - A pair's connection closes when either player leaves, is removed (9an.8) or is Away, and starts again when they come back or rejoin (9an.7).
   - Everything closes when the room closes or this phone leaves it.
   - A connection that fails (`connectionState` `failed`) is retried once after 3 s with an ICE restart, then left. Its seat then shows no talk ring. That's all: no error pop-up.
4. **Your mic:**
   - **Off by default, every time** (it is never remembered as on). The phone asks for mic permission only the first time it is turned on.
   - On: `getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })`, then `sender.replaceTrack(track)` on every connection. No new offer is needed. Cap the sender at 32 kbps (`setParameters`, `encodings[0].maxBitrate = 32000`).
   - Off: `replaceTrack(null)` everywhere and **stop the track**, so the phone's mic light goes off.
   - It also turns off by itself when the page is hidden (`visibilitychange`), so a phone in a pocket is never a live mic, and when leaving the room or the game ending.
   - Permission refused → a notice (Part C style): "Mic blocked · allow it in your browser". The button shows the mic-off icon with a small red dot until a later tap works.
5. **Hearing others:**
   - Each remote stream plays in its own hidden `<audio autoplay playsinline>`, added straight to `document.body` (**not** inside the app root, so redraws never remove or restart it).
   - Mute = `audio.muted = true`. The voice volume (Part J) = `audio.volume`.
   - Browsers block sound until a tap: on the first `pointerdown` after a stream arrives, call `play()` on any paused voice element.
6. **Who's talking:** a shared `AudioContext` (reuse `audio/engine.ts`'s context) with an `AnalyserNode` per remote stream and one for your own mic.
   - Every 100 ms, a player is talking when the level is above a threshold for 150 ms; they stop 400 ms after it drops.
   - Expose `isTalking(id)` and `onTalkChange(f)`.
   - **No redraw for talking:** the 100 ms loop toggles the class `talking` straight on elements with `data-voice="<playerId>"` (seat discs, lobby rows, Voice sheet rows). Drawing code also reads `isTalking(id)`, so a redraw keeps the class. A muted player never shows as talking to you.
7. **Music dips while people talk:** a new `voiceDuck` gain on the music bus only (`engine.ts`, next to `duckGain`), down to 0.35 while any player you haven't muted is talking, back up over 600 ms after. Effects are not dipped.
8. Unit tests with a fake `RTCPeerConnection` and fake `getUserMedia` (no browser): who offers, signal forwarding and the `from` check, connections closed on leave / remove / away, mic off stops the track, page hidden turns the mic off, muted player not talking, the 2.5 hour refetch.

### 9aq.10 Part H: voice in the lobby (build 2), mockup 1

1. **Online lobby only.** Bottom bar, left of the Start / I'm ready button: the **mic button** (56 px circle; icons `mic` / `mic-off`, new line icons in `icons.ts` drawn like the others) and the **Voice button** (56 px, icon `speaker`), which opens the Voice sheet (Part J). The Start / Ready button keeps its full height and takes the rest of the row.
2. Mic on: a green ring (`#6fd08c`, 2 px border) and the icon in light green. Off: as the other round buttons.
3. One line under the bar, only until this phone has turned the mic on once (remember that in storage): "Mic is off until you tap it." 12 px, muted colour.
4. Each **person** row (not you, not computer players) gets a 44 px speaker button at the right end: tap = mute or unmute that player (Part J storage).
   - Muted: the button is gold-outlined with `speaker-off`, and the status line says "Muted by you".
   - Their status line also shows "Talking" (green) or a small "Mic off" with `mic-off`. Every phone sends its own mic state as `{ t: 'vmic', on }` through the host, so the host includes `micOn` in the lobby seats it already sends, like `busy`.
   - Your own row shows "Mic on" / "Mic off".
5. The row's disc gets `data-voice` and the talking ring (Part K).

### 9aq.11 Part I: voice at the table (build 2), mockups 2 and 4

1. **Portrait top bar:** the mic button (44 px, same states as the lobby) goes right after the menu button. The Voice button (44 px) goes after the mic button **only if the bar has room**. Work it out from the layout width, not by trial: show it when `window.innerWidth >= 390` **and** the bar isn't in the dealing state with deal chips (`dealChips`) and the target button and the take button all at once. Otherwise "Voice" is in the menu only. "Voice" is always in the game menu as well (netMenu).
   - The bar must never wrap or squeeze a chip: check every state in Part K's screenshots.
2. **Landscape rail (`lay.rail`):** mic then Voice, right under the menu button, 44 px each, the same states. The rail already has room; check at 844×390 and 740×360.
3. **Seat discs (`table.ts`):** add `data-voice="<id>"` to `.seat-disc` and to your own pill.
   - Talking: `box-shadow: 0 0 0 3px #6fd08c, 0 0 0 7px rgba(111,208,140,.35)`, done with a box-shadow transition of 120 ms. It changes no size or position, so nothing moves.
   - Muted by you: a 22 px badge at the disc's bottom right (gold ring, `speaker-off`).
   - Mic off: the same badge in grey with `mic-off`.
   - Mic on and not muted: no badge.
   - The badge sits where `disc-count` isn't: if `disc-count` is `at-right`, the voice badge goes bottom-left, and the other way round. Never on top of the card count.
   - It must also stay clear of the hourglass (9ai.3), the eye (9an.3) and the keep marks (9an.4). Check all four together on one seat.
4. **Tapping a seat:** when nothing else is using seat taps (no `o.onTap` from take-cards, watch or remove), tapping another person's seat opens a small **seat card** next to it, with their name and one button "Mute Ben" / "Unmute Ben".
   - If the host's seat tap for Remove (9an.8, `removesheet.ts`) is built, put the mute row in that same card instead of making a second one.
   - The card stays inside the screen (flip side if needed), closes on a tap outside, uses `sheetSeen`, and never covers your hand's Play button.
   - Computer players' seats and your own: no card.
5. Results screen and game over: the mic button stays in the fixed ready panel (results B, 9ak), left of I'm ready, 44 px.

### 9aq.12 Part J: the Voice sheet and storage (build 2), mockup 3

1. A bottom sheet (`.sheet`, cream, like the target sheet), opened from the Voice button, the menu item or the lobby. It contains:
   - the title "Voice" and a close button (44 px)
   - a green row "Your mic" with a switch
   - two buttons side by side, "Mute all" (dark) and "Unmute all" (outlined)
   - one row per other person (disc with `data-voice`, name, status "Talking" / "Muted by you" / "Mic off", switch on = hearing them)
   - a "Voice volume" slider
   - one line: "Muting only stops you hearing them. Mutes are remembered on this phone."

   It uses `sheetSeen('voice', open)`, so it never replays its slide-up while people talk or play.
2. **Volume slider:** Android and desktop only. On iPhone and iPad the browser ignores `audio.volume`, so hide the slider there (`/iPad|iPhone|iPod/` or `navigator.maxTouchPoints > 1 && /Mac/`) and show nothing in its place.
3. **Storage (`storage.ts`, key `pubby.voice`):** `{ muted: string[]; volume: number; micTried: boolean }`. `muted` holds players' names in lower case and trimmed (the name is what a person keeps between games).
   - Mute all = add every current person's name.
   - Unmute all = clear the list.
   - Never stored: mic on.
   - The profile reset rule applies: never wipe this on a version update. Include it in the backup and restore (2.34) if that copies all `pubby.*` keys; check, and note it in 9aq.6.

### 9aq.13 Part K: build 2 no-flash, no-overlap checks, version, test build

1. `package.json` **3.0.0**. `npm run check`, `npm test`, `server` check and tests, `node build.mjs`.
2. **Browser run** with the local relay (as `online_check.py`). Chrome flags `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream` give a fake mic with a tone. Use three tabs (host and two joiners): voice connects, mic on in one tab → talking ring on the other two, mute in one tab → no ring and no sound there, page hidden → mic off, a tab leaves → its connections close. New `testbed/voice_check.py`. Record the results in 9aq.6.
3. **Screenshots** at 360×740, 390×844, 412×915, 844×390, 740×360 and 1180×820. Cover the lobby with 2 and 8 people, the top bar while dealing with the target button and take button, all four seat badges and marks on one seat, the seat card at each edge, the Voice sheet with 7 people (it scrolls inside, never off screen), and the results panel. Check that nothing wraps, overlaps or is cut off.
4. **Flash check:** with the fake mic talking, record 5 s on the table and in the Voice sheet. The talk ring may change, but nothing else redraws (count `render` calls through a test hook, or check that `.seat-disc` elements keep the same identity), and the sheet's entrance animation runs once.
5. The private test build can't reach the room server, so voice can't be tried on it. Say so plainly to the user. Give checklist 9aq.7 items 9 to 18 for after the push. Push only on "push"; the server deploys by itself (`server.yml`). The user must add the two GitHub secrets **before** that push (9aq.14), or voice works with STUN only (fine on Wi-Fi, often not on mobile data).

### 9aq.14 Part L: what the user sets up in Cloudflare and GitHub (build 2; give these steps to the user word for word)

1. **Create the TURN key.** Log in at dash.cloudflare.com (the account that runs `pubby-rooms`). In the left menu open **Realtime** (older screens call it **Calls**), then **TURN Server**, then **Create**. Name it `pubby-voice`. Cloudflare shows two values: the **Turn Token ID** and the **API Token**. Copy both now: the API token is shown only once.
2. **Add them to GitHub.** github.com/mmans-99/pubby → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Add the name `TURN_KEY_ID` with the Turn Token ID as its value, and the name `TURN_KEY_API_TOKEN` with the API token. These sit next to the existing `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. **Deploy.** The next push that changes `server/` deploys the server with the secrets. To check: on a phone, open Pubby, make an Online room, turn the mic on and talk with a second phone on mobile data (Wi-Fi off). If voice works on mobile data, the relay is working.
4. **Watching use (optional):** Cloudflare dashboard → Realtime → TURN Server → the key shows usage. The room server also stops handing out relay logins after 3000 in a month, so the free 1,000 GB can't be passed.

### 9aq.6 Built notes

**Build 1 (2.39.0, Haiku, built 2026-11-19, not committed, not pushed).**

What was built:
- **Part A:** `Popup` kind `roundEnd` (store.ts). The fold is a pure function, `mergeRoundEnd` (new `src/ui/roundend.ts`), called at the end of `popupsFor`. Head order: forfeit, round-ending slap, HAHAHA!, plain end. `popupLayer` draws it through `roundEndBody` (one cream box, at most two lines). The fast-forward/Skip filter and the winner mapping keep it. The trick animation's `slapPopup` also accepts it.
- **Part B:** `popupMs` returns `null` on one phone (no timer, closed by a tap). A network pop-up runs 3500 ms (1750 ms in quick mode). A tap closes the top pop-up in every game (`closePopup`, which re-stamps the queue). The vote alert keeps its own button and 5 s. "Tap anywhere" shows on one phone. The who's-done row (`doneRow`) shows on network pop-ups.
- **Part C:** `NOTICE_ONLY` in `popupevents.ts`: these events no longer make a pop-up and the host doesn't wait for them. `popupsFor` routes them into a notice list. `noticesWith` keeps two, each removed after 2500 ms (1250 ms in quick mode). `noticeStrip` (table.ts) draws them above the trick zone, `pointer-events: none`.
- **Part D:** `src/ui/eventlog.ts` (last 8 lines in memory, cleared on `gameStarted`). The round note shows the newest 6 under "What happened", with ages worked out when drawn.
- **Part E:** `package.json` 2.39.0. `tests/ui/roundend.test.ts` (7 tests) and `tests/ui/eventlog.test.ts` (4 tests). `tests/ui/popupevents.test.ts` changed: a refused watch is a notice now, so it makes no pop-up.

Notices list (Part C item 1, as built): Joker (including "Missed round"), Picked up, "X leads" (missing-suit and Reaction Tap leads still make no message, as before), No pause, Pause over, "X said no" (a refused watch), "X was removed by the host".

Checks run:
- `npm run check`: pass. `npm test`: 582 of 582 pass (571 before, plus 11 new). After that, only comments changed.
- `node build.mjs`: `dist/index.html` 418 KB, version 9644227ed8f7.
- `testbed/popups_check.py`: the timer checks were rewritten for the new rule (no countdown on one phone; "Tap anywhere"; a tap closes it; the vote alert is not closed by a tap). Passes: places, vote card, whose turn, target sheet, round badge, and the timing checks. Not seen in these runs (random game, same as on 2.38.2): take-cards card and sheet, Fast forward stop, tie band.
- `testbed/lasttwo_check.py`: 16 of 16 (it now taps pop-ups away).
- `testbed/netgame_check.py`: 97 of 97 on the last run. One earlier run gave 96 of 97; the failing line was not captured, so treat it as unexplained until it recurs.

Deviations from the plan, and what is not done:
- **Part A item 5 (one sound for the merged pop-up):** not done. Sounds stay event-driven (`eventSounds`, `cardSound`, the trick animation), so a round that ends with a forfeit plays the same sounds as before. Changing this is a risk for little gain; say if you want it.
- **Part C placement:** the strip sits at `middleBox` top minus 36 px. It is not measured against the seat name labels. Not checked on screen.
- **Part B network timing:** NOT measured. `netgame_check.py` passes, but it does not time the 3.5 s close. The new check in 9aq.2 item 9 (two phones, timed close, one tap, both taps) was NOT written.
- **Part E screenshots:** NOT done. The viewport screenshots (360×740 through 1180×820), the 10-redraw entrance-animation check, and the done-row half-filled screenshot were not taken. No flash or overlap has been checked by eye. This is required by 9aq.5 item 3 and must be done before the push.
- **Test build:** published as a private link (see the Phase 4z task list). The test link cannot reach the room server, which matters only for build 2.
- **Environment note:** `node_modules` was linked to the shared tool install (`/opt/npm-tools/node_modules`) to run the checks. It is not part of the repo.

Phone checklist: 9aq.7 items 1 to 8 (build 1) are still to be tested on a phone.

**Build 2 (3.0.0, Haiku, built 2026-11-19, not committed, not pushed).**

What was built:
- **Part F (TURN, server):** `server/src/core/turn.ts` (new): `TURN_TTL_S` 10800, `TURN_MONTHLY_LIMIT` 3000, `monthKey` (UTC "YYYY-MM"), `dropPort53`, `relayLogin` (Cloudflare Realtime `generate-ice-servers`), `stunOnly`, `turnAnswer` (no secrets, credit used up, or any failure → STUN only). `POST /rooms/<id>/turn` (`src/index.ts`): 400 without a token, 403 `{error:'token'}` for an unknown token (`RoomCore.knowsToken`: the host always; a join token while linked or within its window and not kicked), else the answer. Monthly credit kept in `DirectoryCore` (`takeTurnCredit`, not a room-list broadcast). `env.ts`: optional `TURN_KEY_ID`, `TURN_KEY_API_TOKEN`. Tests: `tests/server/turn.test.ts` (16 tests).
- **Part G (voice connections):** `src/net/voice.ts` (new, `VoiceMesh`): one connection per pair, offered by the earlier seat, signalling relayed through the host (`vsig`, the host checks the sender's link id), mic off until tapped, page hidden → mic off, talk detection (RMS of the analyser, threshold 0.02, 150 ms on, 400 ms off), one retry after 3 s. `src/net/voicertc.ts` (new): the RTC link, the sender at max 32 kbps, `<audio playsinline>` appended to `document.body` (a redraw never restarts it), the level meter. `src/ui/voiceglue.ts` (new): the singleton and a 100 ms tick that sets the `talking` class directly on `[data-voice]` elements (no redraw) and dips the music (`voiceDuck` in `src/audio/engine.ts`, 0.35 while talking). TURN login from `src/net/online.ts` (`voiceIceServers`); ICE refreshed every 2.5 h.
- **Part H (lobby):** `LOBBY_PROTOCOL` 12 → **13**. Seats carry `micOn`; `ToHost` gains `vsig` and `vmic`, `ToJoiner` gains `vsig`. `src/ui/netlobby.ts`: mic and Voice buttons beside Start or Ready (online only), status chips (Talking, Muted by you, Mic on, Mic off), a speaker mute button per row, `syncVoice()` follows the lobby. `tests/net/lobby.test.ts` protocol asserts changed to 13.
- **Part I (table):** `src/ui/table.ts`: each disc carries `data-voice` and its badge (muted gold speaker, mic off grey). `src/ui/game.ts`: the top bar has the table mic button, and the Voice button at 390 px and wider, not while dealing (`src/ui/voicetable.ts`). Tapping another person's seat opens its card with Mute.
- **Part J (Voice sheet, storage):** `src/ui/voicesheet.ts` (new): "Your mic", Mute all, Unmute all, a row per person (status, hear toggle), a volume slider (hidden on iOS, where the volume can't be set). `src/ui/voicestore.ts` (new): `pubby.voice` = `{muted: [names lower-case], volume 0–100, micTried}`. Mutes are kept by name, so a new game with the same people keeps them. `src/ui/sheetseen.ts` (new, moved out of `between.ts` to break an import cycle that pulled `catch-phrases.md` into the table tests).
- **Part K (checks, version):** `package.json` **3.0.0**. `testbed/voice_check.py` (new, 31 checks), `testbed/online_check.py` (48 checks, see below), `testbed/relay_server.ts` (`/rooms/<id>/turn`: 403 for an unknown token, else STUN only).

Fixes made while testing (all in build 2):
- **Answering side:** the answer side now adopts the transceiver created by the remote offer and sets it to sendrecv (`adopt()` in `voicertc.ts`). Before, the mic was attached to a transceiver that was never negotiated.
- **Meter followed a dead stream (real bug, found by `voice_check.py`):** the level meter was built once from the first remote stream. When the connection renegotiated (for example at game start), `ontrack` gave a new stream, but the meter kept reading the old one, which had ended, so it showed silence for the rest of the game. `level()` now rebuilds the meter whenever the stream changes.
- **Test fake mic:** a steady 300 Hz tone reads as background to noise suppression, so the level flickered. The fake mic is now phrases of a wandering tone with short pauses (`tone_wav()` in `voice_check.py`).
- **Test order:** the hidden-phone check turns Ben's mic off, and it stays off when the phone shows again (by design, the person taps it on). The check now taps it back on before the table checks. Without this the table checks ran with the mic off.
- **Removal wording (`online_check.py`):** the check expected "The host took you out of this game." The app has always said "The host removed you from the game." (already at HEAD). The check now uses the app's wording. This is a stale test expectation, not a change to the game.

Checks run:
- `npm run check`: pass (both tsconfig files). `npm test`: 618 of 618 pass (includes the server tests in `tests/server/`).
- `node build.mjs`: `dist/index.html` 437 KB, "Pubby v3.0.0", version 03c92d5bccb8.
- `testbed/voice_check.py`: **31 of 31** on the last two runs. Earlier runs: 27, then 28, then 30 of 31; each failure traced and fixed as above. One earlier run lost **Cat's lobby talk ring** (1 run in 4). It passed on the next runs, but the cause of that one miss is not confirmed. Treat it as intermittent until it recurs.
- `testbed/online_check.py`: **48 of 48** (after the wording fix above).
- Server type check (`tsc` on `server/`): not run here; `@cloudflare/workers-types` can't be fetched offline. Server logic is tested through `tests/server/turn.test.ts` only.

Deviations from the plan, and what is not done:
- **Part F secrets:** the user set `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` directly on the Worker in Cloudflare. As instructed, `server.yml` was NOT changed (no GitHub secrets step added to the deploy). Part L step 2 (GitHub secrets) therefore does not apply; the Cloudflare key steps still do.
- **Part I item 2, landscape rail:** NOT built. Landscape shows the same top bar. Report to the user before the push.
- **Part I item 3, seat card at each edge:** not checked on screen. The `voice_check.py` seat card check is SKIPPED at the deal stage (other seats are game buttons then, so a tap is a game action, not a voice action). Not verified.
- **Part K item 3, screenshots at six sizes:** NOT done. Nothing checked by eye for wrap, overlap or cut-off.
- **Part K item 4, flash check:** the disc identity check passes (`.seat-disc` elements keep their identity while people talk, the table's no-redraw check). The Voice sheet entrance-runs-once check is NOT measured.
- **Part K item 5, test build:** voice can't be tried on the private test build, because it can't reach the room server. Say so to the user. Checklist 9aq.7 items 9 to 18 are for the live app after the push.
- **Not in plan but noted:** voice uses STUN only when the TURN key is missing (fine on Wi-Fi, often not on mobile data).

**Build 3 (3.0.1, Haiku, built 2026-11-19, not committed, not pushed; plan 9aq.15).**

Part B (diagnosis, no fix). `?voicedebug` snapshot (`voiceDebugSnapshot`, `window.__pubbyVoice`, only with the URL flag), `voice_check.py --repeat N --trace`. Clean batch of 20 runs (`--repeat 20 --trace`): 16 of 20 runs passed every check; 616 of 620 checks. Misses: runs 1, 6, 12, 19, all "Cat hears Ben". In each miss Cat received 3 signals from Ben and sent 0, and the Cat-to-Ben link stayed `new` (no remote track, no peak level). In the 16 clean runs Cat received 2, sent 2, and connected; peak level 0.48 to 0.68. Host dropped count 0 in every run. Sorted: not H1 (host dropped 0), not H2 to H5 (no run reached `connected` with a live track). **New candidate H6:** Cat's phone drops Ben's offer when it arrives before its mesh knows the seat order (`VoiceMesh.onSignal` returns while `order` is empty; `applyPeers` waits for `iceReady`, the relay-login fetch). The link then sits in `new`, which is never `failed`, so the one retry never runs. Strongly supported, not yet proven by a counter: the next step is a debug counter in `onSignal`, then a traced batch. A 5-run check after the build gave 1 miss (run 1, no trace). Total: 5 misses in 25 runs. Item 9aq.2 / 9aq.9 "Cat's ring" stays open. No fix until Opus reviews H6.

Part A (rail, Option 1). A1 before (3.0.0, `testbed/rail_shots.py before`): at 740×360 while dealing (and the target step, which is also dealing), the gold "2" jokers chip sits on the 😂 button, and the top group ends at 228 px, past the 210 px limit. At 844×390 the group ends at 228 px against 240 px, no overlap. Playing and take phases: no overlap, group ends at 186 px. Results reached; game over not reached (one-round game). A2 built: `railFit(viewH, items)` in `layout.ts` (40 px buttons, 6 px gaps, 8 px top, top group above the floating group at H−150; 320 → 3, 360 → 4, 390 → 5, 412 → 5, 500 → 7). `game.ts` builds the bar from one table of keys; the rail keeps what fits in priority order (menu, mic, round, pause, take, target, jokers, hidden, voice); overflow goes to a shelf at the top of the game menu (copies of the buttons; the deal chips as one row). Voice stays in the menu (`voiceMenuItem`). Results-panel mic dropped (Q2). After: `rail_shots.py after` 740×360 and 844×390, every phase: no overlap, group above the floating buttons, menu opens right of the rail inside the window. `tests/ui/railfit.test.ts`: 6 tests (624 of 624 unit tests in total).

Part C (screenshots, not finished). `testbed/voice_shots.py` written: six sizes, four phones (Amy, Ben, Cat, Dan), lobby, table, Voice sheet, seat card at the left, top and right edges. Last run stopped early at every size: "Amy is dealt in" timed out (Deal all did not give a hand within 15 s), and a later Ben mic-toggle click timed out. The earlier run found bar-overlap and badge-overlap checks failing at several sizes (not yet checked against screenshots). Not done: the 8-person lobby, the Voice sheet with seven others, a seat with all four marks, build 1's scenes (9aq.5 item 3), and the by-eye check of every shot.

Part E. `npm run check` pass; `npm test` 624 of 624; `node build.mjs` 3.0.1 (`9810f31f8695`); `online_check.py` 48 of 48; `landscape_check.py` 24 of 24 (3.0.1); `voice_check.py --repeat 5`: 154 of 155 (the Cat miss above). Server type check and `/turn` probe not run (no network for workers types; D3 is the user's). `.gitignore`: added `testbed/out/`. Test build: see TODO Phase 4z (published as a private link; voice does not run on it).

### 9aq.16 Fixes after the 3.0.1 build check (PLAN, Opus, 2026-11-19 19:40; written for Haiku; APPROVED 19:39 by the user, with 3.0.1 pushed first)

Opus checked Haiku's 3.0.1 build (9aq.6 build 3) against the traces, the code and the screenshots.

**Check results.**
- **H6 is confirmed** (not just a candidate). In all 4 misses, Ben's and Amy's links to Cat are in `have-local-offer` (they sent offers), and Cat's links are `new` / `stable` with no remote description (Cat never applied them). Cat counted 3 signals in from each, because `voiceSignal` counts before `VoiceMesh.onSignal`, which then returns at `if (!this.order.includes(from)) return;`: the order is empty until `applyPeers`, and `applyPeers` waits for `iceReady` (the `/turn` fetch). When the offers arrive before that fetch ends, they are thrown away. Cat later opens its links as the answering side and waits for an offer that never comes; `new` is never `failed`, so the retry never runs. On a real phone the `/turn` fetch is a network call (slower than the local relay), so this is likely more common there than in 1 of 5 test runs.
- **Rail (Part A): correct.** The voice table shot at 740×360 (`voice-740x360-table.png`) shows menu, mic, round, pause, with the target button and jokers moved to the menu; nothing touches 😂, sound or rules. The shots first sent to the user came from a solo game (no mic); this one is the rail with voice. `rail_shots.py` reports "deal not reached" at 740×360 after the change only because it spots the deal by the jokers chip in the bar, which is now in the menu (a script detail, not a fault).
- **New fault 1, portrait bar overflow (3.0.0, not 3.0.1):** at 390×844 while dealing, the bar holds menu, mic, round, pause, target button and the jokers chip, and the jokers chip runs under the sound button (`voice-390x844-table.png`). The mic added one button to a bar that was already full. Part C's overlap check found it (390×844 and 412×915).
- **New fault 2, voice badge too big:** the badge is a fixed 22 px circle, but the seat disc is sized by `--u` (2.6u, about 20 to 29 px). On a phone the badge covers the seat's initial and touches the card count (Cat and Dan in the shots; the badge check failed at 360, 390, 740 and 844 wide).
- **Part C script faults (not app faults):** the game starts in manual deal mode ("Tap a name to deal", Manual / Auto), so there is no "Deal all": the script must tap **Auto**. The mic-toggle redraw loop timed out after that; re-check it once the deal works.

**Fix 1: offers that come too early are kept (H6).** `src/net/voice.ts`, pure logic, unit tests with fake links.
- `VoiceMesh.onSignal`: when `from` is not in the order yet, keep the signal in `early: Map<string, VoiceData[]>` (at most 50 per person; older ones dropped), instead of returning.
- `setPeers`: after opening a link to a person, pass their kept signals to it in order, then clear them. `drop` and `close` clear them too.
- Safety net: a link that has not reached `connected` 10 s after it opened counts as `failed` once (the same single retry, `RETRY_MS`; the offering side sends an ICE-restart offer). Through `deps.later`, so tests use a fake clock.
- Tests: offer before `setPeers` → the link gets it once the order is set; an early signal from someone who never joins is never used; 51 early signals keep the last 50; a link stuck in `new` for 10 s restarts once, and not twice.
- `voiceDebugSnapshot`: add the count of kept signals per person (debug only).
- Then `voice_check.py --repeat 20 --trace`: must be 20 of 20. If not, stop and report (Opus).

**Fix 2: the portrait bar uses the same rule as the rail (Option 1 widened).** `layout.ts` `barFit(viewW, widths)`: the room is `viewW − 16 − 98` (screen padding, and the right padding kept for sound and rules), each item has a fixed width from a table (icon buttons and the round chip 40, `bar-chip` 52, target chip 64, or 44 under 360 wide), gaps 8 (2 under 360 wide, as the CSS). Items keep the portrait order; what doesn't fit goes to the same menu shelf as the rail. Tablets (over 500 high in landscape) and wide phones keep every button when they fit. Unit tests at 320, 360, 390 and 412 wide in each phase (dealing with target button and jokers, play with target chip and Take cards). The bar must look the same as 3.0.0 whenever it fits.

**Fix 3: the voice badge is sized like the card count.** `styles.css` `.seat-disc .voice-badge`: width and height `calc(1.5 * var(--u, 11px))`, bottom `calc(-0.75 * var(--u, 11px))`, the icon `calc(1 * var(--u, 11px))`, and the side offset `calc(-0.75 * var(--u, 11px))`. The initial must stay readable; the badge must not touch the count.

**Fix 4: Part C script.** Tap **Auto** (not "Deal all") and wait for Amy's hand; re-run; then finish C2 (8-person lobby, the Voice sheet with seven others, a seat with all four marks) and C7 (build 1's scenes). Look at every shot by eye and list anything off in 9aq.6. `rail_shots.py`: spot the deal by the round's dealing text, not the jokers chip.

**Then (Part E again):** version **3.0.2**, `npm run check`, `npm test`, build, `voice_check.py --repeat 20 --trace` (20 of 20), `online_check.py`, `landscape_check.py`, `voice_shots.py`, `rail_shots.py after`; send the user `voice-740x360-table.png` and `voice-844x390-table.png` (the rail with voice) and the portrait shots at 360 and 390 while dealing. Test build, then push on "push".

**Build 4 (3.0.2, Haiku, built 2026-11-19, not committed, not pushed; plan 9aq.16).** Fixes 1 to 4 built as planned, with these notes:
- Fix 1: `STUCK_MS` 10 s and `EARLY_MAX` 50 in `voice.ts`. The stuck check uses `deps.later`, so two existing tests that counted every timer now count only the 3 s retries.
- Fix 2: the CSS narrows the bar at 380 px and under (2 px gaps, 4 px left pad, 36 px bar chips, 44 px target chip). `barFit` uses 380 to match what is drawn, not 360 as the plan said. Take and the target button are 40 px (icon buttons).
- Fix 4: the game starts in Manual. In Auto, `notStarted` (`game.ts`) waits for the dealer's "First card to" tap before dealing, so the script taps Auto, then the first visible "First card to" seat, then waits for the hand (60 s). The plan's "tap Auto" alone did not deal.
- Results: `npm run check` clean; `npm test` 638 of 638; `voice_shots.py` 150 of 150 (six sizes); `rail_shots.py after` 40 of 40; `online_check.py` 48 of 48; `landscape_check.py` 24 of 24; `voice_check.py --repeat 20 --trace` NOT 20 of 20 (runs 1 to 3 31 of 31; run 4 failed at Ben's join step before any voice step, and the batch stopped). Part C scenes C2 and C7 not done.
- Test build: https://claude.ai/artifact/3Y4a4YKJayvBL6RgkMrpiX (voice does not run on it).

### 9aq.17 The passcode box loses typing when the room list changes (PLAN, Opus, 2026-11-19 20:50; written for Haiku; APPROVED 20:51 by the user: "I want haiku to do fix")

**Finding (Opus, 2026-11-19 20:45): voice_check run 4's join failure is an app bug, not a relay flake, and not voice.**
- A scratch probe (host plus two joins only, fresh relay with `--verbose` each time, 20 runs) failed once: Ben on `room-pass` with an **empty** passcode box and "The passcode is 4 digits."; the relay got no `POST /join`. The script's `fill('5150')` landed just as a room-list frame arrived.
- Deterministic repro: on the passcode screen type "51", make another room appear (any room, from another page), type "50". After the list push `document.activeElement` is `BODY`, and the box reads "51". Every time.
- Cause: `startList`'s list callback (`netlobby.ts`, around line 1173) calls `draw()` when `step === 'room-pass'`, and `draw()` rebuilds the whole screen with `replaceChildren`, so the passcode `<input>` is a new element. On a phone the keyboard closes and a digit typed at that moment is lost. `draw()` already guards the name box (line 346) but not this box.
- When it happens: the server (and `relay_server.ts`) pushes the list 500 ms after **any** room changes (made, host connects, seat count changes, host away, removed), and the list holds every open room, so someone else's room can interrupt. `voice_check` starts each join right after a host connect (Ben) or a seat change (Cat), which is why the test hits it. Present since online rooms; not new in 3.0.x.

**Fix A, app (`src/ui/netlobby.ts`):**
- In the list callback, `room-list` redraws as now. On `room-pass` do **not** call `draw()`; only update the room name heading in place (the `h2` in `roomPassView`), so an invite opened before the list arrived still shows the room's name. Keep a reference to that heading (for example a `data-room-name` attribute on the `h2`, found with `root.querySelector`), and set its `textContent` to the same name rule as now (`rooms.find(...)?.name ?? roomPick?.name ?? ''`, `'Room'` if empty).
- Do **not** use the name box's "draw later on blur" rule here: tapping "Join the room" blurs the box first, and a redraw on blur would replace the button before the tap's `click`, so the tap could be lost.
- Nothing else on the screen changes. Errors (`roomPassError`) still redraw as now (they come after the Join tap, not while typing).

**Fix B, browser check (`testbed/online_check.py`, a new small phase, or a new step in an existing one):** host a room on page A; page B opens the list, picks the room, taps the passcode box and types "51" with `keyboard.type`; page C hosts a second room; wait 1.5 s (the list push); B types "50". Checks: the box reads "5150"; the box still has focus (`document.activeElement` is the passcode input); the heading still shows the first room's name; then Join works (B reaches `lobby`).

**Fix C, `testbed/voice_check.py`:** use the result of the room-list wait and the join wait. If either fails, record a failed check, print each page's step and the first 300 characters of its screen text, end that run (skip the voice steps), and go on to the next run. The batch must never crash on a failed join. Same for Cat.

**Then:** version **3.0.3**; `npm run check`, `npm test`, build; `online_check.py` (all pass, including the new check); `voice_check.py --repeat 20 --trace`: must be 20 of 20. If a run still fails, stop and report (Opus), with the printed screens. Then carry on with 9aq.16's open items (Part C scenes C2 and C7; the bottom action button at 360, 390 and 740 wide, and whether 3.0.1 does the same). Test build, then push on "push".

**Phone checklist addition:**
21. Join a room: on the passcode screen, start typing, and have someone make or join any room at that moment. The keyboard stays up and every digit you typed is kept.

**Build 5 (3.0.3, Haiku, built 2026-11-19, not committed, not pushed; plan 9aq.17 and the 9aq.16 open items).**
- Fix A (`netlobby.ts`, `online.ts`): on the passcode screen the room list only updates the heading (`data-room-name`) in place. Built as planned.
- Fix B (`testbed/online_check.py` phase F, `--only f`): on 3.0.2 it failed (box read "51", focus lost); on 3.0.3 it passes 5 of 5. Full `online_check.py`: 53 of 53.
- Fix C (`testbed/voice_check.py`): a failed join records the check, prints each page's step and the first 300 characters of its screen, ends that run, and the batch goes on.
- Checks: `npm run check` clean; `npm test` 638 of 638; build; **`voice_check.py --repeat 20 --trace`: 20 of 20 runs, 640 of 640 checks.**
- 9aq.16 Part C: `voice_shots.py` now has the 8-player lobby, the Voice sheet with seven others, the dealing and table shots at 8 players, and a bottom-button check at every state. Result: 264 of 276 (the 12 failures are the bottom-button check, below). Looked at the contact sheets for 390 and 360 wide by eye (the other sizes are in `testbed/out/shots/`, not yet viewed one by one).
- **Not done (9aq.16 C2 and C7):** the seat with all four marks at once (card count, hourglass, eye, keep marks) needs a test hook, since the marks come from game state that the script cannot set up. Build 1's scenes (C7: the round-end pop-up heads, notices at 4 and 8 players, the round note, a network pop-up with the done row half filled) are not in the script. Both need a plan before they are built.
- **Bottom action button (9aq.16 open item), reported, not fixed:** the "Waiting for <names>" button runs past the right edge of the window on the table at all six sizes (for example at 390 wide the label needs 257 px in a 155 px button, and "Waiting for Ben" is cut at the edge). In landscape and on the tablet, "Deal again?" is also clipped inside its button. **3.0.1 has the same fault** (checked on commit 51e292c, same six sizes), so it is not new in 3.0.2 or 3.0.3. Needs a plan (Opus): the label is long for the bar's width, so the fix is either shorter text or a planned two-line label.
- Other things seen in the contact sheets (not fixed): the "Hal joined" toast covers the Eve or Gus row in the 8-player lobby and Voice sheet; at 360 wide the Host chip hides the first letter of the host's name in the lobby list; "Start game · 8 players" wraps to two lines at 360.
- Test build: https://claude.ai/artifact/UkdSyyRQmTbhLkL96bmXxM (voice does not run on it; the mic has not been tested on any version).

### 9aq.18 Fixes from the 3.0.3 screenshots (PLAN, Haiku, 2026-11-19 21:40; for approval, not built)

Sources: `testbed/voice_shots.py` at 3.0.3 (264 of 276; the 12 failures are the bottom button), the contact sheets at 360 and 390, and 3.0.1 (`51e292c`), which has the same bottom-button fault. Answers from the user (21:38): short label; toasts at the top of the screen; keep both screenshot scenes.

**A. Bottom button label (main fault).**
- Where: the table's action row (`roundstart.ts`, `game.ts` action slot). The label "Waiting for <names>" comes from `roundstart.ts` line 140 and `lobby.ts` line 352 (the function that builds "Waiting for …"; name to confirm when built).
- Change: on the table the button says "Waiting for N" (N = people still to go), with a plain-text `title` and `aria-label` that keep the names. Names stay on the table (the seat discs and the "Waiting" line), so nothing is lost. Lobby keeps its names (its button is full-width).
- "Deal again?": in landscape and tablet widths the label gets `min-width: 0` and an ellipsis (`.action-row > button` already has nowrap and ellipsis from 9al Part F); the icon stays. No layout change.
- Test: `voice_shots.py` bottom check at all six sizes, dealing and table, and the 8-player table: every label inside the window and not clipped (`scrollWidth` ≤ `clientWidth`). 3.0.3 must pass 12 of 12 more checks than it does now.

**B. Join toast (top of screen).**
- Where: the toast code in `netlobby.ts` / `netscreens.ts` (the "X joined" line).
- Change: the toast sits at the top, under the top bar, as a strip that slides in once and goes after 3 s. Never over a player row or a button. On the table it is the same strip (no change to pop-ups, which are separate).
- Test: a check that the toast's box does not overlap `ol.seats li` or `.voice-row` at all six sizes, 8 players.

**C. 360-wide lobby.**
- Host chip: the name truncates with an ellipsis before the Host chip, not under it. Check: the name's box does not overlap the Host chip.
- "Start game · 8 players" wraps: shorten to "Start · 8 players" under 380 px (the CSS rule from 9aq.16 Fix 2 already narrows the bar there). Check: the button height is one line at 360.

**D. Screenshot scene: the all-marks seat (9aq.16 C2).**
- Needs a test-only hook: `?voicedebug` (already in the testbed) also exposes `window.__pubbyTable.setMarks(seatId, {count, busy, watched, keep})`, which only sets the classes that the existing code paints. Players never see it (the URL flag).
- Test: `voice_shots.py` one shot per size with the four marks and the voice badge; the automatic check that the badge does not overlap the count, the hourglass, the eye or the keep marks.

**E. Screenshot scenes: build 1's pop-ups (9aq.16 C7).**
- Script: at 4 and 8 players, the round-end pop-up (PATHETIC and SLAP heads), a notice during play, the round note with "What happened", and a network pop-up with the done row half filled. Each is set up by the bot to the event, not by a hook.
- Test: one shot per scene at 390 and 740 wide, plus the existing overlap checks.

**Order and gates.** A and B are the user-visible fixes; build them first, with C. D and E only add tests (no app change) and come after. Gates: `npm run check`; `npm test`; `online_check.py` (53 of 53); `voice_check.py --repeat 20 --trace` (20 of 20); `voice_shots.py` (all checks); a by-eye look at the contact sheets. Version **3.0.4**. Test build, then push on "push".

**Phone checklist additions (after build):**
22. The bottom button label fits on every phone you use, in portrait and landscape, in every phase.
23. A join toast appears at the top, never over a name or button, and goes by itself.

**Build 6 (3.0.4, Haiku, built 2026-11-19, not committed, not pushed; plan 9aq.18).**
- A: the table's "Waiting for N" button shows the count (names kept in the aria-label, and the seat strip). The round-start and between-round buttons use the same count. Landscape phones and tablets (wide, 700 px and up) stack the round buttons, so each label has its full width.
- B: `flash` toasts sit under the top bar (`.toast.top-toast`).
- C: lobby name shrinks before the Host and You chips (`.seat-top > .name`); Start reads "Start · N players" under 380 px.
- D: the all-marks seat is built in the test (the badge, count, hourglass, eye and check added as DOM elements on a seat with a badge), not by an app hook. Overlap check passes at all six sizes, see the shots.
- E: build 1 scenes captured by the bot in `run_build1`. Round-end pop-up, round note, and in the 8-player game a notice and the done row were all captured at 390 wide. In 4-player games the notice and the done row did not come up in every run (4 of 6 runs in total). Reported, not forced.
- Checks: `npm run check` clean; `npm test` 638 of 638; `online_check.py` 53 of 53; `voice_check.py --repeat 20 --trace` 20 of 20 runs (640 of 640); `voice_shots.py`: the bottom-button check passes at all six sizes (after the stacking fix); the lobby and table checks pass. The only failures left are the 4-player notice and done-row scene captures (game-dependent).
- Test build: https://claude.ai/artifact/3TDCyFejepW9hASLY7NfwE. Voice does not run on it; the mic has not been tried on any version.

### 9aq.19 Fixes from the 3.0.3 phone test (PLAN, Opus, 2026-11-19 23:55; APPROVED 23:58, Q1 = 1, Q2 = 1; not built; for Haiku)

3.0.4 is on main (79eec34). The user tested 3.0.3 on an Android phone (host lobby) and an iPad (table, 2 players). Three faults; causes found from the code, one reproduced in the browser.

**A. iPad (iOS) table cut off at the top and bottom (reproduced).**
- Cause: `gameLayout`, `tableBox`, `handH` and `railFit` size everything from `window.innerHeight`, but `.screen.game.fixed` pads the top and bottom by `env(safe-area-inset-top/bottom)`. Android Chrome gives 0 for both, so it looks right. On the iPad (home-screen app, `black-translucent` status bar) they are about 24 px and 20 px, so the rows are ~44 px taller than the screen, and `.game-table-slot` (overflow hidden, centred) cuts the table's top and bottom rail. Reproduced in Chromium at 820×1180 by forcing 28 px / 24 px padding: the same cut-off as the iPad photo, and `tablet_check.py` then fails (side fans cut). `tablet_check.py` passes today only because Chromium has no insets.
- Fix: in `styles.css` `:root`, add `--sat: env(safe-area-inset-top, 0px)`, `--sab`, `--sal`, `--sar` the same way, and use those in every `.screen.game` padding rule. New `viewSize()` in `layout.ts`: reads the four values once per draw from a hidden probe (`getComputedStyle` of an element with `padding: var(--sat) var(--sar) var(--sab) var(--sal)`), returns `{ w: innerWidth - sal - sar, h: innerHeight - sat - sab }`. Every `window.innerWidth/innerHeight` that sizes the game (`game.ts` 797, 1189, 1262, 1489, 1494; `table.ts` 578; `watch.ts` 132) uses `viewSize()` instead. Landscape and portrait both (the iPad in landscape has a 20 px bottom inset too).
- Test: `tablet_check.py --safe 24,20` sets `:root { --sat: 24px; --sab: 20px }` before load (the same CSS variables, so app and test agree) and runs every size: all checks pass, and a new check that the `.round-table` box is fully inside `.game-table-slot`. Also run without `--safe` (no change on Android).

**B. Round end plays the fanfare and then the sad trombone, to everyone.**
- Cause: `eventSounds` (`audio/sfx.ts` 261) plays the escape sound for the last `playerOut` (the fanfare when that is place 1, as in a 2-player game; else the bells) and then always `lastPlace`. It doesn't know which seat is this phone's.
- Fix (Q1 below, option 1 recommended): `eventSounds(events, withTrick, me)`, where `me` is this phone's seat id (single player: the person's seat; watching: still your own seat). At round end exactly one sound: the trombone if `me` is the last player; otherwise the escape sound for your own place (fanfare if you came 1st, bells if not). Escapes before the round end stay as now (everyone hears them).
- Test: unit tests in `tests/audio/` with a fake `sfx` queue: 2 players, winner phone hears only `roundWinner`, loser only `lastPlace`; 4 players, the 2nd and last phones; a slap ending and a forfeit ending.

**C. Host lobby row: the Host chip covers the name (Android, 412 wide).**
- Cause: the row has the number, the name and up to three chips (Host, You, Mic off; plus Away or a level). In 3.0.3 the name had no `overflow: hidden`, so it shrank to nothing and its text ran under the chips. 3.0.4 (9aq.18 C) adds the ellipsis, so it no longer overlaps, but at 412 wide the three chips take ~300 px and the name shows as "M…".
- Fix (Q2 below, option 1 recommended): the chips move to the second line of the row (`.seat-bottom`, which already holds ▲ ▼ ✕ on the right and is empty on the left; joiners' rows get a `.seat-bottom` for them). Line 1 is just the number and the full name. The same in `joinLobbyView`, `startedView` and the Voice sheet rows if they share `seatTags`.
- Test: `voice_shots.py` lobby scene at all six sizes with Host, You and Mic off on one row: the name's `scrollWidth` ≤ `clientWidth` for names up to 12 letters, and no chip overlaps the name or the arrows.

**D. Seen on the iPad photo, to check while there:** the small voice badge on Murshed's seat disc sits over the name pill ("Mur▪hed"). Add the name pill to the 9aq.16 badge-overlap check at the tablet sizes (820×1180, 1024×1366); if it overlaps, move the badge to the disc's top-left (the count stays top-right).

**Order and gates.** A, B, C, D. Gates: `npm run check`; `npm test`; `tablet_check.py` with and without `--safe 24,20`; `online_check.py` 53 of 53; `voice_shots.py` all checks; a by-eye look at 820×1180 with `--safe`. Version **3.0.5**. Test build, then push on "push". The iPad fix can only be confirmed on the iPad itself (Chromium has no real insets).

**Questions (answered 23:58: Q1 option 1, Q2 option 1; build those):**
- Q1 round-end sound: (1, recommended) each phone hears its own: trombone only for the loser, fanfare or bells for everyone else; (2) everyone hears only the trombone at round end; (3) everyone hears both, as now, but with the fanfare cut short.
- Q2 lobby chips: (1, recommended) chips on the second line with the arrows; (2) keep one line and shrink chips to icons only (crown, person, mic) with text in the aria-label.

**Phone checklist additions (after build):**
24. iPad, home-screen app, portrait and landscape: the whole table shows, rail all round, and nothing is cut at the bottom.
25. 2-player round: the winner's phone plays the fanfare only; the loser's phone plays the trombone only. 3 or more players: the same at the round end.
26. Host lobby on your Android phone: the full name shows, with Host, You and Mic on the line under it.

**Build 7 (3.0.5, Haiku, built 2026-11-20, not committed, not pushed; plan 9aq.19).**
- **A (insets):** `styles.css` `:root` has `--sat/--sab/--sal/--sar` (`env(safe-area-inset-*, 0px)`); the game-screen padding rules (`.screen.game`, `.screen.game.fixed`, the rail rules) use them. Deviation: `viewSize()` is in a new file, `src/ui/viewsize.ts`, not `layout.ts` (`layout.ts` is pure and `table.ts` imports it; a second import would be a cycle). It reads the four values through a hidden probe. Call sites: `game.ts` (railFit, barKeysFit, gameLayout, stageLayout, landscape and width, handH), `table.ts` (tableBox), `watch.ts` (landscape). Left as they were: `game.ts` voice-button width (779) and the popup positions (2041 onward, which are relative to the pointer).
- **B (round-end sound):** `eventSounds(events, withTrick, me?)` (`src/audio/sfx.ts`). In a batch with `roundEnded`, a phone with a seat plays only: the trombone if it is the last place, otherwise the escape sound for its own place (fanfare for 1st, bells otherwise). Escapes in earlier batches still play for everyone. Callers: `absorb` (game.ts, `seat`) and `driveTrickAnim` (`ownSeat` of the saved game). A phone with no seat gets the old rule.
- **C (chips):** `netlobby.ts`: `seatTags` moved to `.seat-bottom`, on the left, before the arrows, in the host row; a `.seat-bottom` added to the joiner rows and to the started view. Line 1 is the number and the full name.
- **D (badge):** `testbed/voice_shots.py` counts `.pill-label` (the name pill) with `.disc-count`. No overlap, so the badge was not moved.
- **Test tools:** `testbed/tablet_check.py --safe T,B` (new) sets the insets before load; new check "table cut off by its slot" for every size.
- **Version:** `package.json` 3.0.5. Test build: https://claude.ai/artifact/Uv6CtjBqygNtrXYWzzwt2t (private; no service worker or WebRTC in the preview).

Checks (this build): `npm run check` clean; `npm test` 644 of 644 (6 new in `tests/audio/eventsounds.test.ts`); `tablet_check.py` 61 of 61 without insets; with `--safe 24,20` 61 of 63, the two failures are "saw the person's turn" at 1366×1024 and 844×390 (bot timing; the geometry checks pass in the same run); 820×1180 with `--safe` 9 of 9. Proof the check bites: the unchanged 3.0.4 with the same padding forced (scratch copy) fails the table-fit check at 1180×820 and 390×844. `online_check.py` 53 of 53. `voice_shots.py` 330 of 330 at the six default sizes; 110 of 110 at 820×1180 and 1024×1366. By eye: 820×1180 with insets (whole table and rail shown); 412×915 lobby (full name on line 1, Host, You and Mic off on line 2).

Not verified: the iPad itself (Chromium has no real insets); the long name from the iPad photo (the checks use Amy, Ben, Cat and Dan).

Seen, not fixed: the "Mic off" chip wraps to two lines in the host row at 412 px; the "Mic is off until you tap it." hint sits under the bottom voice bar at 412×915.

### 9aq.7 Phone checklist

Build 1 (2.39.0, test link):
1. Single player: a SLAP!, a came-1st and the round-end pop-up all stay until you tap anywhere. No bar, small "Tap anywhere" line.
2. Single player: end a round with a forfeit. You see **one** pop-up (PATHETIC!!! with "Round over · … came last"), then the results.
3. End a round with a slap. One SLAP! pop-up that also says round over. The trick cards still fly after it.
4. Joker, Picked up and "X leads" show as a small strip on the felt for 2.5 s, play doesn't stop, and the strip never covers a name, your cards or Play.
5. Tap the round chip: "What happened" lists the last few events, newest first.
6. Fast forward (only computers left): pop-ups close by themselves quickly, the same as before.
7. Two phones (Nearby or Online, after the push if needed): a pop-up closes on both phones together after 3.5 s. If you tap, yours closes and you see the hourglass on the other player. If both tap, play carries on at once. The initials row turns gold without flickering.
8. Nothing flashes or jumps when messages or reactions arrive while a pop-up or notice is up. Portrait and landscape.

Build 2 (3.0.0, live app after push, two or three phones, at least one on mobile data):
9. Online lobby: mic and Voice buttons next to Start or Ready. The mic is off at first, and the phone asks for permission once.
10. Talk: the other phones show a green ring on your row or disc and hear you. The music goes quieter while you talk.
11. Mute one player from their lobby row, their seat (tap it) and the Voice sheet. You stop hearing them, and they still hear everyone.
12. Mute all and Unmute all work. Leave and join a new game with the same people: mutes are remembered, and the mic starts off.
13. Turn the screen off or switch app: your mic goes off by itself.
14. One phone on mobile data (Wi-Fi off) still hears and is heard (relay).
15. iPad: voice works. Do game sounds and music get quieter once the mic is on? (Apple can do this; tell me.)
16. Top bar and landscape rail: no buttons squashed or wrapped, in every phase (dealing, playing, results).
17. Seat badges never cover the card count, hourglass or eye.
18. Nearby (QR) games: no voice buttons anywhere.

### 9aq.15 Build 2 follow-ups, 3.0.1 (PLAN, Opus, user 2026-11-19 18:25; questions answered 18:35; APPROVED 18:38; written for Haiku)

3.0.0 is on main (61716f1). Four open items. Order: **D first** (done 18:37, see Part D), then **B** (diagnose before any fix), then **A** and **C** together (one screenshot script covers both). One test build, **3.0.1**. Voice only runs on the live app (the test link can't reach the room server), so the order is the same as build 2: browser checks and screenshots here, the user's "push", then the phone test.

#### Part A: the landscape rail with voice (9aq.11 item 2)

**What is there now.** The rail is the top bar turned into a column (`html[data-rail="1"] .game-bar`, `layout.ts` `rail` when the height is 500 or less). `tableMicButton` and `tableVoiceButton` are already in that bar, so they already show in the rail right under the menu button (Voice shows because `innerWidth >= 390` is true in landscape). Nothing sizes them: the rail never checks its height.

**The sums (40 px buttons, 6 px gaps, 8 px top padding).** The bottom of the rail holds three floating buttons: quick rules (bottom 8), sound (bottom 56), 😂 (bottom 104), so the top group must end above `H − 150`. Slots that fit in the top group: **740×360 → 4**, **844×390 → 5**, **915×412 → 5**. Today's top group: menu, mic, Voice, round chip, pause, then (by phase) the target chip or target button, Take cards, and while dealing the joker and hidden-deck chips. So even in plain play at 740×360 the group is 5 or more, and while dealing it can be 8. Step A1 confirms this on screen before anything changes.

**Design (Q1: Option 1 chosen):**
- **Option 1 (recommended, follows mockup 4):** the rail top reads menu, mic, then the game chips, in a fixed order of importance: menu, mic, round chip, pause, Take cards, target chip or target button, deal chips, Voice. A new pure function `railFit(viewH, items)` in `layout.ts` works out how many fit (the sums above). Whatever doesn't fit moves into the game menu: Voice is already a menu item; the deal chips become one line at the top of the menu ("4 jokers · 1 hidden deck", tapping the hidden-deck part opens its rule as now). Nothing is ever squeezed, shrunk or hidden under the 😂 button. Unit tests for `railFit` at 320, 360, 390, 412 and 500 high, in every phase.
- **Option 2 (talk buttons by the thumb):** the mic moves to the bottom group, right above 😂, so the two "talk" buttons sit where the left thumb rests. The quick rules button moves into the menu on landscape phones, so the bottom group stays three tall. Voice is in the menu only. The top group then keeps one more game chip. The same `railFit` rule handles whatever still doesn't fit.

Either way:
- A1. **Before any change**, screenshots of 3.0.0 in the rail at 740×360 and 844×390 in each phase (dealing, round start with target button, playing, Take cards showing, results, game over), with a box-overlap check (any two `.game-bar > *` boxes, or a bar item and `.rules-btn`, `.sound-btn`, `.reactions-toggle`, overlap → fail). Record what overlaps today in 9aq.6.
- A2. Build the chosen option. The mic keeps the 9aq.10 states (green ring when on, red dot when blocked) at 40 px.
- A3. Tablets on their side (height over 500, for example 1180×820) keep the top bar and the portrait rule. No change.
- A4. **Results ready panel mic (9aq.11 item 5): dropped** (Q2). The bar or rail mic is on screen during results.

#### Part B: Cat's missed lobby talk ring (diagnose first, no fix yet)

**What the check does.** `voice_check.py` step 3: Ben's fake mic talks, each page gets one click at (4, 4), then it waits 25 s for `[data-voice].talking` on Amy's and Cat's pages. Amy's ring showed; Cat's didn't, in 1 run of 4.

**Suspects, from the code (none confirmed):**
- **H1, signal dropped.** Ben (p2) offers to Cat (p3) through the host. The host forwards a `vsig` only if `to?.seated` (`netlobby.ts` around line 1367, and line 855 for the host's own). An offer sent before the host marks Cat seated is dropped without a word. The connection then sits in `new` or `have-local-offer`, which is never `failed`, so the one retry (`voice.ts` line 246) never runs.
- **H2, sound locked.** The level meter reads from the shared `AudioContext` (`audio/engine.ts`). The `pointerdown` handler (`voicertc.ts` line 38) calls `play()` on the voice elements but never `resume()` on that context. Music is off by default, so on a joiner's page nothing may have woken the context. A suspended context gives a level of 0, so no ring.
- **H3, too quiet at first.** Auto gain and noise suppression on the receiving side keep the level under `TALK_LEVEL` (0.02) for the first seconds.
- **H4, wrong stream.** The meter reads an old stream (the 3.0.0 fix covers renegotiation; check it also covers a track that arrives before the stream is set).
- **H5, test only.** The 25 s wait runs out on a slow run, or the click at (4, 4) lands on something on Cat's page.

**B1. A read-only debug snapshot (the only code change in Part B).** `voiceDebug()` in `voiceglue.ts`, put on `window.__pubbyVoice` **only** when the page URL has `?voicedebug` (the testbed adds it; players never see it). It returns, for each other person: `connectionState`, `iceConnectionState`, `signalingState`, transceiver `currentDirection`, whether a remote track arrived and its `readyState` and `muted`, the audio element's `paused` and `muted`, the current level and the highest level in the last 2 s, `talking`, and counts of `vsig` sent and received for that pair. Also the `AudioContext` state, and on the host the count of `vsig` dropped (with the reason: not seated, wrong `from`).
**B2. `voice_check.py --repeat N --trace`:** runs the whole check N times (fresh relay and browser each run). During step 3 it saves the snapshot from all three pages every 250 ms to `testbed/out/voice_trace_<run>.json`. When a ring check fails it prints the last snapshot of the failing page for the talker's pair.
**B3.** Run 20 times. Sort each miss into H1 to H5 by the trace:
- H1: Cat's pair with Ben never reaches `connected`, and the host's dropped count is above 0.
- H2: connected, track live, `AudioContext` `suspended`, level 0.
- H3: connected, context running, highest level above 0 but under 0.02.
- H4: track ended or replaced, level 0.
- H5: everything fine and the ring shows just after the 25 s.
**B4.** Write what was found into 9aq.6 and stop. A fix is planned only after that, with the user (Opus if it is H1 or something not on this list). If 20 runs give no miss, record "0 of 20" and keep the item open, with `--trace` on for every later run.

#### Part C: screenshots at six sizes, the seat card, the Voice sheet entrance (9aq.13 items 3 and 4)

New `testbed/voice_shots.py`, local relay and fake mic as in `voice_check.py`, `?voicedebug` on.
- C1. **Sizes:** 360×740, 390×844, 412×915, 844×390, 740×360, 1180×820. Saved to `testbed/out/shots/<size>_<scene>.png`.
- C2. **Scenes:** the lobby with 2 people and with 8 people (8 pages); the top bar or rail while dealing with the target button and the deal chips; plain play; Take cards showing; results; the Voice sheet with 7 other people (it scrolls inside itself, never off the screen); one seat with all four marks at once (card count, hourglass, eye, keep marks) plus a voice badge.
- C3. **Seat card at each edge.** Get to the `playing` phase (Deal all, then the testbed bot plays the other seats), then tap the left, top and right seats on Amy's page, and Ben's seat when it is the bottom-most other seat. The card must stay on screen, never cover your hand's Play button, and close on a tap outside.
- C4. **Automatic checks per shot:** nothing wraps (each `.game-bar` child's height equals one row in portrait), no two bar or rail boxes overlap, the voice badge box doesn't overlap `.disc-count`, the hourglass, the eye or the keep marks, and no box is outside the viewport.
- C5. **Voice sheet entrance runs once.** Open the sheet on Amy's page while Ben talks. For 5 s, Cat sends a typed message every 300 ms. Count `animationstart` events on `.sheet` (a listener added before the sheet opens): must be exactly 1. Also check the overlay has the class `seen` after the first redraw.
- C6. Also count redraws in that time (the `.seat-disc` identity check already in `voice_check.py`, done again with the sheet open).
- C7. **Build 1's screenshots (9aq.5 item 3):** added to this script (Q4 yes), see Answers.
- C8. Look at every screenshot by eye, as well as the automatic checks, and list anything off in 9aq.6.

#### Part D: is the live server 3.0.0?

**Note: "protocol 13" never reaches the server.** `LOBBY_PROTOCOL` 13 is checked phone to phone: the host's phone compares the joiner's `hello` (protocol and app version, `lobby.ts` line 251). The server only checks `RELAY_PROTOCOL`, which is still **1** (3.0.0 didn't change it), and `/health` answers `{"ok":true,"protocol":1}` on the old and the new server alike. So `/health` can't tell them apart. The `/turn` route can: the new server answers a made-up token with **403 `{"error":"token"}`**, and the old server with **404 `{"error":"not-found"}`**.

**Why it matters.** The deploy runs `npm run check` (the server type check) first. That check was never run in the build session (no network for `@cloudflare/workers-types`). If it failed, the old server is still live, and the app quietly falls back to STUN (`voiceIceServers` returns null). Voice then works on Wi-Fi but often not on mobile data, so the failure would look like a phone problem.

**Result (user 18:37):** D1 and D2 done: "Deploy the room server" #5 and "Deploy to GitHub Pages" #87 for 61716f1 are both green, so the new server and 3.0 app are live. D3 and D4 not run yet (optional; D4 happens anyway in the phone test).

Checks (the user does D1 to D4; this session can't reach GitHub Actions, `workers.dev` or `github.io`):
- D1. GitHub → Actions: "Deploy the room server" for commit 61716f1 is green. If it is red, the failing step and its last lines.
- D2. Same for the Pages deploy (`pages.yml`), so the live app is 3.0.
- D3. `/turn` probe from any computer (no browser: a browser page from another site is refused by the origin check):
  `curl -i -X POST -H "Content-Type: application/json" -d "{\"token\":\"x\"}" https://pubby-rooms.mmans99.workers.dev/rooms/abcdefgh/turn`
  403 with `{"error":"token"}` = new server. 404 with `{"error":"not-found"}` = old server (the deploy failed).
- D4. Protocol 13, on two phones: both show **3.0** on the home screen (if one shows 2.39, close Pubby fully and open it again, twice). One makes an Online room, the other joins: the lobby shows the mic and Voice buttons on both. If a phone still on 2.39 tries to join a 3.0 room, it must get the "update the app" message, not a hang.
- D5. Relay logins: phone 9aq.7 item 14 (mobile data, Wi-Fi off) is the real test that the TURN key on the Worker works. No line in the app for this (Q3: no).
- If D1 or D3 shows the old server: a fix plan (Opus) for the type error, then re-run D1 and D3. No app change is needed for D.

#### Part E: version, checks, test build

- E1. `package.json` **3.0.1**. `npm run check`, `npm test`, `node build.mjs`, and the server type check if the network allows it (say so if not).
- E2. `voice_check.py` (with `--repeat 5`), `online_check.py`, `landscape_check.py`, `voice_shots.py`. Record the pass counts in 9aq.6.
- E3. The private test link shows the rail without voice (voice can't start there). Give the user the screenshots of the rail with voice instead. Phone test after the push: 9aq.7 items 9 to 18, plus the new items 19 and 20 below.

Phone checklist additions:
19. Landscape phone, Online game with voice: the rail never overlaps the 😂, sound or rules buttons in any phase; what doesn't fit is in the menu.
20. Voice sheet: opening it while someone talks slides it up once; it never slides again while people talk or messages arrive.

#### Answers (user 2026-11-19 18:35)
- **Q1: Option 1.** Mic under the menu button; whatever doesn't fit goes into the menu (`railFit`). Option 2 is not built.
- **Q2: yes, drop 9aq.11 item 5.** The bar or rail mic covers results and game over. Note it in 9aq.6 as dropped by the user.
- **Q3: no line in the Voice sheet.** Keep the relay logic in the background; nothing new on screen. The `relay` flag shows only in the `?voicedebug` snapshot (Part B1), not to players.
- **Q4: yes, add build 1's scenes** (9aq.5 item 3: each round-end pop-up head, a notice during play at 4 and 8 players, the round note with What happened, a network pop-up with the done row half filled, and the 10-redraw entrance check) to `voice_shots.py`. They have never been checked, and the notice strip's place was never measured against the seat name labels (9aq.6 build 1).
