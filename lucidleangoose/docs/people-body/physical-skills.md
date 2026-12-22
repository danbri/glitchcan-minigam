# Physical skills for scriptable bodies

21 December 2026 · [Ana at 208](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&bpm=208&v=5) · [Mira2 at 216](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=mira2&bpm=216&v=5) · [Ask for 240](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&bpm=240&v=5)

**Leave room for foolish decisions. Make impossible outcomes fail in the mechanics.** A character can choose to show off on a wet floor. The floor gets a vote on the result. A missed step should give the character something to notice, recover from, learn or laugh about.

Our priority is to grow skills through practice in the simulated world. Start with walking, running and dancing. Keep the physical loop on WebGPU and the learning software local. Scaling up the SDF renderer and tuning for individual devices can wait. This is a design direction for the worlds. The working experiment below lives on the Heath track.

## What a skill connects

| Layer | Example on the track | Design rule for other activities |
| --- | --- | --- |
| Motive and choice | Try to keep up at 240 footfalls per minute | A player, local planner or optional scene writer chooses a goal and can revise it. A character can be mistaken about its own ability. |
| Perception | Which foot took load, when, and what pace the controller accepted | Give the policy what the actor can sense. Keep the training judge’s full scene state separate. Distinguish memory, observation and privileged facts. |
| Skill | Estimate the effect of pace on step time and correct the next request | Learn from consequences. Retain experience across attempts where appropriate. Expose progress, uncertainty and reasons to give up. |
| Body | Shortening requests, opposing pulls, tendon stretch and joint limits | Grant each body its actual controls. An animal recruits muscles. A car steers, brakes and applies drive through tyres. The shared abstraction is an attempted task and its observable result. |
| World | Inertia, Earth gravity, contact and grip | Geometry, material, weather, other agents and the ecosystem continue to act during the attempt. Moving an object requires an interaction. |
| Outcome | Timing error and support state, plus a full contact audit in tests | Infer success independently. A controller can fail at the task while succeeding at staying upright. |

The same skill ought to be useful to different motives. Catching a train and winning a dance-off both require control of step timing. A scene writer can propose a comic overreach. The local body must deal with the consequences even if the writer never replies. No LLM calls or credits are needed for the track.

## First experiment · learn to land on a beat

Select **208** and wait for the first few landings. The centre of the small meter covers ±2 simulation ticks (16.7 ms). A mark to the right means late. Press **Push**, then try **240**. Watch the error grow even when the feet still alternate. **Muscles on** cuts recruitment when pressed. **Restart** restores the body and resets the learned estimate.

The beat is in simulation time. There is no audio. Each runner takes the first loaded landing after two seconds as beat zero. Each later landing has a deadline one more period from that anchor. A new tempo starts a new phrase at the next qualifying landing and keeps the learned estimate. A push, a late step or a repeat of the same cue leaves the old deadlines intact. Playback speed changes the rate the viewer sees, with no effect on simulated deadlines.

### Try a scene instruction

In the console of a rhythm link, after the first frame, try these calls separately.

```js
lucidBeat.cue(211)       // accepts the attempt
lucidBeat.observe()      // most recent completed observation
lucidBeat.cue(240)       // wait for several landings
lucidBeat.observe()      // lateMS can exceed a whole beat
```

A finite cue from 60 through 300 is valid syntax. Acceptance says nothing about feasibility. After support or device loss, a new cue returns false. The observation includes the actor, solver tick, target, foot, number of intervals and signed error. Positive means late. Before the second contact the error is null. The status describes the latest sample. A live “on beat” says nothing about peak impact over a whole trial. The [host interface](../../scripts/heath-run.mjs) samples the existing display readback and offers no pose, velocity or force command.

### Where learning happens

The [timing module](../../src/engine/characters/run-beat.js) wraps the [existing running policy and AVBD solve](run-controller.md). Each physics tick, it copies one float per body into the pace field, advances the body, then reads the solved loads and the actual limited request on the GPU. UI readback is outside that loop. The underlying planner still uses motion windows, fitted coefficients and a phase-dependent reflex. This new learner estimates just two parameters per body.

* In a preliminary ten-second sweep at 2.40 to 2.90 m/s in increments of 0.05, both bodies went from 36 to 33 ticks per step. At 2.65, Ana averaged 209.03 and Mira2 205.71 footfalls per minute. Use the endpoints to initialise the predictor.
* Predict ticks per step as `period − slope × (mean limited pace − 2.65)`. Start at 34.5 and 6. After an alternating landing use bounded least mean squares to update both values from the measured interval. Exclude the initial partial interval. The estimate lives in this body’s GPU state until reset.
* Invert the estimate for the desired period. Add a bounded correction for early or late contact. Only a pace request from 2.4 to 2.9 m/s reaches the running policy. Grip can cap it further. After launch it can change by at most 0.0025 m/s per tick. The body can still slip or fall.

This is online system identification and feedback. It does not learn a running gait from scratch. Only heel and toe pads collide with a level plane. The body moves in the sagittal plane. Known grip is supplied to the running policy. There is no shared musical downbeat, sideways balance, partner contact or working dance repertoire.

## Evidence and failures

[96 WebGPU trials with signed landing ticks](beat.json) · [Independent contact audit](../../scripts/heath-beat-check.mjs) · [Runner and controller source](https://github.com/danbri/glitchcan-minigam/tree/b39db08c4591f5f0fecb26505294db1dee525462/lucidleangoose/src/engine/characters)

Each eight-second trial starts from rest. Score the first 16 intervals after the anchor. One tick is 1/120 s. Detect a landing after at least three ticks below 0.001 body weights and a rise above 0.1. The audit reconstructs loads from the four ground contact multipliers and checks each event against the GPU. Positive landing ticks in the file mean right foot and negative ticks mean left.

A pass needs at least 14 hits within ±2 ticks, alternating feet, support through tick 960, peak total vertical force at most 3.5 body weights, and horizontal impulse residual at most 0.05 N·s per tick. After two seconds a pad loaded above 20 N in successive ticks may move at most 1 mm horizontally per tick. These are study thresholds. They cannot certify natural motion or safety.

Ana and Mira2 each attempted 202, 205, 208, 211, 214 and 217 footfalls per minute on the same track.

| Pace selection | Mean absolute phase error | Hits out of 192 | Full passes out of 12 |
| --- | ---: | ---: | ---: |
| Steady 2.65 m/s | 56.97 ms | 53 | 2 |
| Fixed prediction from endpoints | 16.45 ms | 121 | 4 |
| Prediction with phase feedback | 7.91 ms | 177 | 8 |
| Feedback with online learning | 4.51 ms | 192 | 12 |

**Transfer.** At a new target of 210, the original twelve cast presets supply eleven distinct combinations of mass, torso height adjustment and reach. Mira and Leon coincide. Counting that rig once, feedback scored 170/176 hits with 7.07 ms mean absolute error. Learning scored 176/176 with 4.07 ms. Nell went from 13 to 16 hits. Ian’s error was unchanged. These bodies share a leg design. This is a batch test, separate from the street scene.

**Disruption.** At 208 with a ±10 N·s shoulder impulse at tick 423, feedback passed two of four trials and scored 54/64 hits. Learning passed zero and scored 49/64. Mira2 hit 3.535 body weights after the forward push. Mean absolute error alone would have favoured learning, 10.54 versus 11.00 ms. Keep the failed trials. A runner who recovers upright and misses a beat may be doing the sensible thing.

**Limits.** At 240 both missed every window by an average of 212.5 ms. At 216 with friction 0.74 both also missed every window. With recruitment off both lost support before the first beat. Halving calf drive at three seconds ended both attempts before four seconds. Failed partial sequences have no mean error.

## What to try next

First test whether a runner can recognise a disturbance from unexpected load, body velocity and step time. Let it protect support, suspend updating its estimate during recovery and explicitly report a missed beat. Compare against the same four failures and new, unseen push times, directions and grip changes. Keep the original deadlines for scoring. Measure time to regain support and rhythm separately. A shared clock and a deliberate pause or accent would then make a meaningful first dance phrase.

Other tasks should use the same separation of intent and consequence. These are proposals.

| Task | What practice could teach | What must remain true |
| --- | --- | --- |
| Retrieve an apple core | Choose a stance, hold a bin lid and reach without losing support | The hand can miss. The lid can fall. The core has to cross the rim under contact and stay in the hand. |
| Fish | Cast into a reachable patch, sense tension and yield when the fish pulls | Fish respond to the environment. Line slack, breaking load and grip determine what stays attached. |
| Dance with a rival | Choose a phrase, read the other dancer and trade timing against balance | Both share time and floor space. Score expression and originality only after checking contact and motion. |
| Turn on wet ground | Choose a safe speed and turning radius for this body | A quadruped needs support and traction at its feet. A vehicle needs tyre forces. Both can choose too much speed. |

## Reproduce

From `lucidleangoose/` with the repository dependencies and Chromium installed, use the following commands. The browser tests here used Chromium with SwiftShader. These results concern simulated motion and give no hardware throughput estimate.

```sh
export CHROMIUM=/usr/bin/chromium
node --test --test-isolation=none tests/heath-{beat,run}.test.js
node scripts/heath-beat-check.mjs > /tmp/beat.json
cmp /tmp/beat.json docs/people-body/beat.json
BEAT_TEST=1 node scripts/heath-run-smoke.mjs
RUN_POLICY=1 node scripts/heath-run-check.mjs > /tmp/track.json
cmp /tmp/track.json docs/people-body/run-integrated.json
```

Use the numeric checks in the audit when comparing different GPU implementations. Exact floating-point traces can vary. For a local page, use the [five-file serving instructions](run-controller.md#running-without-an-ai-service) and append `?person=ana&bpm=208&v=5` to `run.html`.
