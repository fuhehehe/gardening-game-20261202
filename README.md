# 🌻 Sunnypatch Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/fuhehehe/gardening-game-20261202/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/fuhehehe/gardening-game-20261202/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A tiny, original gardening game for the [make.fun "Make the best gardening game" bounty](https://make.fun/c/best-gardening-game-20261201-2200) ($100). Plant seeds, water them, harvest ripe crops and sell them before the season turns — across spring, summer, autumn and winter.

## How to play

- **Mouse:** click a plot to plant, water or harvest. Click a seed row (or press **1–5**) to pick a seed, **C** for the watering can, **X** for the shovel.
- **Watering:** watered soil stays damp for days and carries growth overnight. A thirsty crop out of season withers after 2 dry days.
- **Seasons:** crops grow twice as fast — and sell for +50% — in their favourite season. Each season has a coin goal to meet before it turns.
- **Energy:** every day gives you 12 energy. Spend it well, then press **Space** to sleep and let the garden grow.
- **Endless mode:** the garden keeps growing as long as you do. **P** pauses, **H** shows help, **M** toggles sound (all sounds are synthesized live with WebAudio — no audio files).

### The crops

| Crop | Days | Seed | Sells for | Loves |
| --- | --- | --- | --- | --- |
| Amber Carrot | 3 | 🪙2 | 🪙6 | Spring / Autumn |
| Sun Tomato | 4 | 🪙3 | 🪙10 | Summer |
| Golden Sunflower | 4 | 🪙3 | 🪙11 | Summer |
| Ruby Berry | 5 | 🪙4 | 🪙14 | Spring |
| Moon Pumpkin | 6 | 🪙5 | 🪙18 | Autumn |

## Run it locally

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static server — the game is plain
static files, works offline in desktop Chrome, and makes zero network
requests. Screenshot scenes: `?shot=start|play|harvest|season`.

## Layout

- `game/index.html` + `game/src/` — the game, hand-written canvas, no libraries
  - `config.js` — crops, seasons, layout and economy
  - `garden.js` — garden state and rules (plant / water / harvest / days / seasons)
  - `render.js` — all drawing: beds, plants at every stage, HUD, overlays
  - `input.js` — mouse and keyboard
  - `audio.js` — WebAudio sound effects, synthesized live
  - `shots.js` — deterministic staged scenes for `?shot=`
  - `main.js` — game loop and wiring
- `screenshots/` — real renders of the game (see `shots.json`)
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see [LICENSE](LICENSE).
