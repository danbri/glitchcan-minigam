# CMA-ES on the 20 gains of recipe 201

Status: **seeds 1 and 2 complete; the seed 2 text is in progress**. The protocol below was written before the first generation, on 1 January 2027.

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

Software WebGPU (SwiftShader) on four CPU cores. The recipe does not enter the live page or the PPO learner.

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

Recipe 201 held 1.287, 0.625, 0.671 and 0.771 s live in the same test. CMA-ES thus improved the forward and backward response and made the sideways response worse. To the right and left, live feedback is worse than the replay. Pelvis spin ends most of the short sideways holds.

### Interpretation

The score rose while the hold did not: on the held-out sets the score increased by 1.1 to 1.4. The score also rewards late posture and the absence of falls and impacts inside the window. A later fall gives points although the body no longer passes the stance checks. The step size did not shrink (0.50 to 0.52), so the search had not converged after 25 generations.
