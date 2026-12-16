# Rooftop stand: Crumble on One Canada Square (2026-12-15)

Owner, 2026-12-15: "Lets go back to getting realism performance and solid character modeling scriptability physics
and interactions using Canary Wharf testbed. ... I didn't see dragon in ages. ... Could we do a King Kong scene with
Crumble on the One Canada Square rooftop perch swatting at Squib and some seagulls circling him, like the movie? Not
only please do it and do it well but keep a log of how it is done, can we avoid hardcoding every limb movement?
Without llm brains how smart can the NPCs be?"

This is the log. The scene is a homage with our own characters: no names, music, logos or likeness from the film.
The event is "Rooftop stand" (`rooftop-stand` in the placed-scenes registry).

Open it. The stand is gated on the story variable `rooftop_stand` (true): Canary Wharf's normal state is the patrol
(`squibb-patrol`, moglob-patrol.js), which stands aside while the stand is shown, so the stand shows only when a
FINK story, `set_story_var` or a link asks for it (`vars=rooftop_stand:true`, which also starts the attacks).

- The stand, wide shot from 25 Canada Square:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true
- Squibb at his most aggressive, chase camera, 40 gulls:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true&shot=chase&aggression=0.9&gulls=40
- Low shot up at Crumble from the tier roof, at golden hour:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true&shot=low&time=2026-12-15T15:15
- A new attack run at once, camera on Crumble:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true&event=rooftop-stand.attack&shot=crumble
- The phone tier (14 gulls), as the captures:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true&tier=ios-phone

## 1. Answer first: no keyed limb motion

No limb of any character in this scene follows a timed curve. Each motion comes from a goal and physics:

| who | what makes the motion | file |
|---|---|---|
| Crumble | goals (holds, reaches, trunk place) -> balance (support polygon) -> virtual-model force and limb IK -> joint torques -> Hill muscle activations -> the anatomy integrator | `src/engine/characters/whole-body.js`, `anatomy.js` |
| Crumble's choices | a mind: delayed, noisy perception, a tracking filter, prediction, interception, utilities, memory | `src/worlds/rooftop-stand-sim.js` (`apeMind`) |
| Squibb | lift, drag and beat thrust on a point mass with bank and lift coefficient; an autopilot turns a wanted acceleration into bank, lift coefficient and power | `src/engine/characters/flyer.js` |
| Squibb's choices | a pilot state machine: hold, setup, dive, break, extend, tumble, recover, flee, return, held | `rooftop-stand-sim.js` (`pilot`) |
| gulls | boids (separation, alignment, cohesion on 7 nearest neighbours) plus goal, obstacle, threat, alarm, wind | `src/engine/flock.js` |
| hits | the contact layer (2.5D, now with heights): hand on dragon, hand on gull, dragon on Crumble | `src/engine/contact.js` |

The drawings only read this state. Squibb's wing pose comes from `applyFlightPose` in dragon.js, driven by the
physical flight state (beat phase, power, bank, pitch, fire); that pose is parametric, not physics (section 8).

## 2. Scale and place (checked against the cell data)

- One Canada Square from `public/london/map.json` (the Docklands extract the London model draws): the pyramid's base
  at 213.8 m, apex 238.8 m (the real building: 235 m to the roof, the pyramid's tip about 240 m). Its plan centre in
  the model frame is (1.375, -3.275); it is turned 0.140 rad; half sizes 19.16 and 18.51 m (a 38 x 37 m pyramid
  base); the tier below is 50 x 42 m with its roof at 213.8 m. `src/worlds/ocs-roof.js` builds the pyramid from the
  map rows (`OCS_ROWS`, `roofFromRows`) and gives height, distance, normal and holds.
- Crumble's body (public/wildlife/crumble.json, physics.anatomy) stands 12.7 m: two thirds of the authored 19 m
  (agent-physics doc). His arm from shoulder to hand is 10.67 m. On a 38 m pyramid his four grips are 6 to 9 m apart,
  about as the film's figure sits on its spire, but on a broad pyramid, not a mast.
- Holds: the cladding joints of the pyramid, level lines every 1.25 m up the faces (`roofHolds`). A grip keeps the
  place where it landed along its line.
- Refuges (where Squibb flies when hurt): the roofs of 25 Canada Square (203.3 m, 155 m east-south-east) and 8 Canada
  Square (203.8 m, 140 m north-east), from the same map rows.
- Wind (`createWind`): 5 m/s at 10 m from 240 degrees (the London prevailing south-westerly), power law exponent 0.2:
  9.3 m/s at the roof; Ornstein-Uhlenbeck gusts with 15 % turbulence intensity and a 4 s time scale; on the windward
  faces, air rises at up to half the wind speed within 40 m (the gulls use it). Squibb flies in the same air.
- Sun: the page's time of day (`time=`, the WebMCP `control_scene time`). At 13:00 on 15 December the sun is about 15
  degrees up in the south; at 15:15 it is about 3 degrees up in the south-west (golden hour). Squibb's setup
  prefers to dive out of the sun (section 5).

## 3. Crumble: whole-body control (whole-body.js)

Layers, each with a reason:

1. Goals in the actor frame: holds per limb, reaches (`point`, `time`, `wait`), crouch, rear, lean, look.
2. Balance: the support polygon of the limbs that keep their holds. Before a limb lets go, the trunk's wanted place
   moves the centre of mass over the middle of the polygon of the other three; a reach waits (up to `wait` s) for a
   0.35 m margin. A reach that cannot wait (a swat) goes anyway and the margin shows it (the stats give it).
3. A virtual spring-damper force on the trunk (Pratt's virtual model control, period 1.6 s), turned into joint
   torques through each stance limb's Jacobian transpose, shared by weight share. With set points alone, 2 s moved
   him 0.3 m of 1.5; with the force, 1.2 m.
4. Limb IK (seeds plus damped least squares, joint limits) gives the set points. Stance limbs aim from the WANTED
   trunk pose, so they push it there; moving limbs aim from the ACTUAL pose (aimed from the wanted pose, hands
   landed 1 to 1.7 m off their holds).
5. A reach with a `time` adds a joint servo with stiffness from that time (a swat: 0.3 to 0.9 s, Froude-scaled from
   a 1.7 m ape's 0.15 to 0.3 s). anatomy.js turns each wanted torque into activations of the Hill muscles that can
   give it (lambda control, force-length-velocity). A fast swing is limited by the muscles, not by a curve.
6. Grips: friction anchors (a stance hand does not slide). To move a hold he regrips: lift, reach, place. The grip
   planner picks, for each limb, the hold on the cladding lines nearest its rest place in his frame
   (`planHolds`), above the roof's faces.
7. Turning: the anatomy has no yaw joint, so the actor frame turns (kinematic, 0.3 rad/s) with the trunk's place,
   velocity and contacts remapped, in steps of at most 35 degrees and only with all four limbs holding; then the
   limbs far from their new places regrip one at a time, the one whose lifting keeps the most margin first.

The mind (`apeMind`), each step:

- Perception: he sees Squibb 0.12 s late, with 0.4 m of noise. An alpha-beta-gamma filter (0.35, 0.05, 0.002 per
  60 Hz step, acceleration clamped at 15 m/s2) tracks position, velocity and acceleration. Mean velocity error on a
  37 m/s dive: 2.9 m/s.
- Prediction and interception: for times 0.2 to 1.4 s ahead, where Squibb will be; the first time a hand can be there
  (within the arm plus the hand's and Squibb's radii, above the roof faces, hand travel 0.32 s plus the way at 26
  m/s). He strikes at the last moment the hand can still be there (forecast minus travel under 0.12 s).
- Choices by utility: watch 0.2, guard 0.75 during a dive, swat 0.9 minus 0.2 per second of forecast, grab 0.95 (a
  slow dragon within reach), brace 0.7 under fire, roar 0.6 after being burnt, bat a gull 0.35 when no dive is on.
- Guard: one hand off its hold, at 0.7 of the arm towards where Squibb will be in 0.6 s, held while the dive lasts.
  The swat from the guard is short; the swat from a hand on the roof had to swing 15 to 20 m and never connected.
- Sweep: during a swat the reach goal stays on the predicted place (or the nearest point of the reach) past the
  planned moment, until the swing ends 0.45 s later.
- Learning: after a miss he moves his lead time by 0.03 s (late or early, from when the hand was closest); he
  remembers which of 8 bearings the dives came from (fading over 120 s) and turns to face the likeliest.

## 4. Squibb: flight (flyer.js) and pilot

Flight model (point mass with attitude): mass 1800 kg, wing area 60 m2, CL max 1.6, CD0 0.035, induced drag k 0.06,
thrust 0.45 of his weight at full power, beat 0.9 Hz (1.4 Hz until 2026-12-16, section 14), roll rate 2.4 rad/s, air 1.2 kg/m3. Dynamic pressure counts the
air from the beat (`(power x flapSpeed)^2`), so he can climb slowly; lift is tilted by the bank angle about the
airpath, so he turns by banking; stall speed 17.5 m/s level; tightest turn (lift limited at 4 g) 33 m at 30 m/s, 42 m at 40 m/s.
The autopilot turns a wanted acceleration into bank, CL and power; `steer()` separates the turn from the speed (a
velocity error toward a point behind him asked for a brake and he stalled in the turn).

Pilot states:

- hold: circle 150 m out and 40 m over the apex at 24 m/s, for a pause of 1.5 to 11.5 s (shorter with aggression). setup: to an entry point 190 m out on a chosen bearing and 55 m over the apex. The
  bearing is chosen by utility: out of the sun (0.8), behind Crumble's facing (0.6), away from bearings where he was
  hit (memory, -1.2), noise.
- dive: at Crumble's head at 44 m/s; fire when 75 m > distance > the envelope + 6 m and the nose is within 20 degrees.
- break: when distance < envelope + judgement + closing speed x (0.32 - 0.2 x aggression), to the side away from the
  nearer hand, climbing. The envelope starts at 12 m, grows 3 m with each hit, and shrinks slowly. Judgement is
  +-3.5 m each run; with probability 0.3 x aggression he presses in 4 to 8 m too close (target fixation).
- extend (out to 170 m and up), then hold again. tumble (stunned after a hit: spin and no control for 1 to 2.5 s,
  longer for a harder blow), recover (2.5 s, wings level, climb), flee to the nearer refuge and circle 25 m over it
  for 10 to 24 s (shorter with aggression), then hold again. held: in Crumble's hand (a grab); he burns the hand
  with fire until it opens.
- Look-ahead: along his path for 3 s, the distance to the pyramid and to a 12 m sphere round Crumble's trunk; near
  them, he turns out along the distance field's normal. A hard constraint keeps him out of the building as the last
  guard (it counts a "graze" each time it acts).

## 5. Gulls: a shared flock (flock.js)

`createFlock({ count, species, seed, at, spread, goal, avoid, avoidNormal, wind })` for any species and any world:

- Separation, alignment and cohesion on the 7 nearest neighbours (topological, as starlings: Ballerini et al. 2008)
  in a uniform grid; goal (here an orbit 48 m round the apex, 6 m over it, 18 m deep); obstacle avoidance on any
  signed distance (here the pyramid and Crumble's body); threats (Squibb 22 m, a swinging hand 8 m); wind and
  updraft carry them.
- Alarm: a bird near a threat or a roar takes alarm; neighbours take 0.8 of what they hear (contagion); it fades over
  4 s. Alarmed birds fly faster and scatter; calm birds regroup on the orbit.
- `bat(i, impulse)` (a hand hits a bird: it tumbles and recovers) and `startle(point, radius, level)`.
- Cost in Node (one core): 14 birds 0.05 to 0.07 ms a step, 30 birds 0.16 to 0.24 ms, 60 birds 0.5 to 0.75 ms, 200
  birds 4.3 to 6.6 ms.

Classic boids at scale (thousands, GPU), what this module would need:

- The neighbour search is a CPU grid rebuilt each step with a sort of the k nearest: about O(n k log k) but with
  JavaScript arrays its constant is high (200 birds: 4 to 7 ms). For thousands: a GPU compute pass (WebGPU) with a
  counting-sort grid (cell ids, prefix sum, scatter), metric neighbours in the 27 cells (or k nearest by a bounded
  heap per bird), and the rules as one kernel; positions stay on the GPU and the instanced drawing reads them.
- The species table, the goal/avoid/threat terms and alarm contagion map one to one onto such a kernel (the avoid
  term needs the distance field on the GPU: the building cells are already SDF fields).
- The JavaScript module stays the reference and the test oracle (same seed, same flock).

## 6. Interactions (contact layer)

- contact.js is 2.5D (circles in plan); bodies now have a height `y` and parts with lo/hi heights, so a flying body
  meets only what is at its height.
- Swat: hand (kinematic, 1.2 m) on Squibb (5 parts: body, neck, tail, two wings). The impulse is the relative
  velocity x 1.3 x mass ratio; spin from the off-centre hit; stunned 0.8 to 1.5 s; the pilot tumbles, recovers and
  flees or comes back with a wider envelope.
- Grab: a slow Squibb within reach of the hand: held; fire burns the hand; the hand opens and throws him out.
- Gull bat: a hand on a gull: impulse and tumble; the flock is alarmed.
- Fire: the flame (30 m along his aim) leaves scorch marks where it meets the roof (visual only: darkened decals that
  fade) and burns Crumble when it meets his head (he roars after).

## 7. Scriptability

- WebMCP `control_scene` (webmcp-world.js): `scene` (rooftop-stand), `start`, `paused`, `aggression` 0..1, `gulls`
  (a note: the count is set by the link or the tier at load), `camera` (wide, chase, low, crumble, free), `time`
  (the page's time of day).
- Deep-link keys (url-keys.js, docs/controls-20261215.md): `aggression`, `gulls`, `shot`; with the page's `time`,
  `event`, `vars`.
- Story: the variable `rooftop_stand` (true shows the stand and starts the attacks; it is the scene's gate), events `rooftop-stand.attack`, `.pause`, `.wide`,
  `.chase`, `.low`, `.crumble` (Next button, links, `trigger_event`). The scene's `sense()` reports Crumble's action
  and counts (swats, hits, misses, grabs, roars, gulls batted, scorch), Squibb's state, speed, height, runs and
  envelope, the flock's count, spread and alarm, and the wind, through `get_view`/`/where` like every placed scene.
- Events for listeners: `scene.onEvent(f)` gives swat, hit, miss, grab, release, pass, graze, roar, bat-swing, pilot
  states.

## 8. Cameras

Through the shared rig (`followRig`, cameras.js): each view frames once; after the person moves the camera, a follow
view only carries the person's framing with its subject (agent-physics doc, section 4).

- wide: from the roof of 25 Canada Square, looking at the apex.
- chase: behind and above Squibb.
- low: on the tier roof at the pyramid's foot, on the side Crumble faces, looking up.
- crumble: a three-quarter view of Crumble.
- free: no framing.
The views are listed in the camera menu as "Scene: ..." (`characterCameras` reads the lent `sceneCamera.rig`).

## 9. Numbers

Node, one core of a shared machine, 60 Hz steps, 120 s per run, Crumble's soft body from crumble.json, 24 gulls (the
`roof-measure` run of 2026-12-15, after the guard):

| part | ms a step |
|---|---|
| Crumble's body (anatomy, whole-body, IK) | 1.0 to 2.5 |
| minds (Crumble and pilot) | 0.04 to 0.14 |
| Squibb's flight | 0.005 to 0.02 |
| flock (24) | 0.12 to 0.31 |
| contact | 0.04 to 0.09 |
| all | 1.2 to 3.1 |

Outcomes over 10 runs (aggression 0.3, 0.6, 0.9; seeds 1 to 4): 2 to 4 attack runs in 120 s; 1 to 3 swats a run;
7 hits in 29 swats; no grabs in these runs (a grab happened in an earlier tuning); Crumble never had fewer than 3
holds; Squibb's closest distance to the building 1.9 to 12.9 m; the hard constraint acted (a graze) in 5 of 10 runs,
1 to 2 times; no gull was batted (the flock keeps 9 m or more from his hands).

Tests (`tests/rooftop-stand.test.js`, 8): the roof rows against map.json; the pyramid within 3 m of the plane faces;
the flyer (stall, turn, climb); contact heights; the flock scatters and regroups; a whole-body reach; two 120 s runs
at aggression 0.9 (trunk height 7.5 to 11 m, trunk within 8 m of the pyramid's axis, never 0.5 s without a hold,
Squibb never inside the building, at least 2 strikes); over the two runs at least one hit or grab and one miss.

Browser costs, tiers and captures: section 10.

## 10. Captures

`node scripts/rooftop-stand-browser.mjs [--dist <built app>] [--out <dir>] [--only phone|desktop]`: WebGPU on
SwiftShader (software), so frame times are relative only. The script pauses the scene and steps it by 3/8 s between
the 8 frames of a strip (3 s of scene time), and waits for drawn frames, not for wall time.

Phone tier (390 x 844, `tier=ios-phone`, 14 gulls), 2026-12-16, build of e86c9816 before the gate:

- Dive with fire (chase camera; 8 frames over 3 s):
  ![dive](img/rooftop-stand-phone-dive-fire-20261215.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-dive-fire-20261215.jpg
- A swat (camera on Crumble): his left arm goes out from a guard towards Squibb's path, Squibb passes over him and
  climbs away:
  ![swat](img/rooftop-stand-phone-swat-20261215.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-swat-20261215.jpg
- The gulls scattering (wide shot): see section 13, the gulls cannot be seen at this size:
  ![gulls](img/rooftop-stand-phone-gulls-20261215.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-gulls-20261215.jpg
- Wide by day (13:00), wide at golden hour (15:15), low at golden hour:
  ![stills](img/rooftop-stand-phone-stills-20261215.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-stills-20261215.jpg

Page costs at the phone tier (software WebGPU on a CPU shared with other jobs, load average about 60): one drawn
frame in about 20 s; the scene's own step measured in the page 39 ms for Crumble's body, 3.2 ms for the flock, 1.5
ms for the minds. These are 20 to 30 times the Node numbers of section 9 on the same machine and say only that the
machine was saturated; they are not a phone's numbers. The tier changes the gull count (14, 20, 30); Crumble's body
and both minds are the same at every tier, so a phone pays about 1.2 to 3 ms of CPU a 60 Hz step (section 9) plus the
fields. The GPU cost of the fields (Crumble's skin, Squibb's skin, the fire) was not measured here: on SwiftShader
the field passes are not comparable to a phone GPU. The Quest tier has no capture; its gull count is 20.

Desktop tier (1280 x 800, 30 gulls). A container restart stopped the run after the dive strip, 7 of the 8 swat
frames and the day wide shot; the desktop gull strip and golden-hour shots were not taken.

- Dive (chase camera): Squibb comes in over the docks and the river, banks, and goes over Crumble:
  ![dive desktop](img/rooftop-stand-desktop-dive-fire-20261215.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-desktop-dive-fire-20261215.jpg
- Swat (camera on Crumble): the left arm goes out to Squibb's path as he passes over; then Squibb climbs away:
  ![swat desktop](img/rooftop-stand-desktop-swat-20261215.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-desktop-swat-20261215.jpg
- Wide by day: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-desktop-wide-day-20261215.jpg

Page costs at the desktop size (same saturated machine): one frame in about 27 s; scene step 34 ms Crumble, 14 ms
Squibb, 5.7 ms flock, 7.6 ms contact, 9 ms minds. These numbers vary 10 times from frame to frame (other jobs, GC)
and are not a desktop's numbers; use the Node numbers of section 9.

## 11. What failed (and what was done)

- Weight shift with set points only: too slow (0.3 m in 2 s). Virtual-model force through the Jacobian transpose.
- Hands did not reach their holds: the friction anchors kept stance hands, and moving hands were aimed from the
  wanted pose. Moving limbs aim from the actual pose; holds are lines; a placing servo; regrip when misplaced.
- Tracking a circling flyer: he turned every second and fell off. Turns in steps, only with four holds; regrips by
  margin.
- Squibb flew through Crumble (contact "ram"): the look-ahead now includes a 12 m sphere round his trunk.
- Swats missed by 15 to 30 m: long forecasts of a turning flyer. Strike at the last moment.
- Then swats never hit (0 in 10 runs): (a) the tracking filter's acceleration was on its clamp from noise (gamma too
  high for 60 Hz); (b) the hand started on the roof at full arm length; (c) the reach test ignored the radii; (d) the
  dive never came inside 12 m. Fixed by the filter gains, the guard, the radii, the sweep, and target fixation.
- Flyer stalled in turns: `steer()` separates the turn from the speed.
- Flock alarm never decayed: contagion takes 0.8 of what is heard.
- In the page: a driver with `ground: false` made `shadow` the value `false`, so `shadow?.()` threw and the place
  read "failed" with no visible error. `x ? f() : null`.
- Headless captures: the first run waited 6 s and shot 5 blank frames (software WebGPU drew one frame in 15 to 30 s).
  The script now waits for drawn frames.

## 12. Without LLM brains, how smart can the NPCs be?

What is built here, with no language model:

- Perception with limits: a 0.12 s delay, noise, a tracking filter. Mistakes come from these, not from dice.
- Prediction: where the dragon will be; where a hand can be in time; where the flame will land.
- Planning: grip planning on the roof geometry; interception; the pilot's attack geometry (out of the sun, behind his
  back, away from where he was hit); look-ahead avoidance.
- Utility choices: each moment, scores for watch, guard, swat, grab, brace, roar, bat; the best wins.
- Memory and learning: the bearings of past dives (Crumble faces the likeliest); lead-time correction after misses;
  the pilot's envelope widens after hits and narrows with time; the bearings where he was hit are avoided.
- Personality as numbers: aggression changes the pilot's envelope, judgement, how often he presses in, how soon he
  returns.

That is enough for behaviour that looks deliberate, varies, adapts within a scene and can be tested. Established
non-LLM methods that would add more, with their costs:

| method | what it adds | cost |
|---|---|---|
| behaviour trees | readable, reusable structure for longer routines (feed, patrol, flee, return home) | no run-time cost to speak of; authoring time; they get brittle when deep |
| utility AI with response curves (Dave Mark's "Infinite Axis") | smoother choices with more inputs (hunger, fatigue, fear, the time of day) | microseconds per agent; curves need tuning, ideally against recorded play |
| GOAP / HTN planning | multi-step plans to a goal ("get the dragon off the roof": climb, wait for a pass, grab) | milliseconds per plan; plan rarely (on events); HTN needs a hand-written domain |
| influence maps | spatial reasoning: where the danger is, where the gulls feed, where the shade is, over the whole Docklands | a grid update each second; 0.1 to 1 ms on the CPU or a GPU pass |
| learned motor policies, trained offline (reinforcement learning on this physics; DeepMimic, AMP) | better balance and more natural strikes than the hand-built controller | hours to days of training on a GPU off the page; at run time a small network, about 0.05 ms per step per character; needs a fixed physics and a validation harness |
| a knowledge graph with rules (the moglob KG; Factoidal's SPARQL and rules) | named places to flee to, roost on, avoid; facts the story knows (who owns which roof, what is open at night) | see below |

The knowledge graph, and how it plugs in: the moglob KG (londat cwplans) knows buildings by name, height, use and
position. Refuges here come from `public/london/map.json` rows (two named roofs), not from a query. A mind should not
run SPARQL each frame: the page never imports Factoidal (about 32 MB of WebAssembly; `kg-rdf.js` is Node only), and
the page already has a JSON index (`knowledge-graph.js`). The cheap way is offline: a Node tool runs a SPARQL query
with `@factoidal/core` (for example, roofs over 150 m within 600 m of One Canada Square, with their heights and
names), and writes a small JSON-LD file (inline `@vocab` only) that the scene loads as its refuges and perches;
rules (Factoidal's inference) can derive "a perch" from height, roof type and distance. At run time the minds read
that list; on an event (a new place, a story fact) the list is refreshed. Cost at run time: nothing per frame.
Not done in this pass.

## 13. What still looks wrong (honest)

Seen in the captures and the runs:

- Crumble sits ON the apex, with his belly over the tip; on a pyramid 38 m wide his hands and feet hold the faces,
  but from most cameras he looks perched on a point, and the holds are hard to see. A real ape would sit lower, on
  one face, with the apex under an arm.
- The swatting arm reads as a straight, thick log (frames 1 to 3 of the swat strip): the elbow and wrist barely
  bend at full reach; the skin over the shoulder does not change with abduction (the abduction muscles are not drawn).
- From the wide shot (155 m) Crumble is a dark block on the tip, and the gulls (1.3 m span) are below a pixel at 390
  px wide: the gull scatter is in the data (alarm 0.29 at the strip's start) but not on the screen. A phone needs a
  nearer view (the low or Crumble view) or bigger birds drawn as impostors at range.
- No flame is visible in the dive strip, although the pilot's fire window opened in it (the fire pass draws only the
  first burning fire of the frame, and its size at 50 to 90 m on a 390 px screen is small); not proven either way.
- Squibb's wings are posed by the parametric flight pose (dragon.js `applyFlightPose`) from the physical state
  (beat phase, power, bank, pitch), not by the wing muscles of wing.js; their beat is 1.4 Hz, where the wing model
  says about 0.9 Hz.
- Camera changes glide over page frames (dt capped at 0.05 s a frame); with one frame in 20 s headless, the first
  frames after a change, and the low golden shot, were taken mid-glide (the low shot shows the whole tower from a
  neighbour, not from the tier roof). The script now waits 8 frames after a change.
- (Section 14 fixed the flame, the arm, the perch, the gull size and the grazes; see there.) At golden hour a light vertical band of haze crosses the left half of the tower (the sun's side); it may be the
  scene's local look (fog strength 0.15) or the sky's sun glow, not checked.
- In the runs: the hard constraint pushed Squibb out of the roof 1 or 2 times in 5 of 10 runs (a dive that ends low
  over the tier edge); no gull was batted (they keep 9 m or more from his hands); grabs are rare; Crumble's turns
  are kinematic yaw steps of the actor frame, not muscle-driven.
- A roar has no jaw: the label and the flock's startle show it, the face does not.
- The stand and the patrol share Canary Wharf: the patrol stands aside while the stand is shown (gate
  `rooftop_stand`), so they are never seen together.

## 14. Second pass (2026-12-16): the faults of section 13, measured before and after

The same 10 Node runs before and after (`scripts/rooftop-stand-measure.mjs`: 120 s each, seed r, aggression 0.3, 0.6,
0.9 in turn, 24 gulls, Crumble's body from crumble.json). Raw numbers: `docs/rooftop/measure-before-20261216.json`,
`docs/rooftop/measure-after-20261216.json`.

| | before | after |
|---|---|---|
| runs in which the hard constraint acted (a graze) | 7 of 10 (12 grazes) | 0 of 10 |
| Squibb's closest distance to the building | 1.7 to 15.8 m | 4.5 to 8.5 m |
| elbow flexion at full reach in a swat (median) | 8 degrees (0 to 27) | 29 degrees (25 to 40) |
| wrist at full reach (median) | -21 degrees | +20 degrees (snapped forward) |
| hand from shoulder at full reach (of the arm) | 0.99 | 0.95 |
| trunk over the apex / from the apex's axis | +2.9 m / 0.4 m (belly over the tip) | -2.1 m / 4.0 to 4.4 m (on a face) |
| swats, hits | 22, 8 | 26, 5 |
| grabs, gulls batted | 0, 0 | 0, 0 |
| nearest gull to a hand | 16.9 m | 2.4 m |
| Node cost a step (the whole scene, a loaded machine) | 2.6 to 5.4 ms | 2.7 to 4.8 ms |

1. **No flame.** Cause: gpu-fire.js computes `power = shadow ? pose.fire : 0`, and the stand passed `shadow: false`
   (meant as "no ground shadow"), so the jet was never drawn. Fix: `shadow: true` and a new `ground: false` (no
   ground glow under a flyer 200 m up). The phone dive strip now shows the flame at his mouth (frames 1 and 2).
2. **The arm as a log.** whole-body.js reaches take `bend` (the least elbow flexion: the IK limit moves in),
   `wrist` (the wrist joint's target) and `whip` (servo pace from shoulder to wrist). A swat winds up (elbow 1.1 rad,
   wrist back 0.55) and opens to elbow 0.55 / wrist +0.35 at the planned moment of contact (minimum jerk in age over
   time); the guard is held at elbow 1.0. Only the goal's shape changes; servos and Hill muscles move the joints.
   The cost: the bent arm reaches 0.95 of its length, and hits fell from 8 in 22 swats to 5 in 26 (one of several
   changes in this pass; not separated).
3. **The perch.** He crouches on one face 4.5 m behind the apex, his frame orbiting the apex as he turns
   (`rotateFrame`), holds on the cladding lines round 15.5 m over the pyramid's foot, trunk 7 m over them (`CLING`):
   the trunk is 2 m under the apex and 4 m off its axis, the tip between his arms. All four limbs hold 91 % of the
   time (the old perch: 86 %). Tried first and dropped: the hands on the apex itself and the feet far down the face
   (the 53-degree face puts the feet out of the hind limbs' 7.7 m; contacts landed 2 to 3 m off their holds and he
   regripped 20 times a minute, all four holding 7 to 44 % of the time).
4. **Gulls below a pixel.** The rooftop gulls were drawn at 0.78 m span (the plumage's size at scale 1); now 1.4 m
   (a herring gull). The shared draw (wharf-flock.js `gullMeshes`, also the district's thermals) has `sight(camera,
   pixels)`: a bird under 12 px across is drawn larger, up to 6 times. Measured in the phone wide shot: the smallest
   true span 3.5 px, all 14 birds drawn at 12 px; the flock reads as specks over the apex.
5. **Grazes.** None in the 10 runs after. Cause of the change: mostly the perch (the dive aims at his head, now 2 m
   lower and 4 m out on a face, so the break comes farther from the pyramid's edge); the look-ahead is unchanged.
   A stronger look-ahead (11 m in place of 8) was tried and dropped: it kept Squibb out so long that a 120 s test
   run at aggression 0.9 had one strike.
6. **Wing beat.** `SQUIBB_WING.beat` is 0.9 Hz (the muscle wing's; Pennycuick gives 0.82 Hz for this size), for the
   stand and the patrol. The muscle wing (squibb-body.js) was wired into the stand's near views and then taken out
   again (commit 085e019a): Squibb's mass model and wing placement have a new owner. The wings are posed by
   `applyFlightPose` at the flyer's phase.
7. **The rest.**
   - Roar: the jaw opens 0.6 rad (tetrapod.js: the `jaw` head shape turns about a hinge at its back by `sim.jaw`,
     eased over 0.12 s). There are no jaw muscles: this is the body's one set angle.
   - Gulls mob him: now and then, while Squibb is away, a calm gull makes a pass 3 m over his head (`flock.seek`, a
     tight avoid margin, no shying from threats during the pass). His bat is an interception (where the gull will be
     in 0.2 to 0.9 s, at a time the hand can be there) and tracks the gull. Gulls now come to 2.4 m of a hand, but
     none was batted: a hand that starts on a hold moved about 2 m in 0.85 s toward a gull (the bird is gone).
   - Grabs: still none in these runs (a grab needs Squibb under 16 m/s within reach). Not changed.
   - The haze band at golden hour: not investigated in this pass.

Phone captures (390 x 844, `tier=ios-phone`, software WebGPU), build of b09b65e4:

- Dive with fire (chase camera, 6 frames over 3 s): the flame at his mouth in frames 1 and 2; Crumble low on the
  pyramid's face, the apex beside him:
  ![dive](img/rooftop-stand-phone-dive-20261216.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-dive-20261216.jpg
- A swat (camera on Crumble): the striking arm goes up toward Squibb as he passes; at this size and from this
  camera (behind him) the elbow's bend is hard to read; the Node numbers above are the evidence for it:
  ![swat](img/rooftop-stand-phone-swat-20261216.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-swat-20261216.jpg
- The perch, then a roar (camera on Crumble): crouched on the face, hands on the cladding. The camera is behind him,
  so the open jaw cannot be seen here (not proven on screen):
  ![perch and roar](img/rooftop-stand-phone-perch-roar-20261216.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-perch-roar-20261216.jpg
- The gulls scattering (wide, from 25 Canada Square): specks round the apex, then spread out:
  ![gulls](img/rooftop-stand-phone-gulls-20261216.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-gulls-20261216.jpg
- Wide by day, wide at golden hour, low at golden hour: the flock reads in both wide shots; the light band of haze on
  the sun's side of the tower at golden hour is still there:
  ![stills](img/rooftop-stand-phone-stills-20261216.jpg)
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/rooftop-stand-phone-stills-20261216.jpg

The capture report (positions, states, gull sizes, no page errors): `docs/rooftop/capture-phone-20261216.json`.
Before images: the 20261215 files of section 10.

Still open after this pass: hits per swat fell (5 in 26); no grabs; no gull batted; the roar's jaw not seen on
screen; the golden-hour haze band; the camera on Crumble looks from behind him (his face and the bent elbow are
hard to see from it).
