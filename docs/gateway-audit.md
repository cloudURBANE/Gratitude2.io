# Gateway Tower Zombies · local audit

Base revision `ce3c162`. V1–V5 refer to the supplied written observations. No recording files were present. Tests distinguish the solo and shared simulation, while renders use Chromium software WebGL. No physical iPhone or live-party measurement is implied.

| Task ID | Files | Verified Fix | Gaps |
|---|---|---|---|
| T01 | client/undertow.js, client/venues.js | Trimmed the baked tunnel mains in both depth and color passes. Fitted collars, end plates, bolts and hangers at the stair runs and both pump-house portals. Inspected the cut ends in game. | The original packed splines remain intact. Check the exact V3 angle when available. |
| T02 | client/gfx.js | Excluded sidewalk material 27 from the reflection pass. The dry walks sampled beside the library sign and west street pole rendered pavement. | The hard-edged mirror was not reproduced. A missing chunk or separate surface remains possible. |
| T03 | client/annex.js, client/venues.js | Spot and patio renders show floor and grounded deck. Removed dotted skyline, corrected glazing and roof treatment, supported bar screens and forge, and moved the lighting boundary off the teal wall. The two edge-on cylinders were dartboards. They now mount flat. | Blue floor and post-shot streaks were not reproduced. Check stall backs, doorway edges and combat from V5. |
| T04 | shared/annex.js, shared/venues.js, client/annex.js | Removed the skirt on stair treads and the crossing lintels. Added guard grilles above stair cheeks. Ray and body heights follow the drawn rails. Stair geometry and route tests pass. | Verify the reported red lane beam and repeated double jumps on device. |
| T05 | shared/zenith.js, test/zenith.test.mjs | Closed the body pockets behind the Superior glass returns. The regression walks along both sides and checks the closed door. | The exact snow and pillar view was unavailable. |
| T06 | client/fx.js, client/creatures.js | Moved mist out of the immediate camera volume and suppressed nearby wall bursts. Inspected a Gale discharge in the lobby. Reduced dragon roll, raised its ground clamp and moved dissolve earlier. | Verify at point-blank range during a full Earth Dragon death on device. |
| T07 | client/annex.js, client/venues.js | Corrected contact shading deck selection and texture roughness. Rebalanced indirect light on the club side. | Retains the venue shader and city texture array. No global material library migration. |
| T08 | client/undertow.js, client/frost.js, client/tower-effects.js, client/view.js | Lowered and supported headers, finished intake ends, constrained frost growth to nearby surfaces and fitted the Garand between blinds. | Recheck switch debris, garage button, crater, curb snow, manholes, library service runs and other missing brackets. |
| T09 | client/arms.js, client/gfx.js, client/view.js, client/tier.js, client/main.js | Inspected the Garand reload pose, carry-bar grip and Superior finish in low quality. SCAR red dot projects within 0.02 px of centre at 400 × 224. Reduced pickup overlays. Zenith touch Ultra uses at most 2× DPR and 1024/512 shadows. | Physical frame rate and reload clearance need device trials. No new Spitter mesh or Blacksmith fire art. |
| T10 | shared/sim.js, client/creatures.js, client/horde.js, client/smooth.js, client/hud.js, client/main.js, client/play.css | Separated coincident walkers on the same floor. Stopped corpse sinking and loose hat and bone bursts. Bounded airborne prediction to 130 ms. Compacted stale prompts and corrected underground guidance. | The box keeps a compact Roll action so touch players can buy. Check dense stair traffic, long disconnects and the exact HUD overlap. |
| T11 | client/zenith.js, client/gfx.js | The existing power bit now restores warmer tower lighting with a gradual transition. | Existing snow, flicker, fog and post-processing retained. No global exposure or fog overhaul. |
| T12 | client/venues.js, shared/sim.js, client/hud.js | Added four illuminated drink cabinets around the original lockers. Shared three-second Forge job tracks the receiver and charges once at completion. Existing box cycle, relocation and chalk labels remain. | No custom perk jingles, dynamic colored spill or drinking animation. |
| T13 | shared/zenith.js, client/arms.js, client/view.js, client/fx.js | Elemental waves begin at 7 and repeat every fifth round, separate from robots and bosses. Hid the Zenith boss bar, added short-range headshot stains and a 45 ms muzzle light drive. | Crawlers outstanding. Existing stagger, groans and recoil retained. |
| T14 | client/undertow.js, client/hud.js, client/main.js, client/index.html, client/pads.js, client/play.css | Added marked dials, state-driven conduit bands and audible confirmations. Minimap and precision notices are opt-in. Shared relay and 30-second patio hold tests pass. | The existing patio hold pauses when vacated. No hard door lockdown or extra radio recordings. |

## Reproduction notes

- From the Superior lobby at (1, 0, −5.5), open door 2. Strafe against either return and walk north. Repeat with the door locked.
- In the steam tunnel face the pump entrances at (18, −6.8, ±4.95). Follow the south run to the 1411 cabinet, then the east intake and west transmitter. Verify lights from a second client joining mid-objective.
- At the library walk both flights along x 60–68 at z −4.5 and 5.5. Test the top landing from both sides.
- At The Spot stand at (−18, 1.6, −56) and look east. Turn north into the patio. Fire across the dartboards and inspect the wall from a grazing angle.
- Test the PWA at the same quality and screen brightness before and after the change. Record frame time, resolution, thermal state, game version and camera location with any remaining visual fault.

## Test coverage

- `npm test` passed 261 tests. New coverage includes simultaneous contact, both glass returns, the Forge transaction, dragon cadence, air prediction, floor selection, railing heights, frost clearance, mobile render budgets and weapon regressions.
- `node tools/smoke.mjs` passed Bunker, Frostbell and Zenith. The Zenith case also checks the minimap switch and default state while muted.
- `MAP=zenith node tools/layout-check.mjs` passed all 40 size and handedness combinations after the final CSS adjustment, including 568 × 270.
- The local screenshot harness does not serve the online player count endpoint. Its missing `zen/who` response is unrelated to the offline simulation. The test runs did not exercise a live multiplayer room.
