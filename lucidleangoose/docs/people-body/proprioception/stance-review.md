# Ana’s quiet stance at rounds 980 and 1008

## What changed since the earlier controller?

The [v3 audit](../ana-control-postmortem.md) found that learned outputs modified joint requests alongside reflexes and servos. Recruitment then distributed those requests across muscle paths. A successful movement tested the combination. Replaying those weights cannot measure what the current controller has learned.

The [current network](../../../src/engine/ana/ctrnn-gpu.js) has 494 filtered sensor cells, 120 central recurrent cells and 150 recurrent motor cells. Each motor row has 127 coefficients, including 120 central weights, bias, time constant and five feedback weights. Its output is bounded excitation. The mechanical step filters this into activation before computing force. The joint sensors include angle, rate and three load estimates. The four mobile tissue coordinates have separate readings. The visual detail of skin and fat alone tells us little about the feedback available for balance.

The 25 intent currents enter central cells. Quiet recordings reject active intent. This lesson gives no evidence that a walk or run cue selects the right movement. In Holosuite use `?lab=1` and `window.holosuite.list()` to find the local WebMCP tools. Compare joints and their filtered sensors around a loss of balance. Rewind to reproduce an intervention, and clamp excitation to preserve contraction delay. Clamping activation bypasses it. Display samples can skip ticks, so use the recorder for timing.

## What the cloud results measure

[Run 53041099203](https://github.com/danbri/glitchcan-minigam/actions/runs/53041099203) covered 976–1008. The [batch record](stance-1008.json) shows 192 exploratory trajectories and 27,456 decisions. Six explorers share one actor per round. Six deterministic controls provide paired baselines. Each explorer makes 143 scored decisions over 144 observations. At the reference clock this is 596 ms. Level 6 requires uninterrupted support for at least half the window at its end and mean quality of at least 0.70 on all six controls. This gate uses varied training bodies.

The separate promotion comparison uses the same six cases each time. Repeated selection makes these validation cases. Round 980 beat 976 by 0.00184 in composite score while mean longest support slipped from 405 to 400 ms. Quality rose from 0.3881 to 0.3927. Round 1008 scored 1.5633 versus 1.5896 for 980. Keep the rolling learner distinct from the selected best weights.

The promotion trial ends around 1.4 s. Grounding requires low hips, low mass centre and contact away from the feet. The score substitutes 1.4 s when no grounding is observed. A body already falling can therefore have zero recorded falls. Standing requires a continuous second through the final observation.

## Reproduction

From `lucidleangoose/` run the following with the locked dependencies and Chromium installed.

```sh
node scripts/ana-stance-diagnose.mjs --follow
node scripts/ana-stance-diagnose.mjs --follow docs/people-body/proprioception/round-1008.json
```

Each replay checks the checkpoint digest, activation transitions and recurrent tape. Both use level-zero comparison breadth, still air, flat terrain, no exploration and 26 blocks. Seed 1907 repeats the selection conditions. Seed 918227 was used in earlier diagnostic work. Both include the same reference body. These are paired checks with limited variation. The times bound the scored transition interval. A null failure means the longest hold reached the last sample.

## What ends the hold?

The first exit recorded for the [980 reference body](assessment-980.json) was pelvis spin at 16.7 ms. It then re-entered stance. In [all twelve longer trials](follow-980.json) the longest hold ended on the chest orientation check alone. The [anatomy shader](../../../src/engine/ana/anatomy-gpu.js) places the chest up vector in words 20–22. The [scorer](../../../scripts/ana-recovery.mjs) requires word 21 above 0.93, or chest tilt under approximately 21.6° from vertical. This scalar cannot distinguish forward pitch from lateral roll. It identifies the first failed criterion after the hold, without identifying the muscle or force responsible.

| Round | Seed | Mean quality at level 6 | Mean hold start–end (s) | Mean grounding (s) |
| --- | --- | ---: | ---: | ---: |
| 980 | 1907 | 0.803 | 0.143–0.542 | 1.589 |
| 980 | 918227 | 0.803 | 0.143–0.543 | 1.592 |
| 1008 | 1907 | 0.751 | 0.144–0.486 | 1.700 |
| 1008 | 918227 | 0.752 | 0.144–0.486 | 1.703 |

In [round 1008](follow-1008.json) all twelve holds ended with excess pelvis angular speed. Eight also failed the chest check at that tick. Ana stayed off the ground about 110 ms longer while losing continuous balance about 58 ms sooner. None of the 24 trials ended standing. Each cleared the quality threshold and had zero continuous support at the end of the six-block lesson. These are Chromium WebGPU software replays on the local checkout, with no optimizer update.

## Which weights are visible?

The [selector](../../../src/holosuite/policies.js) uses the [catalogue](../../../../ana-preview/holosuite/weights/index.json) when available. The default with this catalogue is latest (1008). Best evaluated (980) is bundled and used on lookup failure. Pin `?lab=1&paused=1&ppo=980` for comparison, then check the returned PPO round in the balance tool. A changed selection starts a fresh trial.

## Next experiment

Record signed chest pitch and roll, pelvis angular velocity, pressure relative to the mass centre, and muscle excitation, activation and tension from 0.30 through 0.65 s. Use identical initial bodies. Compare the intact policy with single sensory feedback clamps and paired small positive and negative perturbations to individual trunk or calf motor biases. Leave mechanics and contacts unchanged. Check for delayed activation before the loss of support and for opposite responses to opposite disturbances. The existing trace cannot tell whether feedback is late, too weak or incorrectly directed.

At level 6 the stance reward gives instantaneous credit for passing the stand checks. The explicit continuous hold reward ends after the foundation lessons, and the six-block recording stops just after the observed failure. Test a longer consequence window periodically with the same lesson gate, measuring credit from the later transitions alongside the current estimate. Use one shared learner, retain the full comparison score, and track the end of the longest hold separately from landing. Check new seeds before claiming generalization.

## Live feedback experiment on the Pixelbook

On 31 December 2026 the ChromeOS host browser reported Intel Gen 9 WebGPU with fallback false. The Linux Chromium window repeatedly lost its SwiftShader device during display. The numbers below come from the host browser using the local preview build `holosuite-B4auJbY7.js` and verified PPO 980 from the weight catalogue. The page exposed the ten lab tools through `window.holosuite.call`. Native browser WebMCP was unavailable.

### What the controller contributes

[Live frame data](live-980.csv) · [All 150 motor channels](live-980-motors.csv) · [Push sensor and central readings](live-980-neural.csv)

Start Balance with no cues, no wind, 100% strength and no props. Reset edits and restart between conditions. Use the trial tool to step 48, 48, 32 and 16 ticks on the 240 Hz clock. The table shows tick 144. Negative chest pitch is backward. Each restart with the intact model gave identical readings at tick 48, and a second intact run matched the displayed levels through tick 144.

| Trial | Intervention | Hip height (m) | Forward speed (m/s, signed) | Chest pitch |
| --- | --- | ---: | ---: | ---: |
| normal | None | 0.960 | −0.129 | −28.68° |
| limp | Disable muscle drive from reset | 0.255 | −1.029 | +28.57° |
| zero | Clamp all 120 central cells to zero from reset | 0.943 | −0.600 | +29.43° |
| freeze | Clamp each central cell to its own tick 48 state from then on | 0.960 | −0.117 | −29.12° |
| extensors | After tick 48 change muscle bias 31 to 0.087 and 67 to 0.089 | 0.961 | −0.151 | −22.40° |

The central clamps leave motor biases, self feedback, local muscle feedback and activation dynamics intact. Central activity produces a useful opening pattern. Once established, holding that pattern nearly reproduces the subsequent loss of balance. The two longissimus bias changes reduce backward chest tilt but worsen backward drift. Neither observation establishes a stable policy.

The intact trial at tick 144 has 95 of 150 activations above 0.10. Mean activation is 0.124, with 0.116–0.117 in the first 72 channels and 0.132 across the remaining 78. The displayed mean mixes digits and trunk. With zero central activity the whole-body mean is slightly higher (0.127) while backward speed is over four times greater. Recruitment distribution and timing matter.

### Does a disturbance get through?

Repeat from reset twice. After tick 48 call `holosuite_push` with 6 N·s from the front (−X) or back (+X), applied over 24 ticks. Read at ticks 96 and 144. Each comparison below uses the two directions at the same tick. RMS means the square root of the mean squared difference over the specified bank.

At tick 96, forward velocity is −0.175 versus +0.019 m/s. The filtered vx sensor reads −0.283 versus +0.035. All 120 central states together differ by 0.0159 RMS. Excitations differ by only 0.000995 RMS across 150 paths, with a maximum absolute difference of 0.0027. Activations differ by 0.000766 RMS. Restricting to the first 72 paths gives 0.00108 RMS excitation difference. By tick 144, excitation difference reaches 0.00238 RMS while chest pitch differs by nearly 12°. These are snapshots and can miss a transient between frames. The bank values have different scales.

The quiet policy senses this disturbance and produces little differentiated motor response at the sampled times. Quiet training contains no such pushes. It rewards the first 0.596 s at this level, and gives no credit for outcomes beyond that window. A plausible explanation is that one repeatable pattern works well enough early in the trial. The experiment does not identify an optimizer defect. A useful next comparison would measure the same opposite impulses at randomized onsets on new bodies, retaining quiet trials and scoring sustained support and drift through the consequences. Increasing every muscle's drive would also strengthen the already active back extensors.
