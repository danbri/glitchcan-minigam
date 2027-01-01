# Sideways lean and yaw feedback for Ana

Status: **stand-3 is the Holosuite default.** It stood in 24 of 24 held-out trials of 10 s and 6 of 6 of 30 s, and stayed in the stance after all 24 pushes of 5 to 12 N s. A steady wind of 7 m/s still makes her fall from every angle. A search with stronger pushes and wind starts from stand-3.

[CMA-ES on 20 gains](feedback-cma.md#what-ends-the-hold) showed that pelvis yaw and a sideways trunk lean end the holds, and that no gain used either signal. This experiment adds them.

- [Connections](../../../scripts/ana-feedback-lateral.mjs): four more central cells (51, 49, 33, 8) carry the trunk roll sensor, the side-bend rate, a yaw signal from the two hip rotation rates, and the trunk twist rate. Eight gains connect them, and the sideways speed and offset, to the trunk side muscles and hip muscles. These four cells lose their earlier connections.
- [Search](../../../scripts/ana-feedback-lateral-search.mjs): CMA-ES on all 28 gains from recipe CMA-ES 2. The score is the longest hold, half of the total time inside the stance limits and half of a smooth stance measure, minus a small cost for head impact. There is no separate reward for a late fall.
- Practice: three quiet bodies and three pushes of 2 to 5 N s, new in each generation.

Only muscle excitations reach the body. The live page and the PPO learner do not use this.

## Probe

One gain at a time, added to CMA-ES 2, on one set of six bodies for 4 s ([log](cma/lateral-probe.txt)). `tilt` (trunk roll sensor to the trunk side muscles) at -0.16 raised the mean hold from 1.09 to 3.10 s, with no falls. With the opposite sign the hold was 0.69 s. No other single gain gave more than 1.32 s.

Six combinations, 10 s, two other sets of conditions ([log](cma/lateral-combo.txt)). Two of them kept 12 of 12 bodies in the strict stance at 10 s: `tilt` with `tiltRate`, and [stand-1](feedback-stand-1.json) with six new gains. `tilt` at -0.28, and `tilt` at -0.10 with rate and yaw, fell in 12 of 12. So the working range of this gain is narrow. The sets share the reference body, and the choice was made on them, so they are development results only.

## Held-out protocol

Written before the test. Recipe stand-1 against CMA-ES 2 with [ana-stand-evaluate.mjs](../../../scripts/ana-stand-evaluate.mjs).

1. Primary: 24 new varied bodies (conditions 930001 to 930004, no reference body), 10 s, half of them pushed with 2 to 5 N s. Count falls and bodies inside the strict stance at the end.
2. Six more bodies for 30 s.
3. Pushes of 5, 7, 9 and 12 N s in six directions on the reference body, 4 s after the push.
4. Recompute the network from the recorded sensors. Every applied muscle command must match.
5. Live against replayed and frozen muscle commands, with the separate recorder of `ana-balance-controls.mjs`.

## Held-out result

[Data](cma/stand-1-heldout.json), software WebGPU.

| 24 new bodies, 10 s | CMA-ES 2 | stand-1 |
| --- | ---: | ---: |
| Falls | 19 | 2 |
| Inside the strict stance at 10 s | 0 | 21 |
| Mean longest hold, s | 1.44 | 8.75 |

- **Quiet:** all 12 quiet bodies stood to the end. The 2 falls and the 1 body outside the stance limits are pushed bodies.
- **30 s:** 6 of 6 new bodies were inside the stance at the end, 3 of them pushed at the start. Mean hold 29.5 s. At the end they are at rest with the load divided almost equally between the feet.
- **Stronger pushes**, reference body, six directions, about 4 s after the push:

| Push, N s | Falls | Inside the stance at the end |
| ---: | ---: | ---: |
| 5 | 0 of 6 | 3 of 6 |
| 7 | 2 of 6 | 2 of 6 |
| 9 | 3 of 6 | 2 of 6 |
| 12 | 5 of 6 | 1 of 6 |

  Backward and left pushes are the weakest.
- **The network makes every command:** the recomputation matched on all 6 bodies that were checked (held-out set 1).
- **Feedback is necessary:** with muscle commands frozen before the push time, she falls in about 2 s without a push. With her quiet commands replayed after a 5 N s push, she falls in all four directions; live, she stays up in all four.

Limits: the bodies vary only slightly (strength, proportions, mass), the floor is flat, the cue is quiet standing, and she starts upright. She does not step. Hardware WebGPU was not tested.

## Next search

CMA-ES on the same 28 gains from stand-1, first step 0.3, 14 candidates per generation, trials of 5 s. Practice: two quiet bodies and four pushes of 4 to 9 N s, one in each quadrant (`shoves`). A result replaces stand-1 only if, on new held-out sets, it falls less after pushes and still stands in every quiet trial.

## Head tilt: a fault that the stance test did not show

The [picture of the built page](cma/stand-1.png) at 6 s shows stand-1 with its head 33 degrees to the side. The stance limits do not include the head angle, and no gain used it. Two optional gains correct it: `headTilt` (`Head gravity Z`) and `headRoll` (`Head angular velocity X`), both to the neck muscles of one side against the other. They use central cells 58 and 92.

Probe on six bodies, 6 s: the mean tilt at the end went from about 34 to about 7 degrees with -0.15 and -0.08, and all six still stood. At -0.3 the head oscillated. With positive signs the tilt did not change much. The recipe is [stand-2](feedback-stand-2.json). The smooth part of the search score now includes the head tilt. The first push search was stopped after one generation for this correction; its result is not used.

Held-out test for stand-2, written before the run: the same protocol with new conditions (940001 to 940005). It replaces stand-1 as the default if it has no more than 2 falls in 24, at least 21 bodies in the stance at 10 s, and a smaller head tilt.

### Stand-2 held-out result

[Data](cma/stand-2-heldout.json). All three conditions are met.

| New bodies | stand-1 (conditions 930001 to 930005) | stand-2 (940001 to 940005) |
| --- | ---: | ---: |
| Falls in 10 s | 2 of 24 | 0 of 24 |
| Inside the stance at 10 s | 21 of 24 | 24 of 24 |
| Inside the stance at 30 s | 6 of 6 | 6 of 6 |
| Head tilt | about 33 degrees (page), 34 (probe) | 7 degrees |
| Falls after 5, 7, 9, 12 N s (six directions each) | 0, 2, 3, 5 | 0, 2, 3, 5 |

The two recipes saw different bodies in the 10 s and 30 s tests, so the difference between 21 and 24 is not a paired comparison. The push ladder is the same for both and shows no improvement: push recovery is the open problem, mainly backward and left.

The [picture of the built page](cma/stand-2.png) at 6 s shows the corrected head (6.8 degrees to the side, pitch 3.4 degrees) and an equal load on the feet. The weights on the live page have the same SHA-256 as the repository file.

## Push search from stand-2 (seed 21): progress and test rule

CMA-ES on 30 gains, `shoves` practice, 5 s trials, first step 0.3, 24 generations. Every fourth generation the search centre and stand-2 run on the same six practice bodies:

| Generation | stand-2 score, hold, in stance at 5 s | Search centre |
| ---: | --- | --- |
| 4 | 5.60, 3.19 s, 4 of 6 | 6.40, 3.58 s, 5 of 6 |
| 8 | 5.95, 3.22 s, 4 of 6 | 8.25, 4.14 s, 6 of 6 |
| 12 | 5.59, 3.21 s, 3 of 6 | 7.04, 3.89 s, 5 of 6 |

Falls were equal in all three comparisons. These are practice results, not a test.

Rule, written at generation 13, before the search ended. The candidate is the search centre after the last generation, named stand-3. Both recipes run on the same new conditions (950001 to 950005) and the same push ladder (5, 7, 9 and 12 N s, six directions, 24 trials). Stand-3 replaces stand-2 only if all of these are true:

1. Every quiet trial stays inside the stance to the end (12 of 10 s and 3 of 30 s).
2. It has fewer falls than stand-2 in the 24 ladder trials.
3. It has no more falls than stand-2 in the 24 held-out trials.
4. The mean head tilt in the held-out trials is not more than 10 degrees, and a picture of the page shows no new fault.

## Why stand-2 falls after pushes

Traces of six pushes on the reference body, push at 2.0 s:

- **Backward, 7 and 9 N s: the knees collapse.** The mass centre moves back at only 0.05 to 0.1 m/s, and the trunk stays upright (`up` above 0.95) until the knees are far bent. The right knee goes from 1 to 28 degrees in the first second. Its extensors (paths 18 to 20) rise only from about 0.10 to 0.17. The `knee` gain is -0.13 (limit 0.6), and no gain uses the speed of knee flexion.
- **Backward, 12 N s:** the trunk goes back over nearly straight legs.
- **Left, 9 N s:** she stops the first movement, then moves too far to the right and falls there. This is too little sideways damping.

New optional gain `kneeRate`: `J20 Rate` (right) and `J26 Rate` (left) through cells 85 and 38, each to the extensors of its own leg and away from the flexors. Recipes without it keep their weights.

## Steady wind

Owner, 2027-01-01, on the live page with stand-2: "5m/s wind from some angles seemed her limit". The page gives a mean force of 0.5 x 1.225 x 0.68 x speed^2, which is 10.4 N at 5 m/s. [ana-wind-evaluate.mjs](../../../scripts/ana-wind-evaluate.mjs) repeats that force from eight angles for 12 s. No earlier practice or test had wind. Practice for the next search must include it.

Stand-2 ([data](cma/stand-2-wind.json)): falls from 3 of 8 angles at 3 m/s (all with a backward part), 5 of 8 at 5 m/s, and 8 of 8 at 7 m/s. This agrees with the owner's limit.

## Cause and correction (development probes)

All on the reference body ([log](cma/push-probes.txt)):

- `kneeRate` 0.15 stops the knee collapse (largest bend 141 to 16 degrees or less), but she still falls back.
- She stood with her mass centre about 5 cm behind the centre of the stance, close to the heels. `plantar` 0.10 to 0.12 moves it forward by about 2 cm. Then she stays in the stance after backward 7 and 9 N s and left 9 N s, and in a 5 m/s wind that pushes her backward.
- A slow drift to the right remained in side wind. Stronger ankle gains stop it (`roll` 1.0, `shift` 0.8, with `sway` 0.3 only). Strong hip gains make it worse.

The push search (seed 21) was stopped at generation 14 of 24, because it had neither the knee signal nor wind. So the earlier test rule for "the centre after the last generation" does not apply. Stand-3 is now that centre plus the hand-set gains above: [recipe](feedback-stand-3.json).

Test rule for this stand-3, written before its test: the four conditions of the rule above, with the same new conditions (950001 to 950005) and ladder, and also fewer wind falls than stand-2 in the 24 trials at 3, 5 and 7 m/s. The wind and ladder trials use the reference body on which the gains were chosen; the 950001 to 950005 bodies are new.

## Stand-3 result

[Held-out and push data](cma/stand-3-heldout.json), [wind data](cma/stand-3-wind.json). Same conditions for both recipes. All conditions of the rule are met. The [picture of the built page](cma/stand-3.png) at 4 s shows no new fault, and the live weights match the repository file.

| | stand-2 | stand-3 |
| --- | ---: | ---: |
| New bodies, 10 s: falls, inside the stance at the end | 0, 24 of 24 | 0, 24 of 24 |
| New bodies, 30 s: inside the stance at the end | 6 of 6 | 6 of 6 |
| Pushes 5, 7, 9, 12 N s, falls of 6 each | 0, 2, 3, 5 | 0, 0, 0, 0 |
| The same pushes, inside the stance after about 4 s, of 6 each | 4, 3, 1, 1 | 6, 6, 6, 6 |
| Wind 3, 5, 7 m/s, falls of 8 each | 3, 5, 8 | 0, 1, 8 |
| Mean head tilt | 7 degrees | 7 degrees |

The one fall at 5 m/s is at 45 degrees (wind toward her front right). Pushes and wind are on the reference body, which was also used to choose the gains.

Next search: CMA-ES (seed 31) on 31 gains from stand-3, `outdoors` practice: two quiet bodies, two pushes of 9 to 18 N s, two winds of 5 to 8 m/s, trials of 6 s, first step 0.3.
