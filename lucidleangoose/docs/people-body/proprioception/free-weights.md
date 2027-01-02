# Hundreds of weights in the search, and pushes near the limit

## What the owner saw
Owner, 2 January 2027: "While stand 8 handles a certain amount of wind, a single push sends it falling unreactively forwards". He is right, and the test table hid it.
One push on a quiet body, over 0.1 s, in N s. The page default is 18 from the front. "falls" gives the smallest push in the list that ends in a fall.

| Push | Stand 7 falls from | Stand 8 falls from |
|---|---|---|
| backwards (page: front) | 12 | **15** |
| forwards (page: back) | 26 | 26 |
| to her right | 22 | 18 |
| to her left | 18 | 22 |

The speed of her mass centre is nearly stopped after 0.3 s, but she then stands with it at the edge of the foot and tips over slowly for 1 to 2 s. She takes no step.
So two things are missing: a pull back to the middle after the first brake, and a step.

## The change
1. `edges` in `scripts/ana-quick.mjs`: 14 of 24 trials push at 0.75 to 1.35 x level of the limit **in that direction** (12 backwards, 22 forwards, 16 sideways), for 4 s. Equal pushes in all directions had hidden the weak one.
2. `freeKeys` in `scripts/ana-feedback-lateral.mjs`: one weight for each pair of a balance signal and a muscle, 379 numbers more.
   Inputs: head and trunk pitch, forward speed and position, sideways tilt, position and speed, and their rates. Outputs: muscle commands of the hip, knee, ankle, trunk and shoulder.
   Four cells (`lurch`) are silent in quiet standing and start when the mass centre, moved ahead by its speed, leaves the middle. Two of them have separate weights for the right and left leg, so a step is possible. The right leg is always the one that can step.
3. `sep-CMA-ES` (`diag` in `scripts/ana-cma.mjs`): one scale for each parameter and not a full matrix, which would need far more trials. Check: 300 parameters reach their target.

Random changes of 0.02 to all 379 weights keep the score (4.3 to 4.4 against 4.6), 0.08 breaks her (2.1 to 3.4). The search starts at about 0.024.
Weights set by hand helped single pushes and lost the mixed test (1.7 against 4.6), so they are not used.

Search 382 has the same trials and only the 27 old gains. It shows if more parameters help.
