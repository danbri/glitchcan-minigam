# Visual studies for Lucid Goose

A human artist, programmer or agent can start with a frame and finish with a change another scene can use.
Keep the source, the proposal and the result together. The viewer must be able to tell which one runs.

[Study 01 · Under canvas](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/01-canvas/)
· [Study 02 · Hard wear](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/)
· [Study 03 · A hand on the paving](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/03-hand/)
· [London](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market)
· [Titan](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&tier=phone)

The [goose-visual-studies skill](../skills/goose-visual-studies/SKILL.md) is the short checklist for a new contributor.
The [shot file](studies/01-canvas/shot.json) is an example input. The camera positions and target are in metres
from the stall centre at ground level, with +Y up and +Z towards the lane. The studio script uses these values
directly. Each run also writes a [capture record](studies/01-canvas/capture.json) beside the two PNGs with the commit, relevant local changes,
browser, Three.js revision, settings, counts and image hashes. Compare hashes for exact repeats on the same setup.
A different browser or GPU can produce different pixels.

## One study per change

1. **Frame a question.** Pick a real place and an action. Agree on one visible test before generating anything.
   Record the source revision, URL, world, camera transform and projection, time, seed, actors, light, quality tier
   and asset versions. Save an establishing view and a second angle that can expose a fault. For motion, record
   input, fixed time step, a reference contact frame and a short replay. When the world streams, record what loaded.
2. **Make an art proposal.** Feed the original view to the image model or artist. Keep scale, lens, light direction,
   silhouettes, pose and contact points. Vary one thing. Save the prompt, tool, source credit and the resulting
   image or clip. Keep private reference material out of the public record unless cleared. Avoid unapproved paid
   renders. Name additions and errors. A generated floor, body joint or building is a suggestion, never survey data.
3. **Explain the difference.** Ask what changes in silhouette, under a moving light, under load, between the eyes
   and over time. Assign an owner to each useful cue in the table below. A single shot can suggest several tasks.
   Implement one. Keep the original art out of the runtime unless it is a deliberately licensed game asset.
4. **Rebuild the cause.** Use metric units and object or rest coordinates. Give an agent a meaningful control
   such as wetness or grip target. Reuse a material, field, mesh generator or physical constraint. Check a second
   subject before adding a permanent platform feature. Avoid per-scene shader switches.
5. **Compare the same shot.** Show original, concept, revised render and the second angle. Check stereo, motion,
   near and far, bright and dark when relevant. For a clip, compare plants, weight transfer and release times
   against the replay. Look for swimming texture, sliding anchors, halos, flicker, clipping and LOD changes.
   Test expensive effects one at a time. Keep any failed image or measurement that changes the conclusion.
6. **Decide and publish.** Record accept, revise or reject, the reason, the cost, and a next experiment. Run the
   relevant unit and route checks. Use the Quest census for counts, and a device for timing. Update the worklog
   with live URLs and separate source, build and deployment status. End with a task another lead can run.

| What survives a camera change? | Where to put the work | How to falsify it |
| --- | --- | --- |
| Outline, thickness, fasteners, seams | Character or prop definition, SDF primitive or shared bake | Orbit 90 degrees, inspect silhouette and intersections |
| Grazing reflections, roughness, fibre direction | Shared finish on the surface in local coordinates | Move only the light, then only the actor |
| A coat pulling at the shoulder, a foot bearing weight | Attachment, compliance, collision or muscle goal | Pause, resume and replay the loaded frame |
| Haze, contrast, exposure and bloom | Atmosphere or compositor | Compare near and far, night and day, both eyes |

For an SDF, keep distance bounds conservative. Start scratches and weave as shading. If relief changes the
silhouette, update bounds, collision where relevant, and the far representation. Check the same material on the
live field and its bake. A small screen-space detail needs a filtered or cheaper representation at distance.

## The five references, in the order supplied on 16 December

| Reference | Preserve | Next useful experiment | Failure to watch |
| --- | --- | --- | --- |
| London walker and machine | Shoulder silhouette, purple bag, white perforated casings over dark joints | Compare a bag attached to the torso with a strap constrained at two points. See study 02 for the scuffed shell and pack. | Strap floats or crosses the coat. Scratches stick to the screen. |
| Crumble among commuters | Low eye, blue glass, warm office lights, hand near the paving | Replay one hand plant at dusk. Map comb direction to limb rest space and vary grazing sheen. Keep the crowd as a scale reference. | White rim, black coat, wood-grain streaks, crowd walking through a hand. |
| Purple roof in Jubilee Park | A taut plane, seams and a readable edge | Study 01 below. Follow with one gust and a sheltered stall. | Poles pierce fabric or the cloth slides off its ties. |
| Suited walkers at striped stalls | Small scuffs on hard packs, dark reflective helmets, warm fabric | Study 02 tests the pack under two lights. Next rotate a reflective visor under a stall light. | Highlights painted into the object, bloom erasing the helmet rim. |
| Titan square | Depth layers, hanging gardens, blocky towers and a luminous pink vehicle | Fly from the same wide frame to street height. Keep emitter radiance fixed while exposure changes. Test local haze against distant contrast. | A bloom sprite floats through geometry or grows with eye separation. |

Snow is another useful test. Accumulate on upward, exposed surfaces in world space. Let a moving foot compress
it at the real contact. Start with shading and a local footprint mask. Add displaced geometry only for visible depth.

## 01 · Under canvas · accept the shape, revisit material and motion

The question was whether the roof reads as tensioned cloth from above and from the lane. The starting point is
the production London stall at `ed827a8`, with its private mesh factory exported for the studio script. Seed 7,
`stall:0n:0`, facing +z. The script isolates this stall, lights it with a fixed directional and hemisphere light
and renders 900 × 900 with a 37° perspective camera. The two views use the same world coordinates before and after.
This is a Three.js WebGL studio comparison. The deployed city uses the shared mesh pass and different lighting.

| Original | Generated proposal | Revised geometry |
| --- | --- | --- |
| ![Box](studies/01-canvas/before.png) | ![Concept](studies/01-canvas/concept.jpg) | ![Cloth](studies/01-canvas/after.png) |

[Low view before](studies/01-canvas/before-eye.png) · [Low view after](studies/01-canvas/after-eye.png)
· [First attempt with protruding line and posts](studies/01-canvas/failed.png)

Image generation used the original high view as the sole image input. The direction was to keep the square
three-quarter view, four posts, slope and three fruit trays. Use evening light from upper left. Show mulberry
canvas in six stitched panels, shallow sag and a short scalloped hem. Keep people, lettering and other stalls out.
The generator changed the paving, tray construction, illumination and apparent panel count. None sets the dimensions.
The user-supplied stills inform the questions above. The generated proposal here is new.

- The single `awningCanvas` geometry generator works in both markets. The roof and hanging lip have separate normals
  at the fold. Panel edges and the hem use vertex tint with the original instance colours. London uses a deeper dye.
  The first version let the line and post tops through. The line now follows the front posts and shares its anchors
  with the lantern physics. Both markets fit the posts to the pitch.
- Studio counts are 1,514 → 1,646 triangles, five draws including the floor. London adds 132 triangles per stall,
  7,128 for all 54 stalls. Titan keeps 12 triangles per stripe, 144 per roof. No new texture, pass or per-frame
  vertex work on the CPU. The shape is an instanced mesh. Dynamic cloth, micro-weave and transmitted colour remain open.
- The studio count missed an integration cost. In Titan the old stripes shared boxes with the counters.
  Separate cloth added two visible batches to the initial city view, taking it from 99 to 101 against 100.
  At a22d36c the far skyline grid moves half a chunk in X. The city has nine occupied skyline chunks
  instead of thirteen. Each still covers at most 8 × 8 blocks. The test view now has 97 visible draws.
  The shift changes which blocks rebuild together. It preserves the buildings and can change the geometry
  submitted during an update. Measure that on a flight before drawing conclusions about time.
  Include `tests/titan-stream.test.js` when changing any market geometry.
- Reproduce in lucidleangoose with `CHROMIUM=/usr/bin/chromium node scripts/awning-study.mjs /workspace/study`
  and `node --test tests/awning.test.js tests/titan-market.test.js`. For a base comparison copy the script and
  `docs/studies/01-canvas/shot.json` to the same paths in a worktree at the source revision and export
  `marketMeshes` from lantern-market.js. Keep both captures.
- Next, record a three-second gust. Mark the tied corners, windward edge and free hem. Test a delayed response on
  the free edge with fixed anchors on both rows, under both gravity settings. Measure maximum anchor drift in mm,
  clearance to the lamps and uploads per frame. Reject motion that only works from the original camera.

## Study 02 · Hard wear

[Drag between the renders](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/)
· [Camera and lights](studies/02-metal/shot.json)
· [Original](studies/02-metal/before.json)
· [Revised](studies/02-metal/after.json)
· [Shader check](studies/02-metal/parity.json)

**Can a used pack still look red?** The market workers in the supplied reference carry coloured packs.
Bare metal shows at a few points. The original engine covered the flat face in large, round pale patches.
Try fine scratches and small chips. Keep the silhouette, let the highlights move and make the marks follow
the part when it turns. Check that the same rule works on the android's polished shell.

| Original field | Generated proposal | Revised field |
| --- | --- | --- |
| ![Pale chips](studies/02-metal/before-pack.webp) | ![Art proposal](studies/02-metal/concept.jpg) | ![Scuffed enamel](studies/02-metal/after-pack.webp) |

Codex used OpenAI image generation with only the original pack capture. Direction, in brief, was to keep
the tight rear view, 4:5 frame, blue-green studio, helmet, ivory suit and red collar of one Titan market
worker. Show sparse broken scratches a few centimetres long, dark primer, bare metal at edges, two seams
and recessed fasteners. The generator also changed the suit weave, light and visor. Only the scale and
direction of wear guided this change. The concept image stays outside the game. Edge wear, seams, fasteners,
cloth and a more plausible reflected horizon are open. No private reference frames are in this directory.

**What went back.** In `materials.js`, the same function modulates the exposed metal on fittings and the
reflection on the shell. It uses metres in each part's frame. Scratches fade out at a 4 mm pixel footprint,
chips at 8 mm. The [first pass](studies/02-metal/draft.webp) had bright parallel lines. A rotation test also
showed that a box or torus could move through the pattern. The WebGPU and CPU bake paths now use the
part frame for both. The [other angle](studies/02-metal/before-shell-turn.webp) showed a separate gap at
the wrist. [One taper](studies/02-metal/after-shell-turn.webp) joins hand and wrist at the same primitive count.
The hands still lack fingers.

**Check the result.** In the pack view measure the rectangle from (390,565), 195 × 290 pixels. Count
8-bit pixels with green and blue at least 140 and absolute red minus green difference under 55.
These are pale pixels in this light. They do not measure the area of exposed metal in the model.
Of 56,550 pixels, 4,509 qualified before, 1,107 in the first pass and 48 in the revision. The longest
horizontal run fell from 54 to 22 to 1 pixel. Keep the alternate angle and side light for judging the finish.
The camera and light buttons change the engine images. The concept stays fixed.

- In Chromium 156 with SwiftShader, each pack frame has 15 field regions and 182 triangles. The android has
  17 regions and 206 triangles. These counts include the proxy geometry and studio. Both have three draws,
  unchanged. First-frame buffer writes were 7,552 and 7,072 bytes respectively. Subsequent frames used 752
  bytes each. Extra shader work still needs a headset timing check. The 480 × 480 WebGPU and WebGL2
  sphere swatches differ by at most one 8-bit channel step for either finish. That checks the materials alone.
- The [studio](../scripts/metal-study.mjs) uses the standard field path, seed 7, time 1.25 s and pose phase
  0.16. It overrides the pack colour for comparison. Use the [market](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&tier=phone)
  to check the game. The camera, palette and lighting there differ.
- Capture records preserve the original local commit identifiers. After rebase the original is 63813c2
  (two unrelated world files were in progress), first pass 28d01a1 and result 66048c7. The wrist fix is
  c40758e. Hashes in the records cover source PNG files. The page serves lossless WebP copies.
- Next, take a walking worker past a lamp. Check for shimmer at the distance where the close field becomes
  a mesh, then compare both eyes. The controlled turn below stays at close range.

Run in the appropriate checkout of lucidleangoose. Use a separate output directory per revision.

```sh
CHROMIUM=/usr/bin/chromium node scripts/metal-study.mjs /tmp/goose-metal
CHROMIUM=/usr/bin/chromium node scripts/materials-parity.mjs --out /tmp/goose-finishes
node --test --test-isolation=none tests/{android-wrist,hair-frame,materials}.test.js
```

### Motion check

[Play the turn](studies/02-metal/turn.mp4) · [Frame hashes and upload counts](studies/02-metal/turn.json)

The rig at 85cb951 rotates the skeleton through 64 degrees and back about the vertical axis. Each step
recomputes the field signals including the pack and collar orientation. The clock, pose, camera, sun
and sky stay fixed. This isolates material motion. It does not test a walk or the transition to a mesh.
Every return pose had the same PNG hash as its outward pose, including the endpoints. The movie omits the
duplicate end frame. The 73 captures had 37 distinct hashes. The moving figure held at three draws, 15
regions and 182 triangles. It used 4,640 bytes of buffer writes each step after the 7,552-byte first frame.
The 752-byte figure above is for a fixed body when only the camera or light changes.
At 24 frames per second the 72 frames take three seconds. This is offline playback speed.

```sh
CHROMIUM=/usr/bin/chromium node scripts/metal-study.mjs /tmp/goose-turn --turntable
ffmpeg -framerate 24 -i /tmp/goose-turn/turn-%03d.png -frames:v 72 -an -c:v libx264 -crf 12 -preset medium -pix_fmt yuv420p -movflags +faststart /tmp/goose-turn/turn.mp4
```

## Copy this into the next study

- Question, owner, status and linked source commit
- Scene URL, capture script, seed, camera, time and action
- Original frames or replay, prompt, tool, credit and generated proposal
- Observed differences, useful cue and invented detail to exclude
- Model or engine change, second use and alternate angle
- Checks, cost before and after, visual faults and device coverage
- Decision, build link and first command for the next contributor

## Study 03 · A hand on the paving

Dan's dusk street still gives us scale from the commuters and light from the offices behind
Crumble. Start with the strip of light under his knuckles. As the hand takes the weight, how
much of that strip should remain? Look along the pavement as well as over a commuter's shoulder.
A broad shadow or long hair could disguise an error at one angle.

The [starting trace](studies/03-hand/before.json) uses the near Crumble document from
8a76f97. Run `node scripts/crumble-plant.mjs` for an overview or add `--json` for the full
record. The sim settles for two seconds, then walks straight at `crumbleWalk` on flat ground
at 60 Hz. The first walk step is frame 1. Use the same clock for the studio, including when
an offline render is slow. The left hand carries a positive vertical force on 55 sampled
frames between frames 180 and 330. Frame 252 interrupts the load for one sample.

Run `node scripts/crumble-plant.mjs --substeps` to see the changes of contact and force
at 720 Hz. The probe observes the step counter after the solver runs, keeping the original
60 Hz control and soft tissue updates. All 55 frame samples matched the normal trace.
The solver keeps the same contact from step 5 of frame 239 until step 4 of frame 298.
Its touchdown count stays at three. The vertical force falls to zero at step 4 of frame 252
and returns at step 9 of frame 253, a gap of 17 steps (23.6 ms) within one plant.
The first loaded step at frame 239 reaches 44.5 MN. Check the impulse over the landing as
well as the last step of each frame when changing the hand.

| Walk frame | Force on hand, N | Bottom of contact sphere, mm | Sampled field surface, mm |
| ---: | ---: | ---: | ---: |
| 239 | 2,902,641 | −6 | +45 |
| 246 | 1,684,993 | −38 | +48 |
| 254 | 899,217 | −14 | −5 |
| 277 | 2,007,681 | −41 | −90 |

Positive height is air above the paving. Negative height is penetration. The script finds
the lowest distance estimate on a 2.4 m square patch of ground under the hand, refines the
sample twice, then bisects the vertical through it for the smooth union's zero crossing.
The sign changes over one plant. Fourteen loaded samples had a positive surface height.
Two runs gave identical JSON. Halving the grid spacing with `--fine` gave the same heights
to the nearest millimetre in all 55 samples. The sampled point can move between knuckles.
Its path is not a measure of slip of a fixed piece of skin.

[Drag between the engine and the generated still](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/03-hand/).
The studio replays the same walk. It adds the distance travelled on the treadmill to the root,
so the cameras and slab stay fixed while Crumble walks past. The first 21 m view cropped the
brow and the low shot clipped the hand. The [revised cameras](studies/03-hand/shot.json)
are 24 m from the street target at a height of 1.63 m and 5.9 m from the knuckle target at
a height of 8 cm. The low view shows a gap at [246](studies/03-hand/paving-246.jpg) and
a flat cut at [277](studies/03-hand/paving-277.jpg). The table measures the CPU field before
shader hair relief. Check soft tissue, distant geometry and a moving street view separately.

```sh
node scripts/crumble-plant.mjs --studio > /tmp/crumble-jobs.json
CHROMIUM=/usr/bin/chromium node scripts/crumble-studio.mjs /tmp/crumble-jobs.json --out /tmp/crumble-shots
```

The [capture record](studies/03-hand/capture.json) includes image hashes, eye and actor
positions at 03ebe20. Each 512 × 640 frame used four draws and 278 triangles including the
studio floor. Uploads were 12,000 bytes on the first frame, 528 bytes for each change of
angle and 7,392 bytes when the pose changed and the view returned to the low camera.
These counts exclude the city. The field's ray marching cost needs GPU timing.

OpenAI ImageGen used [street frame 277](studies/03-hand/street-277.jpg) and
[this prompt](studies/03-hand/prompt.txt) for the [dusk proposal](studies/03-hand/proposal.png).
It imagined the commuters, offices, fur lighting and wet granite. The useful cue is the amber
reflection interrupted by dark contact at the knuckles. The game loads none of this artwork.
The fixed sphere still disagrees with the visible hand.

First test a contact patch that follows the hand's orientation. Aim to close the gap and
reduce penetration throughout the loaded interval without moving the shoulder, shortening the
arm or dragging the hand in swing. Check force and release at the original times. Repeat on
the other hand, then try the measurement on a loris holding a branch. Once contact holds,
test whether a moving highlight disappears beneath the loaded patch and returns on release.
