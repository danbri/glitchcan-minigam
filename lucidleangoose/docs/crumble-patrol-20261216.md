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
