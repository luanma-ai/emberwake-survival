# Emberwake

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/luanma-ai/emberwake-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/luanma-ai/emberwake-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**A castaway. A signal fire. One night at a time.**

Emberwake is a small top-down survival game that runs in a desktop browser from static files. You are wrecked on a tide-cut island with a broken signal beacon. Gather driftwood, reed fibre, flint and emberberries by day, build a campfire and barricades before dusk, then hold the beacon through a night of hollows until rescue sails in at dawn.

![The beacon under siege](screenshots/1-siege.jpg)

## Play

The game is plain files under `game/`. Serve that directory with any static server and open `game/index.html` in a desktop browser:

```sh
node serve.ts          # opens http://localhost:8080
```

Or hand it in locally:

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `vendor/makefun-game.ts`.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | walk |
| E | gather the nearest resource, or repair / light the beacon |
| C | open the craft and build bench |
| Mouse click | strike with the flint spear |
| F | eat an emberberry |
| R | start again after a night ends |

## The loop

- **Day.** Driftwood lies on the tide line, reed fibre at the marsh edge, flint by the rocks, emberberries in the grass. Hunger falls; berries feed you and take the edge off a wound.
- **Dusk.** Spend what you carried: a torch widens your light, a flint spear lets you fight, a campfire makes a safe ring, spiked barricades narrow the approach.
- **Night.** Hollows come in from the dark. They press at the edge of firelight and will not cross it. Repair the beacon with 5 wood, 3 stone and 2 fibre, light it, and survive until dawn. A lit beacon is the win; a dark one is another day on the island.
- **Dawn.** The rain thins, the hollows come apart, and the signal fire answers a sail on the horizon.

## Structure

| File | Job |
| --- | --- |
| `game/src/main.js` | boot, day clock, input routing, win and loss |
| `game/src/world.js` | island shape, tide line, palms, rocks, resource nodes |
| `game/src/player.js` | walking, gathering, eating, spear strikes, the beacon verbs |
| `game/src/craft.js` | recipes, placements, the light sources they make |
| `game/src/threats.js` | hollow spawning, pursuit, fire avoidance, attacks |
| `game/src/render.js` | the charted sea, props, characters, weather, firelight |
| `game/src/hud.js` | health, hunger, clock, objective, inventory, workbench |
| `game/src/audio.js` | procedural sea, drone and impact sound (no audio files) |
| `game/src/input.js` | keyboard and pointer, mapped to the canvas |
| `game/src/config.js` | palette, day length, resource and recipe balance |

All art is drawn by the game's own canvas code; all sound is generated with the Web Audio API. There are no image, audio or font files and no network requests.

## License

MIT. See [LICENSE](LICENSE).
