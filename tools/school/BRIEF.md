# Dressing the school

The game is Ninjas vs Mega Dragons: a first person round survival shooter (think Call of Duty World at War zombies) in the browser. This map is an abandoned gothic mountain school in deep winter at night. It was a ninja school; its teachers are the skeletons that now hunt the players. Players fight from room to room, buying doors open. **Read `.claude/skills/game-quality/SKILL.md` first and follow it.** Serious, premium, grounded. No jokes, no readable gags, nothing cute, no glowing magic junk.

The bones exist: `kit.py` (parts), `shell.py` (walls, floors, partitions, stairs, doors, vault). You write one file, `rooms_west.py` or `rooms_east.py`, with a function per room and a `build()` that calls them. Start with `from kit import *`. Do not edit any other file; put helpers you need in your own file. If something in the shell is wrong or in your way, say so in your report.

## Make and look
    python3 tools/school/make.py DIR            # 3 seconds. DIR: a folder of your own in the scratchpad
    node tools/school/look.mjs DIR out.png "x,y,z,yaw,pitch" ...    # up to 6 views per sheet; HIDE=door0,door3 hides doors
Coordinates: metres, x east, y north, z up. yaw 0 looks north, 90 east. Eyes are 1.6 m above the floor. Look from where players stand, from the doors, and from above. Look, write down the three worst things, fix, look again: at least three rounds for every room.

## Rules for every room
- `zone('zN')` at the top of each room. `add`, `box`, `cyl`, `plate` etc. take a material from `MATERIALS`; `paint(r,g,b)` tints what follows (reset with `paint()`); keep tints muted.
- Pass `snow=0` indoors (the refectory is open to the sky: snow is right there, and under the hole in the hall roof).
- What you can bump into needs a collider: `coll=True` or `col(center, size, rz)`. Colliders are boxes turned only about z. Use one simple box per piece of furniture, not one per plank. Things under 10 cm high get none. A surface people should be able to stand and walk on (a ledge, a platform, a step, a landing) needs `col(..., k='floor')`. Steps are at most .28 high; use `stairs()`.
- **Play space first.** Every route between doors, windows, stairs and spots below stays at least 1.8 m wide, with a loop around every centrepiece so nobody is trapped (players run circles around the horde). Keep the outer thirds rich and the running lanes clean. No dead ends narrower than 2.4 m. Nothing hangs lower than 2.4 m over a lane.
- Keep 1.8 m clear in front of doors and boarded windows (both sides), stair feet and stair tops, and .9 m around the spots reserved for the game.
- Budget: about 8,000 triangles a room, 12,000 for the big hall, 45,000 for your whole file. It must run on a phone. Spend them on shape where players look; no invisible backs, no 16-sided pegs.
- Light sells it: moonlight comes through the windows already. Add 3 to 7 warm sources a room (hanging oil lamps, candle racks, a brazier, a fire in a hearth) with a modelled source (`lamp` material for the flame or glass) and `light((x,y,z), rgb, power)` at the flame. 1 is a lantern. Leave some corners dim, none black. `lantern(p)` already adds its own light.
- Tell the story with things that would really be there, broken and moved the way a siege would leave them: overturned, stacked as barricades, burned, frozen. Vary angle, height and damage. Big shapes first, then medium, then a few small.
- Break up bare walls: timber panelling, pilasters, hangings (heavy, dark, torn), shelves, soot, `WALLS[name].line(material, x0, y0, x1, y1)` for plaster or panelling that is cut round the openings. Break up floors with worn runners, cracked slabs, debris.

## Spots the game uses: keep clear, they are drawn by the game
(x, y, floor z). Guns hang on the wall at 1.5 m: leave 1.6 m of bare wall there. Shrines are about 1.2 m wide and 2 m tall against the wall. The chest is 2 x 1 m.
Burrows are where the dead dig out of the floor: call `burrow(x, y, z)` on each one listed and keep 1.2 m clear.

| Zone | Room | Volume | Spots |
|---|---|---|---|
| z0 | Classroom (players start here) | x -33..-22.8, y -13.6..-4, z 0..4.4, and the strip x -33..-29.6, y -17.4..-13.6 | players start round (-28,-9). Shotgun on the west wall (-33,-9). Shrine (-32.3,-5). Boarded windows in the east wall y -11.5 and -7.5 and the south wall x -28 (that one is behind the stairwell wall: ignore it). Doors: north (-28,-4), stairwell (-29.2,-15.5). Hole in the ceiling x -31.6..-29, y -11.2..-8.6 where the dormitory floor gave way: a one-way drop from above |
| z1 | Library, two levels | x -33..-22.8, y -3.4..13. Upper deck z 4.8 on the west (x<-30.2), north (y>10.2) and east (x>-25.6) sides | stair at x -33..-31.4, y -1.5..3.9. Doors: south (-28,-3.7), north (-28,13.3), upstairs south (-24.2,-3.7,4.8), gate to the yard in the east wall y 5 (closed until late). Boarded windows in the east wall y .8 and 9.2. SMG on the north wall (-31.2,13). Chest (-32.2,8). Burrow (-28.4,4.5,0). Railings along the deck edges with two gaps of 1.6 m to drop through |
| z2 | Dormitory | x -33..-22.8, y -17.4..-4, z 4.8, open roof | door (-24.2,-4). Sniper rifle on the east wall (-22.8,-9.5). Shrine (-32.2,-16.4). Chest (-24.2,-16.3). The broken floor hole above: splintered edges, no railing on at least two sides |
| z3 | Rope room and foot of the bell tower | x -33..-22.8, y 13.6..24.6 and x -21.1..-13.9, y 16.9..24.1 | doors: south (-28,13.3), wide opening (-22,20.5), east (-13.5,21.5) up five steps from (-15.7,21.5). Burrows (-30.3,21.5,0), (-17.5,18.6,0) |
| z4 | Great hall, gallery and tower room | x -12.2..12, y 18.8..30, floor z 1.4; gallery z 6.4 on the north (y>27.3, x<5.3) and west (x<-9.5); porch x -.3..8.3, y 16.4..18; tower room z 6.4 x -21.1..-13.9, y 16.9..24.1 | doors: west (-12.6,21.5), east (12.3,23), great doors (4,16) through the porch arch (4,18.4). Stair (11,29.1) up to (5.3,29.1). Rifle on the east wall (12,27.2). Chest (-7.5,29.2,1.4). Burrows (-6.5,24.6,1.4), (6.5,24.5,1.4). Broken roof above (-4,22.2): a dragon can reach in here late in the game, so leave the floor under it open within 2.5 m except low rubble and snow. Turret stands at (-17.5,18.3,6.4) at the open arch looking south: 1.6 m clear. Railings along the gallery with two gaps |
| z5 | Chapel | x 12.6..33, y 18.8..30, floor z 1.4, high window in the east wall | doors: west (12.3,23), south (28,18.4). Shrine (31.9,20). Burrows (17.5,28,1.4), (29,27.5,1.4). A choir loft you can walk on is welcome if its stair is wide enough |
| z6 | Infirmary, two levels | x 22.8..33, y 0..18; upper ward z 4.8, y 6.4..13.2 | doors: north (28,18) down five steps to (28,16.2), south (28,-.3). Stair x 31.2..33, y 1..6.4. Boarded windows in the west wall y 4 and 11. Shrine upstairs (24,12.4). Burrow (30.8,14.2,0). The upper ward is open to the room on both ends: railings with two gaps |
| z7 | Refectory, ruined, open roof | x 22.8..33, y -13.6..-.6 and the strip x 29.6..33, y -17.4..-13.6 | doors: north (28,-.3), stairwell (29.6,-15.5). The west wall is torn open at y -9.3..-4.2, blocked by wreckage until late: keep 2.5 m clear inside it. Chest (31.9,-3). Burrows (25.6,-11.8,0), (30.4,-8,0) |
| z8 | Vault under the yard | x -11..11, y -17..-3, floor z -5; tunnels x 11..22.8 and -22.8..-11, y -17..-14.1; two long stairs | the forge stands in the middle (0,-10): 3.6 m clear radius. Openings west and east at y -15.5. Burrows (-8,-4.8,-5), (8,-4.8,-5), (0,-15.6,-5). Ceiling about 4.4 m, ribs from 2.6 m |

West file: z0, z1, z2, z3 and the tower room of z4. East file: z4 (hall, gallery, porch), z5, z6, z7, z8.

## What each room should be
- **Classroom**: rows of heavy desks shoved into a barricade by the windows, a teacher's platform, slate board, weapon racks with wooden training swords, torn practice mats. The first thing players see: it must impress.
- **Library**: tall stacks two floors high, some toppled into each other as a crossing, ladders, reading tables, chained books, a great dead chandelier brought down.
- **Dormitory**: iron beds, some against the door, stripped mattresses, trunks, snow blown in under the eaves, a cold stove.
- **Rope room / tower foot**: bell ropes falling from the dark, a huge spare bell on timbers, winch, stores, crates.
- **Great hall**: long tables and benches, dais with the head's chair, columns, a hearth big enough to stand in, hangings, a snowdrift and rubble under the hole.
- **Chapel**: stone columns, pews broken into barricades, an altar in front of the great east window, tombs, candle racks.
- **Infirmary**: iron beds with curtains, cabinets, an operating table, stretchers. Grim, not gory.
- **Refectory**: roof fallen in, charred beams, snowdrifts, kitchen range and copper pots, overturned tables.
- **Vault**: burial niches in the walls, stone coffins, chains, iron gates standing open, bone shelves. Oldest and heaviest place in the school.

Report: what you built, triangles per room, what you would still improve, any trouble with the shell. Do not commit.
