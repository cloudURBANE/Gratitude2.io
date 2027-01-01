# Zenith City: The Last Watch (proposal, nothing built)

## A run today

- Start in the lobby with a pistol and 500 points. Points: hit 10, kill 60, head 100, blade 130, dragon 500, boss 2000 to everyone, board 10, round 50.
- Doors cost 750 to 1500. The power switch in the boiler room is free and starts the lift (250 a ride). The painters' stage (250) goes from the roof to the street.
- Seven wall guns, four shrines, the box (950, five spots), the forge in the Bowery (5000), the truck turret from round 10.
- Robot swarm on rounds 5, 15, 25. Dragons from round 7. Elder Ice Dragon on 10 and 30, Mega Dragon on 20 and 40.
- A run ends when everyone is down (solo: two self revives, three with Phoenix). There is no story goal and no way to win.

## The sweet spot

One optional line, five steps and a choice. No timers that need two people, no hidden switches, no puzzle to look up. Each step is one place and one held button, and the next place is always given by a sound you can walk toward. Ignore it and the game plays exactly as now.

The thread is already on the fourteenth floor. In 1411 lives the last man on watch. He shut his door with everything he had and wrote down what he heard: 0110 bridge up, 0155 hospital, 0240 Sixth Avenue, 0305 guard, 0330 floor 9, then twice "no one". His radio, his city map with its pins and his glass at the window are all modelled. The players finish his watch: they answer the last ore boat, still waiting outside the harbour.

| Step | What the players do | What tells them | New rules | Size |
|---|---|---|---|---|
| 1. The set | Turn on the power (as now), then listen at the radio in 1411, 3 s | Static from 1411; his log on the wall | hold action at a place | M (the framework) |
| 2. The aerial | On the roof, raise the fallen aerial in three pulls, as boards are rebuilt | The voice breaks off; a cable slaps overhead | a step with three counted holds | S |
| 3. Steam | Open the main stop valve in the boiler room, then one valve in the steam tunnels, any order | "We cannot see you. Sound something." Pipes knock at both | two places, one step | S |
| 4. The whistle | It blows across the city. A boat's horn answers. Everything on the map comes: the next round is one larger | The horn, from the lake side | flag read by startWave | S |
| 5. The light | Keep a hand on the roof signal lamp, 60 s in all, shared; progress stays if you let go | The bridge lifts, seen from the roof; a searchlight finds the tower | accumulated time on a place | M |
| Choice | The radio: "Shuttle at the garage door." All standing players hold the button at the roll-up door to leave, or do not | His notice already says USE GARAGE DOOR | ends the run as survived | S |

The ending: the screen shows his log with one line added below "no one": the time, and how many left. Staying costs nothing and the offer remains. No reward for either, so nobody feels made to do it.

Writing rules: the radio voice is short, tired and never explains the dragons. No jokes, no villain, no collectibles.

## Exact changes

- **State** (`shared/story.js`, new, no map knowledge): `{ at: 0..6, got: bitmask of places done in this step, held: seconds }`. `Game.reset()` clears it. `save()`/`restore()` carry `at` only (optional field, `SAVE` stays 1).
- **Map data**: `shared/zenith.js` exports `STORY = [{ step, x, z, f, hold, label, zone }]`; `world.js` and `school.js` export `STORY = []`.
- **Phone to referee**: `['u', 'story', i]`, sent repeatedly while held, like `board`. The referee checks place, floor, zone, step and a rate limit; a phone never says how long it held.
- **Referee to phones**: events `['st', at, pid]` (step done) and `['sp', i, fraction]` (progress). Snapshot: `m` gets `[at, got]` appended after the rides entry, only when `STORY` is not empty. Leaving: `phase 'over'` and `['O', wave, 1]`.
- **Phone**: prompt in `hud.usable`, synthesized radio, whistle and horn in `audio.js`, the added log line in `report()`.
- **Art, not rules**: aerial, two valve wheels and lamp (interiors agent); the lift span as its own moving mesh and the boat's light (outside agent: `city.py` `bridge()`, `horizon.js`). The packed site must stay under 3072 KB; measure before adding.

## Tests

`test/story.test.mjs`, bundled against Zenith City like `zenith.test.mjs`: (1) no step can be done out of order, from the wrong floor, through a wall or while down; (2) one player alone can finish all of it; (3) two players share a hold and neither can double its speed; (4) a saved match resumes on the same step; (5) leaving needs every standing player at the door and ends the run once; (6) a run that never touches it behaves as today; (7) every `STORY` place is reachable in `paths()`.

Size in all: about 120 lines of rules, 80 on the phone, 100 of tests, plus the art. Build order: framework with step 1, then 2 to 4, then 5 and the ending, each playable when merged.

## Five small logic fixes worth doing first

1. **Buying through walls.** `use()` checks distance and height only. With every door shut, a player in the lobby at (8.5, 0, 5.2) buys Quick Hands, which is in the closed salon (run: 10000 to 7000, perk given). Same for Phoenix from the salon, the shotgun from the community room, the SMG from the street, the the lot box from the boiler room. Fix: also require the player's `zoneOf` to be the item's `zone`.
2. **Free rides.** Calling the lift or stage from the other end is free (`use()`, `ride`), and it carries whoever is standing in it. In co-op one player waits inside, a friend calls: 250 saved, and it can take someone who did not ask. Fix: refuse a call while a standing player is aboard.
3. **Rounds that stall underground.** When a dragon cannot see an indoor player it attacks the Bowery hole instead (`stepDragon`, `HOLE`), so a team in the boiler room or tunnels is safe from it, cannot shoot it, and the round does not end. Nothing on screen says why. Fix: when only dragons are left, say "They are waiting outside" after 30 s.
4. **Revive and pick up through walls.** `stepDown()` and the drop pickup in `stepHazards()` measure distance (2.4 m, 1.7 m) with no `sees()`. Fix: require sight.
5. **Nuke eats the swarm's Max Ammo.** The last robot "always leaves a Max Ammo" (`kill()`), but `power('nuke')` removes robots without calling it, so a nuke that clears a swarm round leaves none. Fix: drop it from the nuke branch too.

### Undertow · optional steam tunnel transmission

Open the steam tunnels below the Boiler Room. Either east passage marked
**06 / Pump House** leads into the galleries. Follow the teal radar marker
to the south log cabinet, then the northeast intake and northwest radio.
The entry from 1411 explains how the Watch diverted a dragon while twelve
children escaped to the library. Reversing the intake opens the return
channel. Triggering the all-clear calls a wave into the tunnels. Keep a
living player at the west transmitter for 18 seconds total. Leaving pauses
the broadcast, and a teammate can finish it. Each living player earns 1,250
base points and the party gets 30 seconds of double points. The reward
can only trigger once per run. Gateway and Superior Street keep their own
progress and endings.
