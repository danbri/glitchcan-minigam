# Ana's chances: a map of when she wins

Owner, 2026-12-22, verbatim: "What do we know of her chances of a win wrt her configuration position in the 3-space of
strength/rubbish/bin_height? Can we use colours and lines (like height or weather markers for lines of common altitude, or pressure) in a
threejs tsl 3D cube, with xyz markers along the edges so we can both see the engire probability density distribution at a glance plus choose an
easy vs hard setting?"

Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/ana.html, button **Her chances**.

## What is measured

- 11 strengths (50 to 150 %), 11 bin heights (0.55 to 0.80 m) and 3 amounts of rubbish (0, 1, 2): 363 settings, the full range of the sliders.
- At each setting, the practised network and the script try the same cases. A case fixes the place of the bin and the core, friction and the
  noise. The same cases are used at all settings, so a difference between two settings is not caused by different cases.
- The value is the **chance of a win** at a setting: wins divided by tries. It is not a probability density: the values do not add up to 1.
- Rubbish is a whole number, so the cube has three maps and nothing between them. Inside a map, a cubic curve joins the measured points.
- The 95 % range on the page is the Wilson interval for one measured point. The cases are shared, so errors of neighbour points are related:
  a complete map can be a little too high or too low.

## Result now (2026-12-22, network that keeps the core, 707 tries at each setting, CI run 51139229962)

The map now counts two things: **lifted** (as before) and **held**: the core is still above the rim 3 s after the lift and she stands. The step reflex is on for both controllers. Exact body sense, no tiredness.

| Rubbish | Practised: lifted, mean (lowest) | held, mean (lowest) | Script: lifted, mean | held, mean |
|---|---:|---:|---:|---:|
| 0 | 98.2 % (85 %) | 95.9 % (77 %) | 51.0 % | 40.9 % |
| 1 | 96.8 % (79 %) | 93.8 % (71 %) | 42.0 % | 33.4 % |
| 2 | 95.0 % (73 %) | 91.3 % (66 %) | 33.1 % | 26.2 % |

- The weakest place is now 150 % strength with a rim of 0.775 to 0.80 m. Before, it was 50 % strength at 0.80 m.
- She lifts 1 to 2 points less than the network before, but holds the core far more often. That network was measured for the lift only, on other cases and without the step reflex.
- The practised network falls in less than 1 % of the tries at each setting.

## Earlier result (2026-12-22, network with the new eyes, 533 tries at each setting, CI run 51106845594)

| Rubbish | Practised: mean | lowest | Script: mean | best |
|---|---:|---:|---:|---:|
| 0 | 99.0 % | 89 % | 50.5 % | 79 % |
| 1 | 98.4 % | 85 % | 42.0 % | 69 % |
| 2 | 97.3 % | 85 % | 32.3 % | 50 % |

- No setting is more than 3 points worse than in the map before.
- The weakest place is a rim of 0.80 m with 50 % strength (85 to 89 %). The most falls are 7 %, at 0.55 m with 150 % strength and two pieces of rubbish.
- The three axes are no longer hard for her. A useful map needs other axes: for example a dull and late body sense, tired muscles, dim light, more rubbish or a deeper bin.
- The practice covered all of these heights and strengths, so this is not a test of unknown conditions.
- A win is the lift. In a check on the page she dropped the core within 2 s in 21 of 82 wins. This map does not count that.
- The script wins more than before because it was tuned again on a wider range.

## Second result (2026-12-22, network of 10:18 UTC on the body with human joint limits, 339 tries at each setting, CI run 51032503774)

| Rubbish | Practised: mean | best | Script: mean | best |
|---|---:|---:|---:|---:|
| 0 | 57.3 % | 98 % | 37.1 % | 71 % |
| 1 | 49.6 % | 90 % | 28.0 % | 53 % |
| 2 | 42.4 % | 83 % | 19.4 % | 36 % |

The network, the body and the balance reflex changed together, so a difference from the first map has no single cause.

- **Weak muscles:** at 60 to 70 % strength she does not fall now. At 0.65 m without rubbish she wins 60 % and 90 % (before 0 % and 13 %).
- **High bins became worse:** at 0.80 m she wins at most 18 % (before 49 %). With 130 % strength and more she often falls there (52 to 74 %).
  At 0.75 m and 150 % strength she wins 11 % without rubbish (before 82 %). 80 of the 363 settings are more than 3 points worse than before.
- **The script** is now almost the same at all strengths, because the reflex counts on the strength that the body has.

## First result (2026-12-22, network after 3.2 hours of practice, 569 tries at each setting, CI run 51012367012)

Mean over the 121 settings of each map, and the best setting:

| Rubbish | Practised: mean | best | Script: mean | best |
|---|---:|---:|---:|---:|
| 0 | 52.1 % | 92 % | 23.1 % | 71 % |
| 1 | 41.4 % | 76 % | 17.8 % | 52 % |
| 2 | 31.4 % | 60 % | 13.1 % | 37 % |

- **Weak muscles make her fall.** At 50 to 60 % strength she always falls. At 70 % she falls in 43 to 87 % of the tries, at 80 % almost never.
  She practised only from 88 to 115 %. At 70 % the script falls less and wins more (69 % against 13 % at 0.65 m, no rubbish), so at that
  strength the fault is in her movement, not only in the body.
- **Strong muscles are not better at a low bin.** At 0.55 m and no rubbish she wins 78 % at 90 % strength and 10 % at 150 %.
- **High bins are difficult.** At 0.80 m she wins at most 49 %. She practised from 0.62 to 0.72 m.
- **Each piece of rubbish costs about 10 points** in the mean.
- At the start settings of the page the chance is 73 % (range 69 to 77 %). The earlier check with 80 bins gave 64 of 80, which was a lucky set.

The next practice should include strengths from 60 to 150 % and all bin heights of the page.

## Do it again for a new network

1. Put the network in `docs/studies/rummage/people-policy.bin` on the branch or on master.
2. Start the CI job `ana-chances` (`muscle-practice.yml`), for example 15 minutes and 10 seeds. Program: `rummage/src/bin/chance3.rs`.
3. Get `<run>-ana-chances/seed-*/chances.json` from the branch `ml/results`, then
   `node scripts/merge-chances.mjs docs/studies/rummage/ana-chances.json <files>`. The tool refuses files from different networks.
4. Raise `?v=` of `ana-chances.json` in `ana.js`. The page compares the check number of its network with the map, and says when they differ.

The drawing is `docs/studies/rummage/ana-chances.js`: three.js r180 with TSL. The lines are calculated for each pixel in the shader.
