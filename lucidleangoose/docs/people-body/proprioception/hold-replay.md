# One-leg support and return on software WebGPU

## Results on the original panel

**Each time the free foot cleared the floor, Ana fell.** On Chromium WebGPU (`google swiftshader`, source `4c6570c57`), 11 of 16 requests reached 5 mm clearance. All five trials that finished in two-foot stance had zero clearance time. None completed a lift, hold and return. All eight push and quiet controls scored 10. No hardware result or search generation is included here.

| Start | Requested support in order | Score | Falls | Points, including push and quiet | Judge's cumulative low-load seconds |
|---|---|---:|---:|---|---|
| A | R L R L | 6.18 | 2 | 4.73, 4.11, 5.52, 4.11, 10, 10 | 0.77, 0, 1.35, 0 |
| A | L R L R | 6.26 | 2 | 4.09, 5.37, 4.15, 5.36, 10, 10 | 0, 1.32, 0, 1.11 |
| B | R L R L | 5.71 | 4 | 4.85, 3.63, 4.83, 2.85, 10, 10 | 1.01, 0.37, 1.02, 0.10 |
| B | L R L R | 6.10 | 3 | 4.82, 4.40, 4.12, 4.58, 10, 10 | 0.82, 0.86, 0, 0.86 |

The two R L R L rows reproduce the supplied reference at its stated precision. Every pre-cue history matched its partner, as did the complete control histories. Maximum absolute muscle readout error was below 2.3 × 10⁻⁷. No qualifying sample lacked a clearance estimate.

![Duration and outcome of every paired attempt](hold-replay.svg)

**The difference followed the support side in all eight comparisons.** Mean longest uninterrupted clearance across the four matched bodies was 0.812 s right and 0 s left for A, 0.730 s right and 0.284 s left for B. The longest interval was 0.956 s on A's right foot in pair 4. The original 1.35 s in pair 3 was cumulative unloading, including two separate periods of clearance. Its longest continuous period was 0.857 s.

* **A on the left** — The right iliacus reached 53–64% activation. The right foot still carried at least 11–19% body weight at its lightest, depending on the trial. The lift cell exceeded half scale 2.16–3.03 s after the cue, versus 1.32–2.16 s for right support. Recruitment alone did not finish the weight shift.
* **B on the right** — Hip height crossed below 0.6 m 0.52–0.69 s **before** release in all four trials. Shortening the delay after release cannot rescue those attempts.
* **B on the left** — The free foot cleared in three trials at 2.74, 3.17 and 3.43 s after the cue. Hip height crossed below 0.6 m 0.42–1.05 s **after** release. The remaining trial stayed on both feet. The timing alone cannot establish what caused the falls.
* **Quiet startup** — With no cue, both normalized lift signals were 0.36 in A and 0.18 in B at about 0.10 s. They decayed to 0.095 and 0.003 at about 0.50 s. These are contributions before the muscle readout. Both starts passed quiet standing.

### Exploratory check after seeing the falls

At first clearance, pelvis spin was 0.93–2.37 in the recorder's reference units. The two-foot standing limit is 0.5. Of 2,050 samples with clearance, **zero** also met the five standing limits on hip height, centre height, uprightness, speed and spin. This comparison omits the two-foot contact and geometry tests. A single-leg transition can require faster rotation. The issue is that no interval settled.

For the next development comparison, measure how much pelvis spin decreases while the foot stays clear. Give partial credit for unloading and slowing down, then more for continuous support followed by a controlled return. Track left and right separately on matched requests. Keep thresholds as diagnostics so small gains still count. This replay changes no training score.

## Protocol

Development protocol written before replay. At 4c6570c57 use both unrounded starting recipes a and b on holds(980001), six lanes, 80 blocks each. Keep the original judge and brief. Check every recorded excitation against its own measured central and local states, plus the normal recorder checks. Count falls even after a successful lift. No selection or hardware claim.

Separately measure the longest continuous interval within the request with the requested foot carrying at least 0.4 body weights, other foot below 0.02, at least 5 mm of free sole clearance, other support below 0.015 and hip at least 0.6 m. Stop counting 48 ticks before the first sub-0.6 m sample. Flag unavailable clearance. Require at least 0.5 s uninterrupted inside the standing limits in the last 240 samples for a return. Report whether both a 0.25 s verified hold and that return occur with no fall. Use the body-specific timestep for durations. Compare weak-side failures, time of failure relative to release, and muscle recruitment before considering another development experiment. No optimizer, held-out conditions, body edits or deployment.

Before examining the replay outputs, add a matched crossover for both starts. Exchange only the requested side in lanes 0–3, preserving body, cue strength, onset, duration and starting state. Keep push and quiet controls unchanged and compare their scores for reproducibility. Require agreement of pre-request measured states within each pair. Compare the four paired right-minus-left differences per start and report every hold and fall. The paired panel is diagnostic, with four bodies shared across starts. It is not eight independent bodies.

Secondary diagnostics before reading results. Identify the earliest link in an unsuccessful lift by recording the peak lift signal, stance edge response, free iliacus activation and minimum opposite-foot load during the eligible request window. Report when the lift signal first exceeds half scale. Check the two lift cells during the first 0.5 s in the quiet lane as well. Their intended silent output is −1, while a newly reset CTRNN can start near zero. Record the sign and size of any transient rather than attributing the outcomes to it.

## Reproduction

[SwiftShader measurements](hold-replay.json) · [Replay script](../../../scripts/ana-hold-replay.mjs) · [Part A comparison](../../../scripts/ana-hold-baseline.mjs)

From `lucidleangoose`, run `node scripts/ana-hold-replay.mjs new-result.json`. The default preserves the original 35-block requests, push and scoring. Commit `aa477a393` changed the random draws and points. Add `--current` to test the current curriculum separately. The hardware runner uses the fixed comparison in Part A only. Its search and repeats use the current curriculum. The shared GitHub search scripts are unchanged.

Use the Chromium setup from the other feedback trials or set `DAWN` as described in [lab-speed.md](lab-speed.md). The replay records both starts and both directions, checks the recorded readouts, and refuses to overwrite an existing result. The JSON gives half-open tick intervals relative to cue onset. Multiply by each trial's `dt` for durations. The original judge uses nominal 240 Hz. The chart uses nominal time along its horizontal axis.

## Cross-check on the vectorised lab

Dawn 0.6.2 with Mesa llvmpipe 25.0.7 (LLVM 19.1.7), 12 bodies per batch, 8 solver lanes, four shared VM cores. Each run below included 24 trials, 80 blocks each, and both directions. The runs overlapped. Their elapsed times include compilation and readback and cannot predict a hardware generation time.

| Software test | Start | Original score / falls | Reversed score / falls | Push / quiet points | Completed lift and return |
|---|---|---|---|---|---|
| [Original requests](hold-replay-mesa.json), 470 s | A | 6.181 / 2 | 6.253 / 2 | 10 / 10 | 0 of 8 |
| Original requests | B | 5.712 / 4 | 6.102 / 3 | 10 / 10 | 0 of 8 |
| [Revised curriculum](hold-replay-current.json), 495 s | A | 3.879 / 1 | 3.847 / 2 | 10 / 10 | 0 of 8 |
| Revised curriculum | B | 2.860 / 3 | 3.169 / 3 | 2.58 / 10 | 0 of 8 |

**Original requests at `88dac0be2`.** All fall outcomes matched SwiftShader. Longest clearance times matched to within one tick in each of the 16 attempts, with the same 11 lifts. No quiet or push failures.

**Revised curriculum at `aa477a393`.** The requests lasted 13, 18, 26 and 26 blocks. No left-support attempt cleared. Five of eight right-support attempts cleared and all five fell. Only one of the eight short requests across both sides cleared, for 0.058 s. In six of the seven short attempts with no clearance the lift cell never exceeded half scale during the cue. The revised score and stimuli both changed, so compare the physical outcomes across versions.

**B fell on the revised push at 4.16 s** in both directions. Those two identical control traces are one distinct failure. The impulse changed from 8.80 N s at block 11 to 10.66 N s at block 20. Both its timing and magnitude changed. All quiet trials passed. A hardware comparison using this revised panel against the original software table would be invalid. Neither software test authorises a hardware search.

The Mesa summaries cover the original support and return checks. The exploratory spin check above used the SwiftShader tapes only.
