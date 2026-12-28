# Ninjas vs Mega Dragons

A co-op, round-based first person shooter that runs in Safari on an iPhone. No install: everyone opens the same link, types a name and plays together.

You start in a boarded-up bunker with a pistol. Skeleton school teachers tear the planks off the windows and climb in. Shooting them earns points, and points buy guns, gates, perks, upgrades and spins of the mystery box. Dragons arrive as the rounds climb, and every few rounds a Mega Dragon does.

## What is in it

- **Ten guns:** G19 Switch (full auto), Talon AR, Longfang (sniper), Dustmaker (shotgun), Hailstorm (minigun), Mamba (SMG), Sandstorm (LMG), Ronin 50 (magnum), Dragonfly (exploding crossbow), Storm Caller (chain lightning).
- **Round 10:** everyone gets a Death Machine and the minigun turret on the tower switches on.
- **Spend points on:** wall guns, the mystery box, three gates, four perk altars and the forge (double damage).
- **Power-ups:** Max Ammo, Insta Kill, Double Points, Nuke, Death Machine.
- **Enemies:** skeleton teachers, Coach Rattle, Headmaster Marrow, pencil sharpener robots, fire, ice, storm and earth dragons, and the Mega Dragon.

## Controls

| | iPhone | Keyboard |
|---|---|---|
| Move, sprint | left thumb, push all the way up | WASD, Shift |
| Look | drag on the right | mouse |
| Fire, aim | red button, crosshair | click, right click |
| Jump, dash | arrows (tap twice to double jump) | Space, C or E |
| Use, buy, rebuild | tap the prompt | F |
| Reload, swap, katana | small buttons | R, Q, V |

## How it is built

- `shared/` is the game itself (rules, map, guns). The same code runs on the server and, for solo, in the browser.
- `worker/` is one Cloudflare Worker. Each room is a Durable Object running the match 20 times a second. It fits the free plan.
- `client/` is the renderer and controls: three.js with its own shaders. Materials are photo scans in texture arrays, bounce light is path traced ahead of time into a small 3D grid, and bodies are posed by code, not canned clips. It lowers sharpness and then lighting by itself when a phone struggles.
- `tools/bake.mjs` builds everything in `assets/` from the scans. You only need it to change the art.

```
npm install
npm test          # rules
npm run dev       # http://localhost:8787
npm run deploy    # needs a Cloudflare login
```

A free Worker holds 3 MB zipped, and the build prints how much is used.

## Credits

Photo-scanned textures, sky and several models are from [Poly Haven](https://polyhaven.com) (CC0). Rendering uses [three.js](https://threejs.org) and [meshoptimizer](https://meshoptimizer.org) (MIT).
