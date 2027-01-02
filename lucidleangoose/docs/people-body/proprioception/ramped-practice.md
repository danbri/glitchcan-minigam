# Practice that gets harder by itself

Owner, 2 January 2027: "keep ramping up the winds and (invisible) nudges, to robustify standing and also introduce an eval term into the formula that scores well if stability comes after a leg to leg weight shift".
Later: "turning to face a simple target", "avoiding oncoming beach balls", "scatter symbolic targets on the nearby floor eg 'food' and rate controllers for seeing and touching them. Anything that can be gradually and mechanically ramped up".

## Built: `quickRamp`
One number, the level, multiplies the strong pushes (11 to 18 N s at level 1), the wind (3 to 7 m/s) and the nudges. After each generation the centre decides: at most 2 falls of 24, level +0.04; 5 or more, -0.04. Limits 0.6 to 4.
The level is the same for all candidates of a generation, so the ranking stays fair. **The score of a generation is not comparable between levels. The level itself shows progress**, and the fixed long test decides about the live page.

New trial `switch`: weight on one leg for 0.8 s, on the other for 0.8 s, then release. Half get a nudge at a random time from any direction. Points for load on the asked leg, 0 for a fall, times the calm of the last 0.5 s.

First measurement, seed 77001: falls of 24 at levels 1, 1.3, 1.7: Stand 7 1, 5, 10; Stand 8 1, 5, 9.

## Ground: slopes and bumps (owner, 2 January 2027: "We could do bumpy ground slopes etc too")
Every body has its own ground profile on the GPU, so this costs nothing extra. In `quickRamp` half of the bodies stand on a flat floor, a quarter on a slope of up to 8 degrees x level (at most 16), a quarter on bumps of up to 2 cm x level (at most 5 cm).
Searches 371 and 372 started before this and use the flat floor.

Stand 8 never practised this. 24 trials with pushes, wind and weight shifts, seed 77001:

| Ground | Score | Falls |
|---|---|---|
| Flat | 6.50 | 1 |
| Uphill 6, 10, 14, 18 degrees | 6.58, 6.84, 6.65, 6.03 | 2, 1, 2, 3 |
| Downhill 6, 10, 14, 18 degrees | 6.87, 6.59, 6.08, 5.57 | 0, 1, 0, 1 |
| Bumps 1, 2, 3, 4.5, 6 cm | 6.23, 6.01, 5.76, 5.70, 4.43 | 1, 2, 2, 1, 3 |

Without a push she stands at 18 degrees and falls at 25. Checks: a move of 4 m along flat ground changes no score, and foot load at 18 degrees is 0.95, the cosine.
**Limit:** the ground is level from side to side, and its samples are 16 cm apart, so there is no sideways slope, no sharp edge and no difference between the feet. That needs a 2D height field in the engine.
The exact values are 24 trials each, so small differences are noise.

## Next tasks: design, not built
Each has one number to ramp, a score from physics, and a rule against cheating.

| Task | Ramp | Score | Against cheating | Needs |
|---|---|---|---|---|
| Face a target | Angle from 10 to 180 degrees, then a moving target | Angle between pelvis and target, time to reach it, calm after it | Feet, hips and head must turn; twisting the neck alone gives little | Yaw error from the retina (`leftPop`, `rightPop`) into hip rotation; above about 30 degrees, steps |
| Avoid a ball | Speed, size, and less warning | No contact or less impulse, still standing, return to place | Cost for leaving early or standing away all the time | A moving object with contact; the signal of a growing image |
| Reach food | Height from waist to floor, distance from arm length to steps | Seen (in view and central), then distance of the hand, then touch | Touch counts only with balance after it | Objects with contact for the hand; crouch |
| Gather food | Number, spread, time | Items for each minute, effort | Items move after each touch | Walking |

The retina already gives how much stands out on the left and on the right, and the scene buffer takes 8 objects. Objects have no contact yet: `../surroundings-gpu.md`.
Order: ramped standing and `switch`; one leg; face a target to 30 degrees without steps; reach at waist height; steps; the rest.
Earlier skills stay in every mixture, so a new one cannot replace them.
