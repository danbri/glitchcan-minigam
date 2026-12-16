---
name: parkie
description: >-
  Work on Parkie in Lucid Goose (lucidleangoose/): the city's ageing civic robots (a fictional product line run by
  the city organisation; the Org on Titan), drawn as live SDF characters by the field renderer. Covers the one
  scene with per-unit parameters (unit number, wear, dents, tool), the 'rust' surface finish (a gradient in the
  shader, not buried colour shapes), the skeleton and limp (parkie-pose.js), the mind (parkie-mind.js: wave in,
  block, flicker and whack, startle, varied idles), the cab rank turnover and the drivers' stop point, Titan's dock
  unit, agent steering, the Node editor (?edit=parkie), the capture and cost scripts and what they measured, and the
  faults found by looking at captures (a two-finger claw read as a V sign). Use it before you change Parkie, add a
  unit or a civic job, touch the rust finish, or compare a character's SDF cost.
---

# Parkie

Design and numbers: `lucidleangoose/docs/parkie-20261215.md`. Owner's words: "How about a rusty cranky pharking
bot?"; then "Parkie is a brand of ageing metallic robots used by cityorg for civic purposes".

## Files

| file | what |
|---|---|
| `scripts/fields/parkie.mjs` | authoring: writes `public/characters/parkie.json` and `.sexpr`; `--concepts` writes the three block-outs to `docs/parkie/concepts/` |
| `src/worlds/parkie-pose.js` | pure skeleton and pose: joints in metres, turns in Euler XYZ degrees (three.js order) |
| `src/worlds/parkie-mind.js` | pure behaviour: `step(dt, { arrivals, passing, people })`, `pose(t)`, `steer(cmd, s)`, `say()` |
| `src/worlds/parkie.js` | world glue: one field fleet of one per unit (near, mid), a baked far stand-in, tap bubble, drivers for agent-control, `?edit=parkie` |
| `src/worlds/moglob-traffic.js` | `rankParkie` (unit 17, the gateway; its Earth -1 variant). `moglob-cabs.js` and `rankCycle` no longer exist (checked 2026-12-16) |
| `src/engine/gateway.js`, `src/gateway-ui.js` | the gateway between Earth and Earth -1: the card, the gate, the plate, the "mirrored" indicator |
| `src/worlds/robotaxis.js` | `dockParkie` (unit 04, Titan, lit baton, waves the shuttle in) |
| `src/engine/field-shader.js` `hardSurface` | finish 21 'rust'; `pose.light.y` is the unit's wear |
| `src/engine/vehicles.js` `createDrivers({ hold })` | a stop point ahead of a driver (the blocking paddle) |
| `scripts/parkie-studio.mjs`, `scripts/parkie-browser.mjs` | studio sheets and cost; in-world captures and tool checks |
| `tests/parkie.test.js` | scene, gait (foot slip), no pops, mind coverage, rank, hold |
| `src/worlds/parkie-anatomy.js` | the anatomy panel's state: bones, joints with limits, rams as actuators, the limp |
| `tests/anatomy-providers.test.js` | limits contain every pose of both tempers, actuators, the limp |

## Lessons

- **Colour that must read at phone size goes in the shader.** The Crumble makeover found that colour authored as
  buried ellipsoids does not reach the surface. Rust here is a height gradient plus value-noise blotches and
  streaks in `hardSurface`, and it reads in a 170 px thumbnail.
- **Hard unions are cheap; smooth unions of many eggs are not.** Parkie is 65 primitives in 62 regions (almost one
  primitive a region, each with its own tight box). At the same screen size it costs about a quarter of the old
  Crumble's 110 primitives in 34 smooth regions (SwiftShader, see the doc). Keep new parts as separate hard parts;
  use `smoothSubtract` only for dents.
- **A fleet shares one pose.** `field-fleet.js` instances share the program's channels, so units that move
  independently are fleets of one (one draw each). Per-instance data that does fit: `lights[4 i .. 4 i + 3]`
  (x lamps, y wear).
- **Look at every pose at phone size before you ship.** A two-jaw claw held up read as a V sign (rude in Britain);
  it is now a three-jaw grab. A paddle seen edge-on is a line; that is acceptable in a side view.
- **Switches:** do not add old/new or legacy switches (owner, 2026-12-15). Compare against an earlier commit's build.
- Steering ids: `parkie-17` (Moglob), `parkie-04` (Titan). Cues: whack, wave, block, grumble. In `#titancity`
  list_characters gives no position for it (the walkers' list comes first; `at` is null): not fixed.
- **One unit, two bodies: per-body parameters, not a second model** (2026-12-15). A unit may carry
  `bodies: { 'earth-1': { wear, dents, tool, temper } }` (`moglob-traffic.js` `rankParkie`: the rank unit). `world.parkies.setBody(id)`
  (called by Moglob's `world.setBody`) compiles and bakes the variant once (156 ms in Node, then 0.03 ms a switch),
  swaps the programs and far geometry, sets the wear in `lights`, and calls `mind.setTemper`. `sense()` reports
  `body` and `temper`. A link without `body=` is on Earth (share links omit `body=earth`; `applyShare`
  in `webmcp-world.js` crosses back), so a place link opened on Earth -1 goes to Earth.
- **The deranged temper** (`createParkieMind({ temper: 'deranged' })`, `DERANGED_LINES`): contrary orders. A person
  near: it beckons (never startles). A cab arriving: it refuses (paddle up; it never waves in). A passing cab: it
  flip-flops wave and block every 0.6 s and holds the cab. A glitch timer: the yaw snaps by 90 degrees, the look
  jumps, the lamp stutters, then it whacks itself. It patrols backwards 70 % of the time, and a third of its lines
  come out reversed. The glitch LOOK (colour, tearing) is not here: it belongs to the compositor graph. Tests:
  `tests/one-earth.test.js`. In the software browser the mind steps slowly (the captured history after 15 s was one
  idle), so check behaviour in Node, not in a capture.
- **Anatomy (2026-12-15).** Each unit registers a provider (`parkie-17`, `parkie-04`) on its world.
  `parkieAnatomy(poseInput)` (parkie-anatomy.js) re-poses the skeleton from the mind's pose input: bones (cabinet,
  pelvis beam, thigh, shank, strut, caster, arms), joints (hip, knee, the cabinet roll that is the limp, caster
  swivel, the welded strut as `fixed`, shoulders, elbows) and hydraulic rams as muscles with `drive: 'actuator'`
  (activation = joint speed / rated speed + a holding share; the roll and swivel are rotary drives, listed with
  `drawn: false`). `extra.limp` gives gait phase, good foot (`planted`/`swinging`), lurch, cabinet roll and pelvis
  height. The limp's timing is one function, `limpOf(distance, speed)` (parkie-pose.js), used by the pose and the
  anatomy, so they cannot disagree.
- **Joint limits are measured, not guessed.** `JOINT_LIMITS` (parkie-pose.js) was set after sampling 4 minutes of
  both tempers in Node (hip -34..-15, knee 38..61, shoulders -139..24, elbows 11..142, roll -8..0 degrees); the test
  re-samples. Signs: hip and shoulder about the cabinet's +X, negative forward. A new pose that leaves the limits
  fails the test: widen the limit only if the pose is right.
- **The unit's clock.** `update` steps each unit by `u.anatomy.clock.scale(dt)`, so the panel's pause, step and
  slow motion act on that unit only. Skin off (`skinHidden`) also hides the far stand-in.
- **Unit 17 is the gateway between the Earths** (2026-12-16; docs/multiverse-20261215.md section 0h). A unit with an
  Earth -1 variant (`isGatewayUnit`) is the gate. A tap (parkie.js `world.parkies.onTap`, set by gateway-ui.js) or
  a long press (navigation.js `cardLines`/`cardActions`) opens its card: "Cross to Earth -1" or "Cross back to
  Earth 1", and on an unrighted Earth -1 "Read the plate" (the plate is drawn as a mirror image). The crossing is
  `world.cross(to, { by })` in moglob.js: the dip (key `'body'`), the body change at the darkest point, a line from
  `GATE_LINES` and a two-tone beep (`parkies.beep('down' | 'up')`, WebAudio, made on the first gesture). The tool
  `cross_gateway` and the story tag reach the same call. With no story the gate is open; while a story runs it is
  shut until the story sets `parkie_gate` (`gateOpen`), and the story's own crossing (`by: 'story'`) always passes.
- **Behind the gateway since 2026-12-16** (section 0h, accepted by the owner: "Which earth- sure"): the wizard
  battle, the rooftop stand and Squibb's home of fire are on Earth -1 only; the patrol is on both. A deep link with
  `body=earth-1` skips the card and the gate (as before) but counts as a crossing: `setBody` starts the minute of
  glitch. In the One Earth story, the calmed Earth -1 unit 17 (the `ready` knot, at the mirrored rank) is the one
  that points at Bank East; the story crosses with `# goose.body: earth-1` before Stromboli and the wizards.
  Placement rules and the links: the placed-scenes skill, "Which Earth a scene is on".
- **A long press must not also count as a tap.** onUp ignores a press longer than 450 ms, or the card opened twice
  (once from the tap bubble, once from the navigation's long press). Measure the press with the events' own
  `timeStamp`, not `performance.now()` in the handlers: in a slow frame the up handler ran seconds after the down,
  and every tap counted as a long press (headless, 2026-12-16).
- **The entry view looks at Parkie 17** (`ENTRY_ROUTE`, gateway.js; the story place 'cab-rank' is the same link):
  target 0.019606 W 51.504641 N (the unit, from `list_characters`), range 15 m, heading 345. The old cab-rank view
  (heading 300, range 9) had the unit off screen to the right. Earth -1's rank view is the mirror: lon negated,
  heading 360 - h.
