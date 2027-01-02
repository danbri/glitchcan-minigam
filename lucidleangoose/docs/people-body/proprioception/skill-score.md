# Graded balance score

The owner asked for a score in place of fixed limits (2 January 2027): a limit of "4 falls fewer" can stop a real but small gain. This
page was written before any result of the arm searches (seeds 201 to 208) was read. Tool: `scripts/ana-skill-score.mjs`.

## Points of one trial, 0 to 100
| Part | Points | Measure |
|---|---|---|
| Time upright | 50 | Share of the time from the push, wind or request to the end. A late fall is better than an early fall |
| Margin of stability | 20 | Mean distance from the extrapolated mass centre to the edge of the standing area, full at 8 cm |
| Return to quiet standing | 20 | Small speed, small spin and an upright trunk in the last 2 s |
| Ease | 10 | Arms down without a cause (5), low muscle commands (5) |

In a trial with a weight request, the 20 points for the margin go to calibration: the load on the foot must match the request.

Skills and weights: quiet standing 20, pushes of 5 to 12 N s 20, pushes of 11 to 20 N s 25, wind 20, requests 15.
These weights are a choice by the assistant, not a result from the literature. The owner can change them.

## Promotion rule (replaces "Rule for stage 1" in stepping.md)
Choose the candidate with the `dev` set. Run the `heldout` set once. The candidate replaces the live default when:

1. its total score is higher, and the chance that the gain is real is at least 90 % (paired resampling of the same trials);
2. no skill loses more than 5 points;
3. it does not fall in undisturbed quiet standing, and the picture of the page shows no new fault.

Only the last part is a fixed limit. If the gain is positive but the chance is from 70 to 90 %, the candidate goes into the
Holosuite menu as a trial, and it is the start of the next search.

## What the literature gives us
Read as abstracts, except the two arXiv papers, which were searched for the parts named here.

| Source | Finding | Use here |
|---|---|---|
| [Hof 2005](https://doi.org/10.1016/j.jbiomech.2004.03.025) | Mass centre plus speed times sqrt(l/g) must stay inside the base of support | Margin score; one signal for position and speed in this fixed ratio |
| [Rougier 2007](https://doi.org/10.1016/j.jbiomech.2006.11.003) | On two feet, sideways balance comes mainly from loading and unloading at the hips, not from the ankles | On two feet use hip gains. On one foot this is not possible, so the ankle and trunk must do it |
| [Mille and Mouchnino 1998](https://doi.org/10.1016/s0304-3940(98)00047-0) | Before a leg lifts, the body shifts; the time of the shift grows with the distance | Start the lift from the measured position, not from a clock |
| [Küng 2009](https://doi.org/10.1016/j.neuroscience.2009.06.009) | Bending the uphill knee, and raising one arm in earlier work, improve sideways recovery | Candidate: bend the knee on the side from which the push comes |
| [Pijnappels 2010](https://doi.org/10.1007/s00221-009-2088-7) | Arm abductors respond within 100 ms of a trip. The arms change mainly the turn of the body, with a small sideways effect | Early arm response; expect only a small sideways gain; give the arms a yaw signal |
| [Lin 2014](https://doi.org/10.1123/mc.2013-0021) | Less experienced ballet dancers tend to lean the trunk more on one leg; the most experienced balance equally on both legs | Score trunk lean and left/right difference in the one-leg stage |
| [HuB, arXiv 2505.07294](https://arxiv.org/abs/2505.07294) | Real humanoid on one leg: reward for the mass centre over the standing foot, penalty for contact of the lifted foot | The same two terms in the one-leg score; measure from the standing foot, not from the middle of both feet |
| [arXiv 2603.08619](https://arxiv.org/abs/2603.08619) | Capture point, mass centre and whole-body momentum as shaping terms for push recovery | The same margin as Hof; momentum as a later term |

The dance studies measure people who already balance. They give targets, not control laws.

## Signals to try, in this order
1. `side` measured from the standing foot when the other foot has no load. The present sensor moves when the lifted leg moves.
2. Position and speed in the ratio of Hof as one signal, for hips, ankle and arms.
3. Yaw speed to the arms.
4. Bend the knee on the side of the push.
5. Whole-body angular momentum about the forward axis, with its sign.

Numbers 1 and 5 need a new sensor or a combination of existing ones. Do not change the sensors while searches run.

## Stand 7, 2 January 2027: live
`feedback-stand-7.json` passed the promotion rule against Stand 6. Both ran on the same engine and sensor, on an L4.

| Held-out set | Stand 6 | Stand 7 | Falls, Stand 6 | Falls, Stand 7 |
|---|---|---|---|---|
| Quiet | 96.7 | 96.5 | 0 of 24 | 0 of 24 |
| Push | 92.9 | 96.7 | 1 of 24 | 0 of 24 |
| Strong push | 41.0 | 66.8 | 18 of 27 | 10 of 27 |
| Wind | 68.1 | 90.3 | 12 of 33 | 3 of 33 |
| Weight shift on request | 91.9 | 93.9 | 0 of 12 | 0 of 12 |
| Total | 75.6 | 87.5 | 31 of 120 | 13 of 120 |

Gain 11.9 points, 90 % interval 8.5 to 15.4. Dev set: 87.3 against 76.1.

What changed in the controller, all through muscle commands:
- Gains of search 252: a stronger ankle and hip response (`edge`) when the mass centre comes near the edge of the foot, and slow correction of a steady lean (`steady`).
- `pace` 0.5: the central cells that carry the balance signals have time constants 0.61 times as long.
- `motorPace` 0.7: the motor cells of the leg and trunk muscles have time constants 0.50 times as long. The activation delay of the muscle itself is unchanged.
- It acts all the time. The page has the new engine build too, with the corrected position sensor (one-leg-sensor.md).

Page check: 10 s quiet, foot load 0.48 and 0.52, head pitch 4 degrees; weight request 0.7 to the right moves the load to 0.63 to 0.68.

## Stand 8: plan, written before any result
Candidates: searches 341 and 342 (two feet) and 351 (one leg). For each, the last centre and the mean of its last 8 centres, because one centre moves with the trials of its generation.
Choose on `dev`. Then run `heldout-2` once against Stand 7: new bodies, new strong-push cases and pushes and winds turned by 11.25 degrees. The first held-out set is used up for this line of versions.
The promotion rule is unchanged. One-leg standing is reported separately, and it does not decide.

## Stand 8, 2 January 2027: live
`dev` scores: Stand 7 87.3; 341 last centre 93.5, mean 92.9; 342 93.0 and 93.1; 351 (one leg) 78.2 and 78.7. Chosen: last centre of 341. `heldout-2` ran once:

| `heldout-2` | Stand 7 | Stand 8 | Falls, Stand 7 | Falls, Stand 8 |
|---|---|---|---|---|
| Quiet | 96.5 | 97.2 | 0 of 24 | 0 of 24 |
| Push | 96.7 | 97.3 | 0 of 24 | 0 of 24 |
| Strong push | 60.6 | 70.3 | 13 of 27 | 9 of 27 |
| Wind | 87.2 | 95.0 | 5 of 33 | 1 of 33 |
| Weight shift on request | 92.6 | 94.8 | 0 of 12 | 0 of 12 |
| Total | 85.1 | 89.7 | 18 of 120 | 10 of 120 |

Gain 4.6 points, 90 % interval 2.5 to 6.9. No skill lost. This is the first live version whose gains come from a GPU search (43 generations, 41,000 short trials, one hour for three searches together).
The wiring is that of Stand 7. Only 27 gains changed: mainly faster balance and motor cells (`pace` and `motorPace` now at their limits), and more hip response to speed and lean.
Page check: 10 s quiet, load 0.48 and 0.52, head pitch 4 degrees; request 0.7 to the right moves the load to 0.67 to 0.71.
