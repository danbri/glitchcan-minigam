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
