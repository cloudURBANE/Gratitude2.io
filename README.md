# Ninjas vs Mega Dragons

A co-op, round-based first person shooter that runs in Safari on an iPhone. No install: everyone opens the same link, types a name and plays together.

You start in a boarded-up bunker with a full-auto pistol. Skeleton school teachers tear the planks off the windows and climb in. Shooting them earns points, and points buy guns, gates, perks, upgrades and spins of the mystery box. Dragons arrive as the rounds climb. Rounds 5, 15, 25 are robot swarms, and rounds 10, 20, 30 bring a Mega Dragon.

## What is in it

- **Sixteen guns:** G19 Switch (full auto), Talon AR, Longfang (sniper), Dustmaker (shotgun), Hailstorm (minigun), Mamba (SMG), Sandstorm (LMG), Ronin 50 (magnum), Dragonfly (exploding crossbow), PPSh-41, M1 Garand, AKM, Voyageur (double-barreled shotgun).
- **Three wonder weapons**, only from the mystery box: Storm Caller (chain lightning), November Gale (a front of air that throws everything in front of you) and Lodestone (a lump of hot ore that drags them in and crushes them). Every gun has its own name once it is forged.
- **Round 10:** everyone gets a Death Machine and the minigun turret on the tower switches on.
- **Spend points on:** wall guns, the mystery box, three gates, four perk altars and the forge (double damage).
- **Power-ups:** Max Ammo, Insta Kill, Double Points, Nuke, Death Machine.
- **Elder Ice Dragon:** the boss of Frostbell. On the bunker map it visits rooms named `ICE` (also `ICE2`, `ICE3`...) in round 1 and every fifth round after. Anyone with the link `?room=ICE` joins the same fight.
- **Enemies:** Mr. Tweed and Ms. Chalk (teachers), Coach Rattle (fast), Headmaster Marrow (big, throws chalk globes), Sharpeners (little robots), fire, ice, storm and earth dragons, and the Mega Dragon.

## Maps

- **The bunker**, the original: `/`
- **Frostbell**, an abandoned school in the mountains in deep winter: `/frostbell/`. The same game on another map: classrooms, library, dormitory, great hall, refectory, infirmary and bell tower on two floors, with a vault underneath. You fight indoors for nine rounds with the yard locked and only seen through the windows. In round 10 the great doors, the gate and the breach give way and the Elder Ice Dragon waits outside. After that dragons keep the yard, and every tenth round has a boss, the Elder and the Mega Dragon in turn. It needs internet and about 7 MB the first time.
- **What each Frostbell room is remembered by:** the old wyrm's skeleton hung over the great hall, a young one over the classroom's lesson, two stone keepers in the chapel, the library's orrery, the frozen breath through the refectory wall, the great bow on the overlook, and a covered bridge over the yard from the library's upper floor to the ward, which can be bought open at either end. They are built in `tools/school/wonders.py`.
- **Zenith City**, downtown Duluth, Minnesota, on the night after a snowstorm: `/zenith/`. The biggest map, on three levels round the Gateway Tower at Superior Street and Sixth Avenue West. High: the fourteenth floor and the roof. Main: the lobby, the community room, the beauty parlor, Superior Street and the avenue down the hill. Below: the garage and boiler room, the steam tunnels, and the buried saloon street of the old Bowery that the parking lot has sunk into. Turn on the power in the boiler room and the elevator runs to the fourteenth floor (250 points); from the roof the painters' stage goes down the outside wall. Dragons come from round 7, a boss every ten rounds, and the turret stands on Superior Street. It needs internet the first time.
- **What is real in Zenith City:** the tower, its two offset slabs, colors and lettering, the streets and what stands round them, the sinking lot over the old Bowery and the steam tunnels follow photographs and newspaper reports. Round them stand the library, the Depot, I-35, the arena, the aquarium, the Aerial Lift Bridge, downtown and the hillside, each where it stands in Duluth but simplified. The rooms inside, the tunnels' course and the cavern are made up.
- **The wire** (Frostbell only): aim at a wall, beam or ceiling and hold the button to be pulled there; let go to keep your speed. It cannot pass through a wall or a shut door.

## Controls

| | iPhone and iPad | Keyboard |
|---|---|---|
| Move, sprint | left thumb, push up to the arrows to run | WASD, Shift |
| Look | drag on the right, also while holding FIRE | mouse |
| Fire, aim | red button, crosshair button | click, right click |
| Jump | arrow up, twice for a double jump | Space |
| Wire (Frostbell) | the hook button | E |
| Use, buy, rebuild | the pill that appears next to FIRE | F |
| Reload, swap | tap the magazine, tap the gun name | R, Q |
| Katana | the blade button, lit when something is close; tap the gun name to keep it in hand | 2, or V |

After one visit with internet the whole game is saved on the phone, so it opens and plays solo without a signal. Rooms with friends need internet. `node tools/offline-check.mjs` proves it, also with a stuck, lying or half-updated server.

Pause has three ways to shoot (Easy, Standard, Pro), a left-handed layout and "Move my buttons". Gamepads work too.

## How it is built

- `shared/` is the game itself (rules, map, guns). The same code runs on the server and, for solo, in the browser.
- `worker/` is one Cloudflare Worker. Each room is a Durable Object running the match 20 times a second. It fits the free plan.
- `client/` is the renderer and controls: three.js with its own shaders. Materials are photo scans in texture arrays, bounce light is path traced ahead of time into a small 3D grid, and bodies are posed by code, not canned clips. It lowers sharpness and then lighting by itself when a phone struggles.
- Frostbell is the same client and the same rules built a second time with `shared/school.js` (its rooms, doors, stairs, rounds) in place of `shared/world.js`, and `client/school.js` in place of `client/scenery.js`. Its files come from the KV store, and its rooms run in the `FrostRoom` object (Zenith City's in `ZenithRoom`).
- `tools/school/` models that map in Blender's Python and `node tools/school.mjs` bakes it into `maps/frostbell/` (add `quick` to keep the last light, `solid` for the walls only). `node tools/tour.mjs out.png "x,y,z,yaw,pitch"` takes pictures of it in the real game.
- Zenith City works the same way: `shared/zenith.js` (rooms, doors, the elevator and the stage), `client/zenith.js`, and one file for each part of the city in `tools/zenith/`. `client/horizon.js` draws what lies beyond the walkable streets: a room behind every apartment window, downtown, the hill, the harbor with its ice, and every far-off lamp. It takes no part in the baked light. `node tools/zenith.mjs` bakes the map into `maps/zenith/` in about ten minutes (`draft` for a rough one in three; never commit a draft), `tools/zenith/look.sh` bakes one place and takes pictures of it, `python3 tools/zenith/tex.py` makes its surfaces, signs and sky.
- `tools/zenith/signage.py` puts up the city's signs and `signage_art.py` draws them (`python3 tools/zenith/tex.py signs` writes the sheet, `maps/zenith/signs.webp`); what is known about the real ones is in `tools/zenith/duluth.md`.
- Computers fetch a second, close-up set of surfaces after the start (`hi_*.webp` in `maps/`, 1024 pixels each and with height, so joints and bricks have real depth). Phones never load it. `python3 tools/zenith/tex.py hi` draws the city's, `python3 tools/fine.py bunker|frostbell` the others'; `PLAIN=1` with `tools/tour.mjs` shows a map without it.
- `node tools/guns.mjs` builds the guns again and puts them into every map.
- `tools/bake.mjs` builds everything in `assets/` from the scans. You only need it to change the art.

```
npm install
npm test          # rules
npm run check     # rules, build, every map played in a real browser, layouts: before every push
npm run dev       # http://localhost:8787
npm run deploy    # needs a Cloudflare login
```

A free Worker holds 3 MB zipped, and the build prints how much is used. The intro film, large icon, link card and everything in `maps/` live in a KV store instead; `npm run deploy` uploads them first.

The intro film (`client/film.js`) plays each time the game is opened, not again when the map changes, and never for someone who came by tapping a notification.

## Names and notifications

The first start asks who is playing. A name is a person: it is typed once, and from then on the phone is known by a random key it made itself (`client/friends.js`). A name that is already in use on another phone asks "Is that you?", one tap adds the phone. There are no passwords, because the game is for family and friends: anybody with the address can sign in and gets the same notifications. The list lives in one Durable Object, `FriendList` (`worker/friends.js`); a name no phone uses any more is dropped.

When someone joins an online match after being away for half an hour, every other person who turned notifications on gets one, except those already in that match. Solo games tell nobody. `worker/push.js` seals and signs the messages itself; the signing keys are made on the first start and kept in the list's storage, so there is no secret to set up. Losing that storage means everyone has to turn notifications on again. iPhones and iPads (16.4 or newer) only allow notifications for a game on the Home Screen, and the game says so.

`node tools/push-check.mjs https://...` signs in a stand-in phone at Mozilla's push service and fails unless the notification really arrives.

Where things are solid is decided in `shared/world.js`; the cliff outline and the height of everything dragons must fly over are measured from the drawn models by `node tools/cliffs.mjs` (run it after moving scenery). `shared/sky.js` holds the few places where a dragon may land. Every sound is made in code, in `client/grit.js`, `client/shots.js` and, for the music, the mystery box and the air of each map, `client/pieces.js`.

The Elder Ice Dragon lives in `shared/frost.js` (its attacks) and `client/frost.js` (its body, grown in code from the dragon sculpt, so it costs almost no download). A new map switches it on with `new Game(random, true)`.

Agents working on this game must read `.claude/skills/game-quality/SKILL.md` first.

Graphics has four settings. **Auto** guesses from the screen how strong a device is (`client/tier.js`), then times a few real frames behind the loading screen and picks the tier: Ultra (close-up textures, housefronts mirrored in cars, their cabins, more pixels), High, or Smoothest. While the game runs the `Governor` in the same file watches the frames: stutters do not count, sharpness goes first, then Ultra, then the costly lighting, and a cut that makes nothing faster is taken back. A device that really cannot keep up is remembered for two weeks. A tier picked by hand stays, only its sharpness still moves. `?fps` in the address shows frames per second, sharpness, the tier, what the code takes of a frame, the time measured at the start and the screen size: send a picture of that line when a phone is slow.

Phones with room to spare also get `client/post.js`: sunlight and moonlight hanging in the air (walked through the sun shadow map), shade in corners, rippled reflections on wet floors, sharpening, blur when the view swings, grain, and a jolt when hit. Add `?fps` to the address to see speed, sharpness and whether it is on (`full`).

Useful tools: `node tools/patch.mjs <model>` rebuilds single models without the scans, `node tools/layout-check.mjs` checks the controls on every screen size, `node tools/smoke.mjs` plays every map in a real browser, and `node tools/cast.mjs out.png` lines up all the characters.

## Credits

Photo-scanned textures, sky and several models are from [Poly Haven](https://polyhaven.com) (CC0). The lettering of the signs uses Archivo, Overpass, Oswald and Bebas Neue (SIL Open Font License) and Yellowtail (Apache License), see `tools/zenith/fonts/`. Rendering uses [three.js](https://threejs.org) and [meshoptimizer](https://meshoptimizer.org) (MIT).

Zenith City building footprints and street alignments © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See the [Duluth location references](tools/zenith/duluth.md).

### The Last Watch

In Zenith City, open box 1411 in the lobby and tune the radio in the east apartment on floor 14. The set then stays on: everyone hears it, and whoever walks up to it is told what the watch needs next. A pale diamond on every player's map shows the current step, or the stair sign that leads to it. The stair signs next to the elevator connect the two landings. The upper and lower sections of the tower have separate navigation meshes, so this middle stretch uses an interaction. Walk down the basement stairs and open both valves at the south tunnel gauges. Destroy the robots to release the elevator.

Crank the rooftop aerial and sound the salute. Once the ship answers, keep at least one standing player within 3.6 metres of the beacon for 60 seconds in total. Extra players don't speed it up. Take the car from 14 for the emergency descent. The car uses its normal travel cycle and transfers the occupants to the garage at the end.

The first player in the garage starts a shared 45-second decision. Running through the shutter from inside wins for the party. Closing it manually or letting the window expire grants Max Ammo, 12% more movement speed and 20% shorter reloads for the rest of the match. Later enemies spawn more frequently. The street bypass stays open.

Run `node --test test/zenith.test.mjs` for the navigation, encounter, and quest checks.
