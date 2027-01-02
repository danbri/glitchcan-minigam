# What moves Ana’s feet? (#1177)

## Test rule written before capture, 2 January 2027

Development only. Use reference Ana (person 0, strength 1, 74 kg), flat ground,
no air or push, Balance, 240 ticks/s for 8 s. Only the 150 muscle commands
act on the body. Compare no request to right and left from 2 to 6 s on
the Stand 6 binary (transfer 0.55, time constant 0.10 s). Separately replay
the earlier failed Stand 3 transfer (0.85, 0.03 s). Run start-step-6 with no
request, step 1 and step 0.8 from 1 s to the end.

Use the last pose before the cue as origin. Compare signed inward ankle
motion after 48 ticks (0.2 s), and at the narrowest stance while hip stays
at least 0.75 m. Count any hip below 0.60 m as a fall. Report failed cases.
For each foot, separate travel with zero normal impulse from travel under
positive impulse. Split the latter into lateral material slip at the ground
constraint and rotation about world X (roll) and Y (yaw), weighted by normal
impulse. Check closure, loading below 0.02 BW, friction saturation (at least
95% of the friction bound) and direct foot collisions. Compare recorded gaps
against the preceding pose, including the capsule ends.

Reproduce the load-only lift rule (15 ticks below 0.02 BW then reload, hip
at least 0.75 m). Also require 24 consecutive ticks with the entire foot
more than 5 mm clear, below 0.02 BW, other foot above 0.55 BW and no other
ground support, then reload. This stricter diagnostic is a screening choice,
not a promotion rule. No held-out evaluation or change to the default.

## Intel gen-9 result

Desktop Chrome, Pixelbook, source d2d259e11. Nine development trajectories.
Stand 6 was byte checked against stand-6.bin. The step recipe and the fast
Stand 3 variant are experimental. [Signed windows in mm](stand-6-foot-windows.csv).

**The fast transfer slid and pivoted under partial load.** At tick 527,
matching the 2.196 s observation in [the earlier replay](stand-3-audit.md),
the right ankle went from +78.63 to +30.06 mm, left from −77.08 to −19.69
mm in its own trial. Minimum load was 0.158 and 0.137 body weights (BW).
No zero-impulse travel. The next tick completes the planned 200 ms window.

| Request, first 200 ms | Ankle inward | Sliding | Roll | Yaw | Fall time (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fast right | 49.12 | 30.29 | 3.75 | 15.07 | 4.171 |
| Fast left | 60.57 | 24.52 | 3.52 | 32.54 | 3.863 |
| Stand 6 right | 5.44 | 3.75 | 0.41 | 1.28 | none |
| Stand 6 left | 6.21 | 3.84 | 0.13 | 2.24 | none |

For both policies almost all of that slide occurred at or above 95% of
the friction bound. The ground still pushes vertically as available shear
falls. Neither transfer case had a foot-to-foot impulse before the hip
cutoff. Neither Stand 6 foot ever cleared the floor during either request
or return. All three unrequested controls stayed up.

**Stand 6 loses more width on return.** From 155.52 mm at onset it reached
130.60 / 128.48 mm at release (right / left request) and 105.23 / 113.36 mm
at its narrowest, 300 / 254 ms later. The opposite ankle moved inward
21.77 / 14.79 mm in the 400 ms after release. Width recovered only to
108.69 / 113.61 mm. In the right trial, at 6.0 → 6.2 s, lateral error cell
53 rose from about 0.31 to 0.53. Left hip muscle 16 activation rose from
0.14 to 0.22 and left ankle 29 from 0.36 to 0.47 while left load dropped
from 0.32 to 0.27 BW. This is an association. Separate route tests are needed.
Score retained stance width alongside final load symmetry.

### The step oscillator starts moving before the cue

Even without a request the ankle separation shrank from 154.4 to 133.2 mm
by 1 s. The left ankle moved 20.74 mm inward including 14.04 mm from yaw.
In stepper, the side offset at rest cancels when A = −1. Recurrent state
starts at zero. At tick 12, A was −0.194, cell 53 was −0.404, and at tick
24 the right and left loads were 0.12 and 0.88 BW. The lift offsets also
depend on their cells reaching −1. Test a start transient correction before
attributing all motion to the user's cue.

* Full step. First foot-to-foot impulse at tick 557 (2.321 s), already
  83.73 mm apart one tick earlier. The right ankle moved 27.25 mm inward
  before collision, including 20.96 mm from yaw. The left moved 22.21 mm
  inward, including 26.90 mm without ground impulse, −18.88 roll and
  +13.52 yaw. The feet had converged before collision. Later the signed
  Z separation reversed. The hip fell below 0.6 m at 6.138 s.
* Step 0.8. First collision at 4.538 s. Narrowest separation 66.83 mm.
  Stayed up to 8 s, no completed load-only lift. Maximum clearance 1.11 mm.
* No cue. No foot collision or lift. Width stayed near 133 mm after 1 s.

| Full step, reloaded foot | First tick | Ticks below 0.02 BW | Peak gap (mm) | Longest qualifying run (ticks) |
| --- | ---: | ---: | ---: | ---: |
| L | 489 | 15 | 4.86 | 0 |
| R | 750 | 58 | 2.34 | 0 |
| L | 943 | 15 | 1.15 | 0 |
| R | 1110 | 145 | 24.81 | 89 |

Only the last event passed the clearance screen. It preceded a fall.
The 5 mm cutoff is sensitive to the first event, which also lasted only
15 ticks. An airborne foot that never reloads before the hip cutoff does
not count. This controller has yet to demonstrate a stable alternating step.

## Read a recorded foot

[soleReader](../../../scripts/ana-sole.mjs) accepts the condition from
ana-cohort. For a recorded muscleTape path on flat ground, t ≥ 1, use

```js
const reader = soleReader(bodies(module)(ticket.condition).condition)
const {right, left} = reader.fromTape(path[t], path[t-1])
const rightClearanceMm = 1000 * right.gap
```

The tape omits absolute foot poses. Invert one sensor filter update, use
gravity as world up and follow the actual leg joints, including oblique
axes. A clipped dominant gravity component is recovered from unit length.
Unusable frames, clipped joint angles and uneven ground throw. Use
`reader.lowest(report)` on a full 4096-word display mirror for any terrain.
It gives each minimum-gap key and its vertical bottom x,y,z in metres.
The signed gap follows the solver's local terrain normal and may be negative.
Each foot contributes four sole corners and two capsule ends. Flat and
level, the front capsule reaches 3 mm below the corners. This measures the
contact model, independent of render skin or a visual boot.

## Reproduction and checks

From lucidleangoose, run the following with a new directory. Open the printed
localhost URL in hardware Chrome, wait for completion, then analyze.

```sh
node scripts/ana-foot-record.mjs /tmp/ana-foot-run
node scripts/ana-foot-analysis.mjs /tmp/ana-foot-run
node scripts/ana-foot-analysis.mjs /tmp/ana-foot-run --csv
node --test tests/ana-sole.test.js
```

The recorder adds a readback after each integration. Report t contains the
pose after t ticks and contact impulses solved at pose t−1. Compare gaps
against that earlier pose. For each loaded constraint, track its material
point from pose t−1 to t. With Q the incremental world rotation, the Cayley
vector w gives the exact rotation of the ankle-to-contact arm as w crossed
with the midpoint arm. Subtract this rotation from material point travel
to recover ankle travel. Average contributions by normal impulse. This is
a kinematic decomposition about world axes, not a causal attribution of
joint torques. A changing pressure centre alone does not measure slip.

CSV times are tick indices, travel spans (from,to], positive inward.
`free` is zero normal impulse, `light` includes free and any load below
0.02 BW. `saturated` is the signed subset of sliding at ≥95% of friction
capacity. `collision` counts direct foot-contact ticks and `off` counts
zero-load ticks. Signed contributions can cancel. `fall` = −1 means none.
All windows stop before the first hip below 0.75 m, except fall detection.

91,423 checked ground rows through the hip cutoff. Largest gap error
0.18 µm, rotation closure error 0.044 µm and muscle-tape vs full-pose
clearance error 0.45 µm. All nine activation histories passed. The six
transfer histories passed the ordinary full replay. For full step, the
double-precision replay of the recorded inputs first exceeded the 2e−6
hidden tolerance at tick 507, reaching 8.59e−6 at cell 37, tick 749.
Step 0.8 peaked at 3.06e−6. The largest predicted command-mean error
across all step trials was 3.93e−7 using the recorded previous command.
Every eight-tick segment passed the unmodified verifier when initialized
from its preceding recorded hidden state and command. Keep the long replay
discrepancy visible when evaluating oscillator changes.
