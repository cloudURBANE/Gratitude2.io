---
name: game-quality
description: Required quality bar and working rules for Ninjas vs Mega Dragons. Use before ANY change to this game - models, creatures, maps, effects, weapons, UI, sound, rules or text - and again before showing or pushing the result.
---

# Quality bar for this game

This is a serious, premium action game. The owner rejects work that looks cheesy, cute, toy-like or like a joke. Work that is finished but cheap-looking is not finished.

## 1. Think before adding anything

Answer these before writing code. If one has no good answer, do not build it.

- **Why is it here?** Who put it in this place, and what does it do in the fight?
- **Does it fit the world?** Weathered desert canyon, bone, iron, timber, old ninja school, real dragons. An ice creature belongs on an ice map.
- **Did the owner ask for it?** Requests are often dictated aloud, with other people talking in the room. Take the clear main request and build that very well. Leave stray words out, and mention them in one line. Never turn one into a game system.
- **Is it one thing done well?** One excellent dragon beats a dragon, pets, pickups and a new menu button.

## 2. Never ship these

- Cute or chibi creatures, big cartoon eyes, blush, hearts, smiles, pets, floating food, confetti.
- Straight cones or crystals stuck on in a circle like a crown, star or sunburst.
- Flat, evenly coloured surfaces. Pure white or saturated cyan "ice". Plastic shine on skin.
- Snow, sparkles or glow used to hide a weak model.
- Jokes in names, banners or signs, unless the owner asks for them.
- Extra buttons or menus nobody asked for.

## 3. What premium means here

**Shape.** The silhouette must read as dangerous in plain black. Parts follow anatomy: horns sweep back and curve, plates overlap along the spine, sizes vary, big shapes lead and small ones support. Everything grows out of the body, nothing floats or pokes through.

**Material.** Dark, restrained base colours with a narrow accent. Show wear where it would really gather: frost, dust or soot on upward faces, in grooves and at the hem. Vary roughness. Ice is dark and clear inside and frosted at the root. Thin skin lets some sun through. Check for smeared or stretched texture, above all on noses, tips and joints.

**Light.** Nothing may blow out to white or sink to black in sun, in shade or indoors.

**Motion.** Weight first: big things move slowly, with follow-through. No bobbing or spinning in place.

**Effects.** Short, physical and tied to a cause. Debris falls, cold air sinks, dust settles.

**Play.** Every attack gives a fair warning. Nothing may block the aim or fill the screen.

## 4. Prove it by looking

1. Build, then render the real game in a browser. Look at front, side, back, a close-up of the face and the view a player has.
2. Write down the three worst things in the pictures. Fix them. Render again. Do this at least twice.
3. Ask: would this look out of place in a paid console game? If yes, go on or take it out.
4. Only then show the owner, with pictures from the game itself, not promises.

`node tools/portrait.mjs [folder]` takes these pictures of the Elder Ice Dragon; copy it for other subjects.

## 5. Engineering limits

- The packed site must stay under 3072 KB. `node tools/build.mjs` prints the size.
- `npm test` must pass. After UI changes run `node tools/layout-check.mjs`. Never skip a test to get a pass.
- Rules go in `shared/` so friends in a room all see the same thing. Append new kinds to `KINDS`, never insert.
- It must run on an iPhone: watch draw calls, triangles and particles, and respect `LOW`.
- Do not change the live site or merge without the owner's yes.

## 6. Reporting

Keep it short and plain. Lead with the picture and what changed. Say what was not tested.
