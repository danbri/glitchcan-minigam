---
name: traffic
description: Work on the self-driving traffic of Lucid Goose (lucidleangoose/) - src/engine/traffic/ (the lane graph from road tiles, A* routes, IDM car-following, junction turns, kerbs, ranks, U-turns, hails, near/middle/far tiers and per-road counts past the loaded roads, the SDF fleets that draw them, the tools facade) and the worlds on it - #moglob's cars and cabs on Moglob's OSM road tiles (src/worlds/moglob-traffic.js) and #titancity's robotaxis on the street lines (src/worlds/robotaxis.js). ?traffic=<n>, ?cabs=<n>, ?rank=<n>. How to test behaviour in Node (overlaps, stuck cars, a pedestrian stop, a blocked lane), how to measure CPU per step, and the mistakes made (cars in junction boxes, deadlocks, kerb cars in narrow streets, plans to unreachable roads). Use when changing how cars drive, adding traffic to a world, or measuring its cost.
---

# Traffic in Lucid Goose

Design, numbers, captures and deep links: `lucidleangoose/docs/traffic-20261215.md`. The owner's brief:
"The cabs must be self driving npc cars! Our world is too big to script everything." Nothing is scripted: every
car has a goal and plans its own way. Do not add scripted paths back, and add no legacy switch
(docs/convergence-plan-20261214.md, section 3c).

## Files

| file | what |
|---|---|
| `src/engine/traffic/lanes.js` | `createLaneGraph({ side, speeds, laneWidth, median, kerb })`: directed links between nodes keyed by coordinates; `addChunk(key, roads)` and `removeChunk(key)` as tiles stream; a segment in two tiles is counted once |
| `src/engine/traffic/route.js` | `planRoute`: weighted A* (weight 1.4); `uturn`, `turnBack` (the way on is shut), `again` (goal behind the car on the same link: round the block) |
| `src/engine/traffic/traffic.js` | `createTraffic(graph, opts)`: the cars; `step(dt, eye)`, `hail`, `steer`, `add`, `stops`, `stats` |
| `src/engine/traffic/road-stream.js` | road files round the eye into the graph (radius, keep, at most 24 files) |
| `src/engine/traffic/tunnels.js` | `tunnelIndex(under.json)`: a link whose ends and middle lie on one road tunnel line of Moglob's below-ground data gets that line's levels (`level(L)`); `belowStreet` (moglob-traffic.js) keeps only levels 2 m or more under the road |
| `src/engine/traffic/traffic-dots.js` | the dots level: every car the SDF fleets do not draw (past their last distance, past their slots, or under `MIN_PX` = 3 px) as one instanced block of at least 3 px; paint by day, head/tail/sign lamps at night (`nightLit`, no haze at night) |
| `src/engine/traffic/traffic-view.js` | the SDF fleets (vehicle-sdf.js): nearest cars of each kind get the slots; `place` and `eyeAt` for a curved frame (Titan) |
| `src/engine/traffic/hails.js` | crowd people (createCharacters) hail taxis: walk to the kerb, board (hidden as indoors), set down, walk on |
| `src/engine/traffic/tools.js` | `world.traffic` for webmcp-world.js: list, locate (follow=), steer, hail |
| `src/worlds/moglob-traffic.js` | #moglob: options, the road stream, the fleets (cab, and the cab scene with car paint), contact bodies, Parkie 17 |
| `src/worlds/robotaxis.js` | #titancity: street lines of the shown blocks, robotaxis only, Parkie 04 |

## Rules that cost a day to find

- **A car never enters a junction it does not hold.** Only the first car in a lane asks; the stop line is the
  setback (widest road's half width + half a car + 0.8 m), not the node. `stats.unheld` counts violations: keep 0.
- **The swept path that decides conflicts must be the path that is drawn.** `movePath` samples the real corner
  curve; a different curve gave collisions that no rule could find.
- **A held junction is crossed the way it was granted** (`nextLink` returns `holds.out`), even after a re-plan.
- **Plan only to goals in the car's own connected part** of the network. 581 parts within 1.5 km of Canary Wharf;
  without the filter 70% of plans failed and burned the budget.
- **Kerb cars in a narrow street stay in the lane order** (`kerbClear`: the stop must clear the lane by 2.2 m). On
  Drift's 8 m streets a stopped robotaxi is still in the lane: free taxis do not stop there, a rank closes its link
  to through traffic (`noThrough`), and a car stuck 8 s behind a stopped car turns round or goes another way.
- **A U-turn needs 9.5 m clear ahead in its own lane**: the half loop swings the nose forward 4 m.
- **Drift uses every other street line** (a junction each 52 m): with one each 26 m the grid locked up.
- **Time budgets per frame are wall clock, and a search is cut into slices.** One A* over the 8,705 links round
  Canary Wharf took 1 to 6 ms; now `createSearch` (route.js) keeps its open set between frames and the planner
  (`runPlanner` in traffic.js) stops a search when `tier.planMs` is spent (the clock is read every 8 links taken,
  a slice takes at least 8). `plan()` only asks: the route comes a frame or more later, so code that needs the
  answer passes `then(ok)` (blocked() turns round in it); the route is cut to start at the car's link of the moment.
  Until then the car keeps its old route or follows its lane. Tests run with `planMs: Infinity` (every plan in
  the step that asks), so they do not depend on the machine's speed.
- **Garbage is a budget too.** Maps per search gave minor collections of 2 to 9 ms inside planner slices; the
  scratch arrays are now typed and pooled per graph. What is left over the budget (p99) is the collector paying for
  the whole step's garbage: in Node `--max-semi-space-size=128` brought the planner's p99 from 2.3 to 1.08 ms.
- **The network's parts are computed when a tile changes** (`components()` at the end of the graph handler,
  typed arrays: 1.2 to 2.4 ms for 4,842 nodes; it was 9 to 12 ms with Maps), never lazily inside the planner.
  Place snaps (`snapPlace`) are cached until the roads change: a 150 m grid search cost up to 2 ms.
- **Tunnels come from the below-ground data, not the road tiles.** The tiles have no tunnel or layer tag; the
  Limehouse Link's cars were drawn at street level, over Limehouse Basin's water. `public/moglob/under.json`
  (the same file `comp=under` draws) has the road tunnels with modelled levels in the same frame as the traffic
  (checked: 0.0 to 0.7 m off the tile lines). A car on a tunnel link has `under` and the tunnel's height; it is
  not drawn unless `world.belowGround` (compositor-view.js sets it for the below-ground layer), the street crowd
  is not an obstacle to it, and it is no contact body. The data also has covered ways at street level and
  passages under Canary Wharf's raised decks (Hertsmere Road West at 7 to 9 m): `belowStreet` leaves those.
  Overlap checks must skip pairs more than 3 m apart in height.

- **A junction box is held until the car's tail is clear of it, through short links.** Junctions joined by a link
  under 3 m (Wade's Place: 1.1 m), or under 8 m when no car can wait on it clear of both boxes, are one hub
  (`hub()`); the car asks once at the stop line for the whole way through (`hubPath`), and the swept path for the
  conflict test follows every link of it (`seqPoint`, the same corners `posAt` draws). A hold is let go by metres
  past the node (`clearHolds`), not when the car changes link: a car asking at the next junction keeps the one
  behind as `trail` (asking used to release it, and a short out-link released it at once).
- **Two lanes into one.** At a junction two cars of one approach in different lanes conflict when they go into one
  lane of the same link (`compatible`). Elsewhere (a lane drop mid-road) the cars of the lanes that become one go
  in turn by position, the lane that ends giving way on a tie (the merge block in `drive`); side by side, the one
  behind stops short of the corner.
- **What still overlaps on the real roads** (`node scripts/traffic-overlaps.mjs`, 300 cars, 600 m, 40 s, 10
  seeds: 4 to 26 events, mean 17.6, was 39.8; none within 90 m of the eye): pairs of two-way trunk lines a few
  metres apart (Castor Lane and the unnamed trunk beside it, Aspen Way where one piece was made one-way and the
  next tile's was not): lane geometry the tiles do not give. `dualCarriageways` works per tile.

- **A car the fleets do not draw was not drawn at all.** The fleets stop at `distances[2]` (520 m) and at their
  slots, so the default aerial view (7 km) drew 0 of 1,503 cars. Every such car goes to the dots level now.
  `gpu-mesh.js` darkens unlit (kind 24) materials at night and its night air takes 97 % of anything past 4.7 km:
  a lamp needs `userData.nightLit` and `material.fog = false` at night, or it vanishes. Look at a night capture,
  not only a day one.
- **Counts cannot be drawn.** A ghost is a number on a road whose tile unloaded: no geometry is left. From high
  up the roads do not stream, so every car is live; the traffic covers only the loaded roads (about 1.5 km).
- **A road tile that loads gets cars at the first density** (`graph.on`): the number of cars grows when the view
  moves. Do not take a larger `cars` count as a leak before you look there (a wrong commit message said hails).
- **Hails by driving time.** `timesTo` (reverse Dijkstra from the kerb) gives every road's time to the person;
  choose the free cab with the least, within `hailReach` (150 s). With none, a cab comes from the counts out of
  sight, else a free cab out of sight and out of reach moves: never add a car a hail (the crowd hails all the time).
  Snap the hail to the main part: a dead-end piece keeps it open for ever. `pd = -1` as the start of a maximum of
  negative scores chose nothing for an hour; start at `-Infinity`.
- **`go_to follow` and far cars.** `characters()` lists the 8 cars nearest the camera; a hailed cab streets away was
  an unknown place until `goTo` fell back to `cams.locate`. The follow pulls the view's centre onto the car; the
  aerial view's centre is 99 px above the screen centre (a view offset), so measure from the target's projection.

## Checks

    node --test --experimental-test-isolation=none tests/traffic.test.js   # behaviour (overlaps, stuck, stops)
    node scripts/traffic-bench.mjs [--counts 100,1000,5000] [--seconds 60]  # CPU a step, real roads (MOGLOB_DIR)
    node scripts/traffic-overlaps.mjs [--cars 300] [--seed 5] [--list]       # overlap events, real roads, all near
    node scripts/traffic-browser.mjs [--only street,night,aerial,pickup,titan]  # captures, draws (slow)

An overlap test uses oriented boxes 4.9 x 1.75 m (separating axes), every half second, all cars near
(`tier: { near: 3000, mid: 4000, maxNear: 5000, maxMid: 9000 }`). A density above ~15 cars a lane-km jams a grid
of 120 m blocks; that is not a bug.
