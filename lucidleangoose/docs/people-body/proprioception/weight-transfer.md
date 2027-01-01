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
