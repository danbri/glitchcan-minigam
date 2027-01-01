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
