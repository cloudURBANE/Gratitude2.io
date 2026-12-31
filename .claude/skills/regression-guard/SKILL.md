---
name: regression-guard
description: How to change Ninjas vs Mega Dragons without breaking what already works. Use before ANY code change, before undoing or merging earlier work, and before every push or deploy - above all for shooting, hits, sound, movement, the network, lifts and characters.
---

# Do not break what works

On 30 December 2026 a commit that put Zenith City's old art back also deleted seven methods of `View` (`tracer`, `impact`, `blood`, `bolt`, `slam`, `zone`, `normal`) that `shoot()` still called. The first shot threw an error before the sound, the hit and the message to the room. So guns were silent, hits did nothing, and after some ninety bad frames the page reloaded itself. All 156 rules tests passed: none of them loaded the page, and the bundler does not notice a missing method on an object. It went live that way. Every rule below comes from that day.

## Before you change something

1. Find everybody who uses it: search for the name in `client/`, `shared/`, `worker/`, `tools/` and `test/`, for all maps. `client/zenith.js` and `client/school.js` stand in for `scenery.js`, `shared/zenith.js` and `shared/school.js` for `world.js`.
2. Going back to an older version is a change like any other. Never paste an old file over a newer one: take back only the lines meant, because later fixes live in the same files.
3. Read your own diff for what it takes away: `git diff | grep '^-'`. Every method, export, field and message that vanished needs an answer to "who called this?".

## While you change it

- **What counts comes first, what decorates comes last.** In `shoot()` and everywhere like it: rules, damage and the message to the room, then sound, then effects. A broken spark must never cost a hit.
- **Rules live in `shared/`.** The room and solo play run the same `Game`. New `KINDS` go at the end of the list, never in between, and so do new fields in a network row.
- **Every fault gets a test that fails without the fix.** Check that it does: undo the fix, see it fail, put it back.
- Never skip, delete or loosen a test to get through. If the design really changed, write down in the test what must hold now, at least as strictly.

## Before you push

`npm run check` runs all of this. Nothing is finished until all of it passes:

| Step | What it catches |
|---|---|
| `npm test` | the rules; `contract.test.mjs` finds calls to methods that do not exist; `net.test.mjs` bad lines; `ride.test.mjs` the lift; `move.test.mjs` walking and blows |
| `node tools/build.mjs` | bundling, missing exports, the size limit |
| `node tools/smoke.mjs` | plays every map in a real browser: loads, shoots, must hit, must stay free of errors |
| `node tools/layout-check.mjs` | buttons on every screen size |
| `node tools/looks-check.mjs` | the shaders of High and Ultra compile and the picture is not empty |

Then look at it. `game-quality` says how. `node tools/tour.mjs` takes pictures of places, `node tools/cast.mjs` of characters; its `strip` look shows a movement in eight steps.

## Before it goes live

- Only with the owner's yes, and only with `npm run deploy`. It refuses while anybody is playing, because a deploy cuts every connection and reloads every page. Do not use `DEPLOY_NOW=1` to save time.
- Afterwards run `node tools/smoke.mjs` once more on what you deployed and say plainly what was not tested, for example a real iPhone.

## Places that break easily

- **Network** (`shared/sim.js`, `worker/index.js`, `client/net.js`, `client/smooth.js`). Friends and enemies are drawn a little in the past, on a clock that follows the slowest usual packet. Do not draw them from "the newest packet" and do not fix the delay to a number. A stamp goes out with each packet and comes back; a phone that lags gets fewer pictures of the world but never misses an event. Do not make the room wait for storage before it sends.
- **Lifts and gates** (`shared/rides.js`, `shared/space.js`, `client/rides.js`). The rules and the drawing read the same position from the same clock. The lift moves before its riders do. A collider with `need` is there only while its door is open; both the walls and the walkable floor must know about it. After any change ride it, jump in it, and try to get in while it moves.
- **Characters** (`tools/bake/staff.mjs`, `tools/bake/ninja.mjs`, `client/horde.js`). The staff share 24 bones and one set of movements, the ninja has 15. Rebuild into all three maps: `node tools/patch.mjs <names>`, then the same with `MAP=frostbell` and `MAP=zenith`. A pattern that runs round a sleeve must meet itself, or a gap opens. The pose must agree with the rules: the wind-up lasts as long as the warning.
- **Sound.** iPhones start silent until the first touch. If a gun is silent, look for an error thrown before the sound, not at the sound.

## When something is reported broken

Reproduce it in the real page first (`tools/smoke.mjs` is the quickest start), read the console, and compare the live `game.js` with your build to know which version is broken. Then `git log -S'<name>'` finds the commit that lost it. Say what caused it, in plain words.
