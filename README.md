[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![make.fun rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nusacreativenetwork/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![make.fun reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nusacreativenetwork/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

# Emberfall Tactics — Wardens of the Ashen Vale

A complete turn-based tactics game in the browser: five Wardens cross a
12×9 ash-covered vale in a three-mission campaign, ending at the Vale Gate
against the Ember Warden. Vanilla JavaScript on a 1280×720 canvas, ES
modules, no libraries, no network — every sprite is drawn procedurally and
every sound is synthesized with WebAudio.

## The hook: elemental terrain combos

Positioning is the weapon. The Field Engineer coats the ground in **oil**;
the Pyromancer **ignites** the whole slick and the fire spreads tile to
tile. Foes standing in mirewater are **WET**, so the Stormcaller's chain
lightning leaps farther and hits harder. **Shove** enemies into burning
tiles, ember vents or water. Hills grant +10% hit, +2 damage and +1 bow
range; charwood forest gives −20% to be hit by ranged attacks; flanking a
foe beside an ally adds +15%. Every modifier is named in the damage
forecast before you commit — and a miss tells you exactly why it missed.

## How it plays

- **Per-unit initiative turns** (not side phases): the turn-order bar shows
  who acts next, friend and foe interleaved. Each activation is a move
  (cyan range, gold path preview with cost) plus one action.
- **Five Warden classes**, each with a basic attack, two cooldown
  abilities, and overwatch: Warden Knight (shield wall, sundering shove),
  Longbow Archer (range 2–4, pinning arrow, ember volley), Pyromancer
  (fireball AoE, kindle), Stormcaller (chain lightning, gale shove),
  Field Engineer (oil flask, patch up).
- **Five enemy kinds** with telegraphed intent pills (attack / hunt /
  charge / take cover): Ash Wolf (pack bonus), Hollow Archer, Cinder
  Brute (3×3 slam), Mire Wraith (phase step), and the Ember Warden boss,
  who enrages below half health and calls ash wolves.
- **Campaign**: three missions (Charwood Road → Mire of Embers → the Vale
  Gate), squad wounds carry over with partial healing, and after each
  victory you pick 1 of 3 squad-wide upgrades.
- Enemy AI scores every move × ability × target by expected damage, kills,
  combos, cover and height — the same brain powers `?autotest=1`.

## Controls

Mouse: click blue tiles to move, click red-outlined foes to strike (hover
first for the forecast). Keys: `1–4` abilities, `Tab` turn-order hint,
`Space` end turn, `Esc` cancel/pause, `H` help, `M` mute. `?seed=N`
replays a deterministic battle; `?shot=cover|aoe|campaign|boss` stages
real engine states for screenshots; `?autotest=1` lets the AI play all
three missions and reports JSON.

## Run it

Serve `game/` with any static server and open it in desktop Chrome, e.g.
`python3 -m http.server -d game 8080`. To build the hand-in dossier:
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Source layout (`game/src/`)

| File | Job |
| --- | --- |
| `seeded-random.js` | Deterministic RNG for `?seed=` replays |
| `grid-and-terrain.js` | 12×9 board, terrain rules, tile queries |
| `unit-classes.js` | Five Warden classes, five enemy kinds |
| `campaign-missions.js` | Three mission maps, objectives, upgrades |
| `pathfinding-move-range.js` | Dijkstra move ranges, paths, line of sight |
| `damage-forecast.js` | Named hit/damage modifiers, counter warnings |
| `elemental-combos.js` | Oil ignition, wet conduction, shoves |
| `turn-order-initiative.js` | Per-unit activation order |
| `battle-engine.js` | Battle state, every resolving rule, intents |
| `enemy-ai.js` | Scoring AI for foes and the autotest auto-player |
| `unit-art-silhouettes.js` | Procedural class silhouettes and weapons |
| `canvas-board-renderer.js` | Board, terrain art, overlays, effects |
| `hud-turn-order-bar.js` | Turn bar, forecast panel, all screens |
| `audio-synth.js` | WebAudio synthesized effects |
| `shot-staging.js` | Real engine states behind `?shot=` modes |
| `main.js` | Screens, input, animation, campaign flow |

## Tactics that win

- **Read the forecast before you commit.** Cover, flank and high ground are
  named in the panel; a 75% shot into charwood is a plan, a 45% one is a hope.
- **Oil first, fire second.** Pell slicks the crossing, Iskra ignites it —
  the pack burns where it stands and the fire spreads along the slick.
- **Wet foes conduct.** A wolf standing in mirewater takes Tomas's chain
  lightning at full strength, and the chain jumps to its packmates.
- **Shove is a weapon.** Branna and Pell can push a brute into a vent, a
  fire tile or deep water instead of trading blows with it.
- **Watch the turn bar.** Activation is per-unit by initiative: sometimes
  the winning move is Overwatch, letting the next foe walk into your shot.

MIT licensed — see `LICENSE`.
