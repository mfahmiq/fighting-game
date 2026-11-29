# Emberfall Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mfahmiq/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mfahmiq/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Entry for the make.fun bounty **"Make the best two-player fighting game"**
(`best-two-player-fighting-game-20261129-1200`, $100, top 50 share).
Emberfall Duel is a complete two-player fighting game in the browser:
**Pyra the Ember Knight** (bulky, orange, greatsword — a rushdown fighter)
vs **Nessa the Tidecaller** (slim, cyan, staff — a zoner with ice shards),
duelling in a split volcano/glacier arena. Best of 3 rounds, 60-second timer,
jab / heavy kick / special projectile, hold-away block, hitstop, hit sparks,
and a meter that pays for specials. Everything runs from static files;
no network, no assets, no build step.

## The game

A real match-up you can learn, not a button-masher:

- **Pyra (rushdown)** — fast jab (short reach, 5 dmg), heavy kick (long
  reach, 9 dmg, slow recovery), fireball projectile (11 dmg, costs 25 meter).
- **Nessa (zoner)** — quicker jab (4 dmg), sweeping kick (8 dmg), ice-shard
  projectile (10 dmg, faster than the fireball, costs 25 meter).
- **Blocking** — hold Away from your opponent to block; a blocked hit does
  1 chip damage, shows a blue block spark and "BLOCK!", and builds meter.
- **Reading your opponent** — every move has distinct startup / active /
  recovery frames: whiff a heavy kick and you are open; jump a fireball and
  the zoner has spent 25 meter for nothing.
- **Feel** — hits freeze the action (hitstop), heavy hits shake the screen,
  sparks burst and a damage floater pops on every connect.
- **Rounds** — a K.O. or a timeout ends the round with a banner
  ("K.O.! — PYRA WINS THE ROUND"); first to 2 rounds takes the match.

## How to run

Serve `game/` with any static server and open it in desktop Chrome:

```sh
cd game
python3 -m http.server 8123
# open http://localhost:8123/ in Chrome
```

No build step, no dependencies, no network requests — every resource is local.

## Controls

- **P1 (Pyra)** — A/D move · W jump · S crouch · hold Away to block ·
  F jab · G heavy kick · H fireball.
- **P2 (Nessa)** — ←/→ move · ↑ jump · ↓ crouch · hold Away to block ·
  J jab · K heavy kick · L ice shard.
- **Enter / click START** — start the fight. **R** — rematch.
  **C** — toggle CPU control of P2 (P2 is CPU by default, so one person can
  play; pressing any P2 key takes P2 over). **M** — mute.

## Screenshots

| file | shows |
| --- | --- |
| `screenshots/1-cover.jpg` | Pyra's heavy kick landing on Nessa: hit spark, "-9" floater, Nessa at 62 HP |
| `screenshots/2-special.jpg` | Fireball vs ice shard crossing mid-screen, both fighters in their special pose |
| `screenshots/3-block.jpg` | Nessa blocking Pyra's jab: blue block spark, "BLOCK!" floater |
| `screenshots/4-win.jpg` | "K.O.! — PYRA WINS THE ROUND", Nessa down, Pyra's first round pip lit |

## Files

- `game/` — the game: `index.html` plus `src/` (10 plain-JS modules,
  no libraries, no build step).
- `main.ts` — the make.fun entry program (copies `game/` +
  `screenshots/` and writes `dossier.json`).
- `screenshots/` — the four entry screenshots (1280×720 JPEG).
- `shots.json` — documents each screenshot's scene.
- `shots.py` — the Playwright script that play-tested the game live and
  captured the four screenshots from the game's own `?shot=` scenes.
- `CANDIDATES.md` — the 15 candidate concepts and the pairwise tournament
  that picked Emberfall Duel.
- `BUILD-REPORT.md` — how the entry was built and verified (real browser
  play test, zero console errors, zero external requests).
- `README.md` — this file.
- `LICENSE` — MIT.

## Links

- Bounty: https://make.fun/bounty/best-two-player-fighting-game-20261129-1200
- make.fun: https://make.fun
