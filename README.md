# 🍊 Neon Orchard Grand Prix — 32 tracks · 8 cups · 36 racers · 24 karts · 18 items · 6 modes

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/DeBu9/neon-orchard-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/DeBu9/neon-orchard-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer for [make.fun](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
(*Make the best kart racer game*). Twelve karts on the grid, item boxes on every
straight, drift boosts through every hairpin — and a finish line you can cross first.

![12 karts on the grid at the finish line](screenshots/1-grid.jpg)

## The orchard, by the numbers (all generated and counted in code)

- **32 tracks** in **8 cups** (Blossom, Harbor, Amber, Aurora, Ember, Bamboo, Sugar,
  Starlight), each a seeded closed spline with its own biome, corners and lap count
- **36 racers** with distinct colours, skill, aggression and drift habits, and
  **24 karts** with real speed / acceleration / handling / weight stats
- **18 items**: Pepper Boost, Triple Pepper, Bubble Shield, Melon Peel, Peel Trio,
  Seeker Seed, Seed Storm, Comet Star, Storm Bell, Coin Magnet, Gale Feather,
  Ink Squid, Harbor Horn, Pumpkin Bomb, Ghost Lantern, Paper Wings, Anchor Drop
  and Rainbow Ribbon — weighted by race position, so comebacks are always on
- **6 modes**: Grand Prix (4 tracks, cup points), Single Race, Time Trial (with a
  saved best ghost), Balloon Battle, Elimination and Daily Seed
- Every track carries **24 item boxes, 60 coins, 10 boost pads and 8 hazards**,
  a 12-kart starting grid, live standings, a minimap and a lap counter

Counts are computed from the catalogue in `game/src/data.js` (`COUNTS`) and shown
live in the game's menu — nothing is inflated.

## How to play

Pick a mode, a track, your racer and your kart on the menu, then hit START RACE.
**WASD / arrows** drive, **Shift** drifts (release for a charged boost), **E** or a
mouse click uses your item, holding the mouse steers toward the pointer, **R**
respawns on the racing line and **Esc** returns to the menu. Item boxes roll a
position-weighted item; coins, boost pads and shortcuts reward brave lines, while
oil, mud and off-road grass punish sloppy ones.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot scenes: `?shot=grid`, `?shot=menu`, `?shot=race`, `?shot=finish`
(see `shots.json`).

## Layout

- `game/index.html` — page shell and styling
- `game/src/data.js` — procedural catalogue: cups, tracks, racers, karts, items, modes
- `game/src/track.js` — seeded spline geometry, grid slots, progress/lap location
- `game/src/main.js` — race state, kart physics, drift, AI drivers, items, modes
- `game/src/render.js` — menu atlas, track/kart rendering, HUD, minimap, podium
- `game/src/audio.js` — WebAudio synth (engine, boosts, jingles, fanfare)
- `game/src/shots.js` — deterministic screenshot staging
- `main.ts` — make.fun entry program: copies `game/` + `screenshots/` to the output
  and writes `dossier.json` via the vendored `vendor/makefun-game.ts`

MIT licensed. Built for make.fun.
