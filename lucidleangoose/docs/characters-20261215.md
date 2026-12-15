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
