#!/usr/bin/env python3
"""CODE.md 9ba.D (3.6.1): how long each seat takes before a card play, from a shared recordings file.

Usage: python3 testbed/recording_gaps.py <file.txt or file.json> [--wait-over 6]

For each game (version from `app`, seat kinds from `seats`), it prints the median and p90 time
before a card play for people and computers, in three situations:
  - following: a card in a trick someone has already led;
  - leading after a clean trick: a lead with no slap or player out since the last lead marker;
  - leading after a slap or someone going out: a `slapped` or `playerOut` since the last marker.
The start of the wait is the previous `cardPlayed` or `leaderChosen` (9ba.D.1).

It also lists every computer wait over --wait-over seconds, with the four events before it, and
whether a pause or a vote was on in that wait (those are excluded from the 9ba target).
"""
import json
import statistics
import sys

PAUSE_OR_VOTE = {"pauseRequested", "paused", "pauseDeclined", "resumed", "voteCalled", "voteCast", "voteResolved", "voteNeedsHost"}


def load(path):
    with open(path, encoding="utf-8") as f:
        raw = json.load(f)
    if raw.get("format") != 1 or not isinstance(raw.get("games"), list):
        sys.exit("Not a Pubby recordings file (format 1 with a games list).")
    return raw["games"]


def p90(xs):
    if not xs:
        return None
    s = sorted(xs)
    return s[min(len(s) - 1, int(round(0.9 * (len(s) - 1))))]


def secs(x):
    return "    -" if x is None else f"{x:5.2f}s"


def analyse(game, wait_over):
    kinds = {seat["seat"]: seat["kind"] for seat in game.get("seats", [])}
    events = []
    for row in game.get("log", []):
        entry = row.get("entry", {})
        event = entry.get("event", {})
        events.append((row.get("at", 0) / 1000.0, event))

    samples = {}   # (kind, situation) -> [seconds]
    long_waits = []
    marker = None  # (time, index) of the last cardPlayed or leaderChosen
    since = []     # event types since the marker
    leading = True # the next play is a lead (after a trick, or a leaderChosen)
    for i, (t, ev) in enumerate(events):
        typ = ev.get("type")
        if typ == "cardPlayed":
            player = ev.get("player")
            kind = kinds.get(player)
            if marker is not None and kind is not None:
                gap = t - marker[0]
                if not leading:
                    situation = "following"
                elif any(x in ("slapped", "playerOut") for x in since):
                    situation = "after slap/out"
                else:
                    situation = "clean lead"
                samples.setdefault((kind, situation), []).append(gap)
                if kind == "computer" and gap > wait_over:
                    before = [e.get("type") for _, e in events[max(0, i - 4):i]]
                    pause = any(x in PAUSE_OR_VOTE for x in since)
                    long_waits.append((gap, player, situation, before, pause))
            marker = (t, i)
            since = []
            leading = False
        elif typ == "leaderChosen":
            marker = (t, i)
            since = []
            leading = True
        elif typ == "trickResolved":
            leading = True
            since.append(typ)
        else:
            since.append(typ)
    return samples, long_waits


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    wait_over = 6.0
    if "--wait-over" in args:
        i = args.index("--wait-over")
        wait_over = float(args[i + 1])
        del args[i:i + 2]
    games = load(args[0])
    print(f"{len(games)} game(s) in {args[0]}\n")
    all_samples = {}
    all_waits = []
    for n, game in enumerate(games, 1):
        samples, waits = analyse(game, wait_over)
        for key, xs in samples.items():
            all_samples.setdefault(key, []).extend(xs)
        all_waits += [(n, w) for w in waits]
        seats = sorted(game.get("seats", []), key=lambda s: s["seat"])
        people = sum(1 for s in seats if s["kind"] == "person")
        comps = len(seats) - people
        print(f"Game {n}: {game.get('app', '?')}, {people} people, {comps} computers, mode {game.get('mode', '?')}")
        print_table(samples)
    print("All games together:")
    print_table(all_samples)
    print(f"Computer waits over {wait_over:g} s:")
    if not all_waits:
        print("  none")
    for n, (gap, player, situation, before, pause) in all_waits:
        flag = " (pause or vote on: excluded)" if pause else ""
        print(f"  game {n}: {gap:5.1f} s before {player}'s card, {situation}{flag}; before: {', '.join(before)}")


def print_table(samples):
    print("  situation            person: median    p90          computer: median    p90")
    for situation in ("following", "clean lead", "after slap/out"):
        row = [situation.ljust(20)]
        for kind in ("person", "computer"):
            xs = samples.get((kind, situation), [])
            med = statistics.median(xs) if xs else None
            row.append(secs(med).rjust(7) + "  " + secs(p90(xs)).rjust(7) + f" (n={len(xs)})".ljust(9))
        print("  " + "  ".join(row))
    print()


if __name__ == "__main__":
    main()
