# CMA-ES on the 20 gains of recipe 201

Status: **running**. This protocol was written before the first generation, on 1 January 2027.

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
