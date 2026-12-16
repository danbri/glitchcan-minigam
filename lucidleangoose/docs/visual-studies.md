# Visual studies for Lucid Goose

A human artist, programmer or agent can start with a frame and finish with a change another scene can use.
Keep the source, the proposal and the result together. The viewer must be able to tell which one runs.

[Study 01 · Under canvas](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/01-canvas/)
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
| London walker and machine | Shoulder silhouette, purple bag, white perforated casings over dark joints | Compare a bag attached to the torso with a strap constrained at two points. Separately try a brushed, scuffed coating on the robot and a Titan pack. | Strap floats or crosses the coat. Scratches stick to the screen. |
| Crumble among commuters | Low eye, blue glass, warm office lights, hand near the paving | Replay one hand plant at dusk. Map comb direction to limb rest space and vary grazing sheen. Keep the crowd as a scale reference. | White rim, black coat, wood-grain streaks, crowd walking through a hand. |
| Purple roof in Jubilee Park | A taut plane, seams and a readable edge | Study 01 below. Follow with one gust and a sheltered stall. | Poles pierce fabric or the cloth slides off its ties. |
| Suited walkers at striped stalls | Small scuffs on hard packs, dark reflective helmets, warm fabric | Reuse the panel on Titan. Next rotate a visor and a red pack under the same moving stall light. | Highlights painted into the object, bloom erasing the helmet rim. |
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

## Copy this into the next study

- Question, owner, status and linked source commit
- Scene URL, capture script, seed, camera, time and action
- Original frames or replay, prompt, tool, credit and generated proposal
- Observed differences, useful cue and invented detail to exclude
- Model or engine change, second use and alternate angle
- Checks, cost before and after, visual faults and device coverage
- Decision, build link and first command for the next contributor
