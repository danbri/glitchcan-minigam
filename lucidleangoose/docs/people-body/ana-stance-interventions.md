# Which balance signals does Stand 3 use?

1 January 2027 · Fixed weights, hardware WebGPU · Companion to [standing mechanics](ana-standing-mechanics.md) and the [Stand 3 experiment](proprioception/feedback-lateral.md#stand-3-result)

The key question is whether replacing a particular movement signal changes what Ana does **and whether she can still recover**. A readable cell, a large muscle response and a necessary contribution to balance are different claims. This experiment separates them.

## Findings

**Ana used forward mass speed for early braking and mass displacement for sustained recovery.** In the backward shove she also needed a fast response to knee bending. A visually quieter head could accompany a worse recovery. This result applies to the current recipe, which was explicitly wired to use these signals. It cannot settle which information another network could learn to infer from other senses.

[All trials and command comparisons](proprioception/stance-interventions.csv) · [Matched alignment samples](proprioception/stance-stack.json) · [Recording revision (the current analysis adds final motion and tilt columns)](https://github.com/danbri/glitchcan-minigam/commit/0c912da9222b472da4a3166a5038b7a1e5b7132a)

### The first brake and the eventual recovery

Values are from the forward shove. Positive pressure means the centre of foot pressure is ahead of the whole-body mass. Velocity and pressure are read 200 ms after onset, 100 ms after the shove ended.

| Signal held to quiet history | Speed forward (mm/s) | Pressure ahead (mm) | Peak absolute head pitch in 500 ms | Result by three seconds |
| --- | ---: | ---: | ---: | --- |
| None | 58 | 80 | 12.8° | Recovered |
| Forward speed, cell 67 | 154 | −3 | 6.3° | Fell at 2.25 s |
| Forward displacement, cell 13 | 66 | 67 | 11.7° | Outside stance, still moving at 1.69 m/s |
| Both | 162 | −20 | 6.2° | Fell at 1.33 s |
| Head gravity X route, cell 45 | 59 | 80 | 12.5° | Recovered |
| Knee speeds, cells 85 and 38 | 58 | 80 | 12.9° | Recovered |

With the displacement response suppressed the first brake looks promising. The mass keeps drifting. With the speed response suppressed pressure is on the wrong side almost immediately. This suggests two separate checks for future candidates, measuring how well the first movement is arrested and how well the resulting offset is corrected. The 200 ms offset is a useful early clue. It cannot guarantee recovery.

### A knee can fail after a good brake

At 200 ms into the backward shove, with and without the knee speed response, the mass was travelling backwards at 63 and 62 mm/s. Both cases put pressure 51 mm behind the mass. The larger knee bend at 600 ms was **9.8° intact and 25.1° with the knee speed signals suppressed**. The intact trial finished in stance. The other fell at 2.11 s.

On the unchanged sensory recording, removing knee speed changed the strongest affected muscle command by just 0.024 (path 55, left vastus lateralis) over the first half-second. Small early differences can prevent a later collapse. In that same backward trial, suppressing the head gravity X route produced a larger peak change in a neck command (0.077) and still allowed recovery.

### A sideways push still needs fore–aft control

With both forward routes held to quiet history, rightward velocity at 200 ms was 116 mm/s, nearly the intact 115. The first correction in the pushed direction looks ordinary. But by a second after onset Ana was travelling backwards at 188 mm/s while the intact body moved forwards at 15 mm/s. She crossed the fall threshold at 1.91 s. The left shove also led to a fall at 2.05 s. Testing only the velocity component aligned with the disturbance would have hidden this failure.

### Three different jobs in sideways balance

| Route held to quiet history | Fell after right / left shove | Trunk angle at end, right / left | RMS sideways speed over last second, right / left |
| --- | --- | --- | --- |
| None | No / no | 3.6° / 3.3° | 11 / 8 mm/s |
| Sideways position, 53 | 2.51 s / 2.40 s | Both down | Both down |
| Sideways speed, 41 | No / no | 5.1° / 8.0° | 41 / 112 mm/s |
| Trunk roll, 51 | No / no | 34.6° / 35.4° | 7 / 5 mm/s |

Cell 53 helped keep Ana over her support. Cell 41 strongly affected damping. With its response suppressed the rightward trial passed the final posture limits and even accumulated **more** time inside them (2.90 versus 2.61 s). Yet its final second showed 3.8 times the normal RMS sideways speed. For the leftward trial the ratio was 14.6. Without cell 51 both bodies settled nearly motionless with substantial trunk lean. A test that only checks for a fall would miss both effects.

The [weight transfer experiment](proprioception/weight-transfer.md) already moves the reference of cell 53 on request. These findings suggest a direct test for that work. Keep cell 41 responsive while moving the reference. Measure whether Ana can stop at the requested load, reverse on cue and settle back at centre without excessive trunk tilt. Equal foot loading throughout would penalise the task itself.

### Does she need a separate sense of inertial force?

In this test the response to **mass velocity** mattered considerably more than the 85 explicit inertial channels. Replacing the joint inertial moments and head specific force together changed any one excitation by at most 0.0029 in fixed-observation replay. All four live trials recovered. Compared with intact controls, their speeds along the push at 200 ms differed by at most 0.51 mm/s. The three explicit load channels also gave four recoveries when replaced together. The same held for the six local gravity components. In the last case the separate trunk roll and pitch measurements were still live.

The physical body still has inertia. The network still receives world mass velocity directly, and senses motion through joint rates and the changing state of its muscles. The causal result is about which inputs this controller used to meet this particular challenge. Before removing any sensor, repeat on a moving support, with new body proportions, loads and one foot unloaded. A controller deprived of the simulator's exact mass velocity during learning might develop very different uses of the remaining signals.

### What counts as success?

| Quiet substitution | In strict stance at end, of four pushes | Crossed fall threshold |
| --- | ---: | ---: |
| Intact | 4 | 0 |
| Forward velocity | 0 | 2 |
| Forward displacement | 0 | 1 |
| Both forward routes | 0 | 4 |
| Head gravity X cell | 4 | 0 |
| Knee speeds | 3 | 1 |
| Explicit inertial signals | 4 | 0 |
| Explicit foot loads | 4 | 0 |
| Head and pelvis gravity vectors | 4 | 0 |

Falling and failing the strict end check have different meanings. For instance the leftward shove without cell 67 ended at normal hip height with modest linear speed, but pelvis spin was 0.745 rad/s against the 0.5 limit. The forward shove without cell 13 ended with rapid movement and no confirmed threshold crossing yet. Treat these as unresolved at the time limit. The side-only cases above use two pushes. Replicates are counted once.

## Procedure

This run used the Pixelbook Intel Gen 9 adapter. The published [Stand 3 recipe](proprioception/feedback-stand-3.json) is materialised from its original source, checked against its recorded digest and compared byte for byte with `ana-preview/holosuite/weights/stand-3.bin`. No learning, updated policies or joint commands. The six-lane offline recorder reuses the direct GPU body and controller. An extra buffer holds diagnostic values in a separate region for every lane and tick. The intervention is injected only in the local recording page.

1. Record an unpushed reference body and identical copies pushed in each cardinal direction, plus a duplicate backward shove. The body stands on level ground with no external request. A 9 N·s horizontal trunk shove starts at 2 s and ends at 2.1 s. Record 1,200 mechanical ticks at 240 Hz, of which 720 are from onset onwards. This gives almost three seconds of follow-up.
2. **Offline replay.** For the first 500 ms after onset, substitute selected signals from the quiet recording at matching ticks. Retain the intact trial’s other sensory and local muscle feedback. Recompute the recurrent state and command history. Measure the difference in excitation. These commands do not move a body.
3. **Closed loop.** From tick 480 through the end of each new run, substitute the same quiet values before motor readout. A replaced hidden state also enters the next recurrent update. For a sensor intervention replace the filtered observation before the central cells read it. All remaining pathways receive feedback from the resulting movements. Contact, friction, gravity, muscle capacity, physiological activation delay and external impulse remain unchanged.
4. Verify exact pre-shove agreement, repeated intact trials, and unpushed trials with quiet substitutions. Check elapsed ticks, delivered impulse and every activation update. Independently recompute every hidden state and excitation from the observations, including the selected replacements. Require absolute error below 0.000002. The original unmodified replay implementation also checks the intact batch.

All 54 recordings passed verification. Four unpushed substitutions (both forward cells, inertial channels, gravity vectors and load channels) left the sampled physics, hidden states and muscle commands identical to quiet standing for all 1,200 ticks. The first batch is recorded before substitutions, and its quiet trajectory supplies the remaining eight batches. Six simulation slots allow 54 recordings, including replicates. An intact copy in another lane is a determinism check. These are repeated measurements of one familiar body. The four directions all use the same subject. No confidence interval or general claim about other bodies follows.

### What gets replaced

| CSV mask | Replacement with the unpushed trace | Main interpretation |
| --- | --- | --- |
| live | None | Same push with all feedback |
| speed | Central 67 | World forward mass velocity. Influences ankle, hip and trunk |
| position | Central 13 | Forward mass displacement relative to a fixed offset from the midpoint of the foot origins. Influences the ankles |
| both | 13 and 67 | Joint effect of these two forward routes |
| head | 45 | Head-frame gravity X to the neck |
| knees | 85 and 38 | Right and left knee speed to extensors and flexors |
| sideSpeed | 41 | Sideways mass velocity |
| sidePosition | 53 | Sideways mass displacement |
| roll | 51 | Sideways trunk tilt |
| load | Filtered rightLoad, leftLoad and swing | Foot normal loads and their difference |
| inertia | 82 filtered joint inertial moments and three head specific-force channels | Explicit measurements of inertial reactions and head acceleration relative to gravity |
| gravity | Six filtered head and pelvis gravity components | Orientation in the two local frames |

The [base routes](../../scripts/ana-feedback.mjs) and [additional routes](../../scripts/ana-feedback-lateral.mjs) are ordinary CTRNN coefficients. Removing a route still leaves other ways to infer similar information. For example, `gravity` leaves trunk alignment, joint gravity moments and angular velocity. `inertia` leaves mass velocity, joint rates and motion bias. `load` leaves muscle tension, slip and the mechanical consequences of pressure. The `head` intervention affects only one of several head pathways. A weak effect can mean redundancy or small weights. A strong effect can reflect dependence on a particular wiring choice.

### Outcomes

Use the same strict stance and fall definitions as the [standing search](../../scripts/ana-feedback-lateral-search.mjs). A fall occurs when hip height first drops below 0.5 reference metres. Strict stance also requires safe contacts, both feet loaded, height, alignment, speed, spin and slip within limits. A body can leave strict stance without falling. A low final speed on the ground is not a successful recovery.

- `offlineRMS` and `liveRMS` are root mean square differences in excitation from the pushed intact control over the first 120 ticks and all 150 muscles. `peakPath` identifies the largest absolute offline change, with signed difference `peakDelta`. Positive means more excitation with the substitution. Muscle indices start at zero. Minus one marks the intact comparison. Ignore the path index for a zero rounded change in the quiet controls, where floating-point replay noise can decide the index.
- `v200` (m/s) and `cop200` (m) project whole-body velocity and sole pressure centre minus mass centre onto the shove direction at 200 ms. A positive velocity is travel with the push. Positive pressure offset favours braking in a simple pendulum approximation. The solver measures contact on the preceding tick. Both projections are set to zero for no push.
- `knee600` is the greater of the two knee flexion angles in degrees at 600 ms. Negative values mean both knees extend beyond zero. `maxPitch500` and `maxSpeed500` give peak absolute head pitch in degrees and peak horizontal speed in m/s during the first half second. `vx1000` and `vz1000` are world velocity components (forward and right) at one second in m/s.
- `secondsInStance` counts time in strict stance after onset. `fallAfter` in seconds is blank if the threshold was never crossed. `endStance` requires no fall and a final sample in strict stance. `finalHold` measures continuous strict stance at the end, capped at the post-onset window. `finalSpeed` is the magnitude of the final three-dimensional mass velocity in m/s.
- `finalTrunkDeg` is the final angular deviation of the trunk's up axis from vertical. It includes both pitch and roll. `finalSpin` is the magnitude of pelvis angular velocity in rad/s. `lastSecondSideRMS` measures residual sideways motion as RMS world Z velocity in m/s during the final second. These descriptive checks were added after seeing the first sideways results. Interpret them alongside falls because a body on the ground can be still.

## Is alignment sufficient to tell which way the body is going?

The [stack comparison](../../scripts/ana-stance-stack.mjs) reconstructs three link mass centres from existing signals. Invert one sensor filter update for the six trunk and neck angles and the local X and Z components of gravity. Reject clipping. The intact pelvis remains upright, so normalise the up vector using the positive vertical branch. Apply the [solver's link transformations](../../src/engine/ana/anatomy-gpu.js) for pelvis, thorax and head, including the local offsets of their mass centres. Check thorax vertical projection and the two head gravity components against separate recorded channels to within 0.00001. Project relative positions onto the horizontal plane, using the projected pelvis forward axis and its perpendicular. This removes horizontal translation and pelvis heading. The landmarks are mass centres, not skin markers.

Sample every 25 ms after the push ends. Within the same trial, find pairs with both relative horizontal positions within 5 mm, velocities more than 90° apart and opposite travel along the push axis. Among 464 samples from four intact trials, report two exploratory selections. The widest pair maximises the horizontal velocity difference. The other maximises the smaller absolute speed along the push axis. The selections illustrate ambiguity at this tolerance. They do not match the entire body, test a particular dancer or establish how often this occurs.

The widest pair occurred 150 and 2,175 ms after the rightward shove began. Measured in a horizontal frame aligned to the pelvis, the head's relative position differed by **4.31 mm** and the thorax's by **3.82 mm**. These distances compare two postures. Neither has to lie on an ideal vertical line.

| Quantity | 150 ms | 2,175 ms |
| --- | ---: | ---: |
| Side velocity, positive right | +124 mm/s | −11 mm/s |
| Side velocity cell 41 | +0.680 | −0.085 |
| Right foot share of total foot load | 77% | 51% |
| Pressure right of mass centre | +51 mm | −8 mm |
| Right minus left tibialis posterior excitation | +0.887 | +0.058 |

The second sample is nearly settled. For a pair that gives more weight to the slower of the two movements, the 725 and 2,000 ms samples from the same trial match within 5 mm too. Sideways speeds are +18 and −16 mm/s. The right foot carries 34% and 55% of the foot load respectively. Keeping the upper segments organised may be useful for economical movement or vision. Their relative positions alone leave ambiguity about the required correction.

The [matched samples](proprioception/stance-stack.json) give positions in mm and kinematics in SI units. `invertRL` is right minus left tibialis posterior excitation. `tibialis` is mean tibialis anterior excitation. The two selection rules were explored after inspecting the recordings. The comparisons use an upright pelvis and unclipped sensor inversion. They should be rechecked for very different poses.

## Reproduction

Run from `lucidleangoose`. Choose a new temporary directory for about 450 MB of private raw recordings. The server binds to loopback and serves only the local measurement. Open the printed URL once in a hardware WebGPU browser. On the Pixelbook use the ChromeOS URL handler in a second terminal. Leave the tab open until it reports completion. The scripts assume a trusted local browser and a free port.

```sh
node scripts/ana-stance-intervention.mjs /tmp/ana-stand3-study 8154
# On ChromeOS
garcon-url-handler http://localhost:8154/
# Once all nine batches finish
node scripts/ana-stance-analysis.mjs /tmp/ana-stand3-study > /tmp/stance-interventions.csv
node scripts/ana-stance-stack.mjs /tmp/ana-stand3-study > /tmp/stance-stack.json
node --test tests/ana-stance-intervention.test.js
```

The [recorder](../../scripts/ana-stance-intervention.mjs) refuses a software adapter. The [analysis](../../scripts/ana-stance-analysis.mjs) checks the recipe, recorder version and experimental plan. It accepts optional batch numbers after the directory for analysis during capture. Run the full analysis before using the stack comparison. The reproducible measurement is tied to this source version. Use the recorded revision if body or feedback code changes.
