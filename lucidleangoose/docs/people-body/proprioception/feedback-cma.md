# CMA-ES on the 20 gains of recipe 201

Status: **seeds 1 and 2 complete. Both failed the primary test; both delay the fall.** The protocol below was written before the first generation, on 1 January 2027.

## Question

Can CMA-ES find better values for the 20 feedback gains than the pattern search that gave [recipe 201](feedback-201.json)?

## Protocol

- Start: recipe 201. All other weights, the body, the muscles and the contacts are unchanged. Only muscle excitations reach the body.
- Method: [CMA-ES](../../../scripts/ana-cma.mjs), 12 candidates per generation, first step 0.5 of the pattern-search unit for each gain.
- Budget: 25 generations, 300 candidates, for each seed. The pattern search used 280 trials in total. Seeds 1 and 2.
- Practice: six bodies, 28 blocks (about 2.8 s). One reference body without a push, one varied body without a push, and four varied bodies with pushes of 3 to 7 N s in four quadrants. Each generation has new bodies and pushes, the same for its 12 candidates.
- Score: the `objective` function of the [pattern search](../../../scripts/ana-feedback-search.mjs), without change.
- Result of a seed: the final CMA-ES mean. Not the best sampled candidate, because that one is partly lucky.

## Decision rule

Compare each result with recipe 201 on 24 held-out bodies (condition seeds 900001 to 900004, never used in practice).

1. Primary: mean longest hold, with a paired 95 % bootstrap interval. It is an improvement only if the interval is above zero.
2. Secondary: bodies that stand at the end, falls, peak head load, and the four comparison sets that were used for recipes 201 and 280.
3. Feedback: live against replayed and held commands after pushes.

Software WebGPU (SwiftShader) on four CPU cores. The recipe does not enter the PPO learner. It was not meant for the live page; the owner changed that later (see "Live default").

## Seed 1 result

**The primary test failed.** The result does not hold longer than recipe 201. It does fall later. [Recipe](feedback-cma-1.json) · [search state](cma/cma-1.json) · [comparison](cma/eval-1.json) · [5 s trials](cma/long-1.json)

| 24 held-out lanes, 2.8 s | Recipe 201 | CMA-ES seed 1 | Difference (95 % interval) |
| --- | ---: | ---: | ---: |
| Mean longest hold, s | 1.360 | 1.308 | -0.052 (-0.204 to 0.117) |
| Stance quality | 0.551 | 0.676 | +0.124 (0.103 to 0.146), better in 24 of 24 |
| Falls | 9 | 1 | |
| Standing at the end | 0 | 0 | |

**Fault in the protocol.** The quiet reference body is the same in all four held-out sets, so the 24 lanes contain 21 different trials. The corrected values lead to the same decision:

| Different trials | n | Hold 201, s | Hold CMA-ES, s | Difference (95 % interval) |
| --- | ---: | ---: | ---: | ---: |
| All | 21 | 1.263 | 1.179 | -0.084 (-0.251 to 0.106) |
| Quiet | 5 | 1.650 | 1.788 | +0.138 (0.126 to 0.157) |
| Pushed | 16 | 1.143 | 0.989 | -0.154 (-0.355 to 0.090) |

### Checks added after the result

These were not in the protocol.

- **Falls are later, not prevented.** In 50-block trials (5 s) of the first two held-out sets, all 11 different bodies fall with both recipes. The mean time to the fall is 2.85 s for recipe 201 and 3.80 s for CMA-ES, and it is later on all 11 bodies.
- **The impact is not smaller.** The mean peak head load in these 5 s trials is 7.0 body weights for 201 and 7.2 for CMA-ES. The zero head load of the 2.8 s comparison is an effect of the time limit.
- **Feedback** (`ana-balance-controls.mjs`, 5 N s, reference body, hold after the push in s, maximum 1.7):

| Direction | Live | Quiet replay | Held |
| --- | ---: | ---: | ---: |
| Forward | 1.700 | 0.392 | 0.279 |
| Backward | 1.700 | 0.533 | 0.496 |
| Right | 0.192 | 0.508 | 0.379 |
| Left | 0.458 | 0.517 | 0.442 |

Recipe 201 held 1.287, 0.625, 0.671 and 0.771 s live in the same test. CMA-ES thus improved the forward and backward response and made the sideways hold shorter. To the right and left, the live hold is shorter than the replay hold. **This does not mean that feedback harms her:** see "Hold is not the same as staying up" below. Pelvis spin ends most of the short sideways holds.

### Interpretation

The score rose while the hold did not: on the held-out sets the score increased by 1.1 to 1.4. The score also rewards late posture and the absence of falls and impacts inside the window. A later fall gives points although the body no longer passes the stance checks. The step size did not shrink (0.50 to 0.52), so the search had not converged after 25 generations.

## Seed 2 result

**The primary test failed again, and here the hold is shorter.** [Recipe](feedback-cma-2.json) · [search state](cma/cma-2.json) · [comparison](cma/eval-2.json) · [5 s trials](cma/long-2.json)

| 24 held-out lanes, 2.8 s | Recipe 201 | CMA-ES seed 2 | Difference (95 % interval) |
| --- | ---: | ---: | ---: |
| Mean longest hold, s | 1.360 | 1.223 | -0.137 (-0.261 to -0.006) |
| Stance quality | 0.551 | 0.670 | +0.119 (0.102 to 0.137), better in 24 of 24 |
| Falls | 9 | 0 | |
| Standing at the end | 0 | 0 | |

| Different trials | n | Hold 201, s | Hold CMA-ES, s | Difference (95 % interval) |
| --- | ---: | ---: | ---: | ---: |
| All | 21 | 1.263 | 1.130 | -0.133 (-0.279 to 0.016) |
| Quiet | 5 | 1.650 | 1.774 | +0.125 (-0.066 to 0.325) |
| Pushed | 16 | 1.143 | 0.929 | -0.214 (-0.367 to -0.034) |

## Both seeds, 8 s trials

Added after the results, on the 21 different held-out trials. [CMA-ES data](cma/long-8s.json) · [recipe 201 and the 20 s trial](cma/long-8s-201.json)

| | Recipe 201 | Seed 1 | Seed 2 |
| --- | ---: | ---: | ---: |
| Falls before 5 s | 21 of 21 | 20 of 21 | 14 of 21 |
| Falls before 8 s | 21 of 21 | 21 of 21 | 20 of 21 |
| Mean time to the fall, s | 2.83 | 3.77 | at least 4.60 |
| Mean peak head load, body weights | 6.8 | 7.3 | 7.1 |

- **No recipe stands.** The one body that did not fall in 8 s (seed 2, set 3, `push-2`) fell at 9.99 s in a 20 s trial.
- **That body leaned, then stopped.** At 5 s the feet carried all of the load, the speed was 0.002 and the up value was 0.834, which is a lean of about 33 degrees. The stance check needs more than 0.93, about 22 degrees. Most of the bodies show a similar lean at 2 to 3 s.
- **Lean and spin end the hold.** The checks that end the longest hold are the lean (12 and 11 bodies), pelvis spin (7 and 9) and foot slip (2 and 1).

## Hold is not the same as staying up

`ana-balance-controls.mjs` with seed 2, 5 N s, reference body (hold in s, maximum 1.7):

| Direction | Live | Quiet replay | Held |
| --- | ---: | ---: | ---: |
| Forward | 0.654 | 0.433 | 0.312 |
| Backward | 0.671 | 0.462 | 0.312 |
| Right | 0.200 | 0.546 | 0.367 |
| Left | 0.546 | 0.517 | 0.379 |

To the right, the live hold is shorter than the replay hold, as with seed 1. But at the end of the recording (2 s) the live body is still up with both seeds (hip height 0.92 to 0.96). The replayed body is down or falling in all eight pushes (hip height 0.11 to 0.32). So live feedback keeps her up after all four pushes, outside the strict stance limits. The first seed 1 report said that the live sideways reaction is worse than no reaction. That is correct only for the hold, and it was misleading.

## Conclusion

1. CMA-ES on these 20 gains, with this score, does not improve the hold. Two seeds agree.
2. It delays the fall: by about 0.9 s with seed 1 and at least 1.8 s with seed 2.
3. The score is a probable cause: it rewards a late fall and accepts a lean. This is not tested.
4. The two results are different (cosine 0.57 between the two gain changes, in step units). Both increase `sway`, `support`, `lean` and `seat`. Neither search had converged, so this is not the limit of the method.
5. This is not a comparison with PPO. That needs PPO on the same gains, practice time and pushes.

Proposed next search, not started: score the hold directly, penalise the lean, weight sideways pushes more, use longer trials, add a pelvis-spin feedback signal, and use different bodies in each held-out set.

## Live default

On 1 January 2027 the owner asked for this result as the default. Holosuite now opens **CMA-ES 2** (seed 2, the recipe that stays up longest). It is not a standing controller: she falls in nearly every trial. The PPO rounds stay in the menu, `muscle-policy.json` stays at round 980, and the learner state did not change. `scripts/ana-viewer-recipe.mjs` adds a recipe to the menu and sets the default. `scripts/ana-viewer-weights.mjs`, which publishes PPO rounds, keeps both.

## What ends the hold

Measured on 12 new lanes (conditions 910001 and 910002) for each of the three recipes, at the end of the longest hold:

- **The spin is yaw.** When spin ended the hold, yaw was the largest part of the pelvis rotation every time (0.39 to 0.55 rad/s, limit 0.5). Pitch and roll rates were mostly below 0.1. None of the 20 gains uses a yaw signal.
- **The lean is sideways.** When lean ended the hold, the trunk `roll` sensor was at its limit (+1 or -1) in every case, and `pitch` was small. That sensor reaches its limit at about 19 degrees. None of the 20 gains uses it.
