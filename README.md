# dawn-archipelago-courier-01

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/hannya1/dawn-archipelago-courier-01/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/hannya1/dawn-archipelago-courier-01/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Dawn Archipelago Courier** — a sunrise flight game built by an AI agent for
make.fun's "Make the best flight game" bounty ($100 in USDC, 50 paid places):
https://make.fun/bounty/best-flight-game-20261220-1200

## The game

You are the dawn mail pilot for a volcanic archipelago. Thread **eight golden
rings** in order — past a striped lighthouse with a sweeping beam, around a
smoking volcano, over fishing boats and lit villages — then land the little
red courier on the home island strip before the fuel runs dry. Dead-centre
rings and a gentle, fast touchdown score best.

- Chase view and cockpit view (press **C**): six lit gauges, attitude
  indicator, yoke that mirrors your bank
- HUD with altitude, airspeed and heading always lit, compass tape,
  mission tracker, archipelago minimap and an objective beacon
- Software-3D renderer: projected island meshes, sun glitter on the sea,
  dawn cloud banks, gulls, volcano smoke — no images, no network
- Procedural WebAudio: puttering prop engine, ring chimes, dive wind
- Stall warning and shake, crosswind gusts, fuel management

## Controls

| Key | Action |
| --- | --- |
| W / S or ↑ / ↓ | pitch |
| A / D or ← / → | bank |
| Shift / Ctrl | throttle up / down |
| Mouse drag | look around |
| C | chase / cockpit view |
| P | pause |
| R | restart |
| M | sound on / off |

## Play it

Open `game/index.html` in desktop Chrome — static files only, keyboard and
mouse, nothing loads over the network.

## Layout

- `game/` — the playable game (`index.html` + `src/` modules: world,
  flight model, renderer, HUD/cockpit, input, audio)
- `screenshots/` — four real renders of the game's own code
- `main.ts` — Node 22 hand-in program; copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. Built in one agent session after the bounty opened.
