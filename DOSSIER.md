# DOSSIER — EMBER CLASH

A complete, original two-player fighting game that runs in a desktop browser
from static files, with no network request. Built for make.fun's
“Make the best two-player fighting game” bounty
(`best-two-player-fighting-game-20261129-1200`).

## The game

EMBER CLASH is a one-screen, one-round arena duel at sunset. Kaze the Ember
Ronin (Player 1, left, crimson) faces Mira the Tide Warden (Player 2, right,
teal) on a floating stone arena over the sea, under a torii gate and drifting
petals and embers. The round lasts 60 seconds: a K.O., or more health left
when the clock hits zero, takes the round, and the winner's panel names the
finishing move and the final health.

## What makes it a fighting game

- **Two fighters on one screen**, sharing one keyboard, always facing each
  other, with walk, jump, guard, hitstun, blockstun, knockback and a
  knockdown pose for the loser.
- **Health bars** (angled, with a low-health pulse) and a **super meter**
  under each one; landing hits builds meter, and at half a meter the
  special is ready (the bar turns gold and reads SPECIAL READY).
- **Moves with different ranges**, each with its own startup, active frames
  and recovery, so spacing matters:
  - Jab — range 78, 5 damage, fast.
  - Kick — range 112, 9 damage.
  - Roundhouse — range 138, 13 damage, launches the foe, slow to recover.
  - Special — a projectile (Ember Wave / Tide Surge) that crosses the whole
    arena, 14 damage, costs half a meter; it can be guarded for chip damage.
- **A round that ends with a winner**: K.O. banner with slow-mo hit-stop and
  screen shake, the loser flat on the stones, the winner's fist raised, and
  a results panel with the finishing move, the health recap and a rematch
  prompt. A timeout ends on health; an exact tie is a draw.
- **Feel**: hit sparks, dust, damage numbers, screen shake, hit-stop,
  synthesized WebAudio sounds (no audio files), pause, rematch and mute.

## Controls

- Player 1 (Kaze): A/D move, W jump, S guard, F jab, G kick, H roundhouse,
  J special.
- Player 2 (Mira): ←/→ move, ↑ jump, ↓ guard, Numpad 1 jab, Numpad 2 kick,
  Numpad 3 roundhouse, Numpad 0 special (Comma / Period / Slash / Quote work
  too, for keyboards with no numpad).
- Both: Enter or click to start, P pause, R rematch, M mute.

## How it is built

- `game/index.html` + `game/src/`: plain ES modules, no library, no
  network. `config.js` holds every tuning number and colour;
  `input.js` reads both players' keys; `world.js` is the deterministic
  fixed-step simulation (fighters, moves, projectiles, particles, the round
  clock); `render.js` draws the sunset arena and the vector fighters from
  the simulation state; `audio.js` synthesizes every sound with WebAudio;
  `shots.js` stages the screenshots; `main.js` runs the loop.
- The simulation is deterministic given a seed and a pad script: the
  screenshots are real frames of real fights, not composites.
- `main.ts` copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.
- `serve.ts` serves `game/` locally for play-testing.

## Screenshots

Four real renders of the game's own code, under `screenshots/` (first by
name is the cover). Each is staged by opening the game with a query
(`shots.json` maps names to queries); the scene plays forward from a fresh
world with seed 1 and holds the frame:

- `1-fight.jpg` — mid-fight: Mira's roundhouse lands on Kaze, damage number
  up, both health bars dented (the cover).
- `2-special.jpg` — Kaze's Ember Wave mid-flight as Mira guards, both
  meters reading SPECIAL READY.
- `3-ko.jpg` — the K.O. panel: Kaze wins the round, Mira down on the stones,
  health recap 100–0.
- `4-title.jpg` — the title screen with both fighters' cards and the
  controls.

## Verification

- `node serve.ts`, open http://localhost:8080 (or open `game/index.html`
  directly): press Enter to fight; both players' keys work; a round ends in
  a K.O. or a timeout win, and Enter starts a rematch.
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes
  `out/dossier.json` with no refusal.
- Screenshots are 1280×720 JPEG, each under 256 KiB; the game makes zero
  network requests (no external fonts, images or libraries).

## Originality

Every name, character, move, piece of art and sound in the game is original
work made for this entry. No commercial game's characters, art, music or
names are used.
