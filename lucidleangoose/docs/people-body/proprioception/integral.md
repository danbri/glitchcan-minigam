# An integral term for steady forces

## Cause
A wind of 7 m/s is about 20 N on this body. Statically that moves the necessary balance point by less than 3 cm, and the feet reach 10 to 12 cm. So she
can lean against it. Stand 6 falls, and slowly: 2.4 s or more after the wind starts. The controller had position, speed and tilt terms, but no memory of a
steady error.

## Wiring
Central cells 11 (forward) and 82 (sideways), time constant 2 s, self weight 0.95. Each integrates the same error as the fast position cell (13 or
53) and adds its output to that cell. A weight request moves the target of both, so the two do not fight. Gains: `steadyFore`, `steadySide` per second, relative to the
position term. Rest values of the sensors in quiet standing: forward -0.18, side 0.01 (6 trials).

## First test, `dev` set of the [graded score](skill-score.md), Stand 6 plus the integral
| Gain per second | Total | Wind | Pushes 5 to 12 N s | Pushes 11 to 20 N s |
|---|---|---|---|---|
| 0 | 78.7 | 62.3 | 96.4 | 56.3 |
| 0.3 | 79.7 | 63.0 | 92.7 | 62.4 |
| 0.6 | 78.8 | 65.7 | 92.4 | 57.2 |
| 1 | 75.3 | 66.2 | 84.7 | 49.2 |
| 2 | 62.6 | 69.1 | 49.2 | 24.6 |

Wind improves with the gain, and pushes get worse, as expected when the damping stays the same. The guard at the edge of the foot from the one-leg work
gives at most +0.26 points on Stand 6 (`edge` 2), inside the noise.

## Search
Practice `skills` in `scripts/ana-arm-search.mjs`: 25 gains for position, speed, tilt, integral and edge together, 14 bodies in each generation, trained on
the graded score itself. Start: `cma/start-skills.json`. Seeds 251 to 258 on GitHub, 259 here. Selection and promotion as in skill-score.md.
