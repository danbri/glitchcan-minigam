# How things move in Lucid Goose (animation map, 2026-12-15)

The owner, 2026-12-15, after a test of the Titan market on an iPhone: "In general (including ALL creatures, avatars)
it is unclear how animation works, is it time series of recorded points interpolated and looped? Reactive realtime
procedures??"

The short answer: **there are no recorded or motion-captured clips in the engine.** No animation file is
interpolated. Every animated thing is made in real time by one or more of these five methods:

- **P(t)**: a procedural pose function of time (a sine, a smoothstep curve, a closed formula). It loops with its period.
- **P(d)**: a procedural pose function of a phase that advances with the distance walked (not with time). The feet
  do not slide, and the stride changes when the speed changes. It loops once per stride.
- **R**: a reactive controller: a mind (goals, needs, memory), steering, crowd contacts, car following (IDM), a
  state machine. It reacts to the world each frame.
- **Phys**: physics: XPBD particles and links, Hill-type muscles driven by a central pattern generator (CPG),
  force integrators, soft shape matching.
- **K**: a keyframed path: authored control points with Hermite or spline interpolation, sampled by a clock.
  This is the only "recorded" kind, and it is for paths, not for poses.

Paths are relative to `lucidleangoose/src/`. Line numbers are at commit `b4eeca26` (2026-12-15).

## The table

| Thing | Where it goes (path) | How the body moves (pose) | What loops | Shared or one-off |
|---|---|---|---|---|
| Crowd person, near (live SDF, full detail) | R: mind `engine/characters/mind.js:50` (goals by utility, schedule, needs, memory), steering and arrival `engine/characters/system.js:788` (`move`), contacts `engine/characters/crowd.js:98` (`solve`) | P(d): `engine/characters/gait.js:206` (`poseInto`); phase += speed·dt / cycle length (`system.js:619`); pelvis from the leg reach of each planted foot; knee curve from published gait data. Phys: XPBD coat hem, bag and cape chain (`system.js:180-220`, `engine/characters/xpbd.js:10`); cape step `system.js:239` | The stride cycle (one loop per stride, length from speed) | Shared: every crowd in every world |
| Crowd person, mid (live SDF, fewer primitives) | Same as near | Same pose as near, every 2nd frame when small (`system.js:661`); cape is a damped pendulum (`system.js:239`); hem and bag hang (no XPBD) | The stride cycle | Shared |
| Crowd person, far (baked mesh) | R, but moves every 4th frame, no avoidance (`system.js:528-532`) | P(d) in the vertex stage: the GPU poses the baked mesh from a phase byte, a walk byte and a lope byte (`engine/gpu-mesh.js:83-98`, written by `engine/characters/body.js` `writeSlot`) | The stride cycle (a sine of the phase) | Shared |
| Crowd person, dot | Moves every 16th frame (`system.js:532`) | None (a dot) | - | Shared |
| Drift kinds (casual, coat, loper, glider, exo, android) | Same as crowd person | Same gait, with per-kind body parameters (`engine/characters/outfits.js` `shapeBody`); android head jerk P(t) (`engine/characters/person-field.js:440`); glider cape Phys | Stride; android head jerk (a step function of time) | Shared (kinds are parameters, not other code) |
| Room people (Titan rooms) | R: the same system with `indoors: true` (`worlds/titan-crowd.js` `roomCrowd`) | Same gait, no lope indoors (`gait.js:66` `bodyParams`) | Stride | Shared |
| The band on a room stand | None (they stand on the stand) | A static pose: one `poseInto` call, baked once (`worlds/titan-props.js:86-91` `personBake`) | Nothing moves | One-off use of the shared pose |
| Story prop people | None | Same static bake (`titan-props.js:86`) | Nothing moves | One-off use |
| Crumble (the fox, #crumble) | K/R: a route spline by distance (`worlds/crumble.js:37-39` `track`) | Phys: muscle-driven anatomy, Hill muscles, CPG, trunk held up by ground contacts (`engine/characters/anatomy.js:36` `hill`, `:64` `createAnatomy`, built at `crumble.js:263`); soft bellies and fat (`anatomy.js:613`) | The CPG rhythm; the route is a closed loop | Shared anatomy with the loris |
| Foxes of the wharf and streets (wildlife) | R/P(t): an ellipse path with a cruise speed from a sine and rests (`worlds/wharf-life.js:19` `foxRun`) | P(d) plus P(t): paws by distance, ears and head by time (`worlds/fox-pose.js:31` `foxPose`) | The ellipse lap, the stride, the idle sines | One-off |
| The pack (sparring, melee) | R + Phys: force integrator, muscle pairs per joint, strides, hops, collisions (`worlds/spar-physics.js:176` `stride`, `:216` `hop`, `:239` `collide`, `:356` `createSparring`, `:365` `createMelee`) | P(d)/P(t): the same `foxPose` for the visible body (`worlds/spar-body.js:422`) | Stride | One-off physics, shared pose with the wildlife fox |
| Slow loris and the tetrapod definition | R: a routine of cues (freeze, defend, groom, climb) (`engine/characters/tetrapod.js:561` `createRoutine`; `worlds/loris-body.js:146`) | Phys: the tetrapod body (`tetrapod.js:188` `tetrapodBody`) on the anatomy simulation (Hill muscles, `tetrapod.js:140` `limbMuscles`), field channels from the simulation (`tetrapod.js:357`) | The CPG gait | Shared tetrapod definition (Crumble's channels use it too) |
| Parkie (civic robots) | R: a mind (duty, beat, temper, lines) (`worlds/parkie-mind.js:66`) | P(d): a limping gait from distance (`worlds/parkie-pose.js:76` `limpOf`, `:119` `parkiePose`), two-bone IK (`:49`) | Stride and limp | One-off |
| Bramble (the donkey, `worlds/donkey.js`) | K/R: Crumble's bend, in a parallel lane, by distance (`worlds/street-bramble.js:10-11`) | P(d) plus P(t): `streetPose` (`worlds/bramble-body.js:11`, stride `:9`) | Stride | One-off |
| Squibb, the dragon | R: `dragonMind` (a beacon graph on the Lucid rig: `worlds/dragonMind.js:107`, `engine/lucid-rig.js:247` `createLucidState`) and the lure (`worlds/dragon.js:42`, animate `:121`) | P(t) rig expressions (`lucid-rig.js:95` `wave`); wings are an anatomy of membranes (`worlds/dragonWings.js:432`) | Wingbeat and breathing waves | One-off |
| The patrol (#patrol: the dragon's walk and flight round the docks, `worlds/patrol.js:7`) | K: a sky route sampled by its clock (`worlds/patrol.js:26,47` `sampleFlight`, `worlds/sky-route.js`) | P(d): a distance gait on the ground (`worlds/gait.js:85` `gait`, stride 2.8 m) | The route (period) and the stride | One-off |
| The whale (#whale) | K: the breach chapters with Hermite interpolation (`worlds/whale-run.js:110,135`) | P(t): a closed formula on a gravity arc (`worlds/breach.js:19` `pose`), a skinned mesh with bones (`worlds/whale.js:86` `rig`) | One 66 s breach (`breach.js:5` `period`) | One-off |
| The jellyfish | P(t) pulses of the ring muscle | Phys: XPBD hydrostat (mesoglea volume, shape matching, jet, trailing arms), CPU or GPU solver (`worlds/jellyfish.js:24` `jellyfishPhysics`, `:162` `step`; `engine/characters/xpbd.js:242` `SoftXpbd`) | The pulse | Shared XPBD solver |
| Gulls (wildlife, the SDF gull) | R/P(t): a flight loop with alarm (`worlds/wharf-life.js:101` `gullRun`) | P(t): wingbeat from phase and power (`worlds/gull-pose.js:8` `gullPose`) | The flight loop, the wingbeat | One-off |
| Gull flocks (wharf), birds (#flock) | P(t) orbits with escape from a threat (`worlds/wharf-flock.js:179-200`); flock steering with agent controls (`worlds/flock.js:108-121`) | P(t): wingbeat a sine (`wharf-flock.js:163,200`) | Orbits, wingbeat | One-off each |
| Titan fliers (mantas) | R: Drift's boids (`worlds/titan-fliers.js:23` `createFlocks`) | P(t): the instance's y scale is sin(phase), the wingbeat (`titan-fliers.js:7-8`) | Wingbeat | One-off |
| SDF cars and robotaxis | R: the traffic engine: lane graph, A* routes, IDM car following (`engine/traffic/traffic.js:49` `idm`), junctions, hails (`engine/traffic/hails.js:86`); Titan robotaxis on it (`worlds/robotaxis.js:76`) | Rigid body; wheels turn by distance and steer (`engine/vehicle-sdf.js:15` `place(..., steer, spin)`) | Nothing loops (routes are new trips) | Shared traffic engine |
| Lucid scenes with rigs | P(t): rig expressions, waves, phase coupling (`engine/lucid-rig.js:95` `wave`, `:115` `coupling`) | Phys (some scenes): body centres in a solver (`engine/lucid-dynamics.js:44` `lucidDynamics`) | The rig's periods | Shared rig evaluator |

## Notes

- **The people are one system.** All crowds (Titan districts, Titan rooms, the London market, the streets of
  Moglob) use `engine/characters/`: the mind, the steering, the crowd contacts, the gait and the SDF person. A
  change there changes every world. The kinds (casual, coat, loper, glider, exo, android) are parameters
  (`outfits.js`), not different code.
- **The gait is a pose function, not a clip.** `poseInto` computes the joints from the phase, the speed and the body
  parameters every frame. The phase advances with distance, so the steps match the ground speed. Since 2026-12-15,
  the knee angle in stance follows published gait curves, and the pelvis height comes from the reach of the leg of
  each planted foot (see `docs/characters-20261215.md`, section 13).
- **Physics is only on small parts of the people.** XPBD moves the coat hem, the bag and (since 2026-12-15) the
  cape of the near people. The legs and the trunk are not physical: no ragdoll, no balance controller.
- **The animals with real physics** are Crumble, the loris and the jellyfish (muscles or a hydrostat), and the
  pack (a force integrator with muscle pairs). The wildlife foxes, Parkie, Bramble, the gulls and the fliers use
  pose functions.
- **Keyframed paths** (K) are only the whale's breach and the patrol's sky route. The camera paths of the tours are
  also keyframed, but they are not creatures.

## Gaps (2026-12-15)

- **Loops.** The whale (one 66 s breach), the patrol's route, the wildlife foxes' ellipse and the wharf gull orbits
  repeat the same path. A watcher who waits sees the loop.
- **Faked.** The far crowd is posed by one sine of the phase on the GPU (no knee curve, no pelvis rule). The band
  and the story props do not move at all. The android's head jerk and the cape at mid level are formulas, not
  simulations. The people's trunks and legs have no physics: a push moves the whole capsule, the legs do not
  react.
- **No reaction to the world.** The whale and the patrol do not react to the eye or to other animals. The band does
  not play (no motion with the music). The people do not look at the cars or step aside for them (in Moglob the cars brake for people in the lane
  ahead: `worlds/moglob-traffic.js:132-147`). The gait takes a ground height under each foot (`groundL`,
  `groundR`) but has no stair or slope step pattern. The gulls and the fliers do not avoid the buildings.
- **The cape is still one plate.** Its angle comes from physics since 2026-12-15, but the SDF draws it as one flat
  box: it cannot bend or fold.
