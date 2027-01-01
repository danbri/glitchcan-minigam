# Ana sensory feedback practice, 1 January 2027

See the [original diagnostic](stance-review.md) and the [WebMCP arm intervention](../webmcp-ctrnn-manual-mode.md). This is a local weight experiment on the selected round 980 actor. The rolling PPO checkpoint is 1008. No PPO optimizer updates are counted here.

## Method

[Wire](../../../scripts/ana-feedback.mjs) ten low-contribution central cells to signed sensory inputs including head orientation and rate, body speed, support displacement and knee angles. Reassign their old connections explicitly. Leave the 25 intent cells, motor time constants, local muscle feedback and physical model intact. Search the signed contributions of these cells and tonic biases to opposing muscle groups in the feet, thighs, hips, trunk and neck. The output is one dense direct-muscle CTRNN. No clamps, joint targets, support forces or timing script are active in the comparisons.

[Search](../../../scripts/ana-feedback-search.mjs) one incumbent on six matched bodies per trial. Vary one signed gain at a time, then try sparse combinations. Re-measure the incumbent whenever the cases or horizon change. Conditions include quiet starts, opposite chest impulses, body variation and lateral impulses. The practice objective includes the worst case, effort and impact. Only compare scores within the same set. The [evaluation](../../../scripts/ana-feedback-evaluate.mjs) separately uses the shared stance assessment, longer varied starts, identical copies under four pushes and six unseen pushes. Validate the source, plan, tape digest, finite values, timing, activation dynamics and recurrent replay before scoring.

## Run locally

Use the checkout containing the original 980 default, including its recorder sources. From lucidleangoose start the recorder in a private directory and open http://localhost:8125/ in hardware Chrome. This tab reports WebGPU recording progress. Keep the separate Holosuite tab for interaction.

```sh
run=$(mktemp -d)
echo "$run"
node scripts/ana-hardware-host.mjs "$run" 8125 3
```

In a second shell, set run to that directory. Leave time after the search cutoff for evaluation.

```sh
node scripts/ana-feedback-search.mjs "$run" "$(date -u -d '+2 hours' -Is)" > "$run/search.log"
node scripts/ana-feedback-evaluate.mjs "$run" "$run/evaluation.json"
```

The recorder requires hardware WebGPU. Keep the laptop awake. A background tab can lose its wake lock. Inspect progress.txt and search.json for completed trials. The results directory retains individual scores and hashes. Search discards bulk tapes after verifying them. Evaluation retains its tapes. To reproduce a frozen actor, pass the [saved recipe](feedback-31.json) as the third argument after the evaluation script name. To resume after a recording timeout, verify the previous search exited, then rerun the search command with the same directory and an appropriate future cutoff. It checks source, recorder and experiment digests. Creating a STOP file in the run directory stops practice and signals the recorder.

## Interim comparison after 31 practice trials

On Pixelbook Chrome, Intel gen-9, the six standard selection bodies gave the following results. These are reused validation cases. The independent tests are separate.

| Measurement | PPO 980 | [Trial 31](feedback-31.json) |
| --- | ---: | ---: |
| Mean longest qualifying support, s | 0.400 | 0.961 |
| Worst support, s | 0.395 | 0.957 |
| Stance quality at 14 blocks | 0.393 | 0.770 |
| Shared score | 1.590 | 2.860 |
| Standing at 14 blocks | 0/6 | 0/6 |
| Grounded at some point by 26 blocks | 6/6 | 6/6 |
| Grounding time range, s | 1.576–1.599 | 2.138–2.145 |
| Peak head impact measure | 13.024 | 7.537 |
| Peak digit impact measure | 0.384 | 2.308 |

Speed ended the support interval on every edited body. The roughly 1.4 s assessment missed all eventual impacts in both groups. The longer test found increased finger loading, so this interim recipe stays experimental. A brief hold and delayed landing are insufficient evidence of standing. The recorder paused between 01:31 and 04:47 UTC on the next trial. The search timed out and resumed from the same checkpoint at 04:50 UTC. Only completed, verified trials count.

### Does feedback contribute?

Run the independent headless software WebGPU control with the catalogue round and frozen recipe.

```sh
node scripts/ana-balance-controls.mjs 980 docs/people-body/proprioception/feedback-31.json
```

Apply 5 N·s from 200 to 300 ms, then measure the longest uninterrupted support after the push. Compare the responding network with exactly the same body's undisturbed 150-command sequence replayed during and after the push, and with pre-push commands held constant. The tested body has identical state until onset. The script checks every replayed command, the actual impulse and the full quiet replay against live quiet physics.

| Direction | Live, s | Quiet replay, s | Held, s |
| --- | ---: | ---: | ---: |
| Quiet | 0.804 | 0.804 | 0.163 |
| Forward | 0.792 | 0.533 | 0.188 |
| Backward | 0.587 | 0.225 | 0.138 |
| Right | 0.421 | 0.313 | 0.158 |
| Left | 0.700 | 0.696 | 0.163 |

The largest gains from updating muscle commands after a disturbance were fore and aft. The leftward test had almost identical support. Both lateral pushes had poorer average quality with live feedback than replay. In the Intel quiet trace at tick 287, lateral speed was +0.211 versus −0.112 fore-aft. Lateral pressure centre was 0.064 reference metres left of the centre of mass, allowing further rightward acceleration. Improving lateral correction is a priority.

## Trial 97 and the first six short stands

[Trial 97](feedback-97.json) reached 6/6 standing at the end of the standard 14-block comparison, a mean 1.256 s hold, 1.252 s worst, quality 0.899 and shared score 3.496. The same actor at 30 blocks lost support after a mean 1.327 s, grounded between 2.856 and 2.874 s and had a peak head load of 19.74 body weights. No finger impact occurred. The short-window result overstates the benefit. This candidate stays experimental because of the late head impacts.

The first failed criterion was torso alignment on all six. In the reference body, at 1.4 s the up vector's vertical component was 0.960. At 1.5 s it was 0.922, below the 0.93 threshold, with speed still only 0.073. By 1.6 s the filtered J1 angle and rate were 0.183 and 0.227. The roll sensor saturated and the rollRate sensor read only 0.017. The distinction matters. In [totals](../../../src/engine/ana/anatomy-gpu.js) the up direction comes from the torso and the angular velocity from the pelvis. Feeding roll into existing leg pools alone did not correct the collapse. A signed 0.3 addition to the roll input on cells 53 and 41 gave quiet holds from 1.21 to 1.44 s across the four sign combinations.

### Response with the same frozen weights

The [control script](../../../scripts/ana-balance-controls.mjs) with arguments `980 docs/people-body/proprioception/feedback-97.json` recorded these uninterrupted holds after a 5 N·s disturbance. Conditions and timing match the trial 31 comparison.

| Direction | Live, s | Quiet replay, s | Held, s |
| --- | ---: | ---: | ---: |
| Quiet | 1.175 | 1.175 | 0.175 |
| Forward | 1.117 | 0.475 | 0.188 |
| Backward | 1.037 | 0.475 | 0.146 |
| Right | 0.471 | 0.450 | 0.171 |
| Left | 0.679 | 0.579 | 0.175 |

The live fore-aft responses clear one second from the end of the impulse. None were still standing at the two-second endpoint. For a separate short test, `node scripts/ana-cue-check.mjs docs/people-body/proprioception/feedback-97.json` applied the arm readout alone on top of these weights. All six guard and six reach trials crossed the [bilateral threshold](../webmcp-ctrnn-manual-mode.md) within 180 ms. The unedited stance actor had zero qualifying responses. Mean quiet hold in this 9-block check was 0.756 s with or without the arm edit. This does not establish parity over longer trials.

### Lateral correction experiments

The [14-probe record](lateral-probes.json) includes the baseline, all gains, actor digests, capture hashes and measured outcomes for six practice bodies over 21 blocks. Run `node scripts/ana-lateral.mjs` to verify the recipes or append the recorder directory to repeat them. The reference holds 1.264 s on average and 1.442 s on the quiet body. Reassigning cell 50 to torso orientation and spine side-bend rate, with opposing oblique readouts of magnitude 0.16, kept the quiet torso nearly vertical at 2.1 s (up 0.997). However the centre of mass was moving sideways at 1.71 reference m/s, and mean hold fell to 1.022 s. A further seven variants fed sideways displacement and velocity into the obliques. One reached 1.683 s on the quiet body but averaged 1.076 s. None improved the six-case mean. Keep the lateral variants out of the incumbent. Measure torso alignment and motion over the feet together.

## Trial 201 and head balance

The [frozen recipe](feedback-201.json) scored 3.505 on the standard 14-block selection, versus 1.590 for 980. All six bodies passed the one-second stand at the end of that window. On the same bodies at 30 blocks, none still passed. Longest support averaged 1.822 s, with one body already grounded. Both tests used the Pixelbook's Intel WebGPU adapter.

A [live stage capture](feedback-201-roll.png) showed a large sideways head tilt during the hold. See the [manual](../webmcp-ctrnn-manual-mode.md#neck-balance-and-elbow-cues-together) for a reproducible correction and matching elbow trials. The [measurement record](neck-201.json) includes hardware tape digests, all ten neck probes, software trials and actor hashes. To replay a probe, apply its edits to the frozen actor from a clean lab. In the in-app lab where 201 is itself an edit of 980, omit the probe's reset and apply it after loading 201. The option `--neck` reproduces neck-3.

### What happens after the short stand?

The [long test](../../../scripts/ana-long-hold.mjs) records 50 blocks with no cues or pushes, even after ground contact. The table uses SwiftShader, six standard bodies, independent restarts and full muscle strength. Loads are the highest single-tick values across the six bodies in body weights. Neck bend is the mean absolute relative J31 angle over the first 336 ticks. The visual head roll is measured in world coordinates. The arm-only run predates the neck measurement.

| Controller | Mean hold (s) | First grounding range (s) | Peak head | Peak digits | Neck bend |
| --- | ---: | ---: | ---: | ---: | ---: |
| 980 | 0.400 | 1.576–1.599 | 13.40 | 0.39 | 20.22° |
| 201 | 1.826 | 2.936–3.490 | 9.97 | 3.19 | 25.04° |
| 201 + arm | 1.755 | 3.218–3.553 | 21.68 | 0.23 | — |
| 201 + neck | 1.690 | 2.745–3.569 | 10.07 | 6.60 | 1.63° |
| 201 + neck + arm | 1.693 | 2.766–3.452 | 9.20 | 3.32 | 1.67° |

Every body grounded and none recovered to standing. The arm readout changes the landing even in quiet trials because its eight central inputs can be active with the intent released. Keep these edits experimental given the substantial new loads. The contact measures describe this simulator and have no validated injury interpretation.
