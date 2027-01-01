# Manual muscle experiments with Ana

Use the [balance lab](holosuite-balance.md) to separate three questions. Can the muscle move the limb? Does the cue reach the central cells? Can the readout turn that signal into useful motion without corrupting quiet behaviour?

For the 1 January experiment, start with [the photographed guard trial](#replay-the-photographed-trial). See [left and right pressure shifts](#shift-pressure-with-left-and-right-intent), [elbow reversals](#reverse-a-movement-without-restarting) and [the controlled comparison with PPO](proprioception/feedback-search.md#paired-checks-after-freezing). The extra connections are temporary, and the actor still falls. All commands below run from `lucidleangoose/`.

## Local setup

From `lucidleangoose/` with the checked-in Holosuite build, start a private terminal connection.

```sh
PORT=8126 PPO=980 node scripts/holosuite-local.mjs --chromeos | tee /tmp/ana-manual.jsonl
```

Omit `--chromeos` on other hosts and open the printed private URL. Keep the tab visible. Use Tets and muscle activation, which first appears after a physics step. Check the adapter line, the ready message and the loaded PPO number. On the Pixelbook, host Chrome reported Intel gen-9 without fallback. Linux Chromium lost its software graphics device repeatedly. Host Chrome lacked native navigator.modelContext, so the bridge calls the same registered WebMCP handlers via window.holosuite.call. It accepts a fixed set of lab tools on stdin. Keep the URL fragment private. Close stdin when finished.

One request per line. Use `status` to check the queue and `clear` to discard pending commands. To reproduce the initial right-arm intervention at 130% strength, first run an unmodified trial.

```jsonl
["edit",{"reset":true}]
["trial",{"action":"restart","limp":false,"strengthPercent":130,"cues":{}}]
["trial",{"action":"step","ticks":36}]
["joints",{"match":"elbow"}]
["trial",{"action":"restart","limp":false,"strengthPercent":130,"cues":{}}]
["edit",{"clamps":[{"bank":"excitation","id":8,"value":0.65},{"bank":"excitation","id":9,"value":0.65},{"bank":"excitation","id":10,"value":0.7},{"bank":"excitation","id":11,"value":0.02},{"bank":"excitation","id":12,"value":0.02}]}]
["trial",{"action":"step","ticks":1}]
["neural",{"bank":"excitation","offset":8,"limit":5}]
["muscles",{"offset":8,"limit":5}]
["trial",{"action":"step","ticks":35}]
["joints",{"match":"elbow"}]
["edit",{"releaseAll":true}]
```

IDs 8–12 are the two right biceps heads, brachialis and two triceps heads. Excitation clamps preserve the activation delay. The first tick gave 0.0929, 0.0929, 0.1000, 0.0029 and 0.0029 activation. At 150 ms the right elbow flexed 133.45° versus 30.08° in the control. Left flexion was 23.19° versus 23.75°. In a reversal test, replace the five pins at tick 36 with 0.02, 0.02, 0.02, 0.46 and 0.46 before releasing. After another 36 ticks the right elbow measured 73.32°. Twelve ticks after release it reached 27.49°. Momentum persists after a command ends.

## Convert the intervention into weights

Restore 100% strength. Read the 120 central values for identical restarts with empty cues, guard 1 and reach 1 at ticks 24, 48 and 72. At 200 ms, guard moved cell 105 from −0.458 to +0.316. Reach moved cell 104 from −0.160 to +0.612. Despite these large changes the original right elbow angles differed by less than half a degree. The signal reached the brain. Very little of it reached these muscles.

[Generate the exact edits](../../scripts/ana-arm-primitive.mjs) with `node scripts/ana-arm-primitive.mjs`. Paste the output into the running terminal. It resets edits, installs 80 coefficients in four batches and runs three fresh starts on 980. Inspect the final neural result for 80 changes and zero clamps. Restart preserves edits. To leave the lab clean, issue a reset followed by a restart.

```jsonl
["edit",{"reset":true}]
["trial",{"action":"restart","limp":false,"strengthPercent":100,"cues":{}}]
```

The decoder uses cells 105 and 104 plus six cells chosen greedily to reduce background drive. At each addition, refit by least squares with a 0.015 squared-weight penalty. Include the first 216 hidden samples of each of six reference quiet bodies with target zero, the three neutral lab samples with zero, guard with 0.7, 1, 1 and reach with −0.38, −0.52, −0.52. Exclude intent cells and the ten stance afferents from extra predictors. Round coefficients to four decimals. Add 0.065 times that vector to both biceps heads on each side, 1.2 times as much to brachialis and −0.73 times as much to both triceps heads. The live network uses its ordinary recurrent dynamics. All coefficients remain trainable.

### Measured bilateral elbow flexion in degrees, 1 January 2027

| Trial | 100 ms R / L | 200 ms R / L | 300 ms R / L |
| --- | --- | --- | --- |
| Original neutral | 21.51 / 17.16 | 33.62 / 27.26 | 47.85 / 40.62 |
| Original guard | 21.54 / 17.13 | 33.79 / 27.02 | 48.40 / 40.00 |
| Original reach | 21.57 / 17.09 | 33.99 / 26.71 | 48.70 / 38.93 |
| Edited neutral | 21.50 / 17.16 | 33.65 / 27.29 | 47.88 / 40.64 |
| Edited guard | 26.10 / 21.41 | 56.43 / 49.34 | 86.88 / 82.99 |
| Edited reach | 18.73 / 14.47 | 20.03 / 12.22 | 14.45 / 7.42 |

These are single starts on the calibration body. The two arms share a signal. This demonstrates differential recruitment in response to cues. Hand placement, independent use, robustness to perturbations and maintenance of stance need separate tests. Keep this experiment separate from [stance practice](proprioception/feedback-search.md).

### Swapping and grading the cues

On the same edited actor, step 36 ticks with guard 1, then give the next step a new cue mix. In the reference clock the change starts at 150 ms. Compare with a restart that keeps guard 1 throughout. All three starts reached 39.20° right and 32.70° left before the change.

```jsonl
["trial",{"action":"restart","limp":false,"strengthPercent":100,"cues":{"guard":1}}]
["trial",{"action":"step","ticks":36}]
["joints",{"match":"elbow"}]
["trial",{"action":"step","ticks":24,"cues":{"reach":1}}]
["joints",{"match":"elbow"}]
["trial",{"action":"step","ticks":24}]
["joints",{"match":"elbow"}]
["trial",{"action":"step","ticks":24}]
["joints",{"match":"elbow"}]
```

| Cue after tick 36 | 100 ms after change R / L | 200 ms R / L | 300 ms R / L |
| --- | --- | --- | --- |
| Keep guard | 73.14 / 67.08 | 96.99 / 94.95 | 108.28 / 111.48 |
| Release to empty cues | 71.19 / 65.49 | 86.61 / 87.12 | 88.30 / 92.03 |
| Switch to reach | 70.02 / 64.37 | 80.64 / 80.73 | 74.76 / 78.79 |

The new command reduced flexion by over 14° on each side relative to continued guard at 200 ms. Actual extension was slower. The angles were still increasing at the earlier samples. In separate starts from rest at 150 ms, half guard, neutral and half reach produced 33.67°, 27.13° and 22.87° of right elbow flexion respectively. The left elbow measured 27.39°, 21.07° and 16.74°. These comparisons use the edited actor with no clamps.

## Inspecting the same tick visually

In the local terminal send the single word `frame` on its own line after a step. This transport command clicks Holosuite's own Capture button and saves the stage PNG to a private temporary directory. The result reports the filename. It captures the rendered body and room only, excluding other windows, controls and separate gauge overlays. Check the preceding trial result for `tick`, `layer` and `activationVisible`. The lab should be paused, visible and showing the Body view with the network pane closed.

The three captures below show the edited 980 actor at tick 72, with Tets and muscle activation. A second run using two 36-tick steps reproduced the original three 24-tick step elbow angles to four decimal places. All three poses show substantial backward head pitch.

| Empty cues | Guard 1 | Reach 1 |
| --- | --- | --- |
| [![Neutral, elbows at 48° and 41°](proprioception/arm-neutral.png)](proprioception/arm-neutral.png) | [![Guard, elbows at 87° and 83°](proprioception/arm-guard.png)](proprioception/arm-guard.png) | [![Reach, elbows at 14° and 7°](proprioception/arm-reach.png)](proprioception/arm-reach.png) |

## Head feedback

At 100% strength with no cues, clamping the right and left sternocleidomastoids (34 and 70) to 0.22 and both splenii (35 and 71) to 0.045 gave +8.77° head pitch at 300 ms. Swapping those two commands gave −47.11°. Equal, fixed commands on both sides produced drift by 500 ms. Increasing only the right sternocleidomastoid while reducing its left counterpart by the same amount (0.045) changed head roll at 500 ms from +5.85° to −40.59°. Changing the splenii by ±0.023 produced −12.89°. Both pairs affect side bend as well as pitch.

With all clamps cleared, the [16-edit experiment](../../scripts/ana-arm-primitive.mjs) routes Head gravity X to cell 45 and Head angular velocity Z to cell 66, with 21 ms time constants. Opposing muscle readouts and a small left/right bias adjustment counter pitch and roll. Other outputs of both cells remain live. Use the first two output lines of `node scripts/ana-arm-primitive.mjs --head` to reset and install just those edits. Restart with no cues at 100% and step as in the arm trials. Use all lines to add the arm decoder and test all three cues.

| Time | Original pitch | Edited pitch | Edited roll |
| --- | ---: | ---: | ---: |
| 100 ms | −1.15° | +3.01° | +0.02° |
| 200 ms | −17.83° | +4.80° | +0.27° |
| 300 ms | −41.87° | +2.97° | +0.36° |
| 500 ms | — | −1.31° | −3.55° |
| 700 ms | — | −11.53° | −17.57° |

[![Head at tick 72 with the 16 feedback edits and no arm edits](proprioception/head-feedback.png)](proprioception/head-feedback.png)

### Independent cue checks

Run `node scripts/ana-cue-check.mjs` with Chromium and Playwright installed. It repeats quiet, guard and reach from rest on six bodies (one reference and five mild variations, seed 807721, level 7), using the software WebGPU path. It checks recurrent replay, activation dynamics, the clock and cue values. It reconstructs elbow angles by inverting the sensor filter on unclipped readings. Reference values at 300 ms agreed with the Intel WebMCP neutral joint readout within 0.01°. A response requires both elbows to differ from the same actor's quiet trial by at least 10° in the requested direction for ten consecutive ticks. Time runs from cue onset to the first qualifying tick.

| Actor | Guard within 250 ms | Reach within 250 ms | Mean absolute quiet head pitch at 300 ms | Mean longest quiet support |
| --- | ---: | ---: | ---: | ---: |
| Original 980 | 0/6 | 0/6 | 41.95° | 400 ms |
| Arm edits | 6/6, median 142 ms | 6/6, median 177 ms | 41.95° | 400 ms |
| Arm and head edits | 6/6, median 141 ms | 6/6, median 175 ms | 2.91° | 379 ms |

The combined condition ranged from 141 to 146 ms for guard and 174 to 179 ms for reach. These starts are deterministic and use full-strength requests. Head pitch improved while quiet support shortened by 21 ms. The two edits remain separate from the stance search. Recheck the arm decoder against any changed central network before using it there.

## Load a stance recipe

Use this from `lucidleangoose/` for a temporary preview of [trial 201](proprioception/feedback-201.json). It leaves the catalogue and the rolling learner unchanged.

```sh
SHIPPED=1 npm run build:holosuite
PORT=8129 RECIPE=docs/people-body/proprioception/feedback-201.json node scripts/holosuite-local.mjs --build --chromeos
```

Omit `--chromeos` to open the private URL manually. Add `--arm` to try the arm readout at the same time. The transport checks the selected round, applies the recipe on initial connection and restarts paused with no cues at 100%. A star marks local changes. Reset clears them. Reloading the tab returns to the catalogue weights.

The [compiler](../../scripts/ana-feedback-lab.mjs) checks the source and resulting actor digests and compares every coefficient against the offline actor. The lab can clear whole sets of connections before filling in the new ones. Trial 201 changes 9,000 of 95,370 coefficients. One `holosuite_edit` isolates ten central cells and sets 155 parameters. Without the arm option, check for ten IDs in `isolated`, 155 entries in `changes` and no clamps.

```jsonl
["neural",{"bank":"excitation","offset":34,"limit":2}]
["trial",{"action":"step","ticks":24}]
["trial",{"action":"step","ticks":48}]
frame
```

After the two steps the trial is at 300 ms. Nine more 48-tick steps take it to 2.1 s. A step with `"cues":{"guard":1}` changes the requested intent from that step onwards. Pass `"cues":{}` to release it. For an ordinary WebMCP client, `node scripts/ana-feedback-lab.mjs docs/people-body/proprioception/feedback-201.json` prints the edit name and complete argument object. Apply it only to round 980. Large commands can exceed an interactive terminal's line length. Prefer the RECIPE option there.

### Neck balance and elbow cues together

[Trial 201 at two seconds on Intel WebGPU](proprioception/feedback-201-roll.png) shows why the stage matters. Hip height was 0.959 m, yet head roll was −49.25°. It had reached −41.62° by 700 ms. Changing only the two pairs of neck biases in opposite directions overcorrected to +22° by 700 ms. The subsequent [neck experiment](../../scripts/ana-feedback-lab.mjs) isolates cell 50 and connects head gravity Z (1.8) and relative neck side-bend rate (J31 Rate, 1.4) with an 18 ms time constant. Right sternocleidomastoid and splenius read this cell with weights −0.32 and −0.16 and bias changes −0.018 and −0.009. Left weights and changes have the opposite signs.

Run this from lucidleangoose to combine the stance, neck and bilateral elbow edits. In the first neural result expect 11 isolated cells, 242 changed parameters and zero clamps.

```sh
PORT=8130 RECIPE=docs/people-body/proprioception/feedback-201.json node scripts/holosuite-local.mjs --chromeos --neck --arm
```

```jsonl
["neural",{"bank":"excitation","offset":34,"limit":2}]
["trial",{"action":"restart","limp":false,"strengthPercent":100,"cues":{"guard":1}}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["joints",{"match":"elbow"}]
frame
```

Repeat from restart with empty cues and then with reach set to 1. These are captures from Holosuite on a touch-sized Chromium viewport using SwiftShader. Each image shows Tets with muscle activation. The two times use the same camera and the same initial conditions for all three cues.

| Time | Quiet | Guard | Reach |
| --- | --- | --- | --- |
| 400 ms | [![Quiet at 400 ms](proprioception/combined-quiet-96.png)](proprioception/combined-quiet-96.png) | [![Flexion at 400 ms](proprioception/combined-guard-96.png)](proprioception/combined-guard-96.png) | [![Extension at 400 ms](proprioception/combined-reach-96.png)](proprioception/combined-reach-96.png) |
| 1.4 s | [![Quiet at 1.4 s](proprioception/combined-quiet-336.png)](proprioception/combined-quiet-336.png) | [![Guard and tilt](proprioception/combined-guard-336.png)](proprioception/combined-guard-336.png) | [![Reach and tilt](proprioception/combined-reach-336.png)](proprioception/combined-reach-336.png) |

| Cue | Elbows at 200 ms (R, L) | Elbows at 400 ms (R, L) | Head roll at 1.4 s |
| --- | ---: | ---: | ---: |
| Quiet | 33.85°, 26.63° | 60.74°, 48.11° | +0.27° |
| Guard | 56.53°, 48.76° | 104.29°, 104.52° | −16.47° |
| Reach | 20.30°, 11.80° | 7.38°, 4.88° | +15.16° |

On six varied bodies the bilateral response test above gave 6/6 within 250 ms for each request. Guard took 141–146 ms (median 141.4), reach 175–179 ms (median 178.8). With the arm readouts removed neither request passed on any body within nine blocks. The edit allows flexion and extension on cue. Hand placement, sustained equilibrium during movement and recovery remain open.

To repeat, use the same built app as the lab. The first command also verifies that resetting every edit and restarting exactly reproduces the original observation at tick 12.

```sh
recipe=docs/people-body/proprioception/feedback-201.json
RECIPE="$recipe" CAPTURE=/tmp/combined node scripts/holosuite-interventions.mjs dist/holosuite 980
node scripts/ana-cue-check.mjs "$recipe" --neck
node scripts/ana-long-hold.mjs "$recipe" --arm --neck
```

### Reverse a movement without restarting

Append `--switch` to the RECIPE invocation of `holosuite-interventions.mjs` above. Use quiet for the first 96 ticks. Apply guard or reach for two 48-tick steps. At tick 192 keep that same request or replace it with its opposite for six 24-tick steps. Each pair has identical reported state immediately before the change. The two continuations start from separate repetitions of the whole prefix. They preserve neural and mechanical history during the switch.

| Initial cue | From tick 192 | Elbows 200 ms later | Elbows 600 ms later |
| --- | --- | ---: | ---: |
| Guard | Guard | 109.33°, 109.02° | 109.91°, 106.12° |
| Guard | Reach | 94.63°, 96.94° | 45.65°, 47.67° |
| Reach | Reach | 32.93°, 30.92° | 4.18°, 4.68° |
| Reach | Guard | 61.65°, 55.59° | 109.80°, 110.46° |

The [stage readings](proprioception/neck-201.json) include the pressure distribution, body velocity and head orientation. Both switches diverged by more than 10° bilaterally at 200 ms. The 100 ms sampling interval here cannot establish exact latency. At 600 ms after switching to reach both elbows were still bent. The cue history matters.

### Vary the strength of the request

Run `node scripts/ana-cue-check.mjs docs/people-body/proprioception/feedback-201.json --neck --dose` for 21 blocks on each of six bodies, seed 807721, level 7. In the app use `"cues":{"reach":0.5}` on restart with the same recipe and both overlays. Keep muscle strength at 100%. Here is the [paired record](proprioception/neck-201.json) from SwiftShader. The pressure column is right foot load divided by total foot load at the nearest sample to 1.4 seconds, averaged over bodies.

| Cue | Median response | Mean elbows at 400 ms | Mean right share | Mean lateral speed (signed) at 1.4 s | Mean longest support |
| --- | ---: | ---: | ---: | ---: | ---: |
| Quiet | — | 60.9°, 48.6° | 57% | +0.051 | 1.598 s |
| Guard 1 | 141 ms | 104.5°, 104.6° | 84% | −0.146 | 1.128 s |
| Guard 0.5 | 185 ms | 86.1°, 83.9° | 87% | −0.123 | 1.151 s |
| Reach 1 | 179 ms | 7.5°, 4.8° | 39% | +0.287 | 1.101 s |
| Reach 0.5 | 225 ms | 33.7°, 10.4° | 58% | +0.057 | 1.831 s |

All 24 requests passed the bilateral test within 250 ms. No trial passed sustained stance at the last sample. Half reach left the elbows at different angles but preserved more support than full reach. Reducing guard had little effect on load asymmetry. Treat the partial cue as an arm test only. Quiet balance needs to work with every intent released.

## Shift pressure with left and right intent

Start this from lucidleangoose. The pressure experiment uses the original 980 actor with the 201 feedback recipe, neck correction and elbow readout. This command also adds the revised pressure readout. The terminal must remain open during the test.

```sh
PORT=8130 RECIPE=docs/people-body/proprioception/feedback-201.json node scripts/holosuite-local.mjs --chromeos --arm --neck --feet --centred
```

Omit both `--feet` and `--centred` for the matched control. Omit just `--centred` for the first pressure readout. In a session that already has 201, arm and neck loaded, `node scripts/ana-foot-pressure.mjs --centred` prints the same 16 parameter assignments for a single edit. Check the neural report for 11 isolated cells, 254 sparse changes and no clamps. The first pressure readout gives 250 changes. Restart after changing coefficients. Reset before loading another base.

### Matched movement on the Pixelbook

From quiet at full strength, request left after 400 ms. At 700 ms change directly to right. At one second release every cue. Repeat from restart in the other order, then do the same steps with empty cue objects. These are manual intent changes. The app integrates the whole trial without resetting between cues.

```jsonl
["trial",{"action":"restart","limp":false,"strengthPercent":100,"cues":{}}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":24,"cues":{"left":1}}]
["trial",{"action":"step","ticks":24}]
["neural",{"bank":"central","offset":111,"limit":2}]
["muscles",{"offset":15,"limit":2}]
["trial",{"action":"step","ticks":24}]
["trial",{"action":"step","ticks":24,"cues":{"right":1}}]
["trial",{"action":"step","ticks":24}]
["trial",{"action":"step","ticks":24}]
frame
["trial",{"action":"step","ticks":24,"cues":{}}]
```

The [lab and WebGPU measurements](proprioception/foot-pressure.json) report the right share of support. Both feet remain loaded during the comparison below. With the first edit, a switch from left to right changed the right foot's share from 40.0% to 58.3% in 300 ms. Swapping requests changed it from 55.5% to 43.4%. With the revised edit, the corresponding changes were 40.1% to 57.9% and 55.3% to 43.2%. The forces can change direction before the body reverses its motion. At two seconds after the initial start, lateral velocity in the revised trials had reached +0.94 and −0.33 m/s respectively. This is a pressure shift. Neither test establishes a controlled step.

[![Actual Tets and muscle activation view after switching left to right, at one second](proprioception/pressure-reversal.png)](proprioception/pressure-reversal.png)

### How the readout works

Before the additional edits, the two requests produced very different activity in intent cells 111 and 112. At 600 ms left gave +0.630 and −0.353, while right gave −0.064 and +0.583. Right gluteus medius activation was almost identical (0.1501 and 0.1503). The [first pressure experiment](../../scripts/ana-foot-pressure.mjs) adds 0.04 times the difference h112 − h111 + 0.255 to the existing right gluteus medius input. The adductor longus receives −0.5 times that change. Reverse both signs on the left. The local motor dynamics, physiological activation delay and mechanical loads remain in the loop.

| Request at 0.4 s | Right gluteus medius excitation at 0.6 s | Activation | Tension in solver units | Right support |
| --- | ---: | ---: | ---: | ---: |
| Left, before | 0.1492 | 0.1501 | 284.1 | 45.6% |
| Right, before | 0.1497 | 0.1503 | 284.2 | 45.8% |
| Left, first edit | 0.1170 | 0.1242 | 236.6 | 39.9% |
| Right, first edit | 0.1893 | 0.1884 | 350.2 | 53.7% |

The first edit introduced a quiet bias while the central states were still settling. For the revised edit, fit h111 − h112 to a constant and one other central cell on samples 0–360 from the six quiet `ankle-0` recordings described in the [lateral experiment](proprioception/feedback-search.md#why-does-lateral-speed-grow). Ordinary least squares across all six bodies gave the lowest residual among cells 0–94 for h9. Replace +0.255 with +0.048439 − 0.63926 × h9. On these calibration samples the RMS residual fell from 0.0480 to 0.0105. That reduction measures the unwanted readout on the original trajectories. The edited body changes its own trajectories, so retest the whole network.

```sh
recipe=docs/people-body/proprioception/feedback-201.json
node scripts/ana-cue-check.mjs "$recipe" --feet --centred
node scripts/ana-long-hold.mjs "$recipe" --feet --centred
node scripts/ana-feedback-evaluate.mjs "$run" "$run/centred.json" "$recipe" --neck --arm --feet --centred
```

The last line needs the [local hardware recorder](proprioception/feedback-search.md#run-locally). The other two commands use SwiftShader. Repeat without `--centred` to measure the original 12 edits.

### Pressure and balance results

On each of six bodies (seed 807721, level 7), compare a left or right request from rest with its own quiet copy. A response requires five percentage points of change in the requested share of foot load for ten consecutive ticks. Both copies must have each foot above 0.06 body weights, total foot load above 0.55, other support below 0.015, torso up above 0.93 and speed below 0.18. Count latency from cue onset to the first qualifying tick. This is an onset test. It does not require maintaining that new distribution.

| Readout | Left responses by 250 ms | Right responses by 250 ms | Quiet standing at 14 blocks | Mean quiet hold at 31 blocks |
| --- | ---: | ---: | ---: | ---: |
| 201 + neck + arm | 0/6 | 0/6 | 6/6 | 1.533 s |
| Add constant trim | 6/6, median 150 ms | 6/6, median 91 ms | 0/6 | 1.211 s |
| Use cell 9 for trim | 6/6, median 150 ms | 6/6, median 91 ms | 6/6 | 1.556 s |

The pressure test used SwiftShader. The quiet tests used Intel WebGPU and the [same comparison sets](proprioception/feedback-search.md#paired-checks-after-freezing) as the stance recipes. All six bodies grounded on the extended quiet test with each of the three readouts. The revised readout increased peak head load from 13.29 to 17.33 body weights compared with the actor before the hip edits. Retain it as a lab experiment.

## Recruit the hips during guard

Can an arm request anticipate its own effect on balance? On the Pixelbook at 1.4 s, guard alone left 91.9% of support on the right foot with −15.6° head roll. Combining guard with left 0.06 reduced that to 70.1% and −6.0°. Left 0.14 gave 56.8% and +2.1°. The opposite request, right 0.06, worsened tilt to −23.2°. The first test used a constant combination of voluntary inputs from restart. The next one changed the wiring so a single guard input could also recruit the hips.

Use the revised pressure readout. Add an opposing connection from central cell 105 to each gluteus medius. Cell 105 already receives the guard request. The extra signal is h105 + 0.088767 − 1.091404 × h9. The two correction coefficients were fitted on the first 337 quiet samples per body using the same six calibration bodies as above. Add the signal times the gain to left gluteus medius, subtract it on the right. These six assignments reuse four already edited coefficients. The resulting 256 changes fit in the existing lab, with no clamps.

| Gain | Right support at 1.4 s | Head roll | Lateral velocity (m/s) | Elbows (R, L) |
| --- | ---: | ---: | ---: | ---: |
| 0 | 91.9% | −15.6° | −0.142 | 108.7°, 103.8° |
| 0.004 | 74.1% | −7.6° | −0.061 | 110.6°, 105.1° |
| 0.006 | 68.6% | −4.8° | −0.017 | 110.2°, 105.3° |
| 0.008 | 64.8% | −2.3° | +0.035 | 109.6°, 105.4° |

| Original hip readout during guard | Guard with gain 0.008 |
| --- | --- |
| [![Rightward tilt in Holosuite](proprioception/guard-before.png)](proprioception/guard-before.png) | [![Reduced tilt in Holosuite](proprioception/guard-after.png)](proprioception/guard-after.png) |

Both images are actual Tets and activation captures at tick 336. The arm positions are asymmetric. This demonstrates hip recruitment during elbow flexion. It does not establish an effective defensive guard.

### Replay the photographed trial

```sh
PORT=8130 RECIPE=docs/people-body/proprioception/feedback-201.json node scripts/holosuite-local.mjs --chromeos --guard-gain .008
```

The gain option installs the neck, arm and centred pressure edits, then the selected extra hip weights. It starts paused in quiet Balance. Send the following lines to the same terminal. To compare against the left image, use the earlier `--arm --neck --feet --centred` invocation without the gain.

```jsonl
["trial",{"action":"restart","limp":false,"strengthPercent":100,"cues":{"guard":1}}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["joints",{"match":"elbow"}]
frame
```

### Does this transfer to other bodies?

The [paired trial record](proprioception/guard-check.json) uses six bodies from seed 807721 at level 7, two batches of three quiet/guard pairs per actor, 20 blocks per trial on SwiftShader. Both actors include 201 with arm, neck and centred hip readouts. The adjusted actor also has the 0.008 coupling. All inputs other than guard were released. The original and adjusted guard trials each had six bilateral elbow responses within 250 ms. Individual times ranged from 141 to 146 ms. No guard trial ended standing.

| Measurement | Before | With coupling |
| --- | ---: | ---: |
| Mean longest quiet support | 1.625 s | 1.635 s |
| Mean longest support during guard | 1.133 s | 1.362 s |
| Median guard response | 141 ms | 141 ms |
| Mean right share at 1.4 s, guard | 84.9% | 64.6% |
| Mean absolute lateral velocity at 1.4 s, guard | 0.134 | 0.042 |
| Mean absolute relative neck bend at 1.4 s, guard | 13.79° | 8.13° |

All six paired guard holds improved. Only one of the six quiet bodies was still standing at the end with either actor. These bodies were also used for the earlier elbow tests. They check consistency across small variations. A new cohort and stronger disturbances would be needed to estimate performance outside these examples.

```sh
recipe=docs/people-body/proprioception/feedback-201.json
node scripts/ana-cue-check.mjs "$recipe" --guard-gain .008
node scripts/ana-long-hold.mjs "$recipe" --guard-gain .008
node scripts/ana-long-hold.mjs "$recipe" --guard-gain .008 --guard-cue
```

### Follow the landing

The two 50-block tests above use the standard six bodies (seed 1907, level 0) and the exact actor in the right photograph. Every trial went to ground. The following peaks are single-tick model loads in body weights. They have no validated injury interpretation.

| Cues held for the trial | Mean longest support (s) | First grounding range (s) | Peak head | Peak digits |
| --- | ---: | ---: | ---: | ---: |
| None | 1.744 | 2.816–3.448 | 9.10 | 3.27 |
| Guard 1 | 1.430 | 3.064–3.382 | 19.62 | 0.31 |

The postural improvement while the elbows move coexists with substantial impact later in the trial. Keep the guard coupling experimental. A useful next test is a short request with release at varied times, measuring whether both feet remain loaded and whether lateral speed decays after release. Compare each run with the same actor under a sustained request and no request. Keep recording beyond first contact.

## Separate muscle strength from surface shortening

1 January 2027, Pixelbook Chrome, Intel gen-9. The [recorded trials](proprioception/strength.jsonl) compare the current default PPO 1008, the catalogue best 980 and the [guard experiment](#replay-the-photographed-trial) with its cue off. Each comparison uses copies of the same quiet reference body, no push, no pins and no learning. These are matched conditions on one body. They do not estimate performance across a population.

### Live tab

Use the recipe with `--guard-gain .008` above. Confirm 256 changed coefficients and zero clamps. For the unmodified source, issue `["edit",{"reset":true}]` before restarting. In either case, repeat the following trial with just one parameter changed at a time.

```jsonl
["trial",{"action":"restart","layer":"Tets","activation":true,"strengthPercent":100,"surfaceShorteningPercent":0,"cues":{},"limp":false}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
frame
```

For strength, take four more 48-tick steps to reach 1.4 seconds. On 980, hip height then measured 0.691, 0.575 and 0.438 m at 100%, 115% and 130%. On the edited controller, 100% to 130% raised peak reported tension at tick 144 from 512 to 682 (solver units, includes passive contributions). At tick 336 the hips stayed near 0.96 m in both trials, while sideways speed rose from 0.059 to 0.092 m/s. Compare support throughout the motion before drawing conclusions from a single pose.

For surface shortening, repeat at 0%, 5% and 0% with strength fixed at 100%. On the edited controller all reported trial fields except the setting itself matched at ticks 0, 48, 96 and 144. In the 888 × 751 stage captures at tick 144, 1,123 pixels changed by more than 10 in at least one RGB channel between 0% and 5%. The two 0% captures differed by that much at 89 pixels. The effect on the picture is measurable and small.

[Active force capacity](../../src/engine/ana/anatomy-gpu.js) includes the strength factor. The [mechanical solver](../../src/engine/ana/mechanics-gpu.js) applies activation and handles passive resistance separately. The [tissue solver](../../src/engine/characters/swing-gpu.js) applies surface shortening only to exterior tensile edges. It leaves joint resistance, tissue shear stiffness, masses and bone attachments unchanged. The separate experimental thigh inertia setting was held constant.

### Continuous support

Start the local [hardware recorder](../../scripts/ana-hardware-host.mjs) in a fresh directory. Open its loopback URL in hardware Chrome. From another terminal run the [strength sweep](../../scripts/ana-strength.mjs) with the same directory.

```sh
node scripts/ana-hardware-host.mjs /tmp/ana-strength 8132 0.5
# In the second terminal
node scripts/ana-strength.mjs /tmp/ana-strength > /tmp/ana-strength.jsonl
touch /tmp/ana-strength/STOP
```

Each row below is the longest continuous interval in seconds satisfying [all support checks](../../scripts/ana-recovery.mjs) during 26 blocks at 240 Hz. The clock stops counting a hold when balance fails, even if the hips remain high. Ground contact later in a fall is a separate measurement.

| Actor | 90% | 100% | 105% | 110% | 115% | 130% |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| PPO 1008 | 0.358 | 0.342 | 0.329 | 0.321 | 0.308 | 0.283 |
| PPO 980 | 0.421 | 0.400 | 0.388 | 0.379 | 0.371 | 0.346 |
| 201 + neck, arms, centred feet and guard coupling | 1.125 | 1.796 | 1.679 | 1.725 | 1.763 | 0.858 |

No trial met the standing checks at the end of 2.6 seconds. Both original actors grounded in all six runs. The edited actor had lost balance in all six but had yet to ground. At 130%, angular speed ended the best hold for 1008 and the edited actor. For 980 the torso tilted too far at every strength. At 90% the original actors gained a few ticks, but both had higher peak head loads than at 100% and the edited actor lost 0.67 s. Keep 100% as the reference. The evidence favours testing selective, timed changes to opposing muscles as rotation starts. A global multiplier also increases forces driving Ana away from balance.

### Double the available force of every muscle

The **Muscle strength** control now reaches the [solver's upper limit](../../rummage/ana-page/src/batch.rs) of 200%. In the [GPU anatomy calculation](../../src/engine/ana/anatomy-gpu.js), the multiplier applies to both the first 72 muscle paths and the remaining 78 tendon paths. At identical length, shortening speed and activation, a setting of 200% doubles the active force term. Passive force can remain when activation is zero. Mechanical power also depends on contraction velocity. This experiment leaves the velocity curve, gravity, body mass, passive resistance and neural weights unchanged.

In the edited live tab run the same quiet trial as above, changing only `strengthPercent`. Use seven 48-tick steps after each restart. Keep the activation overlay on. These are direct stage captures of tick 336.

| 100% capacity | 200% capacity |
| --- | --- |
| [![Quiet trial at normal muscle strength](proprioception/strength-100.png)](proprioception/strength-100.png) | [![Quiet trial at double muscle strength](proprioception/strength-200.png)](proprioception/strength-200.png) |

| Strength | Peak tension at 0.6 s, solver units | Hip height at 1.4 s | Shoulder roll at 1.4 s | Lateral speed at 1.4 s |
| --- | ---: | ---: | ---: | ---: |
| 100% | 512 | 0.961 m | −2.7° | 0.059 m/s |
| 150% | 790 | 0.956 m | 25.1° | 0.209 m/s |
| 200% | 1,070 | 0.974 m | 47.7° | 0.427 m/s |

Notice how high the pelvis stays even as the shoulders tip and the centre of mass accelerates sideways. The muscles can lift the body. Direction and timing of the correction matter.

### Isolate force capacity from neural compensation

Run `node scripts/ana-balance-controls.mjs 1008 --strength` from `lucidleangoose/`. The [recorded comparison](proprioception/strength-replay.jsonl) used local Chromium with software WebGPU. Each lane starts at rest with the same reference body. The first pass uses normal neural feedback. The second replays the time-varying 100% excitation sequence from tick zero at each strength. The script checks the strength in the solver observation and exact equality of all 150 commands and delayed activation values against the reference on all 481 samples. At 100% it also checks the full measured physics trace. No pushes or additional cues were given.

| Capacity | Longest live support | Longest replay support | Grounded live | Grounded in replay |
| --- | ---: | ---: | ---: | ---: |
| 100% | 342 ms | 342 ms | 1.704 s | 1.704 s |
| 110% | 321 ms | 325 ms | 1.650 s | 1.654 s |
| 130% | 283 ms | 288 ms | 1.571 s | 1.575 s |
| 150% | 258 ms | 250 ms | 1.508 s | 1.508 s |
| 175% | 204 ms | 217 ms | 1.438 s | 1.446 s |
| 200% | 183 ms | 188 ms | 1.375 s | 1.383 s |

The support loss persists with exactly the same neural commands and muscle activations. At double capacity the live policy and replay differ by one tick of support. A new policy trained for stronger muscles could behave differently. These trials used frozen weights throughout.

### Give the stronger body its own motor weights

The preceding sweeps ask how existing weights behave after a change to the body. To test the effect of adjusting the weights as well, use [the transfer experiment](../../scripts/ana-strength-transfer.mjs). Start the hardware recorder with a fresh directory as above and pass the directory to `node scripts/ana-strength-transfer.mjs`. Use the edited actor with its guard cue off. The three conditions are normal strength with original weights, double strength with original weights, and double strength with adjusted motor weights. Here “original” refers to the edited actor before this experiment.

For every motor neuron halve its 120 incoming central coefficients, bias, length coefficient and velocity coefficient. Preserve the time constant and the weights on previous excitation, activation and tension divided by available force. On the same trajectory, halving drive should already roughly halve those last three inputs. Under matched central activity, unchanged length and velocity, and proportional local feedback, this halves unsaturated excitation. The [test](../../tests/ana-feedback.test.js) checks that prediction. Real feedback changes as the body moves. Clipping, passive force, internal sensors and the recurrent history can all break the approximation.

Every condition has one quiet trial and four 6 N·s pushes applied from 0.2 to 0.3 s, each starting from the same reference body. Measure longest continuous support in the two-second window for quiet stance and in the remaining 1.7 seconds after each push. Use the same strength for each entire rollout. This is a hand-designed initialization with no optimizer steps.

[Results on Intel WebGPU](proprioception/strength-transfer.jsonl), in seconds, with the same actor and body as the live images above.

| Body and readout | Quiet | −X | +X | −Z | +Z | Mean after push |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal, original | 1.796 | 0.688 | 1.163 | 0.733 | 0.538 | 0.780 |
| Double, original | 0.175 | 0.025 | 0.046 | 0.021 | 0.063 | 0.039 |
| Double, adjusted | 1.621 | 0.700 | 1.104 | 0.742 | 0.542 | 0.772 |

The adjustment recovered most of the lost support. Three small directional gains of one to three ticks came with a 14-tick loss after +X and a 42-tick loss in quiet stance. None of the fifteen trials finished standing. The normal controller is still the better reference on this test. How well each body could perform after the same amount of additional training remains open.

The mean squared activation integrated over the quiet trial fell from 0.0397 to 0.0096 with the adjusted weights. Halving activation roughly quarters this penalty by definition. Avoid interpreting this as a fourfold improvement in physical efficiency. For a future strength comparison, report physical outcomes separately from reward, train or tune each body with the same budget, and evaluate on unseen disturbances.

### Reproduce the retuning in the live lab

Use a new lab with the complete edited actor. The original 980 checkpoint and its PPO state remain unchanged.

```sh
PORT=8136 RECIPE=docs/people-body/proprioception/feedback-201.json node scripts/holosuite-local.mjs --chromeos --guard-gain .008
```

After the three automatic weight edits, enter these lines. The first changes the actual motor coefficients. The second changes the body. Neither pins a muscle.

```jsonl
["edit",{"motorInputScale":0.5}]
["trial",{"action":"restart","strengthPercent":200,"limp":false,"cues":{}}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["trial",{"action":"step","ticks":48}]
["neural",{"bank":"excitation","offset":32,"limit":2,"parameters":[{"target":"muscle","id":28,"field":"central","from":41}]}]
```

The live 200% check at tick 144 gave peak activation 0.1559 and peak tension 510.7. With normal strength and scale 1, those values were 0.3117 and 511.8. The scale applies after the 256 sparse edits. The neural report showed no clamps. Four more 48-tick steps reach the comparison below.

| Double strength, original weights | Double strength, adjusted weights |
| --- | --- |
| [![Shoulder roll 47.7 degrees](proprioception/strength-200.png)](proprioception/strength-200.png) | [![Shoulder roll minus 6.5 degrees](proprioception/strength-200-adjusted.png)](proprioception/strength-200-adjusted.png) |

Undo the transfer while retaining the stance recipe. The reported measurements matched the original normal-strength run at all eight samples from tick 0 through 336. To remove the entire recipe as well, use `["edit",{"reset":true}]` and restart.

```jsonl
["edit",{"motorInputScale":1}]
["trial",{"action":"restart","strengthPercent":100,"limp":false,"cues":{}}]
```

### Equal tuning budget on normal and double strength

1 January 2027. The [paired trial script](../../scripts/ana-strength-pairs.mjs) tests five alternatives per body, including no further edits. With a fresh recorder as above run the following in the second terminal.

```sh
node scripts/ana-strength-pairs.mjs /tmp/ana-pairs
node scripts/ana-strength-usage.mjs /tmp/ana-pairs
touch /tmp/ana-pairs/STOP
```

Start with the complete 201 guard recipe in both bodies. Apply the 0.5 readout scale only on the stronger body. Before scaling, modify the projection of central cell 41 (lateral velocity) to the right obliques (32 and 33, both ±0.002) or the right ankle muscles (28 and 29, ±0.020 and ∓0.014). Reverse signs on the left. All other weights remain fixed. This is a small, symmetric search around a controller originally developed for normal strength. Both bodies have the same number of new trials. Their prior training histories differ.

For each candidate take the mean of quiet support and average post-push support. Both terms are in seconds. Score only physical performance to avoid an automatic advantage for lower activation. Ties retain the earlier candidate. The matched trials repeat the previous two-second conditions. Store the two selected actor digests before measuring either on the longer tests.

| Change | Normal quiet | Normal after push | Double quiet | Double after push |
| --- | ---: | ---: | ---: | ---: |
| Base | 1.796 | 0.780 | 1.621 | 0.772 |
| Trunk + | 1.754 | 0.771 | 1.525 | 0.764 |
| Trunk − | 1.621 | 0.793 | **1.825** | **0.782** |
| Ankle + | **1.854** | **0.783** | 1.600 | 0.774 |
| Ankle − | 1.717 | 0.778 | 1.646 | 0.769 |

The normal ankle candidate was still within the stance thresholds at the two-second cutoff. The other nine quiet trials had already lost support. For each of the two selected controllers, generate two lab commands to paste into the terminal running the full guard recipe.

```sh
node scripts/ana-strength-pairs.mjs --lab 1 ankle-plus
node scripts/ana-strength-pairs.mjs --lab 2 trunk-minus
```

The commands set both sets of coefficients explicitly, so switching between trials clears the previous alteration. The [round-trip test](../../tests/ana-feedback.test.js) compares every coefficient with the actor evaluated offline. No pins are required.

#### Longer tests after selection

The [complete comparisons](proprioception/strength-pairs.json) use the Intel gen-9 recorder. During selection the host stopped midway through the stronger ankle + recording. That ticket was recorded again from tick zero. Only complete, digest-checked recordings with verified command and activation histories entered the results. The first two matched baselines reuse the previous measurements.

Seed 482190 gives two quiet bodies, including the reference, and four other bodies with previously unseen pushes. Both strengths use the same geometry, disturbances and 26-block window (about 2.6 seconds). The reference quiet measurement is an extension of a familiar condition. Compare candidates to their own baselines on the same six tickets.

| Body, readout | Quiet reference | Quiet second body | Mean after push | Peak head load | Standing at end |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal, original | 1.796 | 1.581 | 0.723 | 6.09 | 0/6 |
| Normal, ankle + | 1.913 | 1.622 | 0.728 | 6.04 | 0/6 |
| Double, half drive | 1.621 | 1.995 | 0.733 | 5.63 | 0/6 |
| Double, half drive and trunk − | 1.825 | 1.684 | 0.735 | 10.44 | 0/6 |

Durations are seconds. Peak head load includes ground and self-contact in body weights, measured over the complete window. The normal ankle edit improved both quiet holds. Its entire average push gain came from one direction. The stronger trunk edit lost 0.311 s on the second quiet body and had a higher maximum head load. Keep it experimental. A difference of about 6 ms between the two selected post-push averages gives little basis for choosing a strength.

[Muscle usage](proprioception/strength-usage.jsonl) covers the opening through the last sample of the longest stand, excluding the ensuing impact. Across the six longer tests the highest activation on the normal ankle controller was 0.679. The strongest activation on the double-strength trunk controller was 0.318. This leaves activation headroom. Mechanical leverage, available contraction speed and the net moment from antagonists are separate questions. A body-wide gain change alone cannot diagnose a particular joint.

For joint resistance and gravity with every muscle silent, see the [passive mechanics study](proprioception/passive-study.md). It uses the same edited actor and separate body coefficients.

#### Selected controllers at two seconds in Holosuite

These stage captures are from the published build on the Pixelbook with Tets and activation enabled. Both trials used empty cues, zero surface shortening, zero pins and ten 48-tick WebMCP steps after restarting from the same pose.

| Normal, ankle + | Double, trunk − |
| --- | --- |
| [![Shoulder roll minus 7.6 degrees at two seconds](proprioception/strength-selected-100.png)](proprioception/strength-selected-100.png) | [![Shoulder roll minus 21.8 degrees at two seconds](proprioception/strength-selected-200.png)](proprioception/strength-selected-200.png) |

The normal body’s head was nearly level at −2.1°. The centre of mass was already moving right at 0.156 m/s, 47 mm to the right of the pressure centre. The right foot carried 63% of the load. Activation peaked at 0.656. The longer recording shows the remaining speed failure. The stronger body had slower lateral drift at 0.047 m/s but substantially greater torso tilt.

## Can the body brake lateral drift?

1 January 2027, Pixelbook Intel gen-9. [WebMCP samples](proprioception/side-braking.csv) from one reference body. Normal strength, normal motor scale, Tets with activations, quiet cues. Start the 201 guard preview as above with gain 0.008, apply the two commands from `node scripts/ana-strength-pairs.mjs --lab 1 ankle-plus`, then take eight 48-tick steps. The underlying actor is the experimental round 980 variant. No PPO update was involved.

At tick 384 the mass centre was moving right at 68 mm/s, 12.6 mm right of the pressure centre. The shoulders rolled −4.0°. Each rewind reproduced the same displayed velocities, levels and support. Pin **excitation** for 48 ticks, preserving activation delay. Sample at offsets 3, 6, 12, 24 and 48 ticks. Release all pins and sample again after 24, 48 and 96 more ticks. The times below count from the start of the intervention. Positive velocity is rightward. Shoulder roll is in degrees.

| Excitation during first 200 ms | Speed at 200 ms (mm/s) | Velocity at 400 ms (mm/s) | Roll at 400 ms | Velocity at 600 ms (mm/s) |
| --- | ---: | ---: | ---: | ---: |
| Unchanged | 97.5 | 155.9 | −7.62 | 262.7 |
| Ankle 28/65 at .85/.80 | 72.6 | 104.4 | −8.91 | 166.3 |
| Hip 15/51 at .24/.02 | 85.5 | 134.4 | −8.16 | 224.1 |
| Hip .45/0 | 32.0 | 36.5 | −11.14 | 41.1 |
| Hip .62/0 | 0.3 | −44.6 | −14.72 | −106.3 |
| Hip .45/0 and obliques .06/.07/.135/.145 | 44.0 | 74.1 | −0.88 | 159.7 |
| Hip .62/0 and obliques .04/.05/.15/.16 | 19.4 | 8.8 | +1.20 | 61.6 |

The hip pair is right and left gluteus medius. The ankle pair is right tibialis posterior and left fibularis brevis. Oblique order is 32, 33, 68, 69. To repeat the hip-only braking case in the terminal bridge, send these lines and then continue stepping after release.

```jsonl
["rewind",{"tick":384}]
["edit",{"clamps":[{"bank":"excitation","id":15,"value":0.62},{"bank":"excitation","id":51,"value":0}]}]
["trial",{"action":"step","ticks":48}]
["edit",{"releaseAll":true}]
```

At .45 the pressure centre had passed the mass centre by 25 ms. At 100 ms right hip activation was .4439 and solver tension 814.6, against .2071 and 393.3 in the unchanged branch. At .62 the right foot took 88% of support within 50 ms. With the stronger combined pulse, velocity fell to 4.5 mm/s and shoulder roll reached −0.57° at 300 ms, then velocity grew to 399 mm/s by one second. These are response times after a manual command, excluding cue processing. They demonstrate braking in this state. Overshoot and renewed drift rule out sustained recovery.

### Transfer to the sensor-driven network

After reloading the viewer, reconstruct the same initial state and check tick 384 against the CSV. Edit only the six outgoing coefficients from central cell 41 (lateral velocity) to muscles 15, 51, 32, 33, 68, 69. Use absolute values .4744, −.4744, −.085, −.085, .085, .085 respectively. Leave the weights in place, with no clamps. At 200 ms, velocity reached 46.3 mm/s and roll −3.15°. By 600 ms roll had reached +14.76°. Restart with the same weights active from tick zero. Roll reached +34.18° by 1.6 seconds. Restore the original six values (−.0756, .0756, 0, 0, 0, 0) and restart.

The controller can recruit sufficient force from sensor input. Switching the connections on during a fall supplies timing information from the operator. The restart is the autonomous test and fails. Keep this intervention out of the learner and judge PPO on complete trajectories.

### How the pelvis moves without direct muscle effort on the base

A muscle spans two parts of the same body. Translating or rotating the whole body together leaves its length unchanged. Its tension therefore contributes zero direct generalized force on the six floating coordinates. Adding the muscle moment to a pelvis row as well as the joint would inject an external force or torque.

1. [Anatomy](../../src/engine/ana/anatomy-gpu.js) builds a coupled spatial inertia matrix. A joint has entries for its ancestors, including the six base coordinates.
2. [Mechanics](../../src/engine/ana/mechanics-gpu.js) sends tension times signed moment arm to joint row `j + 6`. During factorization each descendant contributes to the right-hand side of the ancestor equations through `rhs[j] -= x * rhs[i]`. Those six rows are free to respond.
3. [Contacts](../../src/engine/ana/contacts-gpu.js) apply ground impulses through the coupled velocity Jacobian, recover all velocities and integrate the pelvis position and quaternion. The transport pass reconciles net momentum after gravity, pushes and ground reactions. It has no target pose.

In the matched hip62 trial, pelvis roll was −0.448° after 25 ms versus −0.339° without intervention. At 200 ms it was −1.049° versus −0.516°. The right foot carried 86.5% versus 61.1% of support. These observations combine internal reaction and contact. They do not isolate either contribution. The parent table test checks all 82 joint chains on six bodies. The shader test checks the intended source operations. Neither proves the numerical accuracy of the full solve.
