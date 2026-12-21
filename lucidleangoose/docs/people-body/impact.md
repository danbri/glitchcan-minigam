# Landing impedance

## First measurements

The [original recovery](catch.md) makes the next foot contact but has
a sharp second sample. At 120 simulation Hz, Ana rose from 495 N of
ground reaction to 3270 N at tick 52. The two frames give a controller
using only ground force little time to react.

In the first trial we eased hip, knee and ankle impedance on descent.
With maximum reductions of 31.5%, 70% and 49% respectively, Ana's peak
after landing fell from 3270 to 2315 N and Mira2's from 3667 to 2829 N.
The rebound was worse. Peak upward trunk speeds rose from 0.448 to
0.680 m/s for Ana and from 0.668 to 0.828 m/s for Mira2. Pushing knee
easing to 85% left Mira2 and Robin with no load on the other foot and
over 0.37 m/s lateral drift at the two-second mark.

The second trial reduced extension demand in proportion to upward
trunk speed. The nominal response of 0.8 rad per m/s was capped at
0.45 rad with half the demand on the trailing leg. Peak upward speeds
fell to 0.367 and 0.454 m/s for Ana and Mira2. Robin and Anya also
remained upright. Trials used Chromium WebGPU with SwiftShader.

## Cast failures

The first paired 68-island test took 51.94 seconds. In the 28 routine
outward trials the peak fell in 26, barely changed for Nell and rose
from 3216 to 3259 N for Ruth. The other foot sometimes landed just
as extensor strength recovered. Mira2's minimum corner separation
fell to 15 mm after the early push and became negative at 30 N·s.
She lost support at 30 N·s despite surviving that test with the
original response. The candidate needs more lateral margin before
acceptance. Lean checked the signed work split and gain bounds.

## Revised response

Before reducing recruitment, check how far the mass centre projected
0.32 s ahead still lies inside the leading foot's lateral edge. Taper
the reduction between 58 and 30 mm remaining. Allow extra trailing
knee flexion during descent and brake inward swing of that foot while
it remains unloaded. On rising, use 55% of the lead correction on
the trailing side. The controller reads the previous solve, with no
access to the push schedule or the identity of the character.

Repeating the 68-island run took 51.99 s in software WebGPU. Of 28
paired routine outward pushes, 27 had lower landing peaks and one
(Eli) tied. All 28 had lower peak upward torso speed and settled on
both feet. The minimum lateral separation of opposite sole corners
was 57 mm. At 30 N·s Mira2 again recovered and Ana still fell.
