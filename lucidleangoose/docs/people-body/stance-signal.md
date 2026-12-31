# Why does Ana lose her balance?

A fixed-weight study of the [round 284 actor](https://github.com/danbri/glitchcan-minigam/blob/ccf4a3a0e/lucidleangoose/docs/people-body/proprioception/deployed.json) and the direct muscle learner. No pose corrections, joint commands, balancing forces or scripted postural reflexes. The test changes the motor biases in an offline copy of the weights. Every body still integrates the entire muscle, contact and mechanical model on WebGPU.

## How much experience is in this actor?

Round numbers count work across restarts. Round 268 restored the complete round 64 actor, critic and optimizer state. Through round 284 this lineage then saw 16 new six-body batches with 71 transitions per body. That is 6,816 new actions, about 28.4 seconds summed over 96 short episodes at the reference clock. The inherited 48,576 decisions include experience before the input expansion. The 142,296 counter is the project total. The actor had 160 accepted Adam updates. It did not have 284 consecutive rounds of training.

A physics sample is about 4.17 ms. One extra qualifying sample on just two of six bodies moves the mean by roughly 1.39 ms. The reported hold is the longest uninterrupted interval meeting **all** limits. Bodies often leave this region on spin and briefly return before leaving on speed. This is different from time to floor contact, which is about 1.06 seconds. The loss of balance is real even though quantization makes progress look discontinuous.

## Experiments

[Short recordings](captures/stance-284.json) cover the first 71 transitions. Six fixed training bodies, one reference and five slight variations, use flat ground, no wind, neutral hands and no extra intent currents. Seven independent noise streams per body sample the same actor. All trajectories start from rest with zero muscle activation. The values below are means. These are controlled comparisons, not evidence from a population of independent runs.

| Muscle experiment | Longest stable interval | Peak pelvic angular speed | Final mass-centre speed | Sum of training rewards |
| --- | ---: | ---: | ---: | ---: |
| Silent muscles | 24.98 ms | 1.43 | 1.675 | 0.0977 |
| Constant 0.12 neural goals through motor filters | 60.37 ms | 3.39 | 0.305 | 0.2068 |
| Learned motor biases and time constants only | 65.92 ms | 3.36 | 0.301 | 0.2107 |
| Full deterministic policy | 67.31 ms | 3.33 | 0.321 | 0.2139 |
| Same policy with exploration | 64.24 ms | 3.31 | 0.320 | 0.1993 |
| Full policy with back bias probe | 124.91 ms | 2.72 | 0.216 | 0.2625 |
| Full policy with ankle bias probe | 122.14 ms | 3.47 | 0.215 | 0.2565 |

Velocities use the scorer's reference-body units. The bias-only test zeroes central-to-motor, self-feedback and local motor coefficients while retaining biases and time constants. Its performance suggests that tonic activity explains most of this initial hold. It does not establish whether feedback is useful later or under perturbations.

The trained reference body first crossed the 0.5 rad/s pelvis limit at 16.7 ms, with only 0.014 RMS physiological activation. It reached 3.22 rad/s by 75 ms. The passive reference crossed the same limit later, at 29.2 ms, but lost foot support much sooner. Adding more muscle activity everywhere is unlikely to solve this. Opposing groups need different levels of tension to balance different forces and moment arms.

The back probe added 0.04 to both longissimus thoracis readout biases and subtracted 0.04 from rectus abdominis and both oblique biases on each side. The ankle probe added 0.04 to both tibialis anterior biases and subtracted it from gastrocnemius and soleus. The adjustments are dimensionless, before the neural and physiological filters. No muscle is locked. The reverse changes gave just 37.47 ms in each case. The larger rewards show that the current short reward can distinguish useful coordination. The short window cannot reveal the consequences on landing.

## When the same body has time to fall

[Long recordings](captures/stance-284-long.json) compare 335 transitions per body. The second set varies five bodies with a different seed and retains the shared reference. Values show the mean longest hold and the mean of the individual peak contact loads, in multiples of body weight. The head measure includes self-contact.

| Back and ankle offsets | Hold on 1907 | Hold on 918227 | Head load on 1907 | Finger load on 1907 |
| --- | ---: | ---: | ---: | ---: |
| Unchanged | 67 ms | 68 ms | 0 | 0.44 |
| Both +0.04 | 230 ms | 230 ms | 0 | 1.03 |
| Both +0.06 | 411 ms | 414 ms | 18.25 | 0 |
| Both +0.08 | 42 ms | 43 ms | 13.42 | 0 |

The same muscles, sensors and mechanics can hold for over six times as long. **None of these probes produced standing at the end.** At 0.06 all six fell on both sets. At 0.08 none had met the low-hip and low-centre-of-mass grounding definition before the cutoff despite substantial head loads. Counting falls alone would give the wrong answer. The fixed probes fail the existing contact-load checks and are excluded from the training checkpoint and viewer.

## How clear is the gradient?

The actor samples 150 independent latent Gaussian innovations every tick. Its shared likelihood ratio and scalar advantage already credit a whole pattern. Proposals feed back into motor memory. Actual excitation is rate-limited and activation has separate rise and release times of about 25 and 50 ms. Fresh noise arrives every 4.17 ms. Mean total command variation rose from 0.134 to 0.540 under exploration. Its extra cost, about 0.0081, accounts for roughly 56% of the mean 0.0146 reward gap. A noisy path usually loses to the matched deterministic baseline. Only 100 of 2,982 time-matched advantages were positive. Negative advantages still carry information.

For each of seven batches, calculate the exact PPO gradient at the unchanged actor, before Adam. Average the cosine over the 21 pairs. A value near zero means little directional agreement. The result was 0.047 (range −0.065 to 0.177). Subtracting a time-matched mean from the other five bodies gave 0.012. Simply centering this batch did not improve agreement. The pairwise comparisons share samples. These are diagnostics at one actor, not confidence intervals.

Across [281–284](https://github.com/danbri/glitchcan-minigam/actions/runs/52985126660) and [285–300](https://github.com/danbri/glitchcan-minigam/actions/runs/52993459567), final PPO clipping affected 23 of 8,520 decisions. Mean KL was 0.00166 with a limit of 0.01. The clipping threshold seems a weak explanation for the plateau. The actor takes at most two steps per rollout with a maximum Adam learning rate of 0.00003. From 64 to 300, the mean signed bias changes along the back and ankle directions were just 0.000361 and 0.000186 respectively. Other weights also change.

The critic retained Adam step 83 throughout this interval. The inherited momentum pointed uphill on all seven fixed batches. The linear critic's least-squares loss is convex on any one batch, so shrinking an uphill step cannot solve this. The correction discards only that first moment when needed and still requires a reduction in loss before committing. On the first replay the loss fell from 0.04662 to 0.04479 over two steps. During foundations the critic cancels algebraically because returns are terminal with λ = 1. Repairing it matters for later lessons. It cannot by itself fix the early policy gradient.

## What changes in practice

For each four consecutive foundation rounds, train three times on 71 transitions per body and once on 335. The longer sample includes loss of support and often landing. It keeps the same dense reward and paired baseline, including the actual impact costs. Use the first 71 transitions of each control to decide the short curriculum milestones. Keep all comparison trials at 335 transitions. This changes the distribution of returns seen by the critic. Monitor loss separately by duration and test transfer to longer holds. There is no guarantee this helps, as late impacts also increase variance.

The absolute checkpoint round determines the schedule. Six exploratory trajectories per round give 24 training rollouts and 3,288 sampled actions per four rounds at foundation level. Replays, deterministic controls and fixed comparisons add no new exploratory experience. A complete eight-batch run of 32 rounds each would provide 1,536 training rollouts including 384 long ones, with 210,432 decisions if all rounds stay at foundation level. That is about 14.6 minutes of summed simulation at 240 Hz. Budget by actual trajectories and clock time, and report both the deployed actor and the latest learner.

The [first revised GitHub batch](https://github.com/danbri/glitchcan-minigam/actions/runs/52995919204) ran 24 exploratory rollouts and 3,288 transitions. The critic advanced from 85 to 93, including one first-moment restart. [Round 336](proprioception/stance-336.json) improved the default mean hold from 70.06 to 74.23 ms and quality from 0.1739 to 0.1762. All six still fell. They hit the grounding threshold about 21 ms earlier on average. Several changes and the preceding rounds contribute to the comparison, so it does not isolate the effect of the new schedule.

See [rollout throughput](ana-throughput.md) for measurements with 1–24 concurrent bodies on a GitHub CPU.

## Literature and next experiment

- [Schulman et al., PPO, Algorithm 1 and Tables 3–4](https://arxiv.org/abs/1707.06347) reuse collected trajectories for several epochs. Their MuJoCo setting used 2,048 steps per rollout. The humanoid setting used a 512-step horizon with multiple actors. The appropriate horizon depends on physical time. At round 284 the training signal stopped at about 296 ms, before the approximately one-second fall. Keep short milestones while recording through loss of support and landing.
- [Schulman et al., generalized advantage estimation](https://arxiv.org/abs/1506.02438) explain the bias and variance tradeoff. Use actual returns to check a repaired critic before increasing reliance on bootstrapped targets. [Andrychowicz et al., sections 3.5–3.6](https://arxiv.org/abs/2006.05990) report sensitivity to rollout length and time handling. Preserve recurrent histories during replay.
- [Raffin et al., smooth exploration](https://arxiv.org/abs/2005.05719) study noise resampling frequency. [Schumacher et al., DEP-RL, sections 3 and 5.4](https://arxiv.org/abs/2206.00484) show how independent noise can cancel across redundant muscles. A free body can lack direct control over its base while having multiple muscles acting on each internal joint. The studies motivate a test of correlated exploration. They do not establish an optimal sampler for Ana.
- [DeepSeek-R1, section 2.1](https://arxiv.org/abs/2501.12948) used GRPO, a relative of PPO. Each group contains several completions for the same question. Six different bodies are different initial conditions. A cleaner variance experiment would sample repeated noise streams for **each** body and subtract a leave-one-out baseline for that body. Pooling the other five bodies is a different experiment.
- [DeepMimic](https://arxiv.org/abs/1804.02717) uses reference motions and joint PD targets at 30 Hz. That is a different control problem. Keep Ana's recurrent policy and muscle solver running every tick. Compare exploration lasting 25–75 ms across groups of named muscle readouts with the current independent sampler. Score the actual stochastic draws with the appropriate joint likelihood. Reusing one sample for many ticks while counting it as independent draws would invalidate PPO.

## Reproduce

From lucidleangoose with Chromium and the project dependencies installed, run the following. These diagnostics use fixed weights and never deploy. The second run compares the saved six-body selection set with a different seed, 918227. The latter still uses the same body generator and includes the reference body.

```sh
git show ccf4a3a0e:lucidleangoose/docs/people-body/proprioception/deployed.json > /tmp/ana-284.json
node scripts/ana-stance-diagnose.mjs /tmp/ana-284.json
node scripts/ana-stance-diagnose.mjs /tmp/ana-284.json --long
```
