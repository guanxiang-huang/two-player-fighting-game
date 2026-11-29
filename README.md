# two-player-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/guanxiang-huang/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/guanxiang-huang/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

EMBER CLASH: a two-player arena fighting game for one screen. Kaze the Ember Ronin faces Mira the Tide Warden on a floating stone arena at sunset — health bars, ranged moves (jab, kick, roundhouse, special projectile), guard, jump, and one 60-second round that ends in a K.O. or a win on health.

## Run it

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: the game is plain static files, and its sounds are synthesized live with WebAudio.

## How to play

Two players share one keyboard and one screen. Press Enter (or click) to start; the round is 60 seconds, and the first K.O. — or more health left at 0:00 — wins.

|  | Player 1 — KAZE | Player 2 — MIRA |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Guard | S | ↓ |
| Jab (short range, fast) | F | Numpad 1 (or ,) |
| Kick (mid range) | G | Numpad 2 (or .) |
| Roundhouse (long range, hard) | H | Numpad 3 (or /) |
| Special (fireball / wave, costs half a meter) | J | Numpad 0 (or ') |
| Pause / rematch / mute | P / R / M | P / R / M |

Landing hits builds the super meter (shown under each health bar); at half a meter the special is ready. Guarding blocks a hit for small chip damage. Every move has its own range, startup and recovery, so spacing matters: the jab is fast but short, the roundhouse reaches far but leaves you open.

## Screenshots

The four screenshots under `screenshots/` are real renders of the game's own code, staged deterministically: open `game/index.html?shot=fight&seed=1` (or `special`, `ko`, `title`) in a browser and the game plays that scene forward from a fresh world and holds the frame. `shots.json` lists each shot and its query.

## Layout

- `game/` — the playable game as static files: `index.html` plus `src/` (config, input, world simulation, canvas renderer, screenshot staging, synthesized audio, main loop)
- `screenshots/` — the four staged screenshots (the first by name is the cover)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's vendored library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `serve.ts` — a tiny static server for local play (`node serve.ts`)

---

<sub>Entered on [make.fun](https://make.fun/?ref=macxqxbm&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
