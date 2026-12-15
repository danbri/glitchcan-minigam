---
name: goose-crowds
description: Work on the people of Lucid Goose (lucidleangoose/) — the shared character module src/engine/characters/ (gait, minds, crowd, XPBD, bodies) and the crowds built on it - Drift City's district round the eye (src/worlds/titan-crowd.js, #titancity), the street loops of Squibb's patrol, Crumble's walk and the Moglob street (src/worlds/street-crowd.js), the lantern market. Levels of detail from full bodies to dots, the near-band budget and cap per device tier, ?crowd=<n>, the crowd stats in list_characters, how to measure CPU (Node, not the software-rendered page), and the mistakes made getting to thousands of people. Use when adding people to a world, changing LOD, budgets or bodies, or measuring crowd cost.
---

# Crowds in Lucid Goose

Design and numbers: `lucidleangoose/docs/characters-20261215.md` (section 10 for the crowds). This file is the
lessons.

## Shape

- One module, `src/engine/characters/`. A world gives places (`home`, `work`, `stall`, `bench`, `spot`), a
  `groundAt`, a clock, and optionally `route(x0, z0, x1, z1)` (waypoints), `start(k, r)` (spawn points) and, each
  frame, `movers` (big bodies: Squibb, Crumble) to `system.update(dt, { eye, personBody, movers })`.
- There is no old/new switch. The owner (2026-12-15): "crumble=old switch ... more and more hardcoded cruft".
  Compare with a build of an earlier commit, never with a runtime flag. A count (`?crowd=<n>`) is fine.
- Levels: near (full pose, feet on ground, XPBD hem and bag, avoidance), mid (full pose, 7 low capsules drawn),
  far (one low capsule and a head, moves every 4th frame, no avoidance), dot (8-triangle form, moves every 16th
  frame, LOD rechecked every 4th), hidden. Five people draws whatever the count.
- The budget (`lod.budgetMs`) and the cap (`lod.maxBand`) act on the near band only: `stats.bandMs` = poses +
  secondary physics + contacts. Far and dot people are a fixed cost per person; rings cannot shrink it.
  When near + mid passes `maxBand` the rings go at once to sqrt(maxBand / n) of their size.

## Mistakes already made (do not repeat)

- Straight lines on a street grid walk through buildings. Drift City people walk the pavement lines
  (`pavementRoute`); street loops walk the loop's pavement on the walker's left (`loopRouteOf`).
- Spawning anywhere in the bounds puts people inside buildings and far from the eye: spawn on spots, most near
  the eye (`start`).
- Drift's neon-strip blocks have two homes for hundreds of people: everyone friends with everyone and two doors.
  Mixed-use homes over every third workplace when a block has fewer than four homes.
- `friends` built by comparing every pair: 1.6 s to create 5,000 people. Group by home and work.
- `Math.hypot` with three arguments in a per-person loop is slow in V8; use `Math.sqrt`.
- Calling `mind.live` for every person every frame; accumulate game time and apply it when the mind thinks.
  Keep the mind cursor advancing by the number that thought: advancing it by the number scanned changed who
  decides when, and a minds test (workers at work) failed.
- The engine's WebGPU path does not draw three.js `Points` (only splats): far "dots" are an instanced mesh.
- Page CPU numbers from the headless software renderer are 20 to 60 times the Node numbers (frames seconds
  apart, a cold JIT, 4 loaded cores). The steady cost is `node scripts/crowds-cpu.mjs`; the page script
  `scripts/crowds-browser.mjs` is for draws, triangles, captures and that nothing breaks.
- Rebuilding Drift City's district (the eye left the middle block) takes about 0.5 s at 2,000 people in the
  headless page: a hitch. Not yet spread over frames.
