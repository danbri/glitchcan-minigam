# Short trials that reward the first correction

Owner, 2 January 2027: "while we are still establishing the most basic primitive sensorimotor coordination capabilities it doesn't mayke sense to focus on
v long lived sessions. Our scoring could empasise instant wobble-correction responses [...] right now we want muscle and sensor beurons with fast paths to reality and crude intent."

Tool: `scripts/ana-quick.mjs`. A trial is 2.4 s with an event at 0.5 to 0.9 s. One candidate gets 24 different situations for the cost of six trials of 9.6 s.
A body that only stands gets no points for that.

| Trial | Points, 0 to 10 |
|---|---|
| Push, 3 to 12 N s, and strong push, 11 to 18 N s | 6 for a small area of the deviation in 1.3 s, 4 for a short half time: the time until the deviation stays below half of the push |
| Wind, 3 to 7 m/s | Small deviation |
| Shift of weight | From 0.15 s after the request: foot load near the requested share |
| Lift of one foot | From 0.15 s after the request: no load on the other foot, mass centre above the standing foot |
| Quiet | Low speed |

Deviation: the mass centre, moved ahead by its speed times sqrt(height/g), against its mean in the 0.1 s before the event. A push moves this point at
once, and it returns only when muscles act. The score is 80 % mean and 20 % mean of the worst quarter. 256 fixed body variants, shared by all generations.

Limit: a body can react fast and fall after 2.4 s. So a winner must also pass the long score in `skill-score.md` before it goes live.

## First result: the network was slow, and the long score did not show it
Two new gains shorten time constants: `pace` for the sensory cells of the recipe (21 ms to about 13 ms) and `motorPace` for leg and trunk motor cells (about 29 ms to 14 ms).
The delay of the muscles does not change. Seed 983001, 24 bodies:

| Recipe | Score | Half time after a push | Push | Strong push |
|---|---|---|---|---|
| Stand 6 | 2.79 | 1.20 s | 1.31 | 1.70 |
| Balance search 252 | 3.21 | 1.15 s | 2.20 | 1.48 |
| 252 with faster sensory cells | 3.75 | 0.94 s | 3.16 | 2.44 |
| 252 with faster motor cells | 4.16 | 0.91 s | 3.63 | 3.36 |
| 252 with both | 4.90 | 0.70 s | 4.76 | 4.46 |

## First L4 searches, and why the score changed
Seeds 321 and 322 went from 4.9 to about 8.2 points in 40 generations. In the long test (`dev`) they lost to their own start: 64.8 and 74.9 against 87.3. They corrected fast and then did not settle.
So trials are now 3.2 s long and the points of each body are multiplied by 0.4 + 0.6 x calm. Calm is measured over the last 0.5 s: low speed, low spin, upright trunk. Half of the requests also end
in the trial, so she must come back to both feet. With the new score the order agrees with the long test (seed 983001): start-quick 4.75, centre 322 4.01, Stand 6 2.57.
Searches 341, 342 (two feet) and 351 (one leg) use it.
