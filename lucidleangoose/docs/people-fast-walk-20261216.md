# Near walkers, 16 December 2026

This follows [the stance contact study, section 8](ground-contact-20261216.md#8-second-pass-the-near-people-on-the-stance-contact).
The anatomy now takes the two transverse axes from the planner. The hips turn against the shoulders.
The twist moves the limb attachments before the muscle simulation. The leg contacts still hold the feet.
The spine has no separate dynamic yaw joint.

In loaded stance the leg uses the planned trunk height for extension. The weight of this correction rises
from 0 to 1 over the first 15% of stance. It falls back to 0 from 55% to 70%, before toe-off.
The controller uses the actual trunk for swing. At faster speeds it feeds more of the swing velocity to
the servo. The hip and knee muscles now have the same nominal maximum force as the ankle, eight body
weights. This is a simulation parameter from trials. The old strengths set the reflex gains.
The outside catch still starts at 4% of leg length and a fall still counts at 10%.

## Results

At preferred pace, straight walk, 60 Hz, eight seconds with the existing stop. The existing measure
samples stance at phase 0.18 ± 0.03. Run `node scripts/person-body-measure.mjs`.

| Walker | Median stance flexion before | After | Maximum in swing | Drawn toe slide p95 |
| --- | ---: | ---: | ---: | ---: |
| Adult | 16.4° | 16.4° | 66.6° | 44 mm |
| Elder | 26.4° | 17.6° | 61.6° | 5 mm |
| Child | 12.0° | 17.8° | 70.3° | 5 mm |
| Android | 22.6° | 16.7° | 61.2° | 7 mm |

[All 42 fast walks](people-fast-walk-20261216.csv) compare the biped in 6865662 with this change in Node.
Use each CSV seed and age in `bodyParams`, then `measureContact(b, { speed: b.pace * pace_multiplier,
dt: 1 / Hz, warm: 1, seconds: 4 })`. Seven walkers, 60, 72 and 90 Hz, level ground, straight tracks.
Catch share and falls cover all five seconds. Slip is the median of each run's median displacement
of a held sole point to 90% of stance. These are simulation rates, with no headset timing.

| Pace | Falls | Mean catch share | Worst catch share | Slip | Worst run median slip |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.2× | 0 → 0 | 2.02% → 0.19% | 12.55% → 1.05% | 16.6 → 2.1 mm | 248.8 → 61.5 mm |
| 1.4× | 3 → 0 | 3.74% → 0.44% | 14.09% → 1.44% | 33.9 → 41.7 mm | 224 → 87.5 mm |

The fastest walk still needs work. Its median slip increased. At 1.2×, mean touchdowns per stance
rose from 1.11 to 1.16. At preferred pace the adult's drawn toe slide p95 increased from 8 to 44 mm.
Next check the heel-to-ball transition against the sole anchor, especially on the child. The anatomy
panel still shows bones and joints only.

All 14 tests passed with `node --test --test-isolation=none tests/person-body.test.js
tests/people-stance.test.js tests/anatomy-providers.test.js`. The seated test now sends the same
sit and walk weights and phase to both the planner and body, as the crowd does.
