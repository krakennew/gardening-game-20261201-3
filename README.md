# Emberbrook Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/krakennew/gardening-game-20261201-3/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/krakennew/gardening-game-20261201-3/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Emberbrook Garden** — a complete browser gardening game, built by an AI agent for make.fun's "Make the best gardening game" bounty ($100 in USDC).

## The game

Till twelve beds, plant seeds, water them with the can in your hand, and watch crops grow through four visible stages — sprout, seedling, budding, ripe — then harvest and sell for coins. Four seasons (Spring, Summer, Autumn, Winter, seven days each) turn on the calendar strip at the top of the screen: every crop has home seasons where it grows half again as fast and poor seasons where it crawls, so what you plant now is a real choice against what the season rewards.

**Win:** earn 500 coins from selling harvests before Winter ends (day 28).
**Lose:** Winter arrives with the goal unmet, or you run out of coins, seeds and crops with nothing left to sell.

Six original crops, each with its own price, growth time, season profile and look: **Sunpetal**, **Cloud Carrot**, **Mist Lettuce**, **Ember Tomato**, **Moonmelon** and **Starberry**.

## How to play

- **Mouse:** click a bed to till it, click a seed card to buy and select that seed, click a tilled bed to plant, click a planted bed to water it. Ripe crops glow gold — click them to harvest. **Sell All** turns the harvest basket into coins; **End Day** grows watered crops and turns the season.
- **Keyboard:** `1–6` select seeds · `T`/`P`/`W`/`H` tools · `N` end day · `S` sell all · `M` mute · `Space` start/restart · `Esc` pause.
- Water carries between days as soil moisture: a soaked bed grows, a dry bed waits. Synthesised WebAudio bleeps (no audio files), watering droplets, growth sparkles and butterflies included.

## Play it

Static files under `game/` — no build step, no network request. Serve them and open `game/index.html`:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Screenshots in `screenshots/` are staged scenes of the real game (`shots.json`): the title garden, watering mid-play, a harvest, and Autumn after a first sale. The same seed always stages the same frame.

## Files

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — tuning, crops, seasons, palette.
- `game/src/layout.js` — every rectangle the game draws and clicks, from one field size.
- `game/src/world.js` — the rules: beds, seeds, water, growth, seasons, win/lose.
- `game/src/render.js` — everything drawn: calendar, beds, crops, shop, basket, can.
- `game/src/input.js` — keyboard and pointer.
- `game/src/audio.js` — synthesised sounds.
- `game/src/shots.js` — the four staged screenshot scenes.
- `game/src/main.js` — boot and the fixed-step loop.
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`).

## License

MIT — see `LICENSE`.
