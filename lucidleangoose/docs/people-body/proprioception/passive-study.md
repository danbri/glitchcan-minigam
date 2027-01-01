# Ana under gravity with different joint materials

1 January 2027. The question is how much of Ana’s motion follows from the body itself. Muscle capacity, resistance to joint displacement and resistance to joint velocity are three different parameters. Surface shortening changes the outside of the tetrahedral tissue and is separate again. Treat the current coefficients as reference estimates. No observation here establishes a physiological limit.

## Change the body with the same solver

The [material profiles](../../../rummage/src/d3/passive.rs) specify the neutral slope, additional stiffness at greater displacement and rest angle. The [GPU solver](../../../src/engine/ana/mechanics-gpu.js) computes the restoring moment from that profile, adds drag proportional to joint velocity and handles travel limits separately. The [study](../../../scripts/ana-passive.mjs) scales both stiffness coefficients together or scales just viscous damping. Axial means the three lumbar and three neck coordinates. Legs means the twelve bilateral hip, knee and ankle coordinates. The combined case changes both properties in both groups. No change to arm or finger coefficients, masses, gravity, neutral angles, end stops, clock or active force capacity.

The study uses a separate recorder identity. Its immutable model buffer changes before the first tick. The regular recorder keeps its original identity and behavior. [Tests](../../../tests/ana-passive-study.test.js) verify every buffer word against the expected edits and check the two recorders use the same shader sources. All active comparisons use the ordinary muscle pathway. In the relaxed condition the network has zero drive and the recording must show zero excitation and activation on every tick.

## Reference body on level ground

The [quiet recordings](passive-body.json) use a silent controller, the [edited controller](../webmcp-ctrnn-manual-mode.md#give-the-stronger-body-its-own-motor-weights) and the unedited catalogue round 1008. The [guard recordings](passive-guard.json) give the edited controller the guard cue at reset. Each column uses the same weights across body variants on Intel gen-9 WebGPU. The window is 20 blocks at 240 Hz.

| Parameter doubled | Relaxed grounding | Relaxed hip at 0.6 s | PPO 1008 support | Edited quiet support | Edited guard support |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reference | 0.613 s | 0.255 m | 0.342 s | 1.796 s | 1.417 s |
| Axial stiffness | 0.663 s | 0.257 m | 0.308 s | 1.275 s | 1.217 s |
| Axial damping | 0.650 s | 0.262 m | 0.292 s | 1.242 s | 1.046 s |
| Leg stiffness | 0.688 s | 0.299 m | 0.346 s | 1.650 s | 1.550 s |
| Leg damping | 0.725 s | 0.339 m | 0.346 s | 1.488 s | 1.383 s |
| Combined | 0.804 s | 0.399 m | 0.304 s | 1.125 s | 1.067 s |

Grounding requires low hips, low centre of mass and load on a body part other than the feet. Support is the longest interval meeting every [stance check](../../../scripts/ana-recovery.mjs). The relaxed bodies lost support long before grounding. Greater resistance slowed collapse. It did little for the PPO controller. Doubling leg stiffness helped during guard and cost time in quiet stance. All six guard variants reached the bilateral elbow response threshold in 142 ms, with 43–44° more right and 55–57° more left elbow flexion than their respective quiet controls at 400 ms.

As a control, the unchanged material lane of the edited actor reproduced all 20 recorded blocks byte for byte from the ordinary hardware recorder. These included sensors, commands, activations and measured physics. The two runs had different batch sizes.

## Repeat the study

From `lucidleangoose/` launch the [hardware recorder](../../../scripts/ana-hardware-host.mjs) with a fresh directory and open its loopback URL in hardware Chrome.

```sh
node scripts/ana-hardware-host.mjs /tmp/ana-materials 8137 0.5 --passive
```

In another terminal run the [study](../../../scripts/ana-passive-study.mjs). Wait for each command to finish. The guard run reuses the matched quiet samples. Valid recordings are reusable by content digest in that directory.

```sh
node scripts/ana-passive-study.mjs /tmp/ana-materials
node scripts/ana-passive-study.mjs /tmp/ana-materials --guard
node scripts/ana-passive-study.mjs /tmp/ana-materials --near
touch /tmp/ana-materials/STOP
```

Use the experiment to compare candidate body parameters before changing shared defaults. Matching the behavior of a controller developed on one body does not establish the right material properties. Calibration still needs independent targets for joint resistance as a function of angle and speed. A physical fit and a controller trained on the resulting body answer different questions.

## Smaller perturbations

[Paired quiet and guard trials](passive-near.json) changed one property group at a time by 25%. The last two rows scale viscous damping in both regions with stiffness held constant. All trials use the same edited actor. The two-second limit caps the quiet result for reduced leg stiffness.

| Change | Quiet support | Guard support |
| --- | ---: | ---: |
| Reference | 1.796 s | 1.417 s |
| Axial stiffness ×0.75 | 1.517 s | 1.071 s |
| Axial stiffness ×1.25 | 1.508 s | 1.621 s |
| Leg stiffness ×0.75 | 1.854 s | 1.217 s |
| Leg stiffness ×1.25 | 1.742 s | 1.471 s |
| Damping ×0.75 | 1.546 s | 1.042 s |
| Damping ×1.25 | 1.517 s | 1.542 s |

No variant improved both tasks on this actor. The 25% increase in axial stiffness gave the longest guard support. Reducing leg stiffness by 25% produced the only quiet trial still meeting the stand checks at the end. A useful next comparison would keep a fixed passive body and test transient trunk co-contraction during guard against these results. The same intervention needs to preserve reaching and relaxed quiet stance. These experiments do not establish that the current passive model is biologically correct.
