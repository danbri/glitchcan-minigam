# The position sensor was wrong on one leg

2 January 2027. Source: `stanceMiddle` in `src/engine/ana/ctrnn-gpu.js`.

## Fault
The sensors `forward` and `side` gave the position of the mass centre from the middle of **both feet**, also when one foot was in the air. In a one-leg
stand the lifted leg swings, and the middle moves with it. In the trace of seed 246 (stand on the right foot from 1.6 s) `side` went from +7.1 to -16.7 cm
(its limit) in 0.45 s, while the measured sideways speed stayed 0.07 to 0.28 m/s in the **positive** direction. `forward` went from -3 to -16.7 cm while the
speed was forward. So the controller corrected a fall in the wrong direction. No tuning of gains can correct this.

## Correction
When only one foot carries weight, the other foot counts at its usual place, 15.4 cm beside the standing foot. The change is gradual below 6 % of body
weight. With both feet loaded, with no foot loaded, and in the sit-up modes the value is the same as before.

## Paired check, same weights, old and new sensor
| Case | Old | New |
|---|---|---|
| 12 bodies, 4 s, pushes, wind and requests: the 11 that stand | | same hip height (1 mm) and foot load (0.01) |
| The one that falls | falls | falls |
| One leg, seed 246, `holds(980003)`: score | 5.94 | 6.44 |
| Time on one foot, right, left, right, left (s) | 0.94, 0.91, 1.20, 0.98 | 0.92, 0.87, 1.62, **2.11** |
| One leg, seed 248: score | 5.77 | 5.93 |
| Time on one foot (s) | 1.07, 0.80, 1.12, 1.11 | 1.09, 0.80, 1.15, 1.51 |

These are results without new tuning. She still falls in 5 of 6 trials of both versions. The live page has the old sensor until it is rebuilt.
The stance measure in `ana-recovery.mjs` still uses the middle of both feet.

## Searches before the correction (seeds 241 to 248, 16 to 29 generations)
Centre score, last quarter: 246 7.24, 248 7.04, 247 6.69, 244 5.83, 243 5.26, 242 5.00, 245 4.84, 241 3.53. Large step sizes (0.8 to 1.1) and start b did best.

## Next fault: the pelvis
With the corrected sensor the mass centre stays 5 to 8 cm to the side, near the ankle (7.7 cm), for about 1 s. Then the pelvis tips: the standing hip
goes from +17 to -31 degrees (its limit) and `roll` goes to its limit. When the edge guard switches off, the gluteus medius of the standing leg gets almost no command,
so the free side of the pelvis drops.

`level` in `scripts/ana-feedback-lateral.mjs` adds pelvis roll and pitch control through the standing hip, active only while the other leg is lifted. Cells 75, 89, 57, 91 (roll),
18 and 44 (pitch). Eight hand settings on `holds(980003)` scored 5.90 to 6.35 against 6.44 without it, so it must be tuned together with the other gains.
Practice `level` in `scripts/ana-arm-search.mjs` does this. Seeds 271 to 278 on GitHub and 270 here start from `cma/centre-246.json` or `centre-248.json`.

## Engine checks (2 January 2027, 14:30 UTC)
On the sources with the faster solver and the corrected sensor:

- `npm run audit:ana-direct`, browser WebGPU in software: passed, with the Lean step (`live_pulses` uses no axioms). 150 outputs, each changes the force of its own
  muscle only; leak 0, drift 0, largest sensor error 1.1e-7.
- `tests/ana-*.test.js` and `tests/holosuite*.test.js`: the same 12 failures before and after the changes. One more, "internal muscle effort enters
  the joint rows", compared the text of the old contact loop; it now checks the new loop, with one more negative case.
- Not done: hardware WebGPU, and the picture of the built page.

## Stand 6 with the corrected sensor, `dev` score
77.5 against 78.7 with the old sensor. Quiet, wind and requests are equal. Pushes of 5 to 12 N s: 1 fall in 12 against 0. Strong pushes: 6 falls in 12 in both. So
Stand 6, which was tuned with the old sensor, is not better with the new one, and the live page must not be rebuilt with it until a version tuned with the
new sensor passes the rule in [skill-score.md](skill-score.md). Data: `cma/score-sensor-dev.json`.
