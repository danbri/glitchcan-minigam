# Crumble enters in stride · 16 December 2026

[Walk with Crumble](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#crumble)
and [see the hand study](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/03-hand/).
The study film uses a straight treadmill after two seconds standing. The patrol starts on
the curved road at 3.103 m/s. It has its own stop, challenge and restart. Keep both tests.

## The first step

The earlier 180–500 frame window missed a skid. At the start of the old patrol a stationary
hand suddenly had to keep up with a moving street. During the existing 120 preparation steps
we now stand for 28 steps and ease the muscles into walking over 92. This takes three quarters
of one stride period at the normal walk speed. Each step uses the speed at the middle of a
smooth ramp. The route starts in the same place at the same speed. No extra preparation
frames are drawn. A controlled roof stance and a fight still use their own start.

A change of pose also changes which hand comes down first. Small dust throws and impact
pulses now wait for a new touchdown and positive force on that hand. A brief loss of load
cannot give a second puff. The heavy stomp keeps its cue. The ring driver owns its slams.

The player can pass 0.2 seconds to the scene. Anatomy caps each step at 0.1. At six updates
per second this used to move the body through only 5.7 seconds of a 9.5 second walk. Apply
each route interval, at most 1/60 second, to the skeleton with that interval's speed and
arm lift. Keep one presentation and at most one GPU soft tissue dispatch per frame. The
GPU soft tissue path still caps pending time at 0.1 s. The distant pose hold below eight
pixels is unchanged.

## Measurements

[Before](studies/03-hand/rolling/patrol-before.json) at 670d239 and
[after](studies/03-hand/rolling/patrol-after.json) use the actual route actor without the
companion, external collisions or graphics. A new hand contact is one touchdown. Each
sample uses the velocity at the compressed tangent relative to the moving ground in the
body solver. Integrate the speed while the friction limit is active. This gives path length.
It excludes the external rotation of the whole character on bends. Angular drift on the
map and displacement of a visible tuft of hair need separate checks.

| First 9.5 s of patrol at 60, 72 or 90 Hz | Before | After |
| --- | ---: | ---: |
| Hand touchdowns | 9 | 9 |
| Worst slide on first 1/720 s, mm | 20.818 | 0.486 |
| Worst slide during first 20 ms, mm | 27.841 | 0.486 |
| Both hands, total sliding path, mm | 131.696 | 47.427 |
| Peak upward force, MN | 4.497 | 4.112 |
| Both hands, upward impulse, MN·s | 14.353 | 14.376 |
| Time with both hands unloaded, s | 0.689 | 0.699 |
| Travel on route, m | 29.476 | 29.476 |

At 6, 30 and 60 Hz the new test gives matching rows for all three windows, including the
challenge from 9.5 to 12.5 s. The exact moment of restart still matters. At 60 Hz total
sliding path over the final 8.5 seconds fell from 278.875 to 17.669 mm. The worst first
tick rose from 4.686 to 13.830 mm. At 90 Hz that worst tick rose from zero to 13.004 mm.
Keep the 72 Hz case too. It gives only 1.365 mm. All are simulation rates, with no device
timing implied. The saved tick numbers are one-based within each window.

## A different problem at fast pace

The [abrupt start test](studies/03-hand/rolling/abrupt-starts.json) steps the body at
once from rest to 1× or 1.5× for 26 seconds. This is deliberately harsher than the route.
At all three control rates the fast test has six first-tick skids over 8 mm in 38 landings.
The 13.22 mm right skid at frame 365 step 3 at 60 Hz repeats at frame 438 step 1 at 72 Hz
and frame 547 step 3 at 90 Hz. The largest is 20.739 mm on the left. At normal pace the
only skid over 8 mm occurs early, at frame 49 step 5 at 60 Hz. These cases remain open in
the isolated controller.

We rejected three changes to the shared solver.

- Damping all swing joints late sometimes cut initial slide but delayed the hand. One
  fast run with twice the usual joint damping added on approach increased time with
  both hands free from 618 to 1,849 solver steps in 11 seconds.
- Extending late through the stance controller could miss the ground for much of a stride.
- Flexing the elbow as the arm swung back reduced many fast skids. At 1.15×, however,
  a 14 s trial increased mean sliding per load from 74 to 141 mm. A check at only half,
  normal and fast pace would have missed this. Keep the intermediate speeds in the next sweep.

## Reproduce

```sh
node scripts/crumble-patrol-contact.mjs /path/to/670d239/lucidleangoose
node scripts/crumble-patrol-contact.mjs
node scripts/crumble-patrol-contact.mjs --stress
node --test --test-isolation=none tests/crumble-world.test.js tests/crumble-contact.test.js
```

Next trace the first loaded step after a stomp and compare the approach at 60, 72 and
90 Hz. Record tangential speed before the solver applies the first impulse. Check the
first 20 ms as well, so moving slide from tick one to tick two cannot count as success.

## The street is higher than the road

The studio floor in the [visual study](visual-studies.md#roll-the-hand-into-contact)
is flat. In the opening stretch of `#crumble` the actor follows the road at 3.98 m.
The hands often reach the granite footways at 4.10 m. A good fit between the solver
and the skin can still put the hand through the street.

Run these from `lucidleangoose/`.

```sh
node scripts/crumble-paving.mjs
node scripts/crumble-paving.mjs --fine
node scripts/crumble-paving.mjs /path/to/670d239/lucidleangoose
```

The [street probe](../scripts/crumble-paving.mjs) reconstructs the 1,470 granite panels
in `wharfDetail`. At the end of each 60 Hz frame with positive upward hand force it finds
a low point on the near field. It turns that point with the actor and projects it into
each panel's local coordinates. Compare the height of the skin with the highest panel
under that point. A negative gap means penetration. Count a miss separately. The probe
cannot say which other surface carries the load there. It checks one point per hand,
before hair and GPU deformation, on the default patrol without Bramble or collisions.
It does not measure the separate Moglob route.

| [First 9.5 s](studies/03-hand/rolling/paving.json) | Loaded samples | Over granite | Low / high gap, mm | Mean absolute gap, mm |
| --- | ---: | ---: | ---: | ---: |
| Left | 244 | 235 | −138.17 / −117.82 | 128.55 |
| Right | 290 | 290 | −136.43 / −118.58 | 128.54 |

Halving the final search spacing from 7.5 to 3.75 mm changed both means by less than
0.01 mm and gave the same counts. The earlier patrol at 670d239 had the same problem.
Of 538 samples, 518 fell on granite, with a worst gap of −138.20 mm.

### Two trials kept out of the game

For an isolated test at a8c60ae, add these two lines immediately before
`sim.settle((120 - steps) / 60)` in `startCrumble`, then repeat both route probes at
60 Hz. The first trial uses line one alone. For the second, use both lines and set
`gaitInput.lean = -0.015` radians after settling, before the ramp.

```js
for (const limb of sim.limbs) if (limb.fore) limb.support = 0.12
sim.solve.height = sim.body.trunk.height + 0.06
```

| Opening 9.5 s | Peak hand force, MN | Worst first tick, mm | Total sliding path, mm |
| --- | ---: | ---: | ---: |
| Current patrol | 4.112 | 0.486 | 47.427 |
| Fixed raised support under both hands | 12.129 | 4.417 | 1,426.798 |
| Also raise and pitch the trunk | 4.146 | 3.287 | 68.420 |

In the second trial 518 of 526 samples hit the granite. Gaps ranged from −19.30 to
+0.99 mm. The raised plane extends into empty space wherever the paving ends. A constant
offset would also change rooftop and fight poses if applied to every start.

Next find the surface under the **whole pad** as it approaches a kerb. Check a seam,
a turn, one hand on the road, and the first landing back on level ground. Derive an
achievable trunk height and pitch from all four supports. Check impulse, load continuity
and sliding through these transitions and the restart before changing the shadow or dust
height. Keep the plane test for diagnosis only.

## Where a round pad leaves the edge

`node scripts/crumble-paving.mjs --edges` replays one minute of the same patrol.
The [three windows](studies/03-hand/rolling/paving-edges.json) end at frames 570,
1,260 and 3,600. Counts start again in each window. Frame numbers run from one.

Use the solver's sphere for each limb. Find the horizontal distance `d` in metres from
its centre to the nearest point on each panel. For a sphere of radius `r` with
`d <= r`, the extra height above the road is
`panelY - roadY - r + sqrt(r² - d²)`. Take the largest positive value, or zero.
This predicts the height needed to clear the granite. It does not feed back into
the solver. The calculation excludes kerbstones, paving beds and other materials.

Of 7,843 loaded samples on all four limbs, 1,967 put the centre above a raised panel,
345 reached only an edge and 5,531 needed no lift for granite. For a cross-check we
transformed the two triangles of each panel into metres and used the closest point
on each triangle. Every classification agreed and every height agreed within 0.01 mm.

- **Frames 562–570.** The nine missing samples in the short skin test all occur on
  the left hand. Its 600 mm radius still reaches the edge. The calculated lift ranges
  from 88.6 to 103.8 mm. Dropping support to road level in one step would be premature.
- **Frames 709 and 755.** First loaded left and right hand samples respectively with
  no lift from granite. Check the stomp and restart at these times.
- **Frames 1,261–3,600.** The hind feet now reach the raised paving on 1,005 samples.
  Both the hind and fore limbs need a surface query. Check the right hind foot near
  frame 1,374, where edge contact first appears.

Keep this full panel scan as a reference for tests. A live query can index nearby
surfaces once when the district loads. Include the kerb, bedding and the road.
The vertical lift alone gives neither the direction of the edge force nor the contact
point for friction.

## The missing 0.8 seconds

[Replay the first stomp](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/03-hand/stomp.html).
At 60 Hz the old cue fires on frame 661. The bottoms of the two pads are 11.95 and
14.06 m above the road. Both forces are zero. The left hand takes 1.77 MN on frame
709. The difference is 48 frames. Keep the cue for the challenge and for Bramble.
The street dust, camera jolt and gust in the trees now follow the loaded landing.

The delay varies. A fixed timer of 0.8 s would be late for the next two stomps.

| Patrol at 60 Hz | Cue frame | First load and new burst | Hand | Upward force on that frame |
| --- | ---: | ---: | --- | ---: |
| First | 661 | 709 | Left | 1.77 MN |
| Second | 1,801 | 1,844 | Left | 3.18 MN |
| Third | 2,941 | 2,973 | Right | 2.66 MN |

[One minute of measurements](studies/03-hand/rolling/minute.json) records the first
sample with positive hand force and the burst separately. Both occur on the same
presented frame for all three stops at 6, 60, 72 and 90 Hz. A 6 Hz presentation
can include ten route intervals. The burst can already have aged by the time it
appears. These are simulated rates. The route is the default patrol with the
companion disabled and no nearby bodies pushing him.

### What the agent can feel

In an active street scene inspect `world.controls.sense('crumble').signals`.
`heavy` and `impact` retain the scripted cue. `landing` gives the last landing's
hand, age in seconds, heavy flag and decaying impact. Use the age and impact to
tell whether it is still active. The hand starts out null. A new touchdown can
precede the first positive force. A brief loss of force within a held contact
must not fire a second burst.

`footing` gives `rise_m`, `support_m` and `load_n` for each of `foreL`, `foreR`,
`hindL` and `hindR`. The first is the lift a round pad needs over the road.
The second is the plane the solver actually uses, currently zero on patrol.
The third is the upward force. A high reading for rise can occur while a hand
is in the air. Footing is null without a street grid, for a driven pose, or
when the actor is away or too small to step.

In `#crumble` and `#moglob`, the district builder enters the top faces of slabs,
kerbs, beds, gutters and plazas into an 8 m grid in district metres. The street
and actor share that frame before display scaling. Use the route's ground height
as the floor. The grid contains 2,751 rectangles in this extract. It omits paint,
roofs, bridges and terrain outside the district. Each particle samples its launch
height once. The ring stays in street coordinates as Crumble turns. Fragments
follow free arcs and can still cross a step later in flight.

The live checks at the start of the two routes differ. On the default patrol,
both hands need 120 mm and the feet need zero. At the sampled Moglob start the
left hind foot alone needs 120 mm. The minute test covers the default route.
The near hand can still penetrate the granite by 138 mm. Moving the physics
plane up under each limb without changing the way he balances made things worse.

### The hind feet during a stop

Run from a checkout with dependencies installed.

```sh
node scripts/crumble-patrol-contact.mjs --minute
node --test --test-isolation=none tests/step-surface.test.js tests/crumble-world.test.js
```

At 60 Hz, the 720 Hz solver reports the following. Slide sums the lengths of
the two tangential paths during sliding contact relative to the moving ground
in the body frame. It excludes external steering and corrections. An individual
point on the skin can travel a different distance. An interruption is a run of
zero or negative force between two positive loads during one unbroken contact.
It counts in the window in which the load returns.

| Time, seconds | Hand slide, mm | Rear slide, mm | New contacts, hand / rear | Peak hand load, MN |
| --- | ---: | ---: | ---: | ---: |
| 0–9.5 | 47.43 | 95.53 | 9 / 10 | 4.11 |
| 9.5–12.5 | 103.82 | 5,301.13 | 1 / 0 | 2.46 |
| 12.5–21 | 17.67 | 81.83 | 9 / 9 | 5.06 |
| 21–60 | 697.16 | 2,881.84 | 37 / 34 | 4.54 |

In the stop the right foot accounts for 4,305 mm, the left for 996 mm. There
is no new hind touchdown. The trunk pitches and the feet move even when the
stride phase holds. At 72 and 90 Hz the pair accumulate 5,355 and 5,401 mm.
Watch the right foot from 10.8 to 11.5 s in the side view of the replay.

### Trials kept out of the game

The first three trials set support under each pad from its previous position.
For front and rear lifts f and h the trunk target was 8.8 + (f + h) / 2 metres
and the pitch adjustment was (h − f) / 8. The first trial used the mean of each
pair. The second used its higher pad with a 60 ms exponential response. The
third sampled every solver tick with a 49 ms response and an 8.8 m pitch arm.
All numbers below cover a minute. Only the flat reference ships.

| Trial | Hz | Peak hand load, MN | Hand slide, mm | Hand load interruptions |
| --- | ---: | ---: | ---: | ---: |
| Flat reference | 60 | 5.06 | 866 | 4 |
| Flat reference | 90 | 4.89 | 839 | 5 |
| Pair means | 60 | 10.18 | 2,229 | 36 |
| Higher pad, 60 ms | 60 | 6.39 | 629 | 2 |
| Higher pad, 60 ms | 90 | 11.32 | 4,157 | 96 |
| Higher pad each tick | 60 | 10.55 | 7,042 | 137 |

A separate flat-ground trial eased the hind stance controller's tangential
correction to zero with walking speed, leaving the vertical correction alone.
The first stop dropped to 0.056 mm of rear slide. It also lost the new hand
touchdown in that window. On restart the rear slide grew from 82 to 724 mm
and the minute's peak hand load rose to 9.14 MN. Discarded.

Next shift the load before the right foot reaches its limit. Allow a deliberate
step if needed. Keep all three hand arrivals, the first 20 ms of each landing
and the restart in the test. Repeat at 60, 72 and 90 Hz before trying the kerb
again. Check the direction of the reaction at an edge as well as its height.

## One foot carries the second stomp

Run `node scripts/crumble-patrol-contact.mjs --stops`. It splits the minute
into three stops and the walks between them. In each window, `soleSupportTicks`
counts how often one hind foot has positive normal force while the other three
limbs do not. The values are totals at 720 Hz. They need not be contiguous.

[Released patrol](studies/03-hand/rolling/stops.json), 60 Hz, with the same
533 mm and 600 mm foot and hand radii used by the body.

| Stop, seconds | Ticks with both hands unloaded | Left foot alone | Right foot alone | Rear slide, mm | Hand slide, mm |
| --- | ---: | ---: | ---: | ---: | ---: |
| 9.5–12.5 | 1,306 | 23 | 0 | 5,301 | 104 |
| 28.5–31.5 | 1,213 | 1,213 | 0 | 3 | 550 |
| 47.5–50.5 | 1,100 | 0 | 0 | 2,495 | 69 |

During the second stop, **every tick without hand support falls on the left
foot alone**. The same holds at 72 and 90 Hz (1,211 and 1,206 ticks). At 30 s
in the 60 Hz walk the right foot is 0.74 m above the road. Its gait phase is
about 0.86, past the 0.64 duty fraction. When travel stops the gait phase also
stops. The gait level decays more slowly and still calls for swing. A small
sliding distance here can hide a missing support.

### A failed change to load sharing

[Trial data](studies/03-hand/rolling/stops-trial.json). Keep the road plane.
For each patrol interval let s = 1 − smoothstep(0, 1, speed / walkSpeed).
For each holding hind leg in `solvedSubstep`, before summing the weight shares,
move its share halfway towards one, scaled by s. In `stanceTargets`, after
the press limit, rotate the position correction to the actor frame. Multiply
both horizontal components by 1 − 0.7s and rotate back before the chain solve.
Keep the vertical correction, muscle control and friction unchanged.

At 60 Hz the first stop's rear slide fell to 219 mm. First load moved from
frame 709 to 736. On the second stop the right hand landed first, replacing
the left. At the next walk (31.5–47.5 s), the peak hand force reached 10.94 MN
and the load broke 45 times. The same interval reached 10.64 MN and 70 breaks
at 72 Hz and 9.42 MN and 20 breaks at 90 Hz. Keep the trial out.

Test a controlled end to the swing before the hands rise. Start with the second
stop. Check the position of the trunk over the grounded foot and the moment when
the other foot can carry load. Then check the first and third stops for sliding.
Retain the entire walk after each stop in the comparison.

## A last step for the right foot

[Trial results](studies/03-hand/rolling/brake-trials.json) at 60 Hz and
[all four rates](studies/03-hand/rolling/brake.json) for the third trial.
Use `node scripts/crumble-patrol-contact.mjs --stops`. Each run starts with
the same two seconds of preparation, then a full minute of patrol. The
trial file starts at 28.5 seconds. All earlier rows match the released walk.

1. **coast**. Through the first 1.32 s of a challenge, while either hind
   leg is in swing, let the whole gait run at least at walk speed divided
   by stride. Keep the same route speed. Both later stomps changed hands.
   After the third stop the hands reached 12.13 MN and broke load 59 times.
   Discarded.
2. **finish**. Leave the gait clock alone. During the first 1.5 s, advance
   a separate swing phase on the hind leg at walking cadence. When the
   phase reaches one, let a real contact hold until the gait clock wraps.
   A hand can still rise. At 60 Hz the second stop had four ticks on one
   foot, 573 mm of hind slide and 589 mm at the hands. The foot goal
   still moved half a step when speed reached zero.
3. **slow**. Keep the separate phase and shorten both the reach and the
   end velocities in proportion to speed until the last step finishes.
   Keep the same muscles and contact solver. See the [trial source](https://github.com/danbri/glitchcan-minigam/commit/e1247394e44724c0474cbf6fec86461b3a868ddf). No change to the route, the cue or the order of the hands.

| Second stop | Ticks on one foot | Rear slide mm | Hand slide mm | Peak hand MN | Hand load interruptions |
| --- | ---: | ---: | ---: | ---: | ---: |
| 60 Hz | 1,213 → 0 | 3 → 163 | 550 → 422 | 4.17 → 4.29 | 4 → 7 |
| 72 Hz | 1,211 → 0 | 3 → 167 | 528 → 435 | 4.21 → 4.40 | 5 → 7 |
| 90 Hz | 1,206 → 0 | 3 → 173 | 527 → 372 | 4.23 → 4.26 | 5 → 8 |

At these rates the two feet never lost load together in this window.
The 6 Hz run matches the 60 Hz hand and foot totals. At 60 Hz, the
following walk had 270 mm of rear slide, up from 157 mm. Hand slide fell
from 48 to 18 mm. The first stop still has 5.30 m of rear slide and the
third still has 2.48 m. The early cues below exposed a regression. Keep this trial out. These are software simulations. The sliding path at the
solver tangent does not measure displacement of the skin on the map.

## A challenge at any point in a stride

The scheduled patrol gives three samples of a stop. A user can ask for one
at any time. At 60 Hz send `actor.cue()` after 0, 15, 30, …, 105 frames.
Observe six seconds from each cue. Repeat for eight seconds with a second
cue at 1.95 s. In a third set, keep the actor at five pixels for the first
97 frames of the six seconds, then return to 500 pixels. The skeleton
waits below eight pixels. The elapsed time of the challenge continues.

[Released solver](studies/03-hand/rolling/cues-before.json) and
[separate hind swing](studies/03-hand/rolling/cues-brake.json). Run
`node scripts/crumble-cues.mjs`. For the comparison, pass the path to
`lucidleangoose` at e124739 as the first argument. Each of the 24 cases
starts a fresh actor. Count one contact only when the pad has a positive
normal force. The peak and sliding distance include the restart.

At frame 105 the left foot starts at phase 0.227. The change reduces
time with only one loaded foot from 1,245 ticks to 54. The first loaded
left hand that triggers a heavy throw moves from frame 135 to 122 after
the cue. The peak hand force rises from 4.01 to 8.75 MN. Hand slide rises
from 544 to 1,123 mm and rear slide from 35 to 923 mm. Discarded.

The eight hidden starts gave identical results with either solver. None
threw heavy dust after the missed cue. Every pair of accepted cues gave
only one heavy throw. The second cue can arrive while a hand is still on
its way down. At frame 90 the released solver reached 28.64 MN on a foot
in that repeat test. Investigate how to finish the first landing and
transfer load before a second lift. Keep the slow frame rate and both
stops in the check. Do not infer a second impact from a second request.
