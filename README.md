# RIVERSIDE CUP

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/badge/best-soccer-game-20261207-1600/supremexcell/soccer-game-20261208/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600/leaderboard)
[![make.fun reward](https://make.fun/badge/best-soccer-game-20261207-1600/supremexcell/soccer-game-20261208/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600/leaderboard)

**RIVERSIDE CUP** — a 5-a-side arcade soccer game for the make.fun bounty *"Make the best soccer game"* (competition `best-soccer-game-20261207-1600`, $100 total, 50 places paid, entries close 2026-12-08T16:00:00Z).

Two minutes on the clock, one cup on the line. You are the Riverside Reds against the Harbor Blues: shape a move up the striped pitch, pick the pass, and shoot before the Blues press you off the ball. The crowd bounces in the stands, the keeper dives at your shots, and a goal brings confetti, a horn, and a roar.

## How to play

Serve the `game/` folder as static files and open it in a desktop browser (no network needed — every file the game loads is under `game/`):

```bash
node serve.ts   # http://localhost:8080
```

### Controls

| Input | Action |
| --- | --- |
| WASD / ARROWS | Move the gold-ringed Red |
| SPACE | Pass to the best teammate in your facing direction |
| CLICK | Shoot toward the click point (power by distance) |
| SHIFT | Sprint — drains stamina, ease off to recover |
| Q | Switch to the Red nearest the ball |
| ENTER / CLICK | Kick off · play again after full-time |
| R | Play again after full-time |
| M | Mute |

### The match

- **Two minutes, one half.** The clock counts down from 02:00; when it hits 00:00 the whistle blows and the full-time card shows the result and the match stats (shots, passes, possession).
- **Passing rewards shaping a move:** the ball travels with pace to the best teammate in your facing direction, and a pass that splits the press sets up the shot.
- **Pressing and stamina matter:** the Blues chase the ball carrier, a tackler glued to you pops the ball loose, and sprinting everywhere leaves you winded.
- **Keepers dive:** shoot from distance and the keeper shuffles and lunges at the ball; a shot that rises beats them.
- **Goals feel like goals:** screen shake, a horn, a crowd swell, confetti over the net, and a GOAL! banner — then the conceding team kicks off.

## Layout

```
repo/
├── main.ts                  # entry program (Node 22): copies game/ + screenshots/ to /output, writes dossier.json
├── serve.ts                 # static file server for local play
├── vendor/makefun-game.ts   # vendored make.fun library, unchanged from the kit
├── .makefun/owner.json      # wallet claim file
├── game/
│   ├── index.html           # the page (loads the LittleJS game)
│   ├── vendor/
│   │   ├── littlejs.esm.min.js   # LittleJS 1.31.4, vendored (MIT)
│   │   └── LITTLEJS-LICENSE.txt
│   └── src/
│       ├── main.js          # the five-function LittleJS loop + state machine
│       ├── config.js        # tuning, pitch layout, palette
│       ├── world.js         # players, ball, rules and AI
│       ├── render.js        # stadium, pitch, crowd, players, ball
│       ├── hud.js           # scoreboard, stamina, title / full-time
│       ├── input.js         # keyboard and mouse
│       ├── audio.js         # ZzFX synth sounds (no audio files)
│       ├── juice.js         # shake, hitstop, particles, floating text
│       ├── shots.js         # staged screenshot poses (?shot=)
│       └── random.js        # seeded randomness + vector helpers
└── screenshots/             # 1-cover.jpg, 2-attack.jpg, 3-goal.jpg, 4-fulltime.jpg
```

## Screenshots

The four screenshots are real renders of the game's own code (`?shot=cover|attack|goal|fulltime`), taken in headless Chromium at 1280x720:

1. **cover** — mid-play, the ball travelling toward the Blues' goal, both teams spread, scoreboard 1–0 at 01:36.
2. **attack** — a Red forward's shot with the Blues' keeper diving.
3. **goal** — the celebration: confetti, a waving crowd, the GOAL! banner, Reds 2–1.
4. **fulltime** — the full-time card: result, score, and match stats.

## Tech notes

- Built on [LittleJS](https://github.com/KilledByAPixel/LittleJS) 1.31.4 (vendored, MIT), with a fixed seed (`20261208`) so the cover renders identically on every run.
- All art is procedural (canvas drawing) and all sound is synthesised with ZzFX — no image or audio files, no network request at runtime.
- The game runs offline from static files in a desktop browser.
