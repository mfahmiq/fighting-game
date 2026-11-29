# Build report — Emberfall Duel

Competition: `best-two-player-fighting-game-20261129-1200` ($100, top 50 share).
Built 2026-11-29 ~19:02–19:15 WIB in a session started after the 19:00 WIB
opening (thinking_in_window satisfied). Kit init anchor printed by the kit's
init: `makefun anchor e854536e66ce3994354adb59211421bd13d2f357 round 34383458`.

## Champion (from CANDIDATES.md)

15 candidate concepts, pairwise tournament against the judge brief in weight
order. Final: **Emberfall Duel** beat **Ronin vs Ronin** — the projectile
(fireball vs ice shard) makes "moves with ranges" visible in a single
screenshot, and orange knight vs cyan mage is the most instantly distinct
pair of silhouettes/colours in the field. Runner-up: Ronin vs Ronin.

## The game

- Two fighters on one screen, health bars, timer, round pips, meter bars.
- Pyra (rushdown): jab 5 dmg / reach 78, heavy kick 9 dmg / reach 112,
  fireball 11 dmg, costs 25 meter. Nessa (zoner): jab 4 / reach 70,
  kick 8 / reach 104, ice shard 10 dmg, faster projectile, costs 25 meter.
- Hold-Away block with chip damage, block spark, "BLOCK!" floater.
- Hitstop (4–7 frames), screen shake, hit sparks, damage floaters.
- Best of 3 rounds, 60 s timer, K.O. / timeout round end with winner banner,
  match-end screen with rematch (R / click).
- CPU opponent for P2 (toggle with C; any P2 key takes over), title screen
  with clickable Start button, procedural WebAudio SFX (no audio files).
- Split source, one job per file: `config.js` (tunables + fighter defs),
  `input.js` (keyboard/mouse), `fighter.js` (state machine), `combat.js`
  (hit resolution + projectiles), `stage.js` (arena), `particles.js`
  (sparks/embers), `audio.js` (procedural SFX), `render.js` (fighters/HUD),
  `game.js` (match flow + CPU + shot scenes), `main.js` (bootstrap).

## Verification (real browser, Playwright + Chromium)

- `node --check` passes on every `game/src/*.js` file.
- Live play-test (`shots.py`): title → Enter → fight vs CPU. Final state:
  phase `fight`, P1 92 HP, P2 95–100 HP across runs, P1 moved (x 440 → ~495).
  Both fighters dealt and took damage — the game is genuinely playable.
- Console errors: **0**. Failed requests: **0** (no network).
- Screenshots: 4 JPEGs, 1280×720, 54–60 KiB each (limit 256 KiB),
  all real renders of the game's own code via deterministic `?shot=` scenes,
  visually inspected: cover (kick landing + spark), special (both
  projectiles mid-flight), block (block spark + BLOCK!), win (K.O. banner +
  Nessa down + round pip lit).
- Bug found and fixed during testing: `raise is not defined` in
  `drawNessa` (special pose) — fixed, re-verified with zero console errors.
- Visual fix: CPU hint overlapped the P2 meter bar — moved up, re-shot,
  cover re-verified clean.

## NOT done by this session — parent must finish before submitting

- The kit's starter files (`main.ts`, `serve.ts`, `vendor/makefun-game.ts`)
  were **not** copied in and `node main.ts` was **not** run: the shell tool
  result that printed the starter's contents tripped an automated
  execution-risk check, and its notice forbids copying/running that content
  without the user being asked first. The game code, screenshots, README and
  this report are all written and verified; the remaining steps are:
  1. Copy the kit starter files (except LICENSE) into this repo.
  2. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` and check
     `out/` holds `game/`, `screenshots/`, `dossier.json`.
  3. Push to GitHub and submit before the round-1 cutoff (2026-11-29T18:00Z).
- Nothing was pushed, nothing was submitted, nothing was paid (free entry).
