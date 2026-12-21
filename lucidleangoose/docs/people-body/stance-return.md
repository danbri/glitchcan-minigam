# Keeping both feet loaded after a landing

21 December 2026. The [uneven ground test](bank.md) uses the GPU AVBD
standing model. A shoulder impulse triggers a lateral hop. The solver
can recover and still spend much of the rise on one foot. The question
here is what happens **after both feet first take weight**.

[Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=settle&rise=-20&v=heath-rise-1) · [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=settle&rise=-20&v=heath-rise-1) · [Knees and feet in SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=settle&rise=-20&model=sdf&focus=legs&v=heath-rise-1) · [Download MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/settle.mp4)

Choose **Stand R**. At **Ready**, tap **Out 15**. Watch the left ankle as
the body rises. The **Unloaded** reading is the longest time either foot
carried less than 1 N after both took weight. Tap **Steady rise on** to
disable it and repeat. Both versions infer surface height from contact.
Use the solver test to reproduce an exact 3 s hold.

## Matched results

| Measure across 44 uneven landings | Original rise | Steady rise |
| --- | ---: | ---: |
| Cases with a second unloading | 41 | 12 |
| Median longest unloading | 158 ms | 0 ms |
| Worst unloading | 442 ms | 75 ms |
| Median maximum sideways travel of trailing foot from first double support | 88.0 mm | 8.0 mm |
| Median peak torso roll | 7.45° | 6.28° |
| Median peak rebound speed | 0.415 m/s | 0.347 m/s |
| Median peak vertical reaction | 2500 N | 2500 N |
| Median worst slip of a loaded sole corner in one tick | 1.01 mm | 1.27 mm |

All 44 finished supported. The lightest final foot carried 38% of body
weight. The longest unloading decreased in 41 pairs and was unchanged in
two. **Alma gained a two-tick gap** (17 ms) on a 10 mm rise. Varying the
hold to 1.5 and 4.5 s reduced the number of second unloadings from 22 to
six in 24 further tests. The worst went from 467 to 67 ms. None of those
24 got longer. No peak impact force increased in either set.

On the 20 mm drop with a 3 s hold, Mira2's left foot went from 53 ticks
below 1 N to two (ticks 93–145 and 123–124 respectively). Ana went
from 11 ticks to six. The biggest cost is slip. Mira2's worst slip at
one loaded corner rose from 0.66 to 3.29 mm per tick. Her foot still
travelled 47 mm, down from 143 mm. Travel includes movement while
unloaded. Anya's rebound speed rose slightly from 0.337 to 0.343 m/s.

These are isolated standing trials with an outward impulse. The café,
walking controller and faces are unchanged. The 30 mm rise still trips
Ana during flight. A response after two-foot contact cannot prevent
that collision. Check tangential slip and early swing clearance next.

## What went wrong

Use commit e248e450, Mira2, Stand R, 3 seconds on one foot, 15 N·s
outward and a 20 mm drop. At 120 Hz the lead sole touches on tick 58.
At tick 65 the right and left feet carry 1321 and 735 N. The torso
rolls from 4.6° then to 12.8° during the rise. The left foot goes
unloaded for 53 ticks, lifts 18.3 mm and travels 143 mm laterally
from its first loaded position. This includes travel while airborne.
At five seconds both feet carry weight again.

I tested two changes to the muscle commands in isolation on the same
WebGPU fixture. The first requested as much as 60 N·m of extra trailing
hip adduction in retraction and absorption, proportional to stance width
in excess of 190 mm and saturating after another 83 mm. It cut Mira2's
travel to 93 mm but raised Ana's peak from 2451 to 3170 N. At 110 N·m
with additional roll damping Mira2 fell. The second added hip effort
against roll (240 N·m/rad and 22 N·m·s/rad, capped at 60 N·m per hip).
The lift fell to 13.0 mm but the lighter foot carried only 23.4% of
body weight at five seconds. Both changes failed the comparison.

Slowing the release of knee flexion from 0.042 to 0.010 of its
excursion per tick reduced the same 53 ticks to 21, with a 4.3 mm
lift. Ana went from 11 to 9 ticks. Both peak loads stayed the same.
Mira2 still moved her foot 125 mm. A faster release (0.075) increased
Mira2's lift to 20.1 mm and her rebound from 0.48 to 0.63 m/s.

## First supported rise

Delaying the release while Ana's second foot was still in the air on a
15 mm rise left it across the bevel. At five seconds her lighter foot
carried 21.8% and lateral speed was 18.2 mm/s. I gated the new response
on both feet having already loaded above 40 N after the hop. This restored
44.9% and 1.6 mm/s in the initial trial, so I kept the contact condition.

With slower extension, anticipatory ankle effort and opposed changes in
knee demand, the same 44 routine trials produced 13 second unloadings,
median zero and maximum 14 ticks. Peak load was unchanged. Anya, however,
went from 11 to 14 ticks and lifted her foot 7.0 mm on the drop. Mira2
went from 53 to two ticks. Varying push timing gave six unloadings in
24 trials, maximum nine ticks. A time window alone cannot tell how much
flexion the trailing knee can spare during the rebound.

## What changes in the solver

The spatial AVBD command `settle:true` enables a response after flight,
once both feet have carried more than 40 N simultaneously. The ordinary
`bank` and `catch` tests remain reproducible. The new `settle` experiment
uses height feedback and the soft landing in both modes.

* Once the torso starts rising and both feet have taken weight, reduce the
  release of knee demand from 0.042 to 0.009 of the excursion per tick.
* Estimate torso roll 80 ms ahead from the solved angle and angular speed.
  For outward tilt beyond 0.09 rad, request up to 0.161 rad more extension
  from the leading leg and the opposite change from the trailing leg.
  The ankle pair shifts pressure towards the edge in the direction of
  roll using a 100 ms estimate and a 50 N·m request limit. These changes
  fade over impact samples 45 to 60.
* Check how much of the one-foot flexion demand remains. If it overlaps
  the rebound, compare total demand with the measured trailing knee angle.
  Reserve 0.19 rad for extension and reduce the extra bend by at most
  0.16 rad. Fade that correction as the original demand falls from 0.15
  to 0.08 rad. This brought Anya's longest gap to five ticks and her
  second lift to 0.8 mm.

All three adjustments change antagonist demands. No command pins the
foot or sets a joint angle. The coefficients are experimental. The
[Lean lemma](../../lean/VBD.lean) `roll_knee_pair` checks cancellation and
the bound on the opposed bias before the trailing and height corrections.
It says nothing about the final motion, rounding or stability.

The GPU uses two spare contact state slots per person to keep the current
and longest consecutive runs with either foot below 1 N. Zero in the
first slot means we have yet to see both feet loaded. Once both exceed
40 N it stores one plus the current run. This survives display batching
and continues after the 60-sample impact instrument stops. The UI reads
only the published data. The test reconstructs both counters at 120 Hz
from the eight corners, and compares the two trajectories through first
double support.

## Reproduce

Use the same tools as [the height experiment](bank.md). The paired
test runs an unchanged control followed by the new commands in a fresh
GPU buffer. Both use the same starting state. The four controls without
height feedback use the original rise and still lose support. The
routine suite also checks the four level cases and reports four
30 mm stress cases separately. In the street trials each profile
keeps its previous side, height and mass. These are separate islands.

To reproduce the extra columns from a saved trace, omit stress, control
and level trials. Take the maximum of absolute torso roll, the maximum
horizontal travel of the trailing foot centre from its position at
first double support (use lz when starting on the right and rz when
starting on the left), and the maximum of slip for each trial. Compare
the medians of those maxima. A corner must carry more than 10 N on
consecutive ticks for the slip calculation.

The paired SwiftShader runs with diagnostic readback took 20.39 and
21.21 s in the hold suite and 96.63 and 57.77 s in the full suite.
Other rendering overlapped the latter. These wall times do not measure
a speedup or predict Quest performance. The comparison film records two
WebGPU renders at two solver ticks per frame. The recording checks the
duration readings before encoding, and checks matching frames before
the response and differing frames afterwards.

The touch check at 390 × 680 repeated a 20 mm drop with both settings.
Ana in clothing and splats showed 11 then six ticks below 1 N. Mira2
in the SDF view, pushing the other way, showed 53 then two. The splat
proxy remains diffuse. The first replay sent the push 300 ms too early.
Matching total time with a different frame sequence still left a 0.81 N
difference in Ana's measured peak. Replaying the same frames passed
the 0.01 N comparison in all three views. Frame batching sensitivity
remains open. The solver test runs the flight one tick at a time.
The Lean build, render plan check and 54 related Node tests passed.
The 16-person standing test passed Titan (578,655 triangles), Canary
Wharf (584,371) and phone controls. This checks the shared shader.
The new response is opt-in on the Heath.

From `lucidleangoose/` in Bash, set `out` to a scratch directory.

```sh
export CHROMIUM=/usr/bin/chromium
out=./.heath-check
mkdir -p "$out"
(cd lean && lake build VBD)
npm run verify:lean
node scripts/build-heath-screen.mjs
TRACE="$out/original.json" node scripts/heath-bank-check.mjs
TRACE="$out/steady.json" node scripts/heath-bank-check.mjs --settle
node scripts/heath-bank-check.mjs --settle --holds
HEATH_SHOTS="$out/views" node scripts/heath-wardrobe-smoke.mjs --catch --settle
HEATH_SHOTS="$out/film" node scripts/heath-wardrobe-smoke.mjs --record-bank --settle
node scripts/heath-bank-film.mjs "$out/film" "$out/settle.mp4" --settle
node scripts/heath-streets-smoke.mjs --ensemble
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
```
