# Shared characters: gait, motion, physics and minds for every world (2026-12-15)

Owner, about the original night market (https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1):
"Original night market was a thing of beauty! ... Issues with it are -perf -art and content entangled with adhoc one
off engine - no physics - all animations are identical loops of loops -no real characters". Earlier, about Crumble:
"terribly modeled, animated ... We can do better!" Priority: performance, beauty, ease of use.

This work is the engine part of three of those issues: varied motion, physics, real characters. It is one module,
`src/engine/characters/`, that any world mounts; it is not a part of one world. The demo is a lantern market in
Jubilee Park, Canary Wharf, in the `#london` world. It does not use Crumble's meshes (the owner rejected them).

- Demo (live after the next rebuild of `app/`; this work does not rebuild it):
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market
- At night: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market&night
- 400 people: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=400&view=market
- Goals from tools only (the agent brain): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=50&view=market&charbrain=agent
- Morning (workers go in at the tower doors): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market&charhour=8.5

Options (in the hash query of `#london`): `chars=<n>` (0 to 600; 0 is the stalls with nobody), `charbrain=rules|agent`,
`charhour=<0..24>` (the start hour, default 19), `charrate=<game hours a real minute>` (default 1). `set_time` sets
the hour from its instant (Europe/London wall clock) or from a look (night 21:00, day 13:00).

![The lantern market: the Market view by day, and a street-level eye in a lane at night](img/characters-market-20261215.jpg)

## 1. Files and interfaces

| File | What it is | three.js |
| --- | --- | --- |
| `src/engine/characters/gait.js` | The pose function: `bodyParams(seed, {age, build, mood})`, `poseInto(out, body, state)`, `cycleLength`, `footSkate`, `JOINTS` (18), `BONES` (14) | no |
| `src/engine/characters/system.js` | `createCharacters({count, seed, places, groundAt, hourAt or startHour + hoursPerSecond, brain, lod})`: motion, level of detail, the budget, goals, the tool surface; `placeIndex(list, bounds)` | no |
| `src/engine/characters/crowd.js` | `Crowd`: people as upright capsules, statics (boxes, circles), the person, bump events; a counting-sort grid | no |
| `src/engine/characters/xpbd.js` | `Xpbd`: a typed-array XPBD particle solver (anchors, links with compliance, ground, static boxes, friction, sleeping) | no |
| `src/engine/characters/mind.js` | `identity`, `dutyAt` (schedules), `Mind` (needs, goals by utility, memory) | no |
| `src/engine/characters/body.js` | `createBodies(system)`: the default body, two instanced draws (limbs, heads) plus lanterns and goods | yes |
| `src/worlds/lantern-market.js` | The demo: `marketOptions`, `marketPlaces` (pure data), `mountLanternMarket(world, options)` | yes |
| `src/worlds/london.js` | 3 lines: mount the market when `?chars=` is in the hash | |
| `src/engine/webmcp-world.js` | `list_characters`, `steer_character` (new `goal`) and follow cameras read `world.characterSystem` | |
| `tests/characters.test.js` | 13 tests | |
| `scripts/characters-cpu.mjs` | The CPU measurement of section 7 (Node, no GPU) | |

The layers, so that a world can change one without the others:

- **Body**: anything that reads the world pose of each person, `people[i].world` (18 joints, metres, the world's
  local frame) and `people[i].lod`. The default body draws capsules and spheres. An SDF figure (as Drift's
  `pedHuman`), a rigged splat or a skinned mesh can read the same joints; none is written yet.
- **Skeleton / pose**: `poseInto` writes 18 joints in the character's frame (+Z forward, +Y up, +X its left).
- **Motion**: speed and heading with limits, the gait phase, state weights (walk, sit, talk, browse), look, lean.
- **Physics**: `Crowd` for bodies, `Xpbd` for hems, bags, lanterns and goods.
- **Mind**: identity, schedule, needs, goals, memory, reactions; a brain (`rules` or `agent`) chooses goals.

A world gives three things: `groundAt(x, z)` (metres), places, and a clock (`hourAt(t)`, or a start hour and a
rate). Places are plain data: `{ id, kind: 'home' | 'work' | 'stall' | 'bench', x, z, face, door, front, back,
seat, box, counter, lanterns, props }`. A `door` place takes a person indoors (hidden, no cost); a stall has a front
(for customers), a back (for its stallholder), a collision box, a counter top for goods, lanterns on a line.

## 2. Motion: varied, not identical loops

- **Per person** (`bodyParams`): height (children 1.05 to 1.5 m, adults 1.52 to 1.88 m), build, leg proportions,
  preferred pace (0.8 to 1.6 m/s), stride in leg lengths, stance fraction, foot lift, bounce, side sway, arm swing
  and a left/right difference, forward posture (elders stoop), head carriage, hip twist, a phase offset. Age and mood
  change them: a bright mood walks faster and bouncier with the head up; a low mood slower, head down.
- **Planted feet**: the phase advances with distance walked (`speed dt / cycleLength(speed)`), and a stance foot
  moves back by exactly the root's travel, so it holds still on the ground. Measured (`footSkate`, test 1): under
  0.06 m/s at 0.5 to 1.4 times the pace for 15 bodies (ages 8 to 85), against 0.9 to 1.6 m/s of walking. A first
  version skated up to 0.7 m/s at fast paces, because the leg was too short to reach both ends of the stance and
  the two-bone solver pulled the ankle in; the pelvis now drops to the height the leg can reach.
- **Ground**: each foot of a near person is placed on `groundAt` under that foot (test 5: on a 15% slope both ankles
  stand the same height over their own ground).
- **Start, stop, turn**: speed changes at most 1.1 to 2.2 m/s² (lighter people start faster); heading turns at most
  3.2 rad/s walking, 2.2 standing, slower at speed; a sharp turn slows the person (`cos²` of the heading error); the
  torso leans forward when speeding up and into turns. Test 6 checks the limits.
- **Idle behaviour**: standing (weight shift, breathing, looking about with two slow sines per person), talking in
  pairs (facing, hand gestures, nods), browsing at a stall (lean, a hand to the counter), working behind a stall
  (part of the talk gestures), sitting on a bench. Look: at whoever bumped them, at the person within 3.5 m, at the
  partner, else about.
- **No two alike**: two slow noises per person bend the walking line and the pace (6%); minds think at random
  intervals (1.5 to 3.5 s); goals pick random stalls and benches. Test 4: gait phases of walkers spread with a
  standard deviation over 0.2 of a cycle.
- **No pops**: every state is a weight with a time constant (walk 8/s, sit 2.5/s, talk 3/s, browse 3/s); test 3
  checks that a 1% change of any weight moves no joint more than 1.5 cm.

![Six bodies walking (six phases of a cycle), talking, browsing and sitting: side view, forward to the right](img/characters-poses-20261215.jpg)

## 3. Physics

- **Bodies** (`crowd.js`): each person is an upright capsule (radius 0.19 to 0.3 m by build); overlaps are
  resolved by mass (two passes a frame); stalls and walls are static boxes; the person (the eye, when it is within
  2.4 m of the ground) is a 0.3 m capsule of infinite mass that pushes people aside. A contact that closes faster
  than 0.5 m/s is a bump: a stumble (a damped spring on the pelvis and torso), a look at the other, a memory,
  a shake of the bag and hem; a second bump from the same one within 20 s lowers the mood. Walking into a stall
  shakes its lanterns and can knock its goods off. A person held back by others slows down rather than pushing on,
  and gives up a goal after 8 s without getting 0.5 m nearer.
- **Secondary motion** (`xpbd.js`): XPBD as in `lucid/core/physics/xpbd.js` (Macklin, Müller and Chentanez 2016),
  rewritten on typed arrays with a fixed capacity, four substeps of one iteration (the small-steps form), kinematic
  anchors, ground, static boxes, position-based friction and sleeping. Near people get a coat hem (a particle hung
  from the chest, kept off the legs) and a bag (hung from the shoulder) from a pool of 48 slots; lanterns hang on
  strings from the stall lines; goods lie on the counters, fall when knocked, roll, settle and sleep; a stallholder
  puts fallen goods back after 20 s. Test 8 checks string length (under 1 cm error), settling and sleeping.
- `lucid/core/physics/xpbd.js` itself is not imported: it allocates an object per particle and per step, and has no
  anchors that move, no sleeping and no static boxes. The algorithm is the same.
- Not done: ragdolls, cloth meshes, props that people pick up and carry, people sitting down on the ground after a
  hard push.

## 4. Characters with a life

- **Identity** (`identity`): a role (stallholder, worker, resident, elder, child), an age, temperament (sociable,
  patient, curious), a base mood, a shift of the day (up to 45 minutes earlier or later), an appetite. No names, no
  addresses (Drift's rule; the label is the role and a number, `worker 44`). A home and a work place by place id;
  in the demo a home is a park gate they leave by, a work place a door of a tower to the north (by its map
  footprint, not a real tenant). Children walk with a grown-up of the same home. Friends: people of the same home or
  work place.
- **Schedule** (`dutyAt`): stallholders 16:30 to 00:30 at the stall, home 01:00 to 10:00; workers 09:00 to 17:00 at
  work, home 23:00 to 07:00; elders and children home earlier. The hour comes from the world clock.
- **Needs**: hunger (rises about 0.16 a game hour), rest, company. **Goals by utility** every 1.5 to 3.5 s: home,
  work, eat (a stall, then hunger 0 and a memory "ate"), browse, sit (a bench), wander, follow (children), talk
  (two friends who meet stop and talk 8 to 26 s). **Memory**: the last 8 events (bumped by, saw the person, talked
  with, ate at, gave up, was asked, said a line, put the goods back). **Reactions**: look at a bump or at the person,
  stumble, step round the person and others, lower mood after repeated bumps, mood drifts back to base.
- **Agent control**: `list_characters` and `steer_character` (docs/webmcp-20261214.md). New: `goal` (home, work, eat,
  browse, sit, wander, wait, `talk:<id>`, `follow:<id>`, `place:<id>`, `eat:<stall id>`, `sit:<bench id>`), lasting
  until done (30 s to 5 min) and shown with `from: "agent"`. `?charbrain=agent` turns off the rule goals: people wait
  until a tool gives a goal, so an AI brain outside the page (an agent calling the WebMCP tools) decides what each
  does. No network calls from the page and no keys. In code, `system.steer(id, packet)` is the same surface.
- Example, from the page console or an agent:

```js
const { characters } = await lucidGoose.tools.call('list_characters')
await lucidGoose.tools.call('steer_character', { id: characters[0].id, goal: 'talk:' + characters[1].id, say: 'Pears again?' })
await lucidGoose.tools.call('create_camera', { purpose: 'inset', follows: characters[0].id })
```

## 5. Level of detail and the budget

| Ring (default) | What runs | Drawn as |
| --- | --- | --- |
| near, under 14 m | motion, crowd, full pose with a ground sample under each foot, hem and bag physics | 14 bones + coat + bag, head and hair |
| mid, under 55 m | motion, crowd, full pose (every other frame past 33 m), ground at the root | 14 bones + coat + bag, head and hair |
| far, under 220 m | motion every 4th frame (with 4 times the step), statics only, no pose | one capsule and a head |
| hidden | as far | nothing |
| indoors | nothing | nothing |

A CPU budget (default 2.5 ms a frame for all characters) shrinks the near and mid rings by 3% a frame while the
smoothed cost is over it, and grows them back by 1% a frame under 60% of it; one slow frame is clipped at twice the
budget first. Draws: two for people (limbs, heads), two for lanterns and goods, three for the stalls.

## 6. The demo: a lantern market in Jubilee Park

`src/worlds/lantern-market.js`: 54 stalls in two lanes (two rows each, 4.2 m apart, a few gaps), each with a counter,
four posts, an awning, a line with two lanterns and three goods; 7 benches between the lanes; 6 gates and 2 tower
doors. The open part of the park (x 27 to 103 m, z 137 to 185 m in the London model's local metres, OSM park 36 of
`public/london/map.json`; the ground at 3.89 m). A Market viewpoint (`view=market`).

## 7. Measurements

All in this container: 4 cores shared with other sessions (load average 30 to 35 during the runs), Chromium headless
shell 1243 with Dawn on SwiftShader. **Relative numbers only; nothing here is a Quest 3 number.**

CPU of the character system alone (`node scripts/characters-cpu.mjs`, Node 22, 72 Hz steps, 30 s measured after
10 s; ms a frame; median, p95, then the mean split):

| People | Eye | median | p95 | minds | crowd | pose | physics | near / mid / far | rings (m) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 50 | Market view | 0.46 | 8.4 | 0.03 | 0.32 | 0.45 | 0.45 | 0 / 38 / 12 | 14 / 55 |
| 50 | street | 0.44 | 8.1 | 0.02 | 0.16 | 0.54 | 0.33 | 7 / 42 / 1 | 14 / 55 |
| 150 | Market view | 0.98 | 8.2 | 0.03 | 0.41 | 0.69 | 0.53 | 0 / 104 / 46 | 14 / 55 |
| 150 | street | 1.38 | 5.4 | 0.02 | 0.37 | 0.69 | 0.42 | 9 / 80 / 61 | 7 / 28 |
| 400 | Market view | 1.12 | 5.9 | 0.07 | 0.48 | 0.62 | 0.56 | 0 / 0 / 400 | 4 / 16 |
| 400 | street | 2.86 | 7.9 | 0.08 | 0.85 | 0.98 | 0.61 | 4 / 119 / 277 | 4 / 15 |

The p95 and max values follow the machine's load (other sessions running browsers on the same 4 cores): an earlier
run of a similar crowd in this session, at a lower load, gave a p95 of 3 to 4 ms. Not verified on a quiet machine. At 400 people the budget shrinks the rings to 4 and 15 m, so from the Market
view everyone is far (one capsule each). On a Quest 3 the frame is 11.1 to 13.9 ms (90 to 72 Hz) for everything;
2.5 ms for the characters is the default budget, and the rings do what they must to keep it.

### 7a. In the page

`?offscreen&gputime=split#london?chars=N&view=market`, 480 x 300, 8 frames after the first, medians (ms), the build
of commit 7d62b554 without its last three small fixes (anchors that sleep, the clipped budget estimate, goods put
back). GPU times are SwiftShader's timestamps on the CPU, at a load average of about 31:

| People | frame work (CPU) | characters (CPU) | GPU submit | GPU scene | drawn: limbs, heads | near / mid / far |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 67 | 0.6 | 12,425 | 8,475 | 0, 0 | 0 / 0 / 0 |
| 50 | 63 | 21.7 | 13,192 | 9,116 | 345, 71 | 0 / 21 / 29 |
| 150 | 103 | 34.3 | 11,566 | 7,864 | 888, 202 | 0 / 52 / 98 |
| 400 | 136 | 57.2 | 14,433 | 9,788 | 2,108, 521 | 0 / 121 / 279 |

What these show: the GPU time of the view is the London model's (8 to 10 s a frame in software, the same with 0 or
400 people, within the noise); the characters add two instanced draws. The characters' CPU time in the page is 20 to
60 times the Node time for the same crowd: each page frame came 5 to 10 s apart (`dt` is clipped to 0.1 s), the
JavaScript ran between SwiftShader's raster threads on 4 loaded cores, and 8 frames are not enough to warm the JIT.
These page numbers are not a cost estimate; the Node table above is the CPU cost, and a device run is needed for both.

The bench harness scenarios `chars-0`, `chars-50`,
`chars-150` and `chars-400` (`src/bench/scenarios.json`, the Market view, 20 s) are added for a headset or a laptop.
In this container they recorded **0 frames** in 20 s for all three runs that finished: the software renderer drew
the `#london` Market view at about one frame in 5 to 10 s under the machine's load. Run them on a device:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?bench=chars-150#london?chars=150&view=market and
the same with `&gputime=split` before the `#`.

## 8. Titan city: the hook for `?chars=v2`

**Done and superseded (2026-12-15):** section 10. The flag is gone; what follows is the plan as it was.

Not wired. `#titancity` is being changed by the Titan work now (levels of detail, chunked batches, fading walkers:
e132bdd8), and its walkers stand on the globe frame of Titan (`onSphere`, `tiltAt`), streamed by block. The clean
hook, about 25 lines in `titan-city.js`, for whoever owns it:

1. When `?chars=v2`: do not create the `walkers` InstancedMesh; instead build places from the blocks drawn in
   detail: homes and work places from `placesOf(plan.lots)` (titan-people.js) as `door` places at the lot's street
   front, stalls from the plan's market rows (the tea stalls: their positions, a front toward the plaza, a box).
2. `createCharacters({ places, groundAt: (x, z) => heightAt(mx + x, mz + z) - heightAt(mx, mz), hourAt: titan-utc
   to the settlers' day })` in a local tangent frame at the district centre (mx, mz): a `Group` at
   `onSphere(mx, mz, heightAt(mx, mz))` with the quaternion `tiltAt(mx, mz)` and scale `SCALE`, holding
   `createBodies(system).root`. Across 600 m the sphere drops 7 cm from that plane; a per-person correction of
   `(x² + z²) / 2R` on `p.y` removes it.
3. Each frame: `system.update(dt, { eye })` with the eye in that local frame; `bodies.update()`.
4. `world.characterSystem = { characters, find, steer, head }` as in `lantern-market.js`; the tools then serve
   the Titan people, and the Titan `characters()` and `locate` stay for `?chars` off.
5. Titan gravity is a seventh of Earth's: `bodyParams` would take a `gravity` factor (longer flight phase, slower
   cadence, Drift's "crouch and float"); not done.

## 9. Not verified

- No headset run. No GPU number for the characters in this container (section 7).
- The demo was seen in two captures (above); the motion in the page was not watched at a real frame rate (the
  page drew one frame in 5 to 10 s). Gait, blending, collisions and minds were checked in Node (tests, the pose
  sheet), not by eye in motion.
- `#moglob?chars=...` also mounts the market (Moglob builds on `london()`); not looked at.
- The bodies are capsules and spheres: an engine placeholder, not the art. Faces, hands, clothes, hair styles,
  and the look of the stalls are for the art work.
- Sound (footsteps, voices) and speech bubbles: `say` is kept in the mind and reported by `list_characters`, not
  shown or spoken.
- XR: the person capsule uses the flat camera's position; in XR the head pose is not yet the person body.

## 10. Crowds and patrols in every world on the shared module (2026-12-15)

Owner, 2026-12-15, verbatim: "Why are drift crowds and canary wharf patrols not ising rhe crowd physics recently
demod?", then "I want to see thousands of chars reusing all levels of definition prodxictovely", then "crumble=old
switch ... more and more hardcoded cruft". So the shared module is now the only code that walks people in
`#titancity`, `#patrol`, `#crumble` and `#moglob`. There is **no old/new switch**: `?chars=v2` is gone and there is
no `?chars=v1`. The "before" in this section is a build of commit **9e703dd7** (origin/master before this work),
measured with the same script (`scripts/crowds-browser.mjs --before <dist>`).

Lessons and mistakes: the `goose-crowds` skill (`lucidleangoose/skills/goose-crowds/SKILL.md`).

### 10.1 Survey: what walked where, before (commit 9e703dd7)

| World (route) | What drove the people | What it lacked |
| --- | --- | --- |
| `#titancity` (Drift City on the engine) | `titan-people.js` timetables (`walkerAt`: home to work by the clock, along the block's street) and the market strollers (fixed loops round the stalls) in `titan-city.js`, drawn as one baked `InstancedMesh` of up to 320 walkers with a bob; `?chars=v2` (opt-in) put the shared module on one block | collisions, avoidance, a pose (legs did not step), secondary motion, minds (no needs, no friends, no reaction), varied gait; every walker of a kind moved the same way; no LOD beyond the fader; only near blocks |
| `#expedition` (the old Drift page in the engine) | WGSL walkers (`pedQ`) in the field shader | everything above; it is to be retired, so it is not changed |
| `#patrol` (Squibb's patrol round Jubilee Park) | Squibb alone on `patrolRoute` (`src/patrol-route.js`); nobody else walked | people; the park and the wharf were empty |
| `#crumble` (Crumble's walk) | Crumble alone on the same route | people |
| `#moglob` (street view, Moglob's road loop) | Crumble and Bramble on `walkingLoop`, the cabs; `list_characters` / `steer_character` saw those two and the cabs | people on the pavements |
| `#london?chars=N` (lantern market) | the shared module (sections 1 to 7) | nothing new; unchanged |
| `#london` (default) | wildlife (fox, gulls, swifts) | not people; unchanged |
| `#drift` | the Drift WGSL page | not changed by this work |

### 10.2 After: the shared module everywhere

- **`#titancity`**: `src/worlds/titan-crowd.js` mounts one character system on a **district** round the eye's block:
  3 x 3 blocks, 5 x 5 when the count is over 900 (the whole near radius of detailed blocks), in a local tangent frame
  of the sphere (`onSphere`, `tiltAt`). Homes and workplaces are the lots' doors on the pavement (`placesOf` plans;
  mixed-use homes when a block has fewer than 4); stalls and aisle spots come from the markets; people walk the
  pavement lines of the street grid (`pavementRoute`), not through buildings. The district is built again when the
  eye (under 150 m) leaves the middle block, at most every 2 s; it sleeps when the eye is far away. About 200
  people start near the eye. The world clock's look sets the hour (night 21:00, dusk 19:00, day 13:00), and the
  minds' schedules (home, work, the market, friends) run from it. The old walkers, strollers, the walker
  `InstancedMesh`, `?chars=v2`, `titanCity.people/characters/locate` are deleted. Residents for the city graph
  (`cityGraph`) are kept: they are data, not walkers.
- **`#patrol` and `#crumble`**: `src/worlds/street-crowd.js` (`wharfCrowd`) puts people on a loop of the patrol route
  (both pavements, 4.5 m off the line; homes and workplaces are doors along it; spots to wander to). Squibb (r 1.8 m,
  not while in flight) or Crumble (r 3 m) is a **mover**: people step aside, are pushed out of it, bump, and turn
  to watch it within 6 to 10 m.
- **`#moglob`**: the same street crowd on Moglob's road loop, feet on the terrain (`roadY`, the world's
  `groundAt`), with Crumble as the mover.
- **Tools**: `list_characters` and `steer_character` keep their names and arguments; they serve the crowd's people
  in all these worlds (as in the lantern market), and `list_characters` adds `crowd`: the stats (people, levels,
  rings, CPU ms, budget, draws by level).
- **Count**: `?crowd=<n>` (0 to 20,000) in the hash query; `?crowd=0` or `?people=0` is nobody.

#### Levels of definition (one definition per kind, one simulation state)

| Level | What runs | Drawn as | Draw |
| --- | --- | --- | --- |
| near | motion, avoidance, full pose with feet on the ground, XPBD hem and bag, gaze | 14 bones + coat + bag, head and hair | limbs, heads |
| mid | motion, avoidance, full pose (every other frame past 30 m) | 7 low-poly capsules (torso, arms, thighs, shins) and a low head | low limbs, low heads |
| far | motion every 4th frame, no avoidance, LOD checked every 2nd frame | one low capsule and a low head | low limbs, low heads |
| dot | motion every 16th frame, LOD checked every 4th frame, the bob from the gait phase | an 8-triangle form in the clothes colour, person-sized | dots |
| hidden / indoors | motion as dot / nothing | nothing | none |

Five draws for all the people, whatever the count. Every level reads the same person (position, heading, gait
phase, colours, the mind); a level change does not reset anything. The rings are distances from the eye in 3D, so
an aerial eye sees dots. The sizes and colours of each level match the next, so a change is small, but there is no
cross-fade (10.5).

#### Budget and tiers

The budget acts on the **near band** (`stats.bandMs`: poses, secondary physics and contacts of near and mid
people). Far and dot people cost a fixed amount each that the rings cannot change. `maxBand` caps near + mid; over
it the rings shrink at once to sqrt(maxBand / n) of their size, then by 3% a frame while the band is over budget,
and grow by 1% a frame under 60% of it.

| Tier | Drift City people | street people | near / mid / far / dot rings (m) | band budget | XPBD people | max near + mid |
| --- | --- | --- | --- | --- | --- | --- |
| desktop | 2,000 (5 x 5 blocks) | 1,000 | 14 / 50 / 160 / 1,500 | 2.5 ms | 32 | 300 |
| quest | 800 (5 x 5) | 500 | 10 / 35 / 120 / 900 | 1.5 ms | 16 | 80 |
| phone, `?lite` | 500 (3 x 3) | 300 | 8 / 30 / 100 / 700 | 1.2 ms | 12 | 50 |

The strict CPU figure for the whole crowd on a desktop at 2,000 people is the Node median in 10.3 (about 1 ms at a
street eye on this loaded machine). On a Quest 3 the frame is 11.1 to 13.9 ms; the quest tier is set so the crowd
takes under 1.5 ms of it. That is a target from the Node numbers, **not a headset measurement**.

### 10.3 Measurements

All in this container: 4 cores shared with other sessions (load average 5 to 30 during the runs), Chromium
headless shell 1243 with Dawn on SwiftShader. **Relative numbers only; nothing here is a Quest 3 or phone number.**

**CPU of the crowd (the steady cost).** `node scripts/crowds-cpu.mjs`, Node 22, 72 Hz steps, 30 s measured after
10 s, load average 8 to 5. Drift City is the 5 x 5 district round the night market; "street" is a 1.2 km loop as
Moglob's. ms a frame for the whole crowd (minds, motion, LOD, poses, XPBD, contacts); band = the near band:

| World | Tier | People | Eye | median | p95 | band | near / mid / far / dot / hidden |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Drift City | desktop | 500 | street | 0.20 | 0.54 | 0.03 | 0 / 6 / 38 / 456 / 0 |
| Drift City | desktop | 1,000 | street | 0.57 | 0.82 | 0.09 | 0 / 17 / 73 / 910 / 0 |
| Drift City | desktop | **2,000** | street | **1.11** | **1.63** | 0.19 | 0 / 40 / 125 / 1,832 / 0 |
| Drift City | desktop | 2,000 | aerial | 0.96 | 1.24 | 0.10 | 0 / 0 / 0 / 1,996 / 1 |
| Drift City | desktop | 5,000 | street | 2.79 | 4.50 | 0.52 | 5 / 103 / 348 / 4,540 / 0 |
| Drift City | desktop | 5,000 | aerial | 2.29 | 3.53 | 0.25 | 0 / 0 / 0 / 4,992 / 4 |
| Drift City | quest | **1,000** | street | **0.59** | 0.71 | 0.09 | 0 / 13 / 44 / 943 / 0 |
| Drift City | quest | 2,000 | street | 1.11 | 2.02 | 0.15 | 0 / 27 / 78 / 1,892 / 0 |
| street loop | desktop | 500 | street | 0.51 | 0.90 | 0.15 | 13 / 32 / 115 / 325 / 0 |
| street loop | desktop | **1,000** | street | **1.18** | **1.91** | 0.34 | 23 / 81 / 212 / 653 / 0 |
| street loop | desktop | 1,000 | aerial | 0.36 | 0.63 | 0.04 | 0 / 0 / 0 / 968 / 0 |
| street loop | desktop | 2,000 | street | 2.74 | 3.71 | 0.79 | 40 / 197 / 416 / 1,286 / 0 |
| street loop | desktop | 5,000 | street | 6.80 | 10.44 | 1.71 | 0 / 272 / 1,353 / 3,220 / 0 |
| street loop | quest | **500** | street | **0.33** | 0.48 | 0.09 | 7 / 22 / 90 / 366 / 0 |
| street loop | quest | 1,000 | street | 0.93 | 1.68 | 0.24 | 22 / 54 / 147 / 746 / 0 |
| street loop | quest | 5,000 | street | 7.02 | 9.54 | 1.65 | 0 / 277 / 930 / 3,638 / 0 |

The default counts (bold) are inside the budgets: desktop 2,000 Drift City people in 1.1 ms (p95 1.6), 1,000
street people in 1.2 ms (p95 1.9); quest under 0.6 ms at its default counts. The full rest of the tiers is in the
script's output. At 5,000 on the 1.2 km street loop the density is high (four people a metre of pavement): the
band is capped (near + mid at most 300) but far people are many, and the cost is 7 ms. That is over the budget; use
5,000 only on a desktop, in Drift City, where the people spread over 25 blocks.

**In the page, before and after.** `node scripts/crowds-browser.mjs` (`--before` the build of 9e703dd7), 960 x 600,
`?offscreen&gputime=split`, medians. "people" is the crowd's update in the frame (cold JIT, frames seconds apart;
see section 7a: not a cost); "warm" is `characterSystem.bench(200)` in the same page after the frames (200 steps at
1/72 s, median and p95 ms): the page's JIT warm, still on the loaded machine. GPU numbers are SwiftShader on the CPU.
The runs drew 9 to 30 frames in 180 s, not the 30 asked for.

| Scene | | frames | people (ms) | warm median / p95 (ms) | draws | triangles | scene GPU (ms) | fields GPU (ms) | people: near / mid / far / dot / hidden |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `#titancity?place=market_1` | before | 10 | (walkers) | – | 66 | 560,767 | 15,096 | 0 | 143 walkers, 12 characters |
| | after | 11 | 39.5 | 5.1 / 16.7 | 70 | 596,453 | 13,588 | 0 | 2,000: 10 / 125 / 302 / 1,563 / 0 |
| `#titancity?view=aerial` | before | 14 | (walkers) | – | 33 | 351,521 | 12,137 | 0 | 169 walkers |
| | after | 17 | 25.8 | 0.7 / 5.5 | 33 | 292,457 | 10,225 | 0 | 2,000: 0 / 0 / 0 / 1,967 / 33 |
| `#patrol` | before | 10 | – | – | 62 | 682,868 | 10,604 | 1,853 | Squibb alone |
| | after | 27 | 16.2 | 2.4 / 36.7 | 73 | 856,934 | 3,871 | 594 | 1,000: 8 / 82 / 472 / 438 / 0 |
| `#moglob?view=street` | before | 10 | – | – | 98 | 1,343,758 | 11,536 | 857 | Crumble, Bramble |
| | after | 21 | 17.1 | 2.8 / 34.3 | 122 | 1,647,841 | 5,409 | 314 | 1,000: 7 / 45 / 425 / 523 / 0 |
| `#moglob?view=aerial` | before | 23 | – | – | 111 | 1,317,381 | 4,644 | 4 | – |
| | after | 30 | 2.2 | 0.4 / 18.2 | 123 | 1,374,475 | 2,574 | 3 | 1,000: all hidden (the eye is about 4 km away) |

What these show: the people are 4 to 5 draws more (limbs, heads, low limbs, low heads, dots) and 35,000 to 300,000
triangles more at the default counts; the Drift City aerial has fewer triangles than before (dots in place of the
old walker figures). The GPU times are lower in the "after" runs because the machine's load fell between the runs
(load 30 for "before", 8 to 16 for the last "after" runs): they do not show a GPU gain. The draws in `#moglob`
change by up to 24 between runs of the same build (the cabs and the streamed tiles), so +24 is not all people.

**Counts in the page** (`--plan counts`, 8 frames each, `?crowd=<n>`): people stay 5 draws at every count.

| Scene | People | people (ms) | warm median / p95 | draws | triangles | scene GPU | fields GPU | near / mid / far / dot / hidden |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Titan market | 500 | 25.6 | 9.6 / 42.9 | 70 | 555,865 | 8,627 | 0 | 9 / 111 / 101 / 279 / 0 |
| Titan market | 1,000 | 23.2 | 6.7 / 43.2 | 70 | 564,941 | 7,278 | 0 | 9 / 122 / 152 / 717 / 0 |
| Titan market | 2,000 | 16.3 | 7.1 / 38.1 | 70 | 598,073 | 7,175 | 0 | 11 / 145 / 281 / 1,563 / 0 |
| Titan market | 5,000 | 31.3 | 3.5 / 8.0 | 70 | 670,173 | 6,529 | 0 | 24 / 196 / 532 / 4,248 / 0 |
| Titan aerial | 500 | 1.8 | 0.2 / 7.0 | 33 | 280,681 | 3,643 | 0 | 0 / 0 / 0 / 495 / 5 |
| Titan aerial | 1,000 | 4.1 | 0.2 / 7.6 | 33 | 284,593 | 4,343 | 0 | 0 / 0 / 0 / 984 / 16 |
| Titan aerial | 2,000 | 5.7 | 1.9 / 14.4 | 33 | 292,457 | 3,874 | 0 | 0 / 0 / 0 / 1,967 / 33 |
| Titan aerial | 5,000 | 8.2 | 4.2 / 36.0 | 33 | 315,921 | 4,332 | 0 | 0 / 0 / 0 / 4,900 / 100 |
| Moglob street | 500 | 9.5 | 0.5 / 16.9 | 108 | 1,454,586 | 3,227 | 184 | 19 / 25 / 202 / 254 / 0 |
| Moglob street | 1,000 | 7.7 | 0.6 / 2.8 | 108 | 1,579,512 | 2,755 | 162 | 27 / 57 / 408 / 508 / 0 |
| Moglob street | 2,000 | 31.9 | 5.5 / 36.8 | 110 | 1,713,748 | 3,279 | 186 | 38 / 73 / 849 / 1,040 / 0 |
| Moglob street | 5,000 | 43.8 | 12.8 / 76.7 | 110 | 2,136,570 | 3,995 | 165 | 69 / 199 / 2,126 / 2,606 / 0 |

Not measured: `#moglob?view=aerial` at each count (the default aerial eye is about 4 km from the loop, so all are
hidden), and the interleaved A/B of 30 frames that was asked: the software renderer gave 8 to 30 frames in 180 s.

Captures (960 x 600 JPEG, the same script): before (9e703dd7) and after.

![Drift City night market, before: a few baked walkers](img/crowds-default-titan-market-before-20261215.jpg)
![Drift City night market, after: 2,000 people in the district, the near ones stepping](img/crowds-default-titan-market-after-20261215.jpg)
![Squibb's patrol, before: nobody on the wharf](img/crowds-default-patrol-before-20261215.jpg)
![Squibb's patrol, after: people on both pavements step aside round Squibb](img/crowds-default-patrol-after-20261215.jpg)
![Moglob street, before](img/crowds-default-moglob-street-before-20261215.jpg)
![Moglob street, after: people round Crumble (the old Crumble: this build is from before concept C)](img/crowds-default-moglob-street-after-20261215.jpg)
![Titan market at 5,000 people](img/crowds-thousands-titan-market-5000-20261215.jpg)
![Moglob street at 5,000 people](img/crowds-thousands-moglob-street-5000-20261215.jpg)
![Drift City from the air at 5,000 people: the dots are a pixel or less at this size](img/crowds-thousands-titan-aerial-5000-20261215.jpg)

### 10.4 Links (live after the next rebuild of `app/`)

- Drift City night market: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1
- Drift City from the air, 5,000 people: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?view=aerial&crowd=5000
- Squibb's patrol: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#patrol
- Crumble's walk: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#crumble
- Moglob street, 1,000 people: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=street&crowd=1000
- Nobody (for a comparison of the scene alone): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&crowd=0

### 10.5 Not verified

- No headset, no phone. The tier numbers are targets from the Node numbers on a loaded 4-core machine.
- The page ran on a software renderer; the motion was not watched at a real frame rate. Gait, avoidance and the
  mover reactions were checked in Node (tests) and in single captures.
- No cross-fade between levels: the sizes and colours of each level match, the switch is not dithered. A pop can
  show at the mid/far ring. LOD is by distance rings (3D), not by measured screen size.
- Drift City's district is built again when the eye leaves the middle block: about 0.15 to 0.45 s in the headless
  page at 2,000 people, a hitch. Not spread over frames.
- The bodies are capsules: the engine placeholder (section 9). They are not SDF characters and do not use the
  field renderer.
- Titan's gravity (a seventh of Earth's) is not in the gait.
- In the street loops a person goes from the pavement to a door in a straight line; near a park that line can
  cross grass or a low wall.
- `#moglob`'s default aerial eye is about 4 km from the street loop, so from there all people are hidden.
- The after page runs used a build of this work on 9e703dd7; the work was then rebased on concept C Crumble
  (a6e15202). The tests pass on the rebased tree. A check of the rebased build (4 frames each): `#patrol` and
  `#moglob?view=street` run with no page errors, 1,000 people each, 72 and 109 draws, the people round concept C
  Crumble. The tables above were not measured again.
- `#expedition` keeps its WGSL walkers (it is to be retired).
