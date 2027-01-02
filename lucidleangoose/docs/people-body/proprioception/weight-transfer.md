# Weight transfer on request

Status: **works in first development trials on one body; not in the live recipe.** Started on 1 January 2027 at the owner's request, as the step between standing and stepping.

## Method

The requests `left` and `right` move the target of the sideways balance loop of [stand-3](feedback-lateral.md). There is no second controller and no joint or force command. The two intent cells become plain copies of the request (time constant 0.1 s). They act only on central cell 53, which carries the sideways position of the mass centre, through one gain, `transfer`. The ankle, hip and trunk muscles then move the body to the new target. See `transfer` in [ana-feedback-lateral.mjs](../../../scripts/ana-feedback-lateral.mjs). Recipes without this gain keep their weights.

## Trial and score

[ana-weight-transfer.mjs](../../../scripts/ana-weight-transfer.mjs): request from 2 s to 6 s, return, end at 10 s. The owner asked on 1 January 2027: "Also reward speedy response and calibration?" So the score has:

- **Speed:** `react` is the first load change of 3 points in either direction. `start` is the first lasting rise of 5 points on the requested foot. A body must first press with the other foot, so `start` is later than `react`. The project target for a first response is 0.25 s.
- **Calibration:** the wanted load share is 50 % + 40 % x request. `error` is the mean distance from it between 0.5 s after the request and its end.
- No fall, and the return to equal load.

## First result

Reference body, `transfer` 0.6 ([log](cma/transfer-probe.txt)):

| Request | Start, s | Load share | Wanted | Back at 9 to 10 s |
| --- | ---: | ---: | ---: | ---: |
| right 40 % | 0.38 | 56 % | 66 % | 48 % |
| right 70 % | 0.40 | 61 % | 78 % | 50 % |
| right 100 % | 0.40 | 69 % | 90 % | 53 % |
| left 70 % | 0.38 | 64 % | 78 % | 52 % |
| left 100 % | 0.36 | 70 % | 90 % | 53 % |

No falls, and the trunk stays upright (`up` at least 0.99). The shift increases with the request but is too small. With `transfer` 1.3 she falls after every request.

## Speed and range probes

Same body and [log](cma/transfer-probe.txt). `react` is about 0.05 s in all trials with a request time constant of 0.05 s or less. She has no modelled nerve delay in this path, so do not compare that number with human reaction times.

| Change | Start, s | 40 % | 70 % | 100 % |
| --- | ---: | --- | --- | --- |
| `transfer` 0.6, 0.03 s | 0.30 to 0.34 | 56 | 65 right, 67 left | falls |
| `transfer` 0.85, 0.03 s | 0.29 to 0.33 | 62 | falls | falls |
| `transfer` 0.7, 0.05 s, `lean` 0.6, `shift` 1.0 | 0.29 to 0.31 | 60 | 83 right, 80 left | falls |
| `transfer` 0.7, 0.05 s, `sway` 0.45 | 0.30 to 0.31 | 58 | right falls, 71 left | falls |

Values are the load share on the requested foot, 4 to 6 s. The wanted shares are 66, 78 and 90. A full request needs almost single-leg support, and she goes too far over the foot.

## Combined search

CMA-ES, seed 41, 32 gains, practice `requests` in [ana-feedback-lateral-search.mjs](../../../scripts/ana-feedback-lateral-search.mjs): on varied bodies, one push of 6 to 14 N s, one wind of 4 to 7 m/s, two requests of 30 to 60 % and two of 70 to 100 %, from 1 s to 4 s in 6 s trials. A request trial gives at most 10 points: 2 for staying up, 5 for calibration, 2 for speed (start at 0.25 s or less) and 1 for the return.

It starts when the wind search (seed 31) completes generation 8: from the centre of that search if it is better than stand-3 there, otherwise from stand-3, plus the third row above.

## Why a full request fails, and stand-4

In the trace, the first press is too strong. Her mass centre reaches the right foot at about 0.11 m/s, and the ankle is already at full command, so the foot cannot stop the body. The centre of pressure reaches only about 6 to 7 cm from the midline. A softer start is the correction, not more strength.

`transfer` 0.55 with a time constant of 0.1 s did not fall at any level on the reference body: a full request gives 70 % (right) and 73 % (left), start 0.35 and 0.32 s. [Stand-4](feedback-stand-4.json) is stand-3 with this transfer, `lean` 0.6 and `shift` 1.0.

Test rule, written before the test. Stand-4 replaces stand-3 on the live page if:

1. On the stand-3 conditions (950001 to 950005, push ladder, wind), it has no more falls than stand-3 in each of the four groups: 24 new bodies (0), 30 s (0), ladder (0 of 24), wind (9 of 24). All quiet bodies are inside the stance at the end.
2. On 12 new bodies (seeds 960001, 960002; each with one of the six requests), nobody falls, and every request moves the load to the correct foot by at least 5 points and returns to 50 % within 8 points.

## Searches on GitHub runners

From 1 January 2027, 22:22 UTC: [ana-cma.yml](../../../../.github/workflows/ana-cma.yml), run 53208777849. Seeds 51 and 52 (`requests`, first step 0.3), 53 (`requests`, 0.5), 54 (`outdoors`, 0.3). Work is shared with ChatGPT in https://github.com/danbri/glitchcan-minigam/issues/1177. The local wind search (seed 31) was stopped after generation 3 without a clear gain.

## Result of stand-4: not published

Requests passed: no fall in 12 new bodies, all loads to the correct side (at least 7 points) and back. New bodies 0 falls of 24, all in stance. 30 s trials 0 of 6. Wind 9 of 24, the same as stand-3. **The push ladder had 2 falls of 24** (12 N s backward and backward-left). Stand-3 had none, so stand-4 fails condition 1. Data: [held-out](cma/stand-4-heldout.json), [wind](cma/stand-4-wind.json). The likely cause is the changed `lean` and `shift`, because the request cells are silent in these trials.

## Stand-5

[Stand-5](feedback-stand-5.json) keeps every balance gain of stand-3 and adds only `transfer` 0.6 with a time constant of 0.1 s. Same rule, with new bodies for the requests (seeds 960003 and 960004) and for condition 1 the same conditions as stand-3.

## Result of stand-5: not published

One fall in the ladder (12 N s backward), one fall in 12 requests (right, 100 %). Everything else passed ([held-out](cma/stand-5-heldout.json), [wind](cma/stand-5-wind.json)). The balance gains were unchanged, but the two intent cells had a small constant effect on other cells, and the new wiring removed it.

## Stand-6

With `rest`, a rewired cell leaves its mean activity in quiet standing behind as a fixed offset ([rest-cells.json](rest-cells.json); the variation of these cells is 0.01 or less). [Stand-6](feedback-stand-6.json) has `transfer` 0.55. Same rule; new bodies for the requests: seeds 960005 and 960006.

## Result of stand-6: published, 1 January 2027

| Group | Stand-3 falls | Stand-6 falls |
| --- | ---: | ---: |
| 24 new bodies, 10 s | 0 | 0 |
| 6 bodies, 30 s | 0 | 0 |
| Push ladder, 24 trials to 12 N s | 0 | 0 |
| Wind, 24 trials, 3 / 5 / 7 m/s | 0 / 1 / 8 | 0 / 1 / 8 |
| 12 bodies with a request | no response | 0 |

One pushed body (12 N s backward) was up but outside the strict stance at 6 s. On request the load moves to the correct foot: 40 % gives 55, 70 % gives 61 to 63, 100 % gives 67 to 68. So direction and order are correct, but the size is well below the wanted values (66, 78, 90), and a full request is not a one-leg stance. In the built page a full `right` request gives 66 %. Data: [held-out](cma/stand-6-heldout.json), [wind](cma/stand-6-wind.json), [picture](cma/stand-6.png).

## Combined search, seeds 51 to 53: not promoted yet

Nine to thirteen generations on GitHub runners ([centres](cma/centres-51-53.json)). Development comparison on 18 new trials of the same practice (seeds 99001 to 99003):

| Setting | Score | Strict hold, s | Falls | Start, s | Size error | Head tilt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Stand-6 | 7.46 | **5.29** | **1** | 0.38 | 0.139 | **7.9** |
| Seed 51 | 7.58 | 4.20 | 2 | 0.29 | 0.104 | 15.6 |
| Seed 52 | 7.84 | 3.56 | 2 | 0.28 | **0.068** | 8.8 |
| Seed 53 | 7.88 | 3.80 | 2 | 0.33 | 0.074 | 13.6 |
| Mean of the three | **7.99** | 3.93 | 2 | 0.29 | 0.074 | 12.0 |

The reward for speed and calibration works: requests start about 0.1 s earlier and the size error is halved. But the new centres lose strict stance, and one large request falls. They would not pass the promotion rule, so stand-6 stays live.
