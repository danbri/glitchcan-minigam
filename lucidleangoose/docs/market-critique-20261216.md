# Two outside critiques of the markets, checked and fixed (2026-12-16)

The owner sent videos of two markets to Gemini and called the result "feedback of questionable quality". This
document checks each claim against the build and the code, gives a verdict (TRUE, PARTLY, FALSE, NOT CHECKABLE)
with the evidence, and lists the fixes. All fixes are in the shared code (`src/engine/characters/`, the shared
props), so they apply to every world with people: the London lantern market, Drift City on Titan, the Moglob
streets, Squibb's patrol. There are no look flags and no legacy switches.

- London: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market
- Titan: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&tier=phone
  and the Lite form https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&tier=phone&quality=lite

(The live app shows these fixes only after `app/` is rebuilt.)

How it was measured:

- `node scripts/market-critique.mjs 90 --json out.json` (London, Node, no GPU). The eye is in the middle of the market
  and the near band is wider (pxPerM x 3), so most people are posed at the near level.
- `node scripts/market-critique-titan.mjs 60 --json out.json` (Titan market_1, phone tier, Node).
- `node scripts/crowd-motion.mjs 120` (the gait table for each kind).
- `node scripts/market-critique-browser.mjs --dist <build> --out <dir> --tag before|after` (phone-size captures,
  390 x 844).
- `node scripts/stride-strip-browser.mjs --dist <before build> --dist2 <after build> --out strip.jpg [--side 9]`
  (one stride in 8 frames, seen from the side, phone size; `--side 9` shows the middle level).

The captures come from Chromium with WebGPU on Dawn's SwiftShader, on a shared machine with a load of about 75 on
4 cores. They show the looks only; the timings come from Node.

## 1. London lantern market

| # | Claim (Gemini, condensed) | Verdict | Evidence before | After |
|---|---|---|---|---|
| 1 | Shoulders like football pads; arms swing stiff from the shoulder, no elbow bend | PARTLY | The shoulders were TRUE: shoulder width about 0.6 m (`gait.js` shoulderW 0.24 H, `person-field.js` wShoulder 0.048 H). The "no elbow bend" was FALSE: the elbow was bent 32 to 50 degrees (median 42), but it was held at one angle through the cycle, and this can look stiff. | shoulderW 0.2 to 0.23 H, wShoulder 0.031 H. The elbow now flexes with the swing: 13 to 31 degrees, median 25, it opens on the back swing and closes on the forward swing |
| 2 | Long coats are stiff cones tilted back about 25 degrees, also at rest; they hit neighbours | TRUE | The skirt tilted back 11 to 24 degrees (two runs) when walking, standing and stopped. Cause: the XPBD hem particle was pushed behind the hips and clamped at 0.17 H back (`system.js`, the old hem). Capes are a different part: see "What remains". | A damped pendulum in the body's frame (`hemStep`, natural frequency of a 0.35 m pendulum, damping ratio 0.35), forced by the body's acceleration and turn. Walking -2 degrees (p5 -5), standing -0.5, stopped 0.2 (p5 -7), turning ±4 to 8. The hem in a neighbour: 0 % before and after |
| 3 | Carriers' forearms go into the box; no hands under it; box stiff, no bob | TRUE | Hands inside the box in 95 % of samples. The box was put at a fixed point in front of the chest, not on the hands. The carry pose changed in one frame (33 cm wrist jump, measured at Titan). | Under-grip pose (hands under the box sides, elbows bent), the box sits on the hands with a small bob in step with the feet (8 mm), the pose blends in over about 0.5 s. Hands in the box: 0 %. Wrist jump: 2.7 cm |
| 4 | Two carriers stop so close that their crates meet; people at a stall touch shoulder to shoulder | PARTLY | Talk distance was already 0.9 m (`p.space` 0.45 each). The crates met in 1.6 to 8.8 % of the samples (carriers at least 0.4 m apart). People at a counter were 0.7 m apart. | The body radius grows by 0.25 m with a carried box (`p.r`): carriers at least 1.1 m apart, crates meet 0 %. Each browser gets a slot at the counter, 0.9 m apart (`browseSlots`, `BROWSE_GAP`), and the number of browsers at a stall is the number of slots. Browse gap: min 0.8 m, median 0.9 m |
| 5 | Feet slide on sharp turns | TRUE | Planted-foot slide in turns: median 7.3 cm, p95 15 cm (straight: p95 6.9). Cause: the body turned about its centre and carried the planted foot with it; the yaw rate was bang-bang (the full rate at once). | The body turns about the planted foot (`pivotOnFoot`); the yaw rate follows its aim with a 0.12 s lag; a standing turn makes steps (`spin`). Turn slide: median 2.8 cm, p95 8.3 cm (straight: p95 4.7) |
| 6 | No contact shadows | TRUE | There was no shadow under the people, benches or stalls in London (the shadow map is only on the globe). | One instanced draw of soft blob shadows (`body.js`, `shadowMesh`): one for each near, mid and far person (bigger with a box), plus the static ones the world gives (London: stalls and benches) |
| 7 | Loose fruit on the grass, bare counters | TRUE | On average 67 of 162 goods were off the counters, up to 29 more than 3 m away: a bump at more than 0.6 m/s knocked off half the goods of the stall, with friction 0.2. The counters had nothing else on them. | Goods on each counter (`stallGoods`: 3 crates with 7 fruits each, one fruit draw), a knock needs more than 1 m/s and moves one item 30 % of the time, friction 0.8, fallen goods go back after 20 to 40 s. Goods off the counter: 0 |
| 8 | Lanterns are flat yellow discs floating, no cords, no light pool | TRUE | The lantern was a flat `MeshBasicMaterial` sphere with one colour, no cord. No light on the counters. | A ribbed lantern with a bright middle and dark caps (vertex colours), a cord to its line, and a warm additive pool on the counter of its stall at dusk and night. 2 more draws |
| 9 | Hard edge where buildings meet the lawn; no paving, kerbs, planters | PARTLY | The market stands on the lawn, with no paving. The building-to-lawn edge is the London terrain, not character code. | Paved lanes with kerbs under the stall rows (in the existing parts draw). The building-to-lawn edge is not changed |

Before and after, London at phone size: `docs/img/market-critique-london-20261216.jpg`.

![London market before (top) and after (bottom), phone size](img/market-critique-london-20261216.jpg)

## 2. Drift City market (Titan)

The owner, verbatim: "Most of these figures are intended to represent robotic or telepresence machines on Titan, in
which case some awkwardness is understandable. They do look backwards though and also overactuated. Comment please.
Don't obsess over Titan gravity atmosphere weather etc., pretend earthlike for now." And: "Knees look locked like
Asimo robots, shuffling along like they pooped themselves".

### 2.1 Why they looked locked-kneed and shuffling (the first fix)

Four causes, each measured:

1. **Titan gravity in the people's gait.** With g = 1.35 m/s² the walk limit (Froude) was about 0.95 m/s, so the pace
   was capped at about 0.84 m/s with short steps, and 15 % of people loped (46 to 57 % of the time in the air at a
   run, bob 7.7 to 11.3 cm). Now the people walk with Earth gravity (`PEOPLE_G` = 9.81, `PEOPLE_AIR` = 1.2 in
   `titan-crowd.js`; `TITAN_G` stays for the world). The lope does not start below the Earth walk limit.
2. **The android's stride was 0.8** (of the leg length a step) with lift 0.08: a shuffle. Now 1.3 and 0.1, the same
   as a person's walk. The exo went from 1.05 to 1.3.
3. **The far bake had stiff legs.** Far and dot people are a mesh baked from the mid program and posed in the vertex
   shader (`gpu-mesh.js`, kind 29). The leg swung from the hip as one stick: no knee at all. Now the bake keeps the
   knee's height and depth (`panel.z`, `panel.w`) and the vertex shader bends the shin about it, 9 degrees in stance
   and up to about 60 degrees in swing.
4. **The mid level had no ankle.** The mid shin ran straight from the knee to the toe, so it leaned 22 degrees
   forward of the true shin and the knee looked bent backwards (a bird's leg). Now the mid leg is hip to knee, knee
   to ankle, heel to toe (one more primitive a leg).

The gait table after (`crowd-motion.mjs`, Earth gravity): a casual walker at 1.32 m/s has the knee at 10.7 degrees at
mid-stance and 60.8 degrees in swing, the pelvis at 0.517 H, a bob of 4.9 cm and no time in the air. The android:
10.3 and 61.4 degrees, bob 3.8 cm. The exo: 10.2 and 61 degrees. The step is 0.68 to 0.7 m at 1.3 m/s (`stride` 1.5
for adults, 1.32 for elders). The published targets: stance knee 5 to 15 degrees, swing 60 to 65, pelvis about 0.53 H,
bob 4 to 5 cm, step 0.7 to 0.8 m.

One stride from the side at phone size, the same person (`person:102`, a glider) in 8 frames an eighth of a cycle
apart, before (row 1) and after (row 2); the crop shows the legs, from about 2.6 m. Before: 0.89 m/s, the knee
nearly straight through the cycle and short steps. After: 1.38 m/s, the knee bends in swing, the heel strikes and
the toe pushes off, and there is a contact shadow. In frames 4 to 8 a second person (a pale suit) walks between the
eye and the walker in both rows; the captures were not chosen again (no view shopping). Row 3 has the Titan market and a
walker at phone size, before and after. A strip of the middle level (`--side 9`) was made too, but at 9 m the
walker is small in the crop and a stall comes between from frame 4, so it is not in the image; its first frames
show the mid knee bending in swing after the fix. A better mid capture needs a camera that keeps clear sight.

![One stride, side view, before and after](img/market-critique-stride-20261216.jpg)

### 2.2 Why they looked backwards

1. **The head turned too far.** The look target (a stall, a person) turned the head up to 111 degrees from the
   body's heading when walking and 129 degrees when standing (7.9 % of samples over 55 degrees). A head turned
   that far over a body that walks forward reads as a body that walks backwards. Now the head's yaw is clamped to
   ±55 degrees standing (`HEAD_YAW`) and ±30 degrees at a walk (`HEAD_YAW_WALK`), in the pose and in the field.
   After: walking p95 30 to 34, max 45; standing max 55.
2. **The android's face was lit at the back.** The lit "slit" was a band all round the head, and half the androids
   had a lit ring behind the head (the halo). From behind, the lit band and the ring read as a face. Now the slit is
   a visor bar at the front only, and the halo is a dark, unlit ring.
3. **The mid knee bent the wrong way** (2.1, cause 4).

### 2.3 Why they looked overactuated

1. **Bang-bang turning.** The body turned at its full yaw rate from the first frame: the heading acceleration had
   p99 10,513 deg/s² and max 33,592. Now the yaw rate follows its aim with a 0.12 s lag: p99 1,368 to 1,532 deg/s²
   (two runs). The p95 yaw rate fell from 167 to 112 deg/s. Single frames still reach a high rate (max 183 to
   550 deg/s in two runs); the cause of these is not found.
2. **The carry pose changed in one frame** (33 cm wrist jump). Now it blends over about 0.5 s (2.7 cm a frame).
3. **The lope bob** of 7.7 to 11.3 cm (2.1, cause 1). Now 3.8 to 4.9 cm.

### 2.4 The claims

| # | Claim | Verdict | Evidence | Fix |
|---|---|---|---|---|
| B1 | Heels behind the ankle, or knees bent backwards | TRUE (mid level) | The mid shin ran from the knee to the toe, 22 degrees forward (2.1, cause 4) | Heel and toe at the mid level |
| B2 | The back pack reads as the front; no visor at the front | PARTLY | The pack is at the back and the visor (`Visor`) is at +z forward for headings 0, 90 and 180 degrees (field transforms checked). But the android's lit band went all round the head, and the halo was lit behind it | Front visor bar only, dark halo |
| B3 | Head or torso snaps 180 degrees | PARTLY | Head up to 129 degrees from the body (not 180); the torso does not turn against the hips more than the gait's hip twist | Head clamp ±55 standing, ±30 walking |
| O1 | Bob and shoulder roll too large | TRUE for lopers | Bob 7.7 to 11.3 cm in the lope (Titan gravity); walkers 3.8 to 4.9 cm | Earth gravity: no lope at a walk |
| O2 | Stride too long; the knee snaps or hyperextends | FALSE | The stride was too short (android 0.8), not too long; the knee did not hyperextend (stance knee about 10 degrees, never below 0). At the far level the knee did not bend at all | Stride up, far knee bend |
| O3 | No damping on turns and in the carry pose | TRUE | Heading acceleration p99 10,513 deg/s²; carry switch 33 cm in one frame | Yaw-rate lag, carry blend |
| S1 | Tan discs float above heads | TRUE | The companion drone over 30 % of the lopers was a tan ellipsoid 0.2 m wide with a lit ring 0.28 m across, 2.05 m up | A smaller dark drone with a small lamp under it |
| S2 | A green pill in mid-air near the centre tower | NOT CHECKABLE | No character or prop matches. The rounded green shapes in the captures are the city's buildings | None |
| S3 | People walk through a dark bench or counter | PARTLY | Far people (moved every 4th frame, the "coarse" level) were not pushed out of stalls and walls: in 60 s of the London test 59 to 71 people were inside a counter at some time. The Titan benches are solid only at the back (so a sitter can sit), so walkers cross the seat | Coarse people are pushed out of stalls and walls on the frames they move (they shake no lanterns and knock off no goods). The benches are not changed |

The Titan captures at phone size (the market and a walker, before and after) are the last row of
`docs/img/market-critique-stride-20261216.jpg`, under the stride strips.

## 3. Costs

Node, 150 people in the London market, 40 s at 72 Hz (`scripts/characters-cpu.mjs 150`), 4 runs, a loaded machine:

| | median ms a frame (market eye) | physics ms | street eye median |
|---|---|---|---|
| before | 0.33 to 0.41 | 0.34 to 0.47 | 4.47 |
| after | 0.59 to 0.65 (first runs) | 0.89 to 1.17 (first runs) | 5.29 |

The first "after" runs showed the physics up by 0.5 ms. The cause: far people now hit stalls, and each hit shook the
stall's lanterns and knocked goods, so 520 particles stayed awake (53 before). Coarse people now shake nothing: 64
particles awake, physics 0.40 ms (before 0.39). The rest of the CPU change is in the noise of this machine.

The field (GPU): the mid program has 60 primitives over all features (was 54); a person uses about 20 of them (was
18): the ankle and foot add one a leg. That is about 11 % more work for the mid level of the people field. It was
kept: it is the cause of the backwards-bent knees, the owner's first complaint. The near program is unchanged (91).
The far bake's knee bend is a few vertex shader operations a vertex.

Draw calls: +1 for the contact shadows in every world with people (one instanced mesh), +1 for the lantern cords
and +1 for the lantern light pools (dusk and night only) where there are lanterns. The goods on the counters are
in the existing parts draw plus one fruit draw (London only).

Quest tier: not measured on a headset. The CPU change per person is the same as on the phone (the hem pendulum is
cheaper than the XPBD hem it replaces: no particle, no link, no pin).

## 4. Commits

- [1d1fadd1](https://github.com/danbri/glitchcan-minigam/commit/1d1fadd1): Earth gravity for the people's gait, step length, android and exo stride, the elbow, the under-grip carry.
- [0e92945f](https://github.com/danbri/glitchcan-minigam/commit/0e92945f): knees at the mid and far levels, head yaw clamp, android visor and halo, drone, hem pendulum, yaw-rate
  lag, pivot on the planted foot, step-turn, carry blend and radius, browse slots, knocks, coarse people out of stalls.
- [5798c02e](https://github.com/danbri/glitchcan-minigam/commit/5798c02e): contact shadows, lantern cords, lit lanterns and light pools, goods on the counters, paved lanes.
- [f6e221d3](https://github.com/danbri/glitchcan-minigam/commit/f6e221d3): the measurement and capture scripts.
- [e67ca91b](https://github.com/danbri/glitchcan-minigam/commit/e67ca91b): the lessons in the goose-crowds skill.
- [f199e0b9](https://github.com/danbri/glitchcan-minigam/commit/f199e0b9): talkers pushed closer than 0.8 m step back.

The measured numbers of every run are in `docs/market-critique-20261216-results.json`.

### Two crowd tests that failed on master

- `tests/crowd-motion.test.js`, "talk partners closer than 0.75 m" (5 against 0). Cause: a talker that had arrived
  (or was "near enough") never moved again, so a pair pushed together by others stayed about 0.5 m apart for the
  whole talk; and far (coarse) people have no personal space in the crowd's solve. The near and mid sets depend on
  the LOD budget, which is CPU time, so the test failed only on a loaded machine (the base code had a closest pair
  at 0.78 m in a quiet run). Fix (f199e0b9): a talker closer than 0.8 m to the partner walks back half the gap.
  Closest talk pair after: 0.89 m at three budget scales (time scaled by 0.3, 1 and 2.5); talk pairs over 1.6 m
  apart 3 to 7 %.
- `tests/characters.test.js`, the lantern market, `person:... inside stall:...`. Cause: far people move every 4th
  frame and were not pushed out of stalls and walls (only near and mid were), so they walked through counters: in
  60 s, 59 people were inside a counter at some time in the base code. The test checked only the last frame, so it
  failed by chance. Fix (0e92945f): coarse people are pushed out on the frames they move. Now 0 people inside a
  counter at any frame, at three budget scales.

## 5. What remains

- **The cape is still one flat box** in the field. Its motion is an XPBD chain near the eye and a pendulum at mid,
  but the SDF cannot bend it. A two-segment cape (two boxes joined at the chain's middle point) is the next step.
- **Benches**: London benches have no collision; the Titan benches are solid only at the back. A walker can cross
  a seat. A fix needs the sitters to be let through their own bench.
- **The building-to-lawn edge** in London (claim 9) is the terrain's, not the people's. Not changed.
- **Stall slots ≥ 0.85 m** hold for browsers. Workers behind the counter and a queue have their own spacing.
- **Wrist lag** (claim 1) is not added: the hand follows the forearm.
- **The Quest** was not measured on a headset.
- **The mid-level stride strip** did not frame the walker (see 2.1).
- **S2** was not found.
