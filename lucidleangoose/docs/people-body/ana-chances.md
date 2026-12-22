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

## Do it again for a new network

1. Put the network in `docs/studies/rummage/ana-policy.bin` on master.
2. Start the CI job `ana-chances` (`muscle-practice.yml`), for example 15 minutes and 10 seeds. Program: `rummage/src/bin/chance3.rs`.
3. Get `<run>-ana-chances/seed-*/chances.json` from the branch `ml/results`, then
   `node scripts/merge-chances.mjs docs/studies/rummage/ana-chances.json <files>`. The tool refuses files from different networks.
4. Raise `?v=` of `ana-chances.json` in `ana.js`. The page compares the check number of its network with the map, and says when they differ.

The drawing is `docs/studies/rummage/ana-chances.js`: three.js r180 with TSL. The lines are calculated for each pixel in the shader.
