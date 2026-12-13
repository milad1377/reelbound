# Reelbound — Deep-Sea Fishing Roguelite

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/milad1377/reelbound/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/milad1377/reelbound/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

An entry for the make.fun bounty **"Make the best fishing game"**
([best-fishing-game-20261213-1200](https://make.fun/c/best-fishing-game-20261213-1200)).
Seven days, three waters, one legend: meet each day's coin quota, upgrade your
tackle, and work your way from the sunny Shallows down to the Abyss, where the
Crown Leviathan waits.

## Play

No build step, no network, no assets — plain static files:

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser. (Any static file
server pointed at `game/` works just as well.)

## How to play

- **Aim** with the mouse or `←` / `→`. **Hold** `Space` (or mouse / touch) to
  charge the cast, **release** to throw. Landing in the golden power band
  hits a ★ hot spot where rarer fish circle.
- **Wait** for the bobber to dive (nibbles are just teasing), then **tap fast**
  to hook.
- **Fight**: hold to reel, release to ease off. Keep the tension needle in the
  green — max it out and the line snaps, let it go slack and the fish slips
  the hook. Read the fish: **surges** punish holding, **dashes** punish
  letting go, **tired** windows reward a hard reel. The legendary Crown
  Leviathan enrages at half distance.
- **Progress**: catches pay coins and fill the catch log. Spend coins in the
  tackle shop on rod, line, lure and boat light — each tier changes the cast,
  the safe zone, the rare odds, or opens the Abyss.
- **The season**: 10 casts a day, a rising daily quota, seeded daily weather
  (calm / windy / stormy). Miss a quota and the season ends; meet all seven
  and you win. Progress saves in `localStorage`.
- Keys: `S` shop, `L` catch log, `P`/`Esc` pause, `M` mute, `1`–`3` switch
  fishing spot. Mouse and touch play everything one-handed.

## What's inside

- 3 fishing spots (Shallows / Coral Reef / the Abyss), each with its own
  palette, scenery and species table, unlocked by total weight landed.
- 12 original species from common to legendary, each drawn distinctly on
  canvas (stripes, spots, scales, spines, glow-lures, star charts, a crown).
- Layered canvas water: dawn-to-dusk sky, parallax hills, god rays, kelp,
  coral, glowing abyss vents, splash/bubble/sparkle particles, screen shake.
- Fully synthesized WebAudio sound — cast, splash, bite, reel clicks, line
  strain, snap, coin and fanfare. Zero audio files, zero external requests.
- Source split by job under `game/src/`: `config.js` (species/zones/gear
  tables), `state.js` (save + progression), `fight.js` (bite odds + tension
  duel), `fish-art.js`, `render-water.js`, `ui-panels.js` (HUD/shop/log),
  `audio.js`, `shots.js`, `main.js` (state machine + input).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` via the vendored make.fun
library. Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
