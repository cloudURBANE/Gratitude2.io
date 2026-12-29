# Ninjas vs Mega Dragons

A co-op, round-based first person shooter that runs in Safari on an iPhone. No install: everyone opens the same link, types a name and plays together.

You start in a boarded-up bunker with a full-auto pistol. Skeleton school teachers tear the planks off the windows and climb in. Shooting them earns points, and points buy guns, gates, perks, upgrades and spins of the mystery box. Dragons arrive as the rounds climb. Rounds 5, 15, 25 are robot swarms, and rounds 10, 20, 30 bring a Mega Dragon.

## What is in it

- **Ten guns:** G19 Switch (full auto), Talon AR, Longfang (sniper), Dustmaker (shotgun), Hailstorm (minigun), Mamba (SMG), Sandstorm (LMG), Ronin 50 (magnum), Dragonfly (exploding crossbow), Storm Caller (chain lightning).
- **Round 10:** everyone gets a Death Machine and the minigun turret on the tower switches on.
- **Spend points on:** wall guns, the mystery box, three gates, four perk altars and the forge (double damage).
- **Power-ups:** Max Ammo, Insta Kill, Double Points, Nuke, Death Machine.
- **Elder Ice Dragon:** a boss made for the coming ice map. Until that map exists it visits rooms named `ICE` (also `ICE2`, `ICE3`...) in round 1 and every fifth round after. Anyone with the link `?room=ICE` joins the same fight.
- **Enemies:** Mr. Tweed and Ms. Chalk (teachers), Coach Rattle (fast), Headmaster Marrow (big, throws chalk globes), Sharpeners (little robots), fire, ice, storm and earth dragons, and the Mega Dragon.

## Maps

- **The bunker**, the original: `/`
- **Frostbell**, a snowed-in school at night with two giant dragons: `/frostbell/`. Same title, same names, colors and room codes, up to four players. You start with the Glock 19 switch; the katana is your second weapon. It needs internet and about 60 to 95 MB the first time.

## Controls

| | iPhone and iPad | Keyboard |
|---|---|---|
| Move, sprint | left thumb, push past the ring to run | WASD, Shift |
| Look | drag on the right, also while holding FIRE | mouse |
| Fire, aim | red button, crosshair button | click, right click |
| Jump, dash | arrow up, double chevron | Space, C or E |
| Use, buy, rebuild | the pill that appears next to FIRE | F |
| Reload, swap | tap the magazine, tap the gun name | R, Q |
| Katana | tap the gun name to draw it, or the blade button when something is close | 2, or V |

After one visit with internet the whole game is saved on the phone, so it opens and plays solo without a signal. Rooms with friends need internet. `node tools/offline-check.mjs` proves it, also with a stuck, lying or half-updated server.

Pause has three ways to shoot (Easy, Standard, Pro), a left-handed layout and "Move my buttons". Gamepads work too.

## How it is built

- `shared/` is the game itself (rules, map, guns). The same code runs on the server and, for solo, in the browser.
- `worker/` is one Cloudflare Worker. Each room is a Durable Object running the match 20 times a second. It fits the free plan.
- `client/` is the renderer and controls: three.js with its own shaders. Materials are photo scans in texture arrays, bounce light is path traced ahead of time into a small 3D grid, and bodies are posed by code, not canned clips. It lowers sharpness and then lighting by itself when a phone struggles.
- `maps/frostbell/` is the Frostbell map: its own renderer (Babylon.js), served as plain files from the KV store. Its rooms (`shared/relay.js`, `FrostRoom` in the Worker) only pass messages; the first player's device runs the infected and dragons, and another takes over if it drops out. Its art comes from `tools/frostbell/`. `node tools/frostbell/coop-check.mjs` plays it with two browsers.
- `tools/bake.mjs` builds everything in `assets/` from the scans. You only need it to change the art.

```
npm install
npm test          # rules
npm run dev       # http://localhost:8787
npm run deploy    # needs a Cloudflare login
```

A free Worker holds 3 MB zipped, and the build prints how much is used. The intro film, large icon, link card and everything in `maps/` live in a KV store instead; `npm run deploy` uploads them first.

Where things are solid is decided in `shared/world.js`; the cliff outline and the height of everything dragons must fly over are measured from the drawn models by `node tools/cliffs.mjs` (run it after moving scenery). `shared/sky.js` holds the few places where a dragon may land. Every sound is made in code, mostly in `client/grit.js`.

The Elder Ice Dragon lives in `shared/frost.js` (its attacks) and `client/frost.js` (its body, grown in code from the dragon sculpt, so it costs almost no download). A new map switches it on with `new Game(random, true)`.

Agents working on this game must read `.claude/skills/game-quality/SKILL.md` first.

Useful tools: `node tools/patch.mjs <model>` rebuilds single models without the scans, `node tools/layout-check.mjs` checks the controls on every screen size.

## Credits

Photo-scanned textures, sky and several models are from [Poly Haven](https://polyhaven.com) (CC0). Rendering uses [three.js](https://threejs.org) and [meshoptimizer](https://meshoptimizer.org) (MIT).
