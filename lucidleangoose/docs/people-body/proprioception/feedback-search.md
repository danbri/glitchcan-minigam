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

### Why does lateral speed grow?

On the combined 201 actor with cues released, the standard Intel body had lateral speed +0.065 at tick 336. Its foot pressure centre lagged the mass centre sideways by 12 mm. The first failed criterion was speed. The [26 fixed probes](side-201.csv) include every reversal and unsuccessful attempt in this comparison. They used the standard six bodies and ran independently of the practice proposals.

Reproduce the probes by adding a second edit to the combined actor. In each column, add the specified bias or readout change to the right muscle, with opposite sign on the left (index +36). Ankle uses 28 and 29 in proportions 1 and −0.7, hip 15 and 16 in proportions 1 and −0.5, and obliques 32 and 33 in equal proportions. Vz and Side refer to central cells 41 and 53. If an isolated cell is listed, clear it first, set its time constant to 18 ms, connect the indicated roll and J1 Rate sensors, and use obliqueCell as the readout on both right obliques with reversed signs on the left. Reference velocities and pressure offsets in the table use the first body's sample at tick 336. The offset here is pressure minus mass centre, the opposite convention to the Holosuite panel.

A +0.007 ankle trim brought lateral speed down to +0.007 at 1.4 s but torso tilt then ended the hold. Mean support fell from 1.693 to 1.485 s. A +0.002 addition from cell 41 to both right obliques (trim-4) extended mean support to 1.745 s, while the shortest hold fell from 1.610 to 1.570 s. Doubling that gain lost the improvement. Isolating cell 51 alone reduced mean hold to 1.489 s. Adding the relative spine rate feedback tested here reduced it further. No probe passed the final stand. None entered the practice search.

## Frozen search at 08:50 UTC

[Trial history](feedback-history.csv) · [Final recipe](feedback-280.json) · [History verification](../../../scripts/ana-feedback-history.mjs)

The run started from checkout 3067653797d8bf63a653f5c7cc99e55ea3507a34. Each resume verified the recorder and experiment digests and the original 980 weights. Interrupted requests were retried. The last in-flight request completed at 08:50:25. The run includes 280 six-body recordings, 1,680 body trials, six initial or repeated measurements and 66 accepted changes. The last accepted change was trial 265. The maximum recorded activation transition error was 3.07 × 10⁻⁸. All accepted and rejected proposals were replayed before scoring. Use `node scripts/ana-feedback-history.mjs "$run"` with the saved search directory to rebuild every proposed actor, verify the request digests, recompute the acceptance decisions from the saved summaries and regenerate the CSV. This offline check cannot recover discarded tapes.

| Set | Blocks | Changes kept | Mean hold, first to last (s) | Quiet hold, first to last (s) |
| --- | ---: | ---: | ---: | ---: |
| 0 | 10 | 17 | 0.602 → 0.854 | 0.650 → 0.854 |
| 1 | 14 | 17 | 1.087 → 1.218 | 1.096 → 1.254 |
| 2 | 18 | 13 | 1.219 → 1.316 | 1.325 → 1.654 |
| 3 | 22 | 3 | 1.310 → 1.373 | 1.783 → 2.021 |
| 4 | 26 | 15 | 1.264 → 1.298 | 2.021 → 1.792 |
| 5 | 28 | 1 | 1.551 → 1.540 | 1.792 → 1.750 |

The last two sets show a conflict between quiet balance and the broader practice objective. In set 5 the minimum hold improved from 0.966 to 0.970 s and peak head load fell from 8.78 to 5.10, while two bodies still grounded. The final search state is worth comparing directly to 201. Do not infer that every successive state gives a better quiet stance.

## Paired checks after freezing

The [comparison record](feedback-comparison.json) includes exact conditions, weights and tape identifiers, per-body results, measured activation errors and the separate software controls. Use the original checkout containing 980 as the packaged reference. With the hardware recorder running, repeat each comparison from lucidleangoose. Reusing the directory reuses verified recordings with identical request digests.

```sh
node scripts/ana-feedback-evaluate.mjs "$run" "$run/latest.json" --catalogue 1008
node scripts/ana-feedback-evaluate.mjs "$run" "$run/201.json" docs/people-body/proprioception/feedback-201.json
node scripts/ana-feedback-evaluate.mjs "$run" "$run/280.json" docs/people-body/proprioception/feedback-280.json
```

The table compares four fixed actors with no arm or extra neck edits. Both experimental policies start from 980. The numbers 201 and 280 count local search trials. The standard assessment uses six bodies over 14 blocks. Extended uses seed 1638503, level 8, 31 blocks. Unseen uses six new bodies with one impulse of varying magnitude, direction and timing, seed 3549281, level 7, 26 blocks. Each block covers 24 ticks, about 0.1 s. Holds are longest continuous intervals in seconds, averaged over bodies. After-push holds start counting at the end of the impulse. A push delivered late in a collapse leaves the original policy little time in balance.

| Actor | Shared score | Standing at selection end | Extended hold | Unseen hold | Unseen hold after push | Grounded by unseen end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| PPO 980 | 1.590 | 0/6 | 0.399 | 0.386 | 0.006 | 6/6 |
| PPO 1008 | 1.563 | 0/6 | 0.341 | 0.335 | 0.000 | 6/6 |
| 201 | 3.505 | 6/6 | 1.687 | 1.129 | 0.687 | 2/6 |
| 280 | 3.517 | 6/6 | 1.626 | 1.060 | 0.619 | 1/6 |

None stood at the end of the longer sets. Five of six extended holds for 280 ended on chest tilt, the sixth on speed. Its mean integrated activation cost on the short selection changed from 0.0253 to 0.0259 compared with 980. Its command variation increased from 0.188 to 0.265. A similar overall effort can give very different balance.

### Does the policy change its muscle commands when disturbed?

On the reference body, compare each of four 6 N·s impulses to a quiet copy. The pulses start at 0.2 s and end at 0.3 s. Every physics observation and command matched the quiet copy before onset. At 0.4 s compute RMS excitation difference across 150 muscles and average the four values. The holds below begin after the pulse.

| Actor | Mean command RMS | −X hold | +X hold | −Z hold | +Z hold |
| --- | ---: | ---: | ---: | ---: | ---: |
| PPO 980 | 0.000423 | 0.108 | 0.292 | 0.242 | 0.200 |
| PPO 1008 | 0.000399 | 0.158 | 0.175 | 0.188 | 0.175 |
| 201 | 0.022749 | 0.675 | 1.217 | 0.737 | 0.537 |
| 280 | 0.024388 | 0.521 | 1.142 | 0.700 | 0.662 |

The final recipe differentiated commands about 58 times as much as 980 on these tests. This alone cannot show whether the response helps. Opposite impulses have different consequences and the new actor also starts the impulse in better balance.

### Hold the initial balance constant

Replay 280 on the software adapter with a 5 N·s impulse at the same onset. The three conditions share the same body and neural history up to the impulse. During and after the pulse, compare normal responses to a replay of this actor's quiet motor sequence and to repeating the last pre-pulse excitation. The five directions use the same initial body. Replaying quiet excitations without a push reproduced its physics.

```sh
recipe=docs/people-body/proprioception/feedback-280.json
node scripts/ana-balance-controls.mjs 980 "$recipe"
node scripts/ana-long-hold.mjs "$recipe" --neck
```

| Longest support after 300 ms, s | Quiet | +X | −X | +Z | −Z |
| --- | ---: | ---: | ---: | ---: | ---: |
| Live 280 | 1.587 | 1.279 | 0.629 | 0.704 | 0.737 |
| Quiet sequence | 1.587 | 0.429 | 0.504 | 0.462 | 0.558 |
| Frozen commands | 0.396 | 0.283 | 0.333 | 0.379 | 0.371 |

Feedback extended support in all four directions on this body, most markedly after +X. No condition passed standing at two seconds. This experiment tests the total benefit of adapting commands, including local muscle feedback. It cannot assign credit to any one sensor.

### Delayed impacts and decision

Each of the 24 quiet trials below continued through 50 blocks on SwiftShader. None ended standing. The times and loads use the same definitions as the trial 201 table.

| Actor | Mean hold (s) | First grounding (s) | Peak head | Peak digits | Mean neck bend |
| --- | ---: | ---: | ---: | ---: | ---: |
| PPO 980 | 0.400 | 1.576–1.599 | 13.40 | 0.39 | 20.22° |
| 280 | 1.686 | 3.023–3.306 | 15.59 | 0.30 | 25.09° |
| 280 + neck | 1.820 | 3.140–3.840 | 13.89 | 1.48 | 1.69° |
| 280 + neck + arm | 1.779 | 3.110–3.860 | 12.00 | 0.84 | 1.75° |

The unmodified 280 recipe raised mean peak head loading from 8.39 to 10.59 body weights and increased that peak on five of six bodies. The extended Intel set also found digit peaks of 2.40 versus 0.39. This is a safety regression missed by the short assessment. Keep both recipes available as lab interventions. The rolling learner, catalogue entries and default selection remain unchanged. The next training comparison should keep the full proprioceptive routes and test consequences beyond the opening, including lateral drift, cue release and landing. A manual change to the actor needs explicit new optimizer provenance before training from it.
