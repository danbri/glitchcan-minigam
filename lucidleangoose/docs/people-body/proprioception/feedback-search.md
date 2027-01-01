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
