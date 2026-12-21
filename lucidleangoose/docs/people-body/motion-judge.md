# Can we recognise an intention from the walk?

The first question is whether different instructions produce recognisably different motion at comparable speeds. This experiment is limited to straight, level walking for six seconds. No motion clips, pose playback or model downloads are involved.

## Where the movement lives

| Layer | What it actually does |
| --- | --- |
| [Page](../../scripts/heath-screen.mjs) and [requests](../../scripts/heath-tempo.mjs) | JavaScript picks an actor, effort limits, eight gait parameters, a reset or impulse and how many 240 Hz clock ticks are due. Playback scales this clock. The AVBD adapter consumes two clock ticks per dynamics step. |
| [GPU step controller](../../src/engine/characters/avbd-step.js) | The WGSL functions `stepping`, `stepBalance` and `stepDrive` run at 120 Hz. `stepState` stores phase, supporting side, landing count and knee recruitment. `stepAim` stores requested reach, centre of mass reference, arm offset and step length. Both persist in record 16 of each person's GPU storage. |
| [Mechanics](../../src/engine/characters/avbd-frontal.js) | One workgroup per actor. Advance each link from its velocity, mass, rotational inertia, gravity and external impulse. Correct the prediction with AVBD joint, contact and friction solves. Retain velocities, constraint forces and contact history. |
| [Actuators](../../src/engine/characters/avbd-body.js) | Requested joint equilibria recruit opposing, capped tensile paths with stiffness, damping and passive limits. The ankle pair uses routed lengths, rates and changing moment arms. Most others have fixed lever radii. Lateral balance uses simplified corrective moments. |
| [Experiment](../../scripts/heath-motion-search.mjs) | The GPU simulates a batch. JavaScript reads trajectories, scores them and samples the next group of commands. The live page runs the winners directly. It does no training and transmits no responses. |

**What is fixed.** Shift weight, lift, swing, place, alternate sides. A normal lift needs over 78% of body weight on the supporting foot and under 16% on the other, plus a balance check. Swing waits for under 1% load and 19 mm clearance. The arms follow the ankle separation. The trunk and head form one of eleven links. Pitch and roll have inertia. Yaw, a separate neck, spine twist and independent wrist control are absent.

**What is sensed.** The controller reads previous contact loads at six points per foot, joint motion, shoe clearance, balance and forward velocity. Under the capture and reach options it can commit a recovery step and change the swing target. A push changes momentum. Tendon stretch and speed affect force. This is contact and proprioceptive feedback. There is no learned terrain anticipation, fatigue, pain or breathing model here. The separate volumetric tissue experiments do not drive this walk. The clothed mesh is a display binding.

## First pass

[Raw trials](motion-search.json) · [Angle observer](motion-angles.json) · [Scoring code](../../scripts/heath-motion-judge.mjs)

With seed 4729, sample ten requests plus Walk and Brisk on Ana. Fit a diagonal Gaussian to the best three eligible requests for each objective and draw five more per objective, twice. The search adjusts requested reach, rate, weight transfer, push-off, heel lead, toe-off, knee flexion and arm swing. Quiet minimises peak loading rate divided by 60 plus half the peak load. Hurry maximises speed minus 0.012 times peak load. A softer footfall is an impact proxy. No sound is modelled.

Of 32 requests, six exceeded 1 mm horizontal motion in one tick at a pad loaded over 20 N on both samples. The other 26 passed the screen. We also reject loss of trunk support, pin separation of 1 mm or more, a peak of 2.45 body weights or more, fewer than five loading events, speed below 0.34 m/s or invalid numbers. These are experiment thresholds. Per-tick pad travel does not bound accumulated slide.

| Ana, no shove | Speed (m/s) | Peak on one foot (body weights) | Fastest rise (body weights/s) |
| --- | ---: | ---: | ---: |
| Walk | .387 | 1.557 | 32.1 |
| Quiet | .379 | 1.496 | 30.0 |
| Brisk | .501 | 1.996 | 41.2 |
| Hurry | .498 | 1.700 | 42.3 |

Hurry lost a little speed against Brisk. Quiet failed to transfer to Mira2. Her unperturbed peak increased from 1.990 to 2.062 and her loading rate rose from 34.0 to 38.0. Neither objective produced flight.

The first observer guessed 4/4 shuffled pairs given speed and loading rate, the same clues used to select the winners. For a harder test, train a nearest-centroid classifier on eight other Ana settings labelled by the two mechanical rankings. Standardise ten features with a 0.01 radian scale floor. Use only minimum and maximum **relative joint pitch** for hip, knee, ankle, shoulder and elbow, pooling both sides over seconds 1–6. Discard time order, translation, forces, identity, command and intended label. This classifier guessed 8/8 individual motions on Mira2 at rest before starting and with ±5 N·s pushes, and Ana with +5 N·s. These are two settings repeated four times. Speed can still correlate with the angle ranges. They are machine-generated labels with no human agreement data.

## Can we remove speed as a shortcut?

Run the matched trial on [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&model=human&gait=matched&speed=1&v=heath-judge-1) or [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&model=human&gait=matched&speed=1&v=heath-judge-1). Tap **A** or **B** to restart that walk. Watch the first six seconds of each without pushing. Which one is trying to tread more lightly? **Reveal intent** shows the request and live measurements. Reload to reshuffle. No vote is sent or saved. The live walk continues beyond the scoring window. For comparison [the original speed-separated pair](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&model=human&gait=trial&speed=1&v=heath-judge-1) uses the first search.

[Second search and validation](motion-matched.json) · [Vertical motion test](motion-trunk.json)

Here the frozen angle judge participates in the reward. Each round tests 16 requests on both bodies. A correct guess earns 0.3, equivalent to 0.02 m/s target speed error. The quieter instruction also minimises impact. The other still pays a small load penalty. Use the worse score across the two bodies. Reject flight and failed physical checks, refit each search distribution to its four best settings and repeat. Finally choose the best combined score among distinct settings within 0.01 m/s of each other on **both** actors. This is cross-entropy search over constant feedback-controller settings. There is no learned per-tick control policy yet.

43 of 48 passed both physical screens. Both final settings came from the initial round. The later refinements did not win. The seed deliberately permits replay of the first ten random settings. The chosen quiet setting was also in the angle judge's training set. Treat these as optimisation results, with no independent validation of the judge's perceptual accuracy.

| No push | Quiet / hurry speed (m/s) | Quiet / hurry peak (body weights) | Quiet / hurry fastest rise (body weights/s) |
| --- | ---: | ---: | ---: |
| Ana | .415 / .412 | 1.53 / 2.18 | 29.9 / 44.4 |
| Mira2 | .430 / .428 | 1.65 / 2.08 | 31.3 / 46.5 |

At nearly equal speed the quiet request resulted in seven load onsets and the hurried request in six. Both had zero flight samples. Loading rate was about a third lower in the quiet condition on both rigs. These are still slow walks. The word “hurry” describes the intent that the classifier was asked to reward. It does not certify that an observer will see urgency.

**Failures.** The original angle judge called every matched ±5 N·s test quiet, scoring 4/8. With a backward push Ana's quiet trial exceeded the slide limit at 2.09 mm in a tick. The speed match also degraded after pushes. Do not discard these trials when reporting recognition.

**Temporal check.** Train a separate observer to predict soft versus sharp impacts from vertical trunk velocity alone. Use the four softest and four hardest eligible settings by worst-body quiet reward from rounds two and three, two actors each. Both winning actions are excluded. At 1, 4 and 10 tick lags, measure minimum, maximum and RMS vertical acceleration. Compare to the requested labels of the matched pair on three bodies with no push and ±5 N·s, without refitting. The observer got 12/18. It separated Ana's six trials, called all Mira2 trials sharp and all Eli trials soft. Eli was absent from both searches. This is a warning about learning identity instead of style. The observer was developed after inspecting the earlier failure and is exploratory.

## Reproduction

Use Chromium with WebGPU from the Lucid Goose directory. The harness uses software Vulkan on this host. These measurements do not estimate hardware performance. The second and third commands consume the earlier saved JSON files. Compare new runs before replacing a recorded baseline.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/heath-motion-search.mjs > /tmp/motion-search.json
node scripts/heath-motion-search.mjs --classify > /tmp/motion-angles.json
node scripts/heath-motion-search.mjs --matched > /tmp/motion-matched.json
node scripts/heath-motion-search.mjs --trunk > /tmp/motion-trunk.json
node --test --test-isolation=none tests/heath-motion.test.js
node scripts/build-heath-screen.mjs
node scripts/heath-motion-smoke.mjs
```

Each test uses a two-second standing warm-up, full heel-to-toe feedback and adaptive sweeps. Mean speed uses centre-of-mass displacement from second one to six. Peak load uses the largest sum over one foot's six pads. Rate of rise uses the largest four-tick difference over 33.3 ms. Loading events count the rise through 20% of body weight after unloading below 2%, independently of the UI counter. Flight samples mean combined support below 2%. The perturbation is one fore-aft shoulder impulse just after second three. The same command can respond differently to new contact or load. It cannot choose a new action family.

[Comparison with Houdini 21, games, learned physics controllers and the proposed running test](motion-control-references.md)

## GPU interruption on startup

A user saw a lost device while a readback was pending. The exception alone cannot establish the cause. The original reset put 240 AVBD steps into one dispatch. The revised reset submits 60 dispatches of four steps, waiting after every two. Chromium SwiftShader on the [Ana matched walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&model=human&gait=matched&speed=1&v=heath-reset-1) reached the first read at 480 input ticks with zero steps, delivered a queued 5 N·s push once and completed the first landing. Forced device destruction during readback with a rejected queue fence and late error left a single Retry simulation control and the film link. Retry reloads the same URL and can reshuffle the blinded order. Reproduce with `CHROMIUM=/usr/bin/chromium node scripts/heath-reset-check.mjs`. Physical iOS device verification remains open.
