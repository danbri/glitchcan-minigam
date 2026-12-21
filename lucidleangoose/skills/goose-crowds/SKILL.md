---
name: goose-crowds
description: Work on the people of Lucid Goose (lucidleangoose/) — the shared character module src/engine/characters/ (gait with the low-gravity lope, minds, crowd, XPBD, the one parametric SDF person and its bakes, bodies with cross-faded levels) and the crowds built on it - Drift City's district round the eye (src/worlds/titan-crowd.js, #titancity), the street loops of Squibb's patrol, Crumble's walk and the Moglob street (src/worlds/street-crowd.js), the lantern market. Levels of detail from full bodies to dots, the near-band budget and cap per device tier, ?crowd=<n>, the crowd stats in list_characters, how to measure CPU (Node, not the software-rendered page), and the mistakes made getting to thousands of people. Use when adding people to a world, changing LOD, budgets or bodies, or measuring crowd cost.
---

# Crowds in Lucid Goose

## Multi-person AVBD and everyday behaviour · 21 December 2026

Use [scene-direction](../scene-direction/SKILL.md) for the shared scriptwriter, local attention, note revisions and the dragon rehearsal. See [the session map](../scene-direction/session.md) before changing a named person. Keep three implementations distinct. The Heath AVBD group has independent physics islands. The older street simulation has reservations, steering, stalls and transit. The production worlds use their own crowd and distance budgets. Verify the entry point and mounted controller before claiming a port.

* Inspect each actor's ID, source surface, variant, mass, effort, current activity, goal, reservations, attended object, trigger and evidence. Include a reproducible URL and an explanation of which parts are scripted, sensed, inferred and solved. A person's identity must survive seat, clothing, scene and level-of-detail changes. In the paired study explicitly check Ana and Mira2 against the fallback Robin and Nell. Do not confuse Mira and Mira2.
* Use deterministic gradients in simulated time for small variations to effort, arm swing, nod and push-off. Vary preferred speed and phase, strength reserve, reaction latency, build and mass separately. Never add positional noise to planted feet. Compare the entire cast for synchronized stamping, repeated faces and equal spacing. Check [the measured profiles](../../docs/people-body/habits.csv). The current variation is local temperament, not a persistent personality.
* A pedestrian has a destination and alternatives. Map data or a game place graph supplies business purposes. Knowing the map does not mean knowing who is looking at whom or which seat is free. Use travel time, queues, prior plans and local evidence. A service can close. Keep the shopping intent, release its reservation and choose again. Hold Tube entrance and exit roles stable over hours and across date boundaries. Test repeated trips and lane conflicts.
* Exercise two or three staffed stalls, two or three staff per stall, parties of one to four, menus, ordering, tills, QR presentation, payment and collection. Track ownership and failed transactions. A timed hand gesture is fine as an accent. Claim a scan only when the code, reader and transaction agree. At a bench or table give companions priority over distant motion. Check a vanished chair, somebody approaching a table, a gull, then a much larger threat. These are goals and tests, not all shipped behaviours.
* Keep dormant agents inexpensive. Use spatial bins, decimated deliberation, shared event queries, selective physical detail, frustum and shadow culling, and sparse asynchronous inspection. Preserve identity and plans across transitions. Benchmark CPU, GPU, frame pacing and simulation speed separately. A 16-person WebGPU screenshot does not establish a headset frame rate.

Design and numbers: `lucidleangoose/docs/characters-20261215.md` (section 10 for the crowds, section 11 for the
SDF people, the market, the lope, the cross-fade and the spread rebuild). This file is the lessons.

## Shape

- One module, `src/engine/characters/`. A world gives places (`home`, `work`, `stall`, `bench`, `spot`), a
  `groundAt`, a clock, and optionally `route(x0, z0, x1, z1)` (waypoints), `start(k, r)` (spawn points) and, each
  frame, `movers` (big bodies: Squibb, Crumble) and `pxPerM` (`body.js pxPerMetre(camera)`) to
  `system.update(dt, { eye, personBody, movers, pxPerM })`.
- One definition of a person: `characters/person-field.js` (a Lucid fieldVersion 1 `Person` def, parameters bound
  to channels). Near and mid people are live SDF (one `crowdProgram` per level, a slot per person, drawn as a
  field fleet of one: one draw each); far and dot people are meshes tessellated once a page from the mid program
  (`tessellatePerson`) and posed in the mesh vertex stage (gpu-mesh.js kind 29). Change the look in
  person-field.js only; the bakes follow.
- There is no old/new switch. The owner (2026-12-15): "crumble=old switch ... more and more hardcoded cruft".
  Compare with a build of an earlier commit, never with a runtime flag. A count (`?crowd=<n>`) is fine.
- Levels by height on screen in CSS pixels (`nearPx`, `midPx`, `farPx`, `dotPx`; 10 % hysteresis): near (full
  pose, feet on ground, XPBD hem and bag, avoidance; live SDF, 28 primitives), mid (full pose; live SDF, 18), far
  (456-triangle street bake, moves every 4th frame), dot (114-triangle street bake, every 16th), hidden. The live slots are
  capped per tier (`sdfSlots`: 12 + 32 desktop, 4 + 12 Quest and phone); the rest drop a level. Four people draws
  whatever the count. A level change cross-fades for `FADE` (0.35 s) with a dither on object-space position.
- The budget (`lod.budgetMs`) and the cap (`lod.maxBand`) act on the near band only: `stats.bandMs` = poses +
  secondary physics + contacts. Changing those rings leaves the far and dot meshes outside the CPU controller.
  When near + mid passes `maxBand` the rings go at once to sqrt(maxBand / n) of their size.
- In Moglob, the drawn triangle budget changes the **far to dot** threshold before `system.update`.
  Use the initial `farPx` times `drawScale()`, limited to the initial `midPx`. Multiplying the last threshold
  each frame would narrow the band even at constant pressure. The near and middle CPU controller keeps its own
  thresholds. Check the total after the fades and map streams settle with `npm run perf:gate -- --only cw-street`.
  The census layer counts are upper bounds. Use the WebGPU pass totals to check the budget.

## The world's contact layer (December 2026)

People share one static field with every other agent of the world (`src/engine/contact.js` `StaticField`: walls
from building footprints, trunks, stalls, quays). Crumble, Bramble, the cabs and the Parkie are bodies in the
contact world (`createContactWorld`); people see them as movers (`contact.movers`: only their parts below 1.75 m,
so people walk round the giant's hands and feet and under his belly). Record and numbers:
`docs/agent-physics-20261215.md`.

- The contact step must run after every agent moved in the frame (`contact.start()` registers it last), or each
  correction is overwritten.
- The near band needs the eye in the agents' frame, in metres. A headless check that steps the world with the player
  paused leaves the camera where it was: the agents walk out of the band and stop colliding. Move the eye with them.
- A giant cannot be fixed with contact alone: plan his route on the field (`planRoute`) and choose a block he fits
  (`walkingLoop` cost); plan with tree crowns too (`routeField`), keep crowns out of the contact (they bend).
- Kinematic bodies (cabs) drop their share of a correction; to stop a car hitting a giant, brake it
  (`contact.ahead` through the drivers' `hold` hook).

### First contact with the player · 20 December 2026

Use `createPlayerContact` from `src/engine/characters/motion-sample.js` once per mount.
Pass the eye in the same metres and handedness as the agents, local height above ground
and elapsed seconds. Pass null when the camera disappears. The returned body is borrowed.
Use consecutive ground-level samples for velocity. An overhead camera can jump metres
between frames. Counting that as player motion once produced a 360 m/s bump.

Keep the overlap correction, same-point loaded sole travel and highest single-foot load
separate. Compare them on the arrival frame and again afterwards. At 90 Hz, seed 112
moves 211.5 mm at the left forefoot on arrival. Seed 99 moves 86.3 mm 65 frames later,
while the other foot moves only 0.4 mm. Use `tests/player-contact.test.js` for the camera
and [the paired recordings](../../docs/people-body/entry.md) for contact. The latter give
the solver a known velocity directly, so a change to the camera cannot improve their score.

### Which foot takes the turn · 20 December 2026

For paired walking tests use [phasePair](../../scripts/phase-study.mjs).
A positive side command starts towards **negative world X** from heading
zero. Sample the vertical force on each foot before steering. Both may
carry weight. Apply the gait offset before the first update to the live
and control walkers. Keep the player's 4 s mark from A. Recomputing it
after B turns moves the player. The planned ankle can still move the
walker, so record root separation too.

Measure time held at the same sole point on every physics tick. Large
slides can involve fast new contact (41 and 75 B) or a foot loaded for
over 300 ms (57 and 165 A). Compare both. At the final root and heading
compare the previous parcel plan, new plan and solved rounded box.
The crowd uses the previous plan. See [Half a stride](../../docs/people-body/phase.md)
for 2,496 pairs, 85 later peaks over 60 mm and 47 negative rounded gaps.

Before changing the controller, run `node scripts/phase-replay.mjs --check`.
The [13 player lines](../../docs/people-body/phase-routes.json) hold X and Z
fixed at 4 s across code changes. Never aim the next comparison at the new
walker. Use `--offsets` to move each line 10 mm either way. Keep seed 122
for persistent slip and 88 for a slide missed on the centre line. See the
[short replay](../../docs/people-body/phase.md#quick-replay).

## The near look (2026-12-15, `docs/drift-crowd-port-20261215.md` section 7)

- **A part's finish can be a parameter of the person** (`finish: { var: 'fUpper' }`; field-program.js reads it when
  the program updates). The crowd's slots change kind as people move between them, so the clothes' finishes are
  channels (`fUpper`, `fLower`, from `kindFinishes` in outfits.js), not one program a kind. A parameter is undefined
  until `program.update()` (lazy refs): read it in the schedule, never at compile time ("Expected a finite field value").
- **Copy Drift's numbers into the material library, one finish a Drift part** (materials.js ids 22-31: suit,
  suitLeg, boot, visor, shell, mask, band, cape, fitting, cloth). `c.q` is the frame of the region's FIRST framed
  primitive (a taper: centre origin, +y from start to end), so a leg's frame is the thigh's: +y points DOWN the leg.
  Height above the ground on a leg is about 0.71 m less `c.q.y` for a 1.7 m person. `c.p.y` is NOT a person's
  height in a crowd (the crowd is one field; p is in the crowd's frame).
- **Night for env 5 finishes is `c.species`** (field-fleet.js writes `light.night` there; vehicle-sdf.js `fleetLight`:
  0 day, 0.43 dusk, 1 night). Hard emission is added after the tone transform and scaled by `L.lamp`
  (lampLevel 0.3 day to 1 night), so divide a Drift emission by (0.3 + 0.7 night) to keep Drift's day:night ratio;
  even then a visor at Drift's 0.03 + 0.18 read as an opaque peach ball: half it, and fade it to the rim (n.v squared).
- **Drift's chip threshold (0.72 on its value noise) gives blotches with our `noise3`**: 0.8 matches the look.
- **Check a finish with a colour test, not by squinting**: paint suit green and suitLeg red (or `c.q.y` as colour) in
  a scratch build; at the governor's 0.45 scale and half-resolution fields a subtle finish is invisible either way.
- **Captures of the near look need `player.scale = 1; player.resize()`** (a manual scale skips the governor and the
  software cap) **and `&tier=desktop`** (full-resolution fields; the phone tier the headless page picks marches them at
  half). Setting `quality.scale` does nothing: `resize()` reads `player.scale` first.
- **The close-up of one figure**: hide everyone else (wrap `system.update`, set `p.lod = 'hidden'`), follow the head,
  wait until the near count is 1 AND nothing fades. Teleporting a person (setting `p.x`) leaves the bodies a frame
  behind: the figure vanished. Choose the figure of each kind nearest the first figure's open spot instead.
- **Cross-fade speckle**: the slot cap traded near and mid each frame (body.js now keeps a slot's holder with a 1.25
  priority), and the dither cell was 2 cm of object space (now the size of a pixel at that distance, `ditherCut(w, p,
  eye)`, and `fwidth(i.local)` in gpu-mesh kind 29, computed before the branch for uniform control flow).
- **Room crowds stand off the band**: the stand box reaches `STAND_APRON` (1.3 m) toward the door, and the spots
  leave the middle open; tests/drift-crowd.test.js checks both band rooms (cellar, club) for 60 s.

## Mistakes already made (do not repeat)

- Straight lines on a street grid walk through buildings. Drift City people walk the pavement lines
  (`pavementRoute`, `marketRoute`); street loops walk the loop's pavement on the walker's left (`loopRouteOf`),
  cross to the target's side in the last 12 m and go square off the pavement to it. Doors are on the loop's outside
  (a walking loop encloses a park or a block); Moglob passes `avoid` (its OSM greens) so no spot or door is on grass.
- Spawning anywhere in the bounds puts people inside buildings and far from the eye: spawn on spots, most near
  the eye (`start`).
- Drift's neon-strip blocks have two homes for hundreds of people: everyone friends with everyone and two doors.
  Mixed-use homes over every third workplace when a block has fewer than four homes.
- `friends` built by comparing every pair: 1.6 s to create 5,000 people. Group by home and work.
- `Math.hypot` with three arguments in a per-person loop is slow in V8; use `Math.sqrt`.
- Calling `mind.live` for every person every frame; accumulate game time and apply it when the mind thinks.
  Keep the mind cursor advancing by the number that thought: advancing it by the number scanned changed who
  decides when, and a minds test (workers at work) failed.
- The engine's WebGPU path does not draw three.js `Points` (only splats): far "dots" are an instanced mesh.
- Page CPU numbers from the headless software renderer are 20 to 60 times the Node numbers (frames seconds
  apart, a cold JIT, 4 loaded cores). The steady cost is `node scripts/crowds-cpu.mjs`; the page script
  `scripts/crowds-browser.mjs` is for draws, triangles, captures and that nothing breaks.
- Rebuilding Drift City's district in one go stalled the page 0.15 to 0.45 s. It is now generators
  (`districtPlaceSteps`, `characterSteps`, `dressPeople`) stepped 3 ms a frame; the old district fades out as
  baked meshes and gives its live programs back before the new bodies borrow them. A step must be small: 150
  people a step was 8 to 18 ms in Node; 40 people a step is under 6 ms. A first compile of the crowd programs
  (about 50 ms near, 95 ms mid) happens once a page, at the first district.
- Parameter names collide silently: the girths were first called `rHip`, `rKnee`, `rElbow` ..., the same names as
  the right-side joints, so `personSignals` wrote a number over a joint and the right limbs were posed at nonsense
  points. Girths are `w<Part>`; a test checks PARAMS has no duplicates.
- The baked meshes carry the palette in the instance matrix's bottom row and colour (5-6-5 bits plus a byte, exact in
  f32 up to 2^24). The instance buffer must stay float32 for this; a half-float or unorm upload would break it.
- `canvas.height` is the render resolution, which the governor lowers (Lite): pixel levels from it put the near band
  at 3 m on a phone. Use the CSS height (`clientHeight`).
- A market jams in three ways, each seen in Node (`t4`-style runs: people within 30 m, the most in a 3 x 3 m cell,
  how many walk at under 0.25 m/s): (1) every walker on the same pavement line meets the counter-flow head on: each
  walker gets a lane (0.25 to 1.15 m to the left of its way); (2) a straight leg from the pavement to a counter goes
  through the back of the stall row: `marketRoute` goes in by an end or a gap between stalls; (3) too many goals on
  too few places: browse and sit goals count per place (`busy`, released by `dropGoal` too, not only by
  `setGoal`), eat goes to the shortest queue, and an aisle has five spots, not 27. Walkers held up for a second
  squeeze past (`squeeze` shrinks the contact radius; since 2026-12-15 by at most 15 % and only between two walkers:
  at 45 % it made the overlapping pairs the owner saw, see "Motion faults of 2026-12-15").
- Wanderers that never stop look like a conveyor: 40 % of strolls stop 6 to 22 s at the spot.
- **A secondary-physics point must not set a part's shape outright.** The coat hem was a pendulum from the chest,
  held above the knees; on a bench the knees rise to the seat, so the pendulum stood out 0.6 m behind the person and
  the coat drew as a long blob. Only the phone close-up showed it. Now `personSignals` puts the hem at a rest point
  from the pose (the knees when seated) and lets the physics swing it at most 0.12 H to the side, and the coat is never
  longer than 0.36 H. Give every simulated attachment a rest point from the pose and a limit, and look at a close-up
  of each state (walk, sit, talk, carry) before calling the look done.
- **The close-up capture (`--closeup 1`) takes the world's first character**: in Moglob that is Crumble, not a person.
  Three frames after the eye moves, the subject is still in the cross-fade (dither speckle): the fade clock is the
  simulation's clock (`system.time`), which moves by each frame's world step, not by wall time.
- **The anatomy panel shows one person: the near person largest on screen** (2026-12-15). `createBodies(system,
  { world })` registers the provider `crowd` ("Nearest person"; body.js `crowdAnatomy`). People have no muscles:
  `personAnatomy` (person-anatomy.js) gives the gait skeleton and hinge joints with `PERSON_LIMITS`, near level only.
  The slots are shared by everyone, so the x-ray is per person: `p.ghost` makes `writeSlot` give that slot the ghost
  fade once its cross-fade has settled, and `p.skinOff` hides the slot (`s.hidden`, skipped in the draw list). The
  flags move to the new person when the choice changes. The provider's clock is fixed (`clock: false`): a person
  runs on the crowd's clock, so the panel greys out pause, step and rate for it. Panel off: `provider.frame()`
  returns at its first check (nothing read or built).
- **Limits from samples.** Walk, sit, talk, browse and carry poses gave hip -94..26, knee 16..100, ankle -140..-65,
  shoulder -39..67, elbow 5..118, neck -13..7 degrees; the first guesses (ankle -65, shoulder 60) were outside them.
  tests/anatomy-providers.test.js re-samples.
- **Drift's walkers and robots are kinds of the one person, not a second system** (2026-12-15,
  `docs/drift-crowd-port-20261215.md`). `src/engine/characters/outfits.js` holds the kinds (casual, coat, loper,
  glider, exo, android), Drift's mix (`DRIFT_MIX`, from `pedKind` in drift-city/src/scene.wgsl), the parts each kind
  wears and the body numbers; `dressPerson(p, setting)` applies them once. Settings: `'earth'` (casual or coat, never
  a robot), `'titan'` (streets: Drift's mix, no ordinary clothes), `'titan-indoor'` (rooms: coats, scarves, beards,
  hats). A new kind is a preset there plus parts in `personParts`; do not add a look flag.
- **Drift Lite draws no walkers** (`main.js` `liteScene` stubs `pedQ`). Compare people against Drift full; a Lite
  capture is the city without people.
- **A Drift night capture needs the hop after the time settles**: `arriveRegion` (titan.js) picks a time of day on
  each hop, so `TOD=2` with the hop at frame 0 gives an amber day. Hop at frame 330 and stop at 372.
- **Feature bits past 8 ride on other bytes of the baked instance**: the far and dot meshes read the part flags from
  the colour's z byte (bits 0-7), the coat slot's spare byte (8-15) and the hat slot's (16-23). A new part bit must
  fit there or the far levels draw it on everyone.
- **One bake for every kind was 1,848 triangles far.** Two bake groups (`BAKE_GROUPS`: people, robot) with cheaper
  torus rings brought it to 744 and 876 at that stage. See the current counts below.
- **Room crowds are their own small character systems** (`roomCrowd` in titan-crowd.js): clock fixed at evening,
  updated and drawn only with the eye within about 45 m. The rooms' floors are wider than `TITAN_ROOMS.hw` (booth
  benches): use `ROOM_FLOORS`.
- **A field character is not a `Mesh`: picks must ask the fields** (2026-12-15, owner: "Long press ape gives a card
  for a nearby building, consistently"). Crumble, the crowd's slot programs, Parkie units, cabs and the jellyfish are
  `program` objects or fleets the GPU draws (`field-actors.js`); a three.js raycast goes through them. The pick is
  `engine/field-pick.js` (`fieldTargets` = what the renderer draws, `pickFields`, docs/navigation-20261215.md "Long
  press on a character"). A new character with anatomy needs nothing more if its skin is an `Object3D` under the
  provider's `object`; one drawn by a fleet needs `userData.pickOwner = <the provider's object>` on the fleet object
  (parkie.js, body.js), and a thing that should name itself at every level `userData.cardName`. Check with
  `scripts/pick-characters-browser.mjs`. Lessons from it: a press takes 0.55 s, long enough for a walker to leave the
  spot (the field under the finger at touch start is kept); a crowd person is only in the near fleet within about
  110 px (2.5 m), else the card says "Person" with no Anatomy; the first CPU march of a field costs 10 to 60 ms of JIT
  (warmed while idle); swept curves (the jellyfish) cost 1.3 ms an evaluation, so the pick march bounds each region by
  its last distance less the way since before it evaluates it.

## Motion faults of 2026-12-15 (the owner on an iPhone, Titan market, Lite)

Owner, 2026-12-15: "many have oddly behaved flappy things like capes. Some get stuck in suggestive clusters. Some walk
like overactuated robotics studies of bots looking like they pooped themselves. Some lope along like on moon."
Record: `docs/characters-20261215.md` section 12; the map of every animated thing: `docs/animation-map-20261215.md`.
Measure first: `node scripts/crowd-motion.mjs 120` prints a gait table per kind (knee at mid-stance and in swing,
pelvis / H, bob, air time, float, knee jerk) and the market crowd at market_1 in the phone tier (overlapping pairs,
pairs overlapping 5 s, held walkers, capes' angular rate and reversals). `tests/crowd-motion.test.js` is the 120 s
check.

- **The crouch came from one global pelvis clamp.** The pelvis was held under the reach of the shorter leg over the
  whole cycle, so the knees were bent about 60 degrees at mid-stance and the pelvis was at 0.46 H. Published gait
  (Perry and Burnfield 2010; Winter 2009): stance knee 5 to 15 degrees at mid-stance, about 60 in swing, pelvis
  about 0.53 H, bob 4 to 5 cm. Now each planted foot limits the pelvis by its leg's reach at the knee angle of the
  published curve for that stance phase, joined by a smooth max (`softPlus`, `softMax`); the swing ankle is lifted
  so the knee follows the swing curve. Do not add a global clamp back.
- **A smooth max has an offset.** softMax(0, 0) is not 0: aim the pelvis at `SOFT_ZERO` higher, or every leg is a
  little short and the IK pulls the foot (skate).
- **Every pose change needs the skate test** (`footSkate` in tests): a heel rock (`HEEL_ROCK`, tried and removed)
  and the toe pivot both made the planted foot slide. The heel rises about the ball of the foot (`BALL`), and the toe
  joint stays on the ground while the heel is up.
- **The lope rule.** On Titan (g = 1.35 m/s^2) the old weight (9.81 - g) / 7.5 was nearly 1 for everyone at every
  speed: a moon hop. Now: walking is the default; the Froude walk limit is sqrt(0.75 g leg) (about 0.95 m/s on
  Titan; Kram, Domingo and Ferris 1997 saw the walk-run change at Froude about 0.5 in low gravity, 0.75 is a choice
  for weighted boots); the pace is at most 0.88 of it; `lopeWeight(b, v)` is 0 below the limit and rises over a
  quarter of it; 15 % of people (`LOPERS`, a seed bit) start to lope at 0.8 of the limit; the push is less (float
  0.46 s at a run, was 0.80 s at a walk); `indoors: true` (rooms) has no lope. The far mesh gets the lope weight at
  the person's speed, not the body's constant.
- **Earth gravity in the people's XPBD on Titan.** The secondary physics used -9.81 in every world. `characterSteps`
  passes the world's gravity and air density (`TITAN_AIR` 5.4 kg/m^3) now.
- **The cape was a box whose angle came from speed**, so it flipped with every speed change. Now it is a 2-link XPBD
  chain near the eye (pinned at `capeTop`, drag and damping pushes, kept behind the back plane) and a damped
  pendulum at mid (body acceleration forcing, linear and quadratic damping). Drag per kg = 0.5 rho A / m: a 0.5 kg
  cape trails 36 degrees at a walk in Titan's air and reads as a board, so the cape is 1 kg (an insulated cape).
  The SDF still draws one flat box: it cannot bend.
- **The mid-level skipped pose shakes.** A person posed every second frame kept last frame's joints while the root
  moved: shift the stored joints by the root's change (`poseX/Y/Z`).
- **Clusters had four causes.** (1) The market's stall "gaps" at +-3.5 m were 0.2 m slits; walkers routed through them
  piled up. The aisle's ways in are its two ends now (`AISLE.ways`). (2) Squeeze at 45 % let held walkers sink into
  each other and into standing people. (3) Talk, browse and wander goals had no "near enough": a walker pushed off
  the goal point by others walked into them for ever. `NEAR_ENOUGH` by goal kind, after 1 s held. (4) A talk never
  ended until both stood at their points; now it ends at its time. Personal space by state (`p.space`: talk 0.45 m a
  person so a pair is 0.9 m apart, eat and browse 0.33, sit 0.25, others 0.4, walkers 0) is pushed softly (35 % an
  iteration) between standing people; the body radius always holds (`RADIUS_OF` by kind: an exo is 1.3 times a
  casual person).
- **Measure overlap on the base radius** (`p.r0`), not on the kind's radius, or a wider kind hides its overlaps.

## Two outside critiques of the markets (2026-12-16)

Record: `docs/market-critique-20261216.md` (claims, verdicts, numbers, costs). Measure with
`scripts/market-critique.mjs` (London), `scripts/market-critique-titan.mjs` (Titan), and see the drawn figure with
`scripts/stride-strip-browser.mjs` (one stride from the side, phone size; `--side 9` for the middle level).

- **An outside critique of a video sees real faults but often names the wrong cause.** Of 18 claims, 3 were wrong or not found (no elbow
  bend: it was bent 42 degrees; stride too long: it was too short; a green pill: not there). Measure each claim
  before changing code, and measure the drawn figure, not only the gait numbers.
- **Check every level for the same fault.** The gait table said "knee 10 degrees at mid-stance, 60 in swing", and
  the owner still saw locked knees: the far bake had no knee (a stick swinging from the hip) and the mid shin ran
  from the knee to the toe (22 degrees forward: a knee bent backwards). The near level was right.
- **People walk with Earth gravity** (`PEOPLE_G`), owner: "pretend earthlike for now". `TITAN_G` with the Froude walk
  limit capped the pace at 0.84 m/s with short steps and made people lope. The world's gravity is for the world.
- **A head turned more than about 60 degrees from the body reads as a body walking backwards.** The look target
  turned heads to 129 degrees. Clamp the head's yaw (`HEAD_YAW` 55 degrees standing, `HEAD_YAW_WALK` 30 walking)
  in the pose and in the field.
- **Lit parts at the back of a head read as a face.** The android's slit went round the head and the halo was lit.
  Put lit parts at the front only.
- **"Overactuated" is a jerk problem.** The yaw rate went to its full value in one frame (p99 10,513 deg/s^2), and
  the carry pose switched in one frame (33 cm wrist jump). Give a rate a lag (0.12 s) and blend a pose (0.5 s).
- **Turn about the planted foot** (`pivotOnFoot`), not the body's centre: the centre carried the planted foot 7 cm
  a turn (p95 15 cm).
- **A coat's hem is a pendulum in the body frame**, not an XPBD particle pushed behind the hips: the particle was
  clamped back and the skirt tilted back 11 to 24 degrees even at rest.
- **Coarse people need statics too.** Far people move every 4th frame and were not pushed out of stalls, so they
  walked through counters. When they are pushed out, their bumps must not shake lanterns or knock goods: that kept
  520 particles awake (53 before) and doubled the physics time.
- **The LOD budget is CPU time**, so the number of near people in a Node measurement falls on a loaded machine. Compare
  runs made at the same load, or count samples.

## The near people on the body engine (2026-12-16)

Owner: "Shared body engine:yes!!!". Record and numbers: `docs/people-body-20261216.md`. Files:
`src/engine/characters/biped.js` (the one table: lengths as fractions of H, widths by build, joint ranges in
anatomical degrees, head turn, girths, muscle strength), `person-body.js` (the near person on `anatomy.js`),
`system.js` `nearBody`. Measure: `node scripts/person-body-measure.mjs` (knees, planted-foot slide, tracking, ms a
body), `node scripts/people-body-cpu.mjs` (the market crowd at three tiers: near people, bodies, ms a body).
Test: `tests/person-body.test.js`.

- **One table, every level.** `gait.js bodyParams` spreads `bipedLengths(H, w)`; the mid program and the far and dot
  bakes are posed by gait.js, so they have the same skeleton as the near anatomy. `PERSON_LIMITS` (the panel) and
  `HEAD_YAW` (the field) come from `biped.js`. Change a proportion or a range there, never in a world.
- **The planner gives goals, the anatomy moves the limbs.** `poseInto` still plans (footfalls on the ground, the
  swing path, hands for swing, talk, browse and the crate, the look); `person-body.js` turns each limb's goal into
  joint set points (`chainIK`: abduction from the side offset, two bones by the law of cosines, the foot or hand
  segment from the goal's attitude, every joint clamped to its limit), and the muscles track them (`drive.angle`, a
  9 Hz joint servo `drive.pd`, feed-forward `drive.torque`). The pose drawn is what the bones did. Minds, crowd
  steering, talk and carry are unchanged.
- **Feed-forward is what makes the muscles keep up.** Without it a stance hip lagged 0.12 rad and the foot slid
  10 cm. Give each joint the load it carried last substep (`-j.external`) plus its viscosity and inertia at the
  set point's rate and acceleration (clamped to 60 rad/s^2).
- **Do not scale Crumble's joint damping to a person.** Similarity gives 28/s; an arm swing then needs 15 N m, the
  shoulder saturates and the hand lags 12 cm. `JOINT_DAMPING` 3/s; the servo damps.
- **Substep 1/600 s.** The Froude value is 1/3000 s; 1/400 s let a child's light hand ring (a foot slid 19 cm p95).
- **A weight-bearing biped on `anatomy.js` did not work in this pass.** With the trunk held only by contacts the
  person sank 8 to 34 cm: (1) the contact is one point a limb, at its end: at the toe the whole weight sat 0.19 m
  ahead of the ankle (the ankle saturated; the middle of the sole is the third segment now); (2) the contact's
  damper is taken implicitly against any joint rate (`contactDamping` = c x lever^2), so on the treadmill it braked
  a stance hip with about 3 kN m s; (3) a stiff sideways grip pinned a lagging foot. The trunk is the kinematic root
  now and no limb touches the ground in the simulation. Fix those three before trying again.
  Update 2026-12-16: `anatomy.js` has a stance contact solver (`body.contact.solve`; whole-body skill "Stance
  contact"), which fixes (2) and (3): no implicit contact damper, a friction cone instead of a stiff grip. The fox
  and Crumble use it. The people do NOT yet: `person-body.js` sets each joint by `drive.angle` with a servo, which
  overrides the solver's stance set points, and the trunk is kinematic. To move them: give stance limbs to the
  stance controller (no servo on them), make the trunk dynamic in y, pitch and roll, and give the foot two points
  (heel and ball) for (1). Measure with `scripts/stance-contact.mjs` (add a subject) and `people-body-cpu.mjs`.
  Update, second pass (2026-12-16): the people ARE on the stance contact now (`PERSON_SOLVE`; record
  `docs/ground-contact-20261216.md` section 8; test `tests/people-stance.test.js`). Lessons:
  - Stance joints must belong to the stance controller: a servo or `drive.angle` on a stance joint fights the
    contact. `anatomy.js` skips the drive on stance joints; `solve.servo` aims the servo at the stance set point.
  - Put the legs on the planner's clock (stride, stance share, phase). Standing: both legs mid-stance, else a leg left
    in swing carries nothing and the body falls 18 cm. A standing foot with no contact must reach down (`REACH`).
  - The foot needs a rolling sole (heel, a preferred middle, ball): one point pierced or tipped the foot.
  - Feed the set point's rate to the servo (`RATE_FF` 0.5): a lagging swing foot lands early and touches twice.
  - Keep the catch (an outside spring past 4 % of the leg, counted as `assist`): without it 13 to 22 of 28 walkers
    fell in 8 s. Fast walks (1.2 to 1.4 of the pace) still lean on it (up to 13 %).
  - Never let crowd logic read the body's feet as if they were the planner's: `pivotOnFoot` turned the root about a
    held foot, which moved the foot again, and a walker stalled (0.07 m/s). It reads `p.planFeet` now.
  - Do not lower the substep (1/600 s): at 400 or 300 Hz a child fell.
  - Cost 0.37 to 0.40 ms a body (2.3 times the kinematic body): 2 bodies at Quest keep the crowd update at master's
    cost (4.96 ms against 4.88 to 5.06 ms in the same VM; `people-body-cpu.mjs`).
- **At most `lod.bodies` anatomies**: the near people largest on screen (2 Quest and phone, 6 desktop since the second
  pass; before: 4 Quest and phone, 12 desktop; `createBodies`
  caps it at the live near slots). Made at most two a frame (0.3 to 1.6 ms each), dropped when the person leaves the
  near level. The cross-fade hides the first frames. A person who has a body keeps it until someone is 25 % larger
  on screen (without that, two walkers of nearly the same size swapped bodies; measured churn now 0.2 to 0.5 bodies a
  second). The body cost is not in the near band budget (`bandMs`): it has its own cap, and in it the band shrank
  from 12 to 6 near people at Quest.
- **Cost (Node, titan market at market_1, 72 Hz, `people-body-cpu.mjs`):** 0.15 to 0.16 ms a body, 0.63 ms for 4
  bodies at Quest; the whole crowd update 4.7 ms median at Quest against 4.2 ms with `BODIES=0` in the same build.
- **Captures of a lone walker** (`scripts/people-body-browser.mjs`, before/after builds in one strip): in the
  software renderer the page runs 20 to 60 times slower than Node, so the near band budget drops the walker to the
  middle level and the strip shows the middle program, not the body. The script sets `lod.budgetMs` to 1000 and
  looks the walker up again each frame (a stale person object put the camera inside the head).
- **The head turn is a joint now**: the neck's yaw joint has the biped's limit (55 degrees standing, 30 walking) and
  the field draws `p.headYaw` (the joint's angle) for people with a body.

## Inside a stride · 20 December 2026

See [muscle and tendon checks](../../docs/people-body/muscle-walk.md).
Read calf drive in the existing contact substep, after the Hill force update.
Keep the two field radii separate. Start both from the neutral size on each
write. Check the ellipsoid volume, repeat a zero-time draw and let the
walker go hidden and return. The close study uses eight paths and has an
extra sole correction on the mesh. Use the 52 crossing replays to check
actual contacts. A clean skin silhouette cannot establish that the foot
holds on the ground.

The [three-path calf study](../../docs/people-body/achilles.md) is a
diagnostic. Leave the aggregate motor in charge. At foot loads of at
least 80 N with calf torque over 20 N m the single envelope lost pull
14 times, separate paths 542 and a shared distal spring 548 out of
8,528 observations. Check Figure V at 1.40 m/s, left frame 59. Test
excursion and shortening at fixed input before tuning the material.
Read the shin-local angle from the solved ankle relative to its rest
angle. The toe may have been moved for floor contact. Save graph v2
includes each actor-space attachment and the actual paths in metres.

[The compression check](../../docs/people-body/calf-load.md) replays the
same motion with a passive fibre that yields in compression. This recovers
pull at frame 59. Compare tissue and load on the same physics substep.
The display averages foot load but keeps the last muscle sample. At the
same instant, zero pull with high motor demand fell from 4,433 to 203
in 76,595 foot samples. Keep the controller and old defaults until the
reference also checks recovery of shortened tissue and net joint work.

## Muscle-driven bodies · 20 December 2026

Start new human dynamics from [the Heath rig](../../docs/people-body/heath.md).
An agent may excite muscles only. Never write bone motion, inject a motor
moment, pin a foot or steer the root to achieve its intention. Keep gravity,
contact and applied disturbances distinct. Every active path must turn its
joint under a pulse. Check its signed moment arm against negative excursion
per radian over the joint range. With active drive disabled, a pulse must
leave the passive trajectory unchanged. Run `node scripts/stance-gpu.mjs`.
Keep sensor state, delayed recruitment, force, motion and the SDF/splat
binding on GPU. Treat earlier animated studies as historical references.

The [soleus volume reference](../../docs/people-body/soleus.md) replays
Figure V through a series spring and a reduced 3D mesh. At frame 59 the
solid still leaves 2.99 mm of slack. When comparing section growth,
convert polygon area to equivalent radius and subtract each rest radius.
The two rest profiles differ by 2.94 mm at the middle. Time refinement
passed, spatial refinement needs work. Preserve the eight material bands
under refinement and measure every signed cell. Total volume can conceal
errors. Regenerate the page and movie with `scripts/carriers/solid-*.mjs`.

## Shoulder transfer and surface motion · 17 December 2026

Use `#london?view=aisle` for the moving crowd and `--surface` with
`scripts/people-body-browser.mjs` for a single walker. The renderer can be
undecided when the world is mounted. Check it again during the first updates.
Only a solved near casual or coat walker needs the live response. Keep the
state with the anatomy and clear it on a direct jump to hidden. Never step
the response during a draw. Stereo views and redraws share the same solve.
Compare both edges of the silhouette and check there is space between
figures. A hand entering a neighbour's pane can look like a very large shift.
Run the [paired crossing and stop trials](../../docs/people-body/aisle.md)
before changing the pivot point of a turn or the width allowance for a load.

## Crossing the aisle · 17 December 2026

Separate overlaps on every step. Excite the stumble, coat, bag and memory
once when contact begins. Measure relative speed along the contact normal.
Test a grazing pass, a player who first appears in overlap and a sustained
push in both directions. Keep avoidance active during contact. An object
to the left of the forward axis has positive local X and calls for a
negative change in heading. See the [two crossing directions](../../docs/people-body/aisle.md#one-impact-for-one-crossing).

Read [After the stop](../../docs/people-body/arrival.md). Keep the route
speed separate from a forward push. Take the player's contribution only
after checking net travel past other obstacles. Keep the phase advance
and planned stride length distinct. Run `node scripts/walker-response.mjs
--arrival`, then add `--range` and `--holdout` separately. Keep one pair
per direction, load and entry time. A clean fall count can hide a high
impact. Count load during substeps and reject interrupted holds before
measuring a sole point across a display step. Recheck seed 41 at step
355 and seed 97 at 437. [One foot down](../../docs/people-body/pivot.md)
adds `--arrival --fresh60` and `--turns`. Bound extra turn cadence
by the walker's pace and remaining stride. Keep the full push demand.
Check seed 75 at 72 Hz, approach, step 350 substep 4. A shorter slide
can hide a harder landing. In `--motion` compare the drawn toe with
`support` at the end of each frame. Do not join positions across a
change of sole point or a substep with less than 2% body weight.
Run `node scripts/walker-response.mjs --trace 72 75 0 1 approach 349 352`
for the transfer. At a roll, `endV` retains the old point’s velocity.
Read `before` and `after` from the pad callback at one pose instead.
The [sole study](../../docs/people-body/roll.md) adds `--arrival --repeat`
for seeds 158–169 at all three rates. Compare the peak, the frame mean
and the impulse across several frames. A lower peak can hide more impulse.
Use a window around touchdown. The [earlier descent](../../docs/people-body/descent.md)
moved seed 75's peak from frame 350 tick 5 to 349 tick 4 and seed 158's
from frame 449 tick 2 to 448 tick 2. Keep seed 9 at 90 Hz in the check.
The ball lands more slowly but the midsole then reaches 6.71× at 444 tick 7.
Run `node scripts/sole-window.mjs --thresholds docs/people-body/descent-trials.json`
on both builds for the 34 trials that moved across 6× or 60 mm.
For a new comparison give both checkouts the same new paired JSON.
When changing damping, also check seed 34 at 60 Hz and 1.4× pace with
`node scripts/person-body-measure.mjs --roll --loads`.
For those 288 crossings, `node scripts/sole-window.mjs` measures peak
50 ms mean force per foot and total impulse. Watch seed 166, sudden
westbound entry, free hands, at 60 and 72 Hz. The direction of the
change can reverse with the display rate.

For a free arm, check flexion at the solved joints. Outward and forward
offsets change reach if added after setting the arm length. A wrist
anchored in the planner's frame can straighten the elbow as the shoulder
moves. Preserve the intended shoulder-to-wrist vector at the live socket.
Keep external hand targets for grip trials. Check the elbow distribution
and wrist excursion together with `node scripts/carriers/measure-tissue.mjs`.

### Check the sleeves from both surfaces

Run `node scripts/coat-clearance.mjs` with `--turn`, `--stop`, both or neither.
Use `--range` for 48 builds at 72 Hz. Check the actual near field after the
surface response. The sleeve and hand tapers both cleared the coat in one trial,
but sampling the coat axis against the whole arm exposed the rounded elbow join.
Reverse the query when the other region contains a smooth union. Treat the
signed values as estimates. Include the frame when the walker stops. A free
arm still needs room when the step weight drops to zero. Keep the shoulder
and wrist coupled then, and ease the correction out for external targets.
See [the fit and the limitations](../../docs/people-body/aisle.md#room-for-a-coat).

### Check a hem on a moving leg

Use `--wall` on those routes. For an open garment count trouser crossings
only through the side between the end planes. Check both end discs against
the arms too. A ball at each end of a capped cone includes space above the
waist and below the hem. Record the ball warnings separately. Look at both
views of the same stride. Cutting off the rounded ends exposed a ledge at
the waist. Covering that ledge completely put the sleeves into the torso.
Keep the waist measurement in the browser check relative to the jacket's
attachment. Check the [cut, control and close calls](../../docs/people-body/aisle.md#a-moving-hem).

## Resizing a character (Crumble at 2/3, the 4x pack foxes, 2026-12-15)

- Resize one default, the body definition, never a per-world scale. `similar(body, L)` (crumble-c-body.js) and
  `packFox(size, strong)` (spar-physics.js) use Froude similarity under the same gravity: lengths L, mass and muscle
  force L³ (the same multiple of body weight), inertia L⁵, times and periods √L, speeds √L, contact stiffness L²,
  damping L^2.5. Keep the integration step: the stiffness per inertia goes as 1/L, so a smaller body is a little
  stiffer per step. Test it.
- Code that places things by his size reads `crumbleM(x)` (a length as authored at 19 m, in metres now). It is not
  a literal. After the resize, `grep` for the old numbers: the patrol sweep, the contact parts, the belly clearance
  (`BELLY`), the crowd mover radius, the camera look-ahead, the dust and the shadow all had their own.
- Things that stay authored (the soft shadow, the field's smooth blends) are drawn in a group scaled by
  `CRUMBLE_SIZE`, with their signals divided by it. Do not scale twice.
- A test that hard-codes a height (11 m, 3.8 m/s) breaks quietly in meaning even when it passes. Write thresholds as
  `x * L` and `v * sqrt(L)`.

## Loaded stance and fast walks (2026-12-16)

- For the near anatomy, use the planner's height in the leg's inverse kinematics during loaded stance.
  Ease back to the actual trunk before toe-off. Using planned height all the way to lift-off increased
  slip. Keep the planned foot angle in both cases. Give the faster swing more velocity feed-forward.
- Move the hip and shoulder attachments with the planner's two transverse axes before solving contact.
  Turning the finished pose would move the planted feet.
- Check both the catch and slip. In 42 fast walks, mean catch share fell from 2.88% to 0.31% but at
  1.4 times pace the median of the slip medians went from 34 to 42 mm. See
  `docs/people-fast-walk-20261216.md`. Pass the same phase and sit weight to the body and the planner.

## Street outfits and shadows · 16 December 2026

A feature absent from a person's clothes still costs submitted geometry if its triangles collapse at
the pivot in the vertex shader. Count those triangles in each pass, including shadow. The ordinary
street bake uses 456 triangles far and 114 at dot. A group with any additional feature uses the full
people bake at 804 and 150. Robots use 984 and 216. Each bake comes from the mid field program.
Keep a fixed set of shared variants. Check the full group when adding a new kind or feature. Run
`node --test --test-isolation=none tests/{crowd-sdf,drift-crowd,crowds}.test.js` and repeat the
[street census](../../docs/street-budget-20261216.md#count-the-peak-casters). For foot control, compare
[sole contact, heel and toe](../../docs/people-roll-20261216.md) separately at three frame rates.
Add `--loads` to `node scripts/person-body-measure.mjs --roll` for [ankle rate, sole depth and force](../../docs/people-ankle-20261216.md).
Check the substeps before treating a second contact candidate as a second impact.
