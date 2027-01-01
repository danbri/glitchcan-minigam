# Which balance signals does Stand 3 use?

1 January 2027 · Fixed weights, hardware WebGPU · Companion to [standing mechanics](ana-standing-mechanics.md) and the [Stand 3 experiment](proprioception/feedback-lateral.md#stand-3-result)

The key question is whether replacing a particular movement signal changes what Ana does **and whether she can still recover**. A readable cell, a large muscle response and a necessary contribution to balance are different claims. This experiment separates them.

## Procedure

The published [Stand 3 recipe](proprioception/feedback-stand-3.json) is materialised from its original source, checked against its recorded digest and compared byte for byte with `ana-preview/holosuite/weights/stand-3.bin`. No learning, updated policies or joint commands. The six-lane offline recorder reuses the direct GPU body and controller. An extra buffer holds diagnostic values in a separate region for every lane and tick. The intervention is injected only in the local recording page.

1. Record an unpushed reference body and identical copies pushed in each cardinal direction, plus a duplicate backward shove. The body stands on level ground with no external request. A 9 N·s horizontal trunk shove starts at 2 s and ends at 2.1 s. Record 1,200 mechanical ticks at 240 Hz, of which 720 are from onset onwards. This gives almost three seconds of follow-up.
2. **Offline replay.** For the first 500 ms after onset, substitute selected signals from the quiet recording at matching ticks. Retain the intact trial’s other sensory and local muscle feedback. Recompute the recurrent state and command history. Measure the difference in excitation. These commands do not move a body.
3. **Closed loop.** From tick 480 through the end of each new run, substitute the same quiet values before motor readout. A replaced hidden state also enters the next recurrent update. For a sensor intervention replace the filtered observation before the central cells read it. All remaining pathways receive feedback from the resulting movements. Contact, friction, gravity, muscle capacity, physiological activation delay and external impulse remain unchanged.
4. Verify exact pre-shove agreement, repeated intact trials, and unpushed trials with quiet substitutions. Check elapsed ticks, delivered impulse and every activation update. Independently recompute every hidden state and excitation from the observations, including the selected replacements. Require absolute error below 0.000002. The original unmodified replay implementation also checks the intact batch.

The first batch is recorded before substitutions, and its quiet trajectory supplies the remaining eight batches. Six simulation slots allow 54 recordings, including replicates. An intact copy in another lane is a determinism check. These are repeated measurements of one familiar body. Directions are distinct cases, not independent subjects. No confidence interval or general claim about other bodies follows.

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

- `offlineRMS` and `liveRMS` are root mean square differences in excitation from the pushed intact control over the first 120 ticks and all 150 muscles. `peakPath` identifies the largest absolute offline change, with signed difference `peakDelta`. Positive means more excitation with the substitution. Muscle indices start at zero. Minus one marks the intact comparison.
- `v200` (m/s) and `cop200` (m) project whole-body velocity and sole pressure centre minus mass centre onto the shove direction at 200 ms. A positive velocity is travel with the push. Positive pressure offset favours braking in a simple pendulum approximation. The solver measures contact on the preceding tick. Both projections are set to zero for no push.
- `knee600` is the greater of the two knee flexion angles in degrees at 600 ms. Negative values mean both knees extend beyond zero. `maxPitch500` and `maxSpeed500` give peak absolute head pitch in degrees and peak horizontal speed in m/s during the first half second.
- `secondsInStance` counts time in strict stance after onset. `fallAfter` in seconds is blank if the threshold was never crossed. `endStance` requires no fall and a final sample in strict stance. `finalHold` measures continuous strict stance at the end, capped at the post-onset window. `finalSpeed` is the magnitude of the final three-dimensional mass velocity in m/s.

## Is alignment sufficient to tell which way the body is going?

The [stack comparison](../../scripts/ana-stance-stack.mjs) reconstructs three link mass centres from existing signals. Invert one sensor filter update for the six trunk and neck angles and the local X and Z components of gravity. Reject clipping. The intact pelvis remains upright, so normalise the up vector using the positive vertical branch. Apply the [solver's link transformations](../../src/engine/ana/anatomy-gpu.js) for pelvis, thorax and head, including the local offsets of their mass centres. Check thorax vertical projection and the two head gravity components against separate recorded channels to within 0.00001. Project relative positions onto the horizontal plane, using the projected pelvis forward axis and its perpendicular. This removes horizontal translation and pelvis heading. The landmarks are mass centres, not skin markers.

Sample every 25 ms after the push ends. Within the same trial, find pairs with both relative horizontal positions within 5 mm, velocities more than 90° apart and opposite travel along the push axis. Among 464 samples from four intact trials, report two exploratory selections. The widest pair maximises the horizontal velocity difference. The other maximises the smaller absolute speed along the push axis. The selections illustrate ambiguity at this tolerance. They do not match the entire body, test a particular dancer or establish how often this occurs.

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
