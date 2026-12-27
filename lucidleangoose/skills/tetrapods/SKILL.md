---
name: tetrapods
description: Build or change a four-limbed animal in Lucid Goose (lucidleangoose/) on the shared tetrapod definition (src/engine/characters/tetrapod.js) - the slow loris (#loris, src/worlds/loris-body.js, loris.js) is its first species and Crumble's channels and signals use it. Covers the species table (girdles levelled from the limb drops, three-segment limbs with digits, joint limits, generated Hill muscles under Crumble's names, fat, gait, palette, skin shapes, behaviours), Froude scaling of Crumble's tuned constants (similar, REFERENCE), per-animal timing (individual), the branch grip and why it carries no force, the held pose (freeze, groom, defend), the eye finish with tapetum shine, the env 4 character light for any field (userData.fieldCharacter), level of detail, the long-press card and anatomy panel, list_characters cues, cost and faults. Use this when adding a species, when a small animal launches, tips over, slides or collapses, when a field draws a huge blob, or when measuring a creature's cost.
---

# Tetrapods: one definition, many species

## Unplanned touch and locomotion · 27 December 2026

Read [Claudio at Jubilee Park](../../docs/claudio-pavement.md) and run the encounter, patrol-proximity and moving-support tests. Steer with finite traction. Integrate real momentum and return world corrections to the next body step. Treat a path as a preference. A stopped animal can still be hit. Test lateral refuges against the actual ground and reach of articulated limbs. Use the current SDF for narrow queries where a flat bound would turn an overhead fly-by into a collision. Test both a real miss and an unseen hit.

A planted paw on a vessel needs a support ID, local anchor and velocity at that point. Give each paw its own claim. Check available normal load and friction before accepting a no-slip target. Release claims on liftoff and retain momentum on loss of support. The four ferries expose foredeck patches, but the dog still needs boarding and mixed pier/deck support.

## Short visits by Claudio · 23 December 2026

Use [the gallop](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=gallop&light=day&cue=clue), [the wide view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=laps&light=day&cue=clue), [controller](../../src/worlds/claudio-run.js), [scene binding](../../src/worlds/claudio-visit.js), [licences and timing](../../docs/claudio-data.md) and [measurements](../../docs/claudio.md). The Thames and field company now live in `src/engine/atlas/`. The original study imports them. Test the app, then rebuild and check the legacy bundles with `node docs/studies/titan-atlas/build.mjs` and `--check` after shared changes.

* The [sheet](../../docs/claudio.pdf) gives about 55 cm at the withers and 20 kg at last weighing. Keep the original 46 cm landmark coordinates in one frame. Convert lengths once in the body definition. Check both settled coat heights with the field sampler and sum the four paw loads against 196.2 N. Scale stride time by the square root of the length ratio at fixed gravity. Recheck the turn into the exit, where a sudden change of bank cost 35 mm of planted reach before steering was eased.
* Use `makeRun` with one live focus, a flat floor, approach and exit on the negative X side and circular props. Count actual bearing changes. Fire the authored cue once at a turn fraction. When the dog goes, remove his field from drawing and contact queries. Keep the dropped object. Reset from scratch on rewind. Test the same time twice, a slow device skipping the drop tick, and the reversed visit.
* For a run, check the footfalls before the speed. Use [rotary gallop](../../src/engine/characters/gallop.js) for this dog. Hind and fore leads oppose one another. Latch each duration at impact. Change schedule constants in [Lean](../../lean/Gallop.lean), regenerate with `npm run generate:lean` and check `npm run verify:lean`. Check independent durations, two flights, no force in either flight and the span between solved toe pairs. A trot played faster will fail these checks. Preserve the Liverpool trials for slower travel.
* Check extension and collection from the side at 1.267 and 1.442 s, including the harness, lumbar bridge and tail root. Check pad bounds on the actual field, separately from the planned anchors. The rear toes can reach the fore toes if you extend reach too far on collection. On bends reduce lift for the inside limbs. The shared follow camera must take its target from the same tick as the pose. Keep Reset and the two-finger release.
* Keep the reduced gallop separate from the detailed anatomy solver. Test that a gait clock cannot advance the trunk with zero muscle strength, a paw has zero traction in flight, each plant stays in world space, and the pose obeys joint limits. The normal impulse shape and vertical controller are prescribed. Lean verifies single-contact algebra. Do not infer whole-body balance from the proofs. Run `node --test --test-isolation=none tests/claudio-{body,run}.test.js`. Inspect both curves in portrait and the near rail in the delivery view. Test against a moving focus, a prop on a bend, a prop on the return lane and both directions.
* Tail colour is directional. Keep the warm underside on the ventral normal at both resolutions and move it with the dark edge. Compare a broadside, a rear view and a raised moving tail. Keep appearance widths independent of anatomical lever arms.

## Testing a muscle that crosses two joints

Use [Claudio’s case and measurements](../../docs/claudio.md) and [his tests](../../tests/claudio-body.test.js). Express both attachment offsets in their actual bone frames. Derive both signed arms from one length and feed both rates into one Hill unit. Show the actual offsets in the anatomy view. Disable that unit on one side and compare angles and contralateral load in a free stance with posture springs off. Sweep the full range and check instantaneous power. Keep small tissue masses positive through serialization. Key attention history by individual, even when several actors share the same field or species code. Check that a far-away duplicate leaves the local gaze trace unchanged. The public character sheet is approved. The source photos remain private.

Run `node scripts/claudio-travel.mjs` before claiming travel under muscle power. In the current anatomy solver even `free: true` keeps the treadmill moving. For a straight test use `speed: v, drift: [0, -v], turn: 0` and measure trunk displacement on the fixed floor. Inspect the two eye rays against actual pier triangles. [Baseline and failure cases](../../docs/claudio.md#can-claudio-run-round-an-obstacle).

## Species and scale checks from the Heath · 21 December 2026

See [the session guide](../scene-direction/session.md) and [whole-body](../whole-body/SKILL.md). Keep the ape, human and running lion useful as independent tests of one body abstraction.

* Crumb and Crumble refer to the ape work. Use plausible great-ape segment ratios, scapular travel, mobile shoulders, load-bearing hands, knuckle and foot contact, and neck support. Check the skeleton in more than one view against a documented reference. A convincing silhouette or long arms alone cannot establish gorilla plausibility. Preserve an uncertainty list where no measured species data is available.
* At large human scale recompute mass distribution, lever arms, inertia, feasible muscle force, joint range and stance. Froude similarity is a starting estimate for timing. Check acceleration, traction, turning, air drag and water loading empirically. World scale alone guarantees no particular speed. Reject sliding, level, constant-rate travel that reads as a wheeled machine.
* Progress from unilateral reach to grip, loaded balance, controlled release and catching. Test light props before a parking bot or loose car part. Keep reactions to yellow taxis, gulls and diving dragons as task-level goals. For juggling, verify a ballistic free interval and a real catch impulse. Test an evasive step while carrying a load. Do not paste a prop onto a hand.
* For the lion compare actual spinal flexion, scapular excursion, left and right leads, paw sequence, flight, landing forces and tail balance over several speeds. Use the quadruped as a check on portability beyond the standing human controller.

Record and results: `docs/slow-loris-20261215.md` (stock-take, design, costs, captures, what looks wrong).
Muscle-driven body: `docs/crumble-c-anatomy-20261215.md`. Anatomy panel: `docs/anatomy-panel-20261215.md`.

## Files

- `src/engine/characters/tetrapod.js` (no DOM): `girdles`, `REFERENCE`, `similar`, `limbMuscles`,
  `tetrapodBody(spec, { substrate, individual })`, `individual(seed)`, `supportAtLeast`, `tetrapodShapes`,
  `tetrapodChannels`, `tetrapodSignals`, `updateGrip`, `tetrapodPrim`, `tetrapodField`, `createRoutine`.
- `src/engine/characters/anatomy.js`: the simulation (`createAnatomy`). The tetrapod body is its input.
- `src/worlds/loris-body.js`: `SLOW_LORIS` (the species table), `lorisFields(substrate)`, `createLoris`.
- `src/worlds/loris.js`: `addLoris(world, parent, opts)` (one animal in any world: LOD, torch, eye shine,
  anatomy, actor) and the `#loris` studio.
- `src/worlds/crumble-c-body.js`: `crumbleChannels` = `tetrapodChannels` + glow; `crumbleSignals` =
  `tetrapodSignals`. `crumbleAuthored` is the body REFERENCE was tuned on (19 m).
- `src/worlds/fox-body.js`: `RED_FOX` (the fox species), `createFoxBody(actor)` (the fight's goals in, the fox's
  channels and the anatomy panel's state out), `writeLimbs`. Used by `src/worlds/sparring.js` (duel and encounter).
- Tests: `tests/tetrapod.test.js`, `tests/fox-body.test.js`.

## Add a species

1. Copy `SLOW_LORIS` and change the table: `trunk`, `fore` and `hind` (three segments each: length, radius
   pair, rest, lo, hi, sweep, lift, extend, raise, push), `pad`, `digits`, `head`, `muscle`, `fat`, `gait`,
   `contact`, `palette`, `skin` (trunk, head, face shapes), `far` (ids kept at the far level), `behaviour`,
   `speed`, `height`. Leave `control` empty first: the constants come from Crumble by `similar()`.
2. Check in Node before any browser: `createAnatomy(tetrapodBody(spec))`, `settle(1)`, then step 20 to 60 s at
   several speeds and count limbs down (`sim.limbs[i].contact`), trunk pitch and roll. Keep the test of
   `tests/tetrapod.test.js` style: share of time with fewer than 3 limbs down, max pitch.
3. Build the field documents (`tetrapodField(spec, sim)` and `{ far: true }`), `compileField` them, and print
   the group bounds: a bound of a metre on a 20 cm animal is a fault (see "Faults").
4. Place it with an `addLoris`-like function: `implicit(doc)` objects with `userData.fieldCharacter = actor`
   (env 4 light), the actor in `world.fieldCharacters` (its `level()` is called each frame), `registerAnatomy`
   (card name and Anatomy button), `world.objects.set(id, object)` (list_characters `at`, `follow=`), and an
   entry in `registerActors` (src/engine/agent-control.js) for cues.

## Rules learned (each cost a failed run)

- **Scale Crumble's constants, never copy them.** Posture, roll posture, damping, joint limits, activation
  times and the substep are tuned for a 13.8 m limb. On a 0.15 m limb they launch the trunk or tip it over.
  `similar()` gives times x sqrt(lambda), rates x 1/sqrt(lambda), stiffness per inertia x 1/lambda.
- **The substep need not follow similarity.** The loris uses 1/1440 s with the old springs and 1/720 s
  with the solved contact. Check 60, 72 and 90 Hz frame intervals when changing the step.
- **Solve the first joint's sweep from stride x duty** (tetrapodBody does): a hand-set sweep made the feet slide
  on the treadmill. The walk matches the ground only at full amplitude: keep `gait.walk` at or below the slowest
  speed used.
- **Elbows point back.** The fore limb rest angles must bend the elbow backwards (loris: -0.25, 0.6, 0.85) and
  the wrist lift must be positive, or the hand presses into the support and never lifts.
- **A grip must not pull.** A negative normal force (the hand holding the bark) or extra friction made the trunk
  dive (pitch 1.4 rad). The working grip is a hold: a planned stance limb within `contact.gripReach` of the bark
  stays "down" and is not lifted early; it carries no force (anatomy.js contact, `holding`).
- **Late touchdown**: a foot swung on an arc rises about R(1 - cos theta) at the ends of the arc; when that is more
  than the contact sink (W/k), the limb lifts early. `seg.extend` (a squared sweep term) keeps it down.
  `gait.land` did not help.
- **Crumble's rolling hands.** One offset sole follows the wrist. Place the friction point
  at the tangent and mark the three compressible knuckles with `pad: true`. Regenerate with
  `node scripts/fields/crumble.mjs`. Compare the near union with the far ellipsoid in
  `node scripts/crumble-contact.mjs` before judging the silhouette. See the
  [rolling pad](../whole-body/SKILL.md#rolling-on-a-yielding-pad) and [film](../../docs/studies/03-hand/rolling/plant.mp4).
- **Loris grip** (2026-12-16, `docs/loris-grip-20261216.md`): share the load equally through the long overlap.
  Accept early contact in the final 30% of swing, with half reflex gain and no null-space pull. Keep the support
  tangent to the drawn branch. A flat support left the first animal 8.5 mm high. The climb still peaks near
  0.06 m/s. Run `node scripts/stance-contact.mjs loris` to stress the grip through 0.15 m/s.
- **A lower, more flexed stance** lowered the loris 1.5 cm and cost 5 % of its three-limb time. Change the skin
  (longer trunk shapes, fuller upper limbs) before the skeleton.
- **Vary each animal**: `individual(seed)` gives stride, duty, speed, phase, tempo and handedness; the routine's
  durations and the head's wander use them, so no two animals loop alike.

## Wings: the hexapod (Squibb, `src/engine/characters/wing.js`, `src/worlds/squibb-body.js`)

Record: `docs/squibb-anatomy-20261215.md`. Studio: `#dragon?view=flight` (side), `view=flight-front`.

- **Wings are an extra limb pair, not the fore legs.** The skin already has four legs and two wings; a bat-type
  "forelimb = wing" plan would remove two legs the walk and the perch use. The species table carries
  `plan: 'hexapod'`, `legs` in the tetrapod format and `wing` for wing.js. The wing's skeleton is read from the
  skin's own expressions (WingArm, WingForearm, WingFan), so bones and skin cannot drift apart.
- **Evaluate field expressions compiled, not interpreted.** A recursive evaluator with array zips cost 17 ms a
  frame (most of it garbage). `compileExpr` and a cache of the fan stations (linear in the tip lag; a 0.01 grid
  in the airfoil blend) brought one dragon to about 0.8 ms a frame at 10 dragons.
- **Bursts alone do not make a beat on a heavy wing.** Feed-forward CPG bursts on the pectoralis and the
  supracoracoideus gave +-11 degrees and the wing sat at its lower limit. What works: the CPG moves the stretch
  reflexes' set point (equilibrium-point control, Feldman); bursts only add a little. Pronation leads elevation by
  0.1 beat; the sweep needs a stiff reflex (80) and damping (6) or it swings to its limits and the wing loses
  thrust.
- **The frequency is set by the wing, not by the flyer.** At 1.4 Hz (flyer.js) the amplitude collapsed; 0.9 Hz at
  full power is near Pennycuick's estimate (0.82 Hz) for this mass and span. Take power, air speed and bank from
  the flyer (`demandOf`), not its beat.
- **State the fiction in numbers.** Real muscle stress (0.3 MPa) does not move the wing: the model needs 30x
  (`fiction.stress`). The body's volume gives 28 to 32 t; the flight uses 1800 kg. Mean lift is 0.6 to 0.7 of the
  weight; the flight path stays with flyer.js.
- **The skin's built-in incidence (about 22 degrees in the outer bays)** makes a normal-force aero model produce
  drag of about 0.4 x lift. Use lift square to the relative air with a drag polar (blade elements on the
  membrane's triangles).
- **The panel's state must keep its counts.** innerFieldDoc builds the field once; bones, muscles, tendons and
  fat must be the same lists every frame (a test checks this).
- **Rebuild the document after a table change**: `node scripts/fields/build.mjs` writes `physics.anatomy` into
  `public/dragon/squibb.json`; a test fails when the table and the document differ.
- **Mass from tissues, not a guess** (`src/worlds/squibb-mass.js`, docs section 9). Sample the skin's own SDF
  regions on a grid (a cell counts once, for its region's layer path), give each part tissue shares, multiply by
  densities (bone 1900, pneumatised flier bone 800 as a whole bone, muscle 1060, fat 900, lung 300, air sacs ~0).
  A membrane is too thin to sample: area x thickness x density. Scale every density by ONE fiction factor to the
  game's mass, so the CoM and the inertia's shape stay the tissues'. Squibb: 75.5 t of tissue, factor 0.0238. The
  primitives' sum (40 m^3) was wrong; the sampled skin is 75 m^3.
- **Centre of lift: measure both.** The planform's area-weighted quarter chord (geometry) and the blade elements'
  beat-averaged centre of pressure (wing.js keeps `liftZ`, `thrustY`). They differ by up to 1 m with power: the
  stroke's timing moves the pressure centre more than a 0.2 m girdle move does. Change the stroke first, then
  place the girdle.
- **Wing placement: one constant.** `SQUIBB_SHOULDER` (squibb-body.js) feeds the skin (wings.mjs), the rig reads
  it back from the skin, and the flight girdle's bones, muscle origins and fat are given as offsets from it. Moving
  the girdle 0.4 m overshot (11 % static margin, lift 0.5 m behind the CoM with the new stroke); 0.2 m gave 7 %.
- **"Two half flaps" is the tip, not the shoulder.** The elevation had one peak a cycle; the skin's tip lag
  copied the cloth's ripples (3 to 4 flicks a stroke through a 12/s filter) and the sweep and hand rang at 2 to 3
  times the beat. Low-pass the lag (`membrane.lagRate` 2), damp sweep (30) and fold (8). Count turning points WITH
  hysteresis (2 degrees, 2 cm); a bare local-maximum count reports noise as flaps.
- **A longer downstroke needs a stronger upstroke.** Warping the set point to 62 % down left the upstroke 38 %; with
  a 3 % supracoracoideus the stroke shrank at full power. 6 % (birds: 1/10 to 1/2 of the pectoralis) restored it
  and raised the lift from 0.61-0.68 to 0.67-0.72 of the weight.
- **The flyer pitches by the model, as an attitude.** `wingFromModel(doc.physics.mass)` (flyer.js) gives the lift
  arm; `stepFlyer` follows `trimPitch(wing, lift)` into `f.trim` and `attitude()` adds it. Do NOT feed the moment
  into the spin as an upset: the upset cuts the lift (`cos(upset)`), and in a 3 g pull-out that sent Squibb into the
  street (6 grazes in 10 rooftop runs, before 0). Everyone flies on `SQUIBB_FLYER` (src/worlds/squibb-wing.js);
  `SQUIBB_WING` has no arm. Record: docs section 11.2.
- **Every flying Squibb runs the muscle wing** (`squibbDrivenWings`, squibb-body.js, used by dragon.js for any
  driver): after the driver's flight pose, step the model by the demand and write Stroke, WingLag, airfoil and
  foldWings blended by `air`; not stepped on the ground. Give the model the cruise air speed during take-off, not
  22 x air: the posture's incidence grows as the air slows and the pronation went 9.7 degrees past its limit. Cost:
  1.8 ms a frame a dragon before the distance change (Node, this container). Record in docs section 11.3.
- **Keep the 120 Hz muscle rate at distance.** At 60 Hz the wing hitched in a dive. Reduce soft substeps
  from four to two only in distant cruise. Convert the stored Verlet displacement when the substep duration
  changes. Use world distance divided by actor world scale, including the parent stage. Test the beat at
  60, 72 and 90 Hz with `tests/squibb-beat.test.js`. Run `node scripts/squibb-lod-bench.mjs` to compare
  costs. See `docs/squibb-anatomy-20261215.md` section 12.


- **Goals, not curves, for reaching and balance.** A tetrapod body with `withAbduction(body)` (whole-body.js, re-exported
  here) can reach, swat, grab and perch: `createWholeBody(sim)` takes holds, reaches and a trunk goal and gives muscle
  activations through anatomy.js. Crumble on One Canada Square runs on it (the `whole-body` skill,
  `docs/rooftop-stand-20261215.md`). Use it before writing a timed limb curve.


**The beat's hitch (2026-12-16).** A turning-point count does not see a hitch: a wing can slow and then speed up again
in one half-stroke without reversing. To measure it, count the speed peaks in each half-stroke (there must be one).
Three causes found on Squibb:
- A cosine phase warp slows the middle of the longer half. Use `strokeWarp` (constant rate in each half).
- If you change the downstroke share, move the muscle bursts with it. The upstroke muscle's burst must start near
  the new bottom.
- An equilibrium-point reflex alone is late against the air's load at the start of the downstroke. Use a
  feed-forward burst, and keep the reflex soft.
The closed loop does not respond in a regular way to one-value changes. Use `scripts/squibb-beat-search.mjs`.
Record: `docs/squibb-anatomy-20261215.md` section 10.5.

## Surface patterns fixed to the body (hair, rust, suits)

Record: `docs/sdf-materials-20261215.md` section 8. Code: `src/engine/field-rest.js`, `field-shader.js`
`skinFrame` (mixed in `surfaceAt`), the WebGL2 bake `hairFrameAt`.

- **Never orient a limb by the shortest arc from +y.** `setFromUnitVectors(up, axis)` is near-singular for a limb
  that hangs down: its roll about the limb turned 130 to 300 degrees in a 2 s walk (Crumble's "drill" arms, owner
  2026-12-15). Use `boneQuat` (y along the axis, x toward the actor's +x, the hinge axis), also in the GPU
  skinner (`lucid/core/physics/xpbd-gpu.js`).
- **A pattern needs rest coordinates, not a frame.** One frame per region (the first primitive's) slides the
  pattern over every other part of the region. Each framed primitive records its rest frame at compile
  (`recordRest`); the shader carries the point back to the rest pose through each rigid part and mixes the
  results with the smooth union's weight. Read `c.rest` (actor rest pose) for anything that must stay on the
  skin (grime, rust, seams); `c.q` is the same point in the first primitive's rest frame; `c.bend` turns a
  rest-pose direction (the comb) into the pose now.
- **Soft parts must not carry the frame.** Muscle bellies and fat (shapes with a `reach` param) lag their
  bones; with them in the mix the drift was 0.15 m, without them 0.01 to 0.05 m.
- **A plain `union` node makes one region per primitive** (field-program.js), so each part already has its own
  frame; only `smoothUnion` regions need the mix.
- **Check with numbers, not pictures**: `tests/hair-frame.test.js` holds skin points fixed and requires their
  pattern coordinate to move less than 0.08 m over a walk. A strip of frames shows the fault only if you crop
  one limb and compare frames side by side.
- **Mind the cost of the mix.** On SwiftShader, mixing the frame in a separate pass over the parts cost about
  40 % of the fields pass; folding it into `surfaceAt`'s loop (it has the distances) and a quarter-width join
  (`FRAME_K`) made the shading part small; the mixed frame inside the march loop cost a further 14 %, so the
  relief uses the first part's frame only. Measure A and B at the same time (concurrent runs): the machine's load
  changes the wall time 3x between runs.
- **One hair finish for all sizes**: the material scales its pattern by the character's height (`env 4` slot 35,
  `Ctx.species`, 12.7 m = scale 1). The loris coat is the `hair` finish now. Depth x size and frequency x 1/size
  keep the slope, so the march bound `HAIR_L` = 2.07 stays.

## The fox (`src/worlds/fox-body.js`, record `docs/fox-body-20261216.md`)

The fight (`spar-physics.js`: point masses, the contact layer between agents, modes) stays the master of where each
fox is. The fox body is a treadmill simulation under it: the fight's actor gives goals, the simulation gives the
limb points, the trunk points, the head turn and the anatomy panel's state. Rules learned:

- **Make the species from the field's rest points**, not from new numbers: `chain()` turns the shoulder, elbow, wrist
  and paw points of `fox.json` into segment lengths and rest angles. Then the simulated limb at rest draws exactly
  the field's limb, and the channels are offsets from the same rest points (`writeLimbs`).
- **A canid trunk sags under its own weight with Froude-scaled constants.** Working values for a 0.37 m trunk:
  muscle force [16, 12, 8] (now the shoulder and hip only; next items), `control.reflex` 40, `trunk.posture` 800, `trunk.rollPosture` 5000. With less the trunk
  drops to the ground when the fox moves.
- **Digitigrade hind limb**: rest about 0.75, -1.79, 1.42 rad (hip, stifle, hock); limits [-0.7, 2.0],
  [-2.7, -0.2], [0.2, 2.7]. The hock must not reach 0 or the limb locks straight and the pelvis bounces.
- **Gaits are a table blended by speed** (walk, trot, gallop: offsets, duty, stride) written at run time into
  `limb.offset`, `body.gait` and each first segment's `sweep`. A gait change needs no new body.
- **The moves are goals, not curves**: crouch, pounce stretch and tumble curl are `pose` blends; the fore-paw reach is
  a two-link solution toward `actor.contactPoint`, given as a pose; the bite turns the head with `look`; rearing is
  `alert`; a limp fox has low `body.tone` and `body.reflex`; in the air (leap, held, thrown) the trunk gets an upward
  force M x g and `limb.support` -1, and a held fox paddles (speed 1.2).
- **Turning and gallop on the stance contact (2026-12-16, `docs/ground-contact-20261216.md` sections 7 and 9).**
  `fox-body.js` passes its yaw rate as `turn` (pivot at the trunk's middle). Without abduction the anatomy gives the
  legs only the along-body part of the ground's turn and the sideways part slides (slow turning trot 0.23 of the
  stride). The gallop's sag (14 % at 4.5 m/s) was muscle strength: the carpus and hock asked more than their capacity
  in 38 to 62 % of the stance samples. Both are changed now (next item).
- **Limb strength from a source, and abduction (2026-12-16, record `docs/fox-body-20261216.md` section 8).**
  - No per-muscle PCSA table could be read here (Williams et al. 2008 greyhound, Shahar and Milgram 2001: the full
    texts are on hosts the proxy refuses; PubMed Central has no full text for them). Do not invent PCSA values. What
    the record does instead (`foxStrength`, `GALLOP`): the fore pair carries 0.6 of the weight (Walter and Carrier
    2009), the gait's duty gives the peak force of one limb (half sine), the skeleton's rest pose gives each joint's
    lever to the paw, and a NAMED reserve factor `GALLOP.reserve` = 2 (peak isometric torque / peak stance moment)
    gives the extensor force. Result `RED_FOX.muscle.fore` [16, 27.7, 13.6], `.hind` [16, 23.8, 16.2] body weights
    (was [16, 12, 8]). The shoulder and hip keep 16 (not sourced; they never saturate). When a PCSA table becomes
    readable, replace the reserve by PCSA x 0.3 MPa x moment arm.
  - `tetrapod.js` reads `spec.muscle.fore` / `.hind` (optional, per limb pair) before `spec.muscle.force`.
  - **A stronger muscle is a stiffer reflex loop**: tone and the stretch reflexes are activation, so doubling `fmax`
    doubles the reflex force and the walk and trot bounced. `spec.muscle.reflexAt` (the strength the reflexes were
    tuned at) sets `m.gain` = reflexAt / strength on tone and reflexes (`anatomy.js`); feed-forward keeps the full
    strength.
  - **Set a new muscle field on EVERY muscle record, never on some**: `m.gain` on only the strengthened muscles made
    the anatomy loop polymorphic and doubled its time (+0.9 MB a frame). `anatomy.js` gives each record `gain: 1`.
  - **Abduction** (`withAbduction`, `RED_FOX.abduct`: -0.3 to 0.5 rad, abductor and adductor strength 2 body
    weights; Pampas fox myology says the fore limb favours sagittal motion). With strength 6 (the default) the drawn
    slow trot bounced (1.17 to 1.25 touchdowns). `forward` lays the chain out in `l.plane` and turns it by the
    abduction; the drawn IK (`reachPaw`) works in the simulated abducted plane and leans across it (LEAN 0.06 m).
    Turning the plane through the drawn paw (exact IK) asked for more reach than a stance has.
  - Result (simulated paws): slow trot 0.06 to 0.033 of the stride, 1.0 touchdown; slow turning trot 0.23 to 0.10;
    sag at 4.5 m/s 14 % to 2.2 %; gallop slip still 0.06 to 0.11 with 1.2 to 1.6 touchdowns. Cost +0.11 ms a fox
    (the abduction joints). What is left is stance control (late landing handed to the CPG's stance command, which
    lifts the paw again; lift-off scuff), not strength. A "seek" stance option did not help on average; removed.
- **Froude time for size**: the pack fox (size 4) steps its body with dt / sqrt(size) and speed / sqrt(size): the
  body is simulated at size 1 and drawn at size 4. One body costs 0.14 to 0.21 ms a frame in Node (encounter, duel).
- **Feet that stay on the ground: plant the DRAWN paws, not the simulated ones** (record section 7). The engine's
  stance paw skates: the implicit contact damper (`c * (ey^2 + ez^2)` in `jointIntegrate`) pulls every joint rate of a
  stance limb toward 0, the muscles lag the CPG by 0.2 to 0.3 of a cycle and push past friction, and the paw bounces.
  Crumble skates too; the loris grip and `whole-body.js` `plant()` do not hold a paw still. Physics tries all failed
  (0.15 to 0.45 of the stride at best): a stance velocity constraint, a damper toward the ground's rate, stance IK,
  a swing planner, CPG phase lead, the grip hold, one-sided damping, friction 2.5 to 5; IK angles written back into
  the simulation sink the trunk. What works (`fox-body.js` `plantPaws`): on the CPG's own clock, a stance paw keeps
  its WORLD point, a swing paw arcs to a foothold half a stance ahead, each limb is posed by two-link IK from the
  simulated girdle, and the pose is undone before the next simulation step (drawing and panel only). Slip went from
  0.24 to 0.86 of the stride to under 0.005, size 1 and 4, walk to gallop; one touchdown per stance.
- **Update 2026-12-16: the simulated paw holds now** (`anatomy.js` `body.contact.solve`, `FOX_SOLVE`; whole-body
  skill "Stance contact"; `docs/ground-contact-20261216.md`). Simulated slip at 1.2 m/s 0.39 to 0.05, size 4 at
  1 m/s 0.27 to 0.035, the gallop 0.83 to 0.07 to 0.12; standing sag 1.7 % to 0.01 %. `plantPaws` stays as a small
  correction (it moves the paw 0.04 to 0.09 m at size 1, was 0.05 to 0.16). Open: the gallop has 1.3 to 1.6
  touchdowns a stance and sags 14 % of the leg at 4.5 m/s; a walk while turning slides 0.23 to 0.41 (the anchor is
  in the treadmill frame). `createFoxBody({ solve: false })` gives the old springs, `{ plant: false }` the simulated
  paw. Crumble is on the solver too (`CRUMBLE_SOLVE`: slip 0.6 to 0.7 became 0.02 to 0.04, 1.0 touchdowns, sag
  under 0.5 %). The loris now holds on the same solver (see “Loris grip” above).
- **Measure what is drawn, in the world**: `scripts/fox-slip.mjs` takes the paw from the channels, placed as
  `sparring.js` places it (position, yaw, size), and splits cycles at mid-swing. Per-contact counting hides
  re-placements. Splitting at the phase wrap merges early landings. Run `tests/fox-feet.test.js`.
  To check a repeated entry into the 5 mm height band, use [the solver trace](../../docs/fox-landing-20261216.md).
  Confirm the normal impulse before counting another load on the paw.
- **Froude scale is not the cause, but it doubles turn effects**: a pack fox's stance lasts sqrt(size) longer in
  world time, so a turn moves the frame twice as far under a planted paw (0.8 rad/s at 1 m/s: 0.27 of the stride).
- **The gallop stride comes from the stride frequency** (about 3.5 Hz for 6 kg, Heglund and Taylor 1988), not from
  `foxPose`: its 1.34 m at 3 m/s asked for a 0.47 m stance, past the limb's reach.
- **Open: the fight still slides** (duel 0.29 m per touch, before 0.37; encounter 1.07 m, before 2.53). The gait
  clock comes from forward speed times (1 - skid): a fox shoved back or circling crouched moves fast with a still
  clock, and its paws go out of reach. Releasing the paws on a crouch or skid made it worse. Next: a clock from the
  actor's ground velocity in all directions.
- **Jacobian sign** (angle positive forward): d(end y)/d(theta) = (end z - joint z), d(end z)/d(theta) =
  -(end y - joint y). The first stance constraints had both inverted.

## Fur that moves with the body (`src/worlds/spar-coat.js`)

- **Upload only the patches that moved.** Each patch keeps a signature of its inputs (attachment shape, pose,
  colours, coat inputs); a patch inside the tolerance is not combed and not uploaded. `splats.js` `setRange` merges
  the dirty rows into `records.updateRanges` (floats), and `gpu-splats.js` writes each range alone. Encounter:
  672 to 323 KB a frame. The duel's fur moves everywhere every frame (705 KB): the tolerance alone does not help it.
- **`Math.hypot` is slow in V8** (3 to 10 times `Math.sqrt`): the first rewrite was no faster until it was removed.
- **Closures made per coat make the call sites megamorphic**: V8 then does not inline the helpers, and every double
  argument and return is a heap number (414 KB a frame for seven coats). Module-level helpers that pass values
  through a module `Float64Array` scratch allocate nothing.
- **An object field that once held a non-number is "Tagged"**: every double written to it allocates. This is the
  rest of the fox's allocation (anatomy.js, about 400 KB a frame for seven foxes); not fixed.

## Paused means frozen (2026-12-16)

- **A character's clock owns its time, not only its step.** `characterClock` (anatomy-xray.js) has `paused` (the
  person's, from the panel), `held()` (a scene that drives the character and is paused: the rooftop stand), `time`
  and `tick(dt)`. Run the mind, the soft layer, the wing model and every sine of time on `tick(dt)` and `clock.time`.
  A world time `t` passed beside a scaled dt keeps sines, sways and keyed waves moving while the dt is 0.
- **A scene's pause must hold the drawings too.** The rooftop stand paused its simulation, but dragon.js stepped
  Squibb's mind by the world's dt: 43 of his 87 skin channels kept moving. Give the driver `held`.
- **An event on a story variable must fire once.** placed-scenes.js re-armed every event with no distance at once,
  so `stand` (on `rooftop_stand` true) fired every other frame and restarted the attacks: no pause could hold.
- **Check pause in data and in pixels.** `tests/pause-freeze.test.js` compares the skin's channels after 2 s paused;
  `scripts/pause-check.mjs` compares two screenshots 2 s apart. The toolbar's pause re-draws once at full
  resolution by design; a pixel check must start after that frame.

## Faults found

- **Fat shapes with no radii draw at the default size** (a 1 m blob, and a field pass 100 times slower). The
  skin lists name fat pads by id; `tetrapodShapes` must copy the radii from `spec.fat` (it does now). Check the
  compiled group bounds after any skin change.
- **The camera inside a long thin field's bounds is fine** (the pass draws back faces); a figure that seems to be
  in the wrong place in a headless capture was the capture script changing the resolution select mid-run. Do
  not switch `#resolution` in captures; leave it adaptive.
- **Level-of-detail pixels follow the render scale.** `level(eye, camera, height)` gets the render target's
  height, which the adaptive resolution lowers (about half on SwiftShader). A switch tuned headless is too
  high for a phone. The loris switches at 120 / 150 px; 200 and 300 px were tried and reverted.
- **Portrait framing**: on 390 x 844 the horizontal field of view is about 21 degrees: a 25 cm animal seen from
  the side needs about 1 m of distance.
- **The lamp colour of env 4 is fixed and warm** (materials.js, env 4 `lamp`): a torch turns a grey coat orange.
  Keep the torch level low (the studio uses 0.32) and let the eye shine carry the night look.
- **The eye finish** emits only through the paint's `emit` channel (`shine`); the caller sets it from the angle
  between the torch, the head's forward axis (headFrame.z) and the eye. Without the channel the eyes are dark.

## Measuring cost

- Physics: in Node, time `createLoris(...).step(1/60)` plus `channels()` over 600 frames (median and p95), against
  `createCrumbleC` (+ `crumbleChannels`) and `createSparring().step` (foxes). Results in the doc, section 6.
- SDF pass: `scripts/crumble-studio.mjs <jobs.json> --out <dir> --size 390x844` with `cost` jobs
  `{ name, doc, target, dist, az, el, fov, height, frames }`; write the species' documents to JSON first (the
  script fetches `doc` from the checkout: `public/`, `docs/`, `src/`). Choose `dist` so that each figure has the
  same height on screen (600, 200 and 60 px). On SwiftShader one near frame takes 20 to 35 s: run it in the
  background, five frames a job.
- Captures of the app: build `dist/` (`npx vite build`), serve it, open `/?offscreen#loris?view=front&clear=1`
  at 390 x 844, wait about 15 s. The long press needs touch events (CDP `Input.dispatchTouchEvent`, as
  `scripts/pick-characters-browser.mjs`), then `window.lucidGoose.navigation.card`.

## The biped (people, 2026-12-16)

A person is the same table shape (`fore` = arms, `hind` = legs, three segments each) built by `person-body.js`
`bipedSpec(b)` from `biped.js` BIPED and a crowd person's body; `limbMuscles` and `neckMuscles` (exported for it)
give the muscles. `anatomy.js` `step` takes `lean` (the pitch the postural reflex holds; 0 for every tetrapod).
Lessons: the goose-crowds skill, "The near people on the body engine".

## Check the route and body clocks

At 6 Hz a 0.1 s body limit used to turn 9.5 s of travel into 5.7 s of walking. Step the
body with each interval of the route's speed integral. Present once. Compare solver
ticks, path length and impulse with the 60 Hz run. Check the independent GPU tissue
clock and distant pose hold separately. Trigger foot effects once under load after a
new touchdown. A speculative contact may still carry no weight.

Keep the intention to strike separate from the actual load. On the street,
`signals.heavy` gives Crumble's cue and `signals.landing` gives the impact.
`signals.footing` separates the measured step under each round pad from the
support used by the body. A raised surface can sit under an airborne hand.
Check the load before using that reading. See [the first stomp](../../docs/crumble-patrol-20261216.md#the-missing-08-seconds).

### Check feet on a flat floor

[Estuary Hall 2](../../docs/estuary-hall.md) uses a low-cost stance constraint for resident wildlife. [Rest chains](../../src/estuary/limbs.js) come from the settled Lucid caches. Foot slots 13–16 keep touchdown position **and yaw** while the body turns. Retain the gull web projection and the fox's staggered feet. A diagonal may finish swinging even if the root stops. When changing a cache, test every vertex in its lowest 3 mm and at least two separated points per pad across consecutive planted frames. Also log leg stretch under gusts. Increasing extension to hide slip moves the artefact into the shank.

Use `node --test --test-isolation=none tests/estuary-hall.test.js`, `node scripts/estuary-check.mjs 1440` and `npm run verify:lean`. The [proof](../../lean/Traction.lean) covers the fixed pad transform and steering budget in exact arithmetic. Wildlife steering with an analytic leg solve is a different fidelity level from the muscle-driven Claudio. For slopes, stairs or moving supports, the anchors need a support ID and a local frame before this shortcut can apply.
