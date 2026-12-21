# Keeping both feet loaded after a landing

21 December 2026. The [uneven ground test](bank.md) uses the GPU AVBD
standing model. A shoulder impulse triggers a lateral hop. The solver
can recover and still spend much of the rise on one foot. The question
here is what happens **after both feet first take weight**.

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
