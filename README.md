# Aurelia Drift — a deep-space survey

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/baburousaburo-a11y/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/baburousaburo-a11y/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Command the survey vessel SSV Kestrel through the Aurelia star system: thrust with real drift, scan planets and relic sites to reveal their resources, hold still to survey them, and mind your fuel — the outer dark pays best and costs the most to reach. Survey all 7 planets and 3 deep-space sites to complete the mission. A complete, original space exploration game that runs offline in a desktop browser from its own static files.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

Or serve the folder directly, for example `npx serve game` or `python3 -m http.server` from inside `game/`.

## Controls

- **WASD / arrow keys** — thrust (the ship drifts; fuel burns while thrusting)
- **Q** — scan: a pulse reveals planets and sites in range
- **E** — survey: hold still near a body to claim its resource
- **Click a planet** — set a course; a dashed nav line shows the distance
- **Mouse wheel** — zoom
- **R** — restart

## The game

- 7 planets (Veyra, Talos, Mirelle, Keth, Sarn, Ostrum, Nyx), each with its own resource, value and look — including ringed giant Keth and the dark relic world Nyx
- 3 deep-space sites: Helios Station (dock to refuel), the derelict SS Meridian, the Anomaly, and Comet Ilya
- An asteroid belt, a parallax starfield, nebulae, and a live system map
- Fuel that makes every route a decision, a mission clock, credits, and a mission log of everything found
- A survey rating (C to S) when the mission is complete — or a stranded ending when the fuel runs out

## Layout

- `game/` — the playable game (plain HTML + ES modules, no network requests)
- `game/src/` — one file per job: `config.js`, `random.js`, `world.js`, `input.js`, `physics.js`, `scan.js`, `log.js`, `render.js`, `shots.js`, `main.js`
- `screenshots/` — three real renders of the game (title, mid-flight survey, mission complete)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny static server for local play
- `shots.json` — the three screenshot setups (`?shot=start|play|end&seed=1`)

## Entry

Built for the [make.fun bounty: Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200) — top 50 share $175.

Optional: earn referral rewards, a second way to make money — [join make.fun with my referral link](https://make.fun/r/6ednwhen).
