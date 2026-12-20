# Visual studies for Lucid Goose

A human artist, programmer or agent can start with a frame and finish with a change another scene can use.
Keep the source, the proposal and the result together. The viewer must be able to tell which one runs.

[Study 01 · Under canvas](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/01-canvas/)
· [Study 02 · Hard wear](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/)
· [Study 03 · A hand on the paving](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/03-hand/)
· [Study 04 · The early footfall](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/04-ankle/)
· [Study 05 · Through the floor](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/press.html)
· [A face study · Line of sight](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=gaze)
· [London](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market)
· [Titan](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&tier=phone)

The [goose-visual-studies skill](../skills/goose-visual-studies/SKILL.md) is the short checklist for a new contributor.
The [shot file](studies/01-canvas/shot.json) is an example input. The camera positions and target are in metres
from the stall centre at ground level, with +Y up and +Z towards the lane. The studio script uses these values
directly. Each run also writes a [capture record](studies/01-canvas/capture.json) beside the two PNGs with the commit, relevant local changes,
browser, Three.js revision, settings, counts and image hashes. Compare hashes for exact repeats on the same setup.
A different browser or GPU can produce different pixels.

## Half a stride · draw the instant a foot slips

[Take 99 into a drawing tool](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=99&frame=425&view=oblique)
· [Follow 75 from above](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=75&frame=341&view=plan)
· [Inspect 41 from the side](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=41&frame=282&view=side)
· [Measurements](people-body/phase.md)

The commuters in the second reference give the giant a scale. Keep
the quarter-metre paving grid, fix the camera and let the walker
change footing. A and B show the same instant from the same viewpoint.
White marks track loaded sole points. A hollow bead every half second
shows when the paths diverge. The body uses the 18 world joints, girths
from the shared biped and drawn shading. The shadow is illustrative.

Pick a frame and save its SVG. Try drawing a less abrupt landing over
41 B, then use **Make a ¼× loop** to check the whole step. The browser
draws every pose in order and offers an animated WebP to save. The
[recording](studies/05-figures/phase.json) keeps both sets of joints,
the player, the parcel and the timing for a new camera or a motion study.
Measure whether a proposed landing reduces incoming forefoot speed
and loaded travel on 41 and 75. Check 165 as well. Its forefoot has
already carried weight for half a second when it slips.

## The first frame · does the foot move with the body?

[Watch from above](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=112&frame=360&view=plan)
· [Look along the ground](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=120&frame=360&view=raised)
· [Download the film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.mp4)
· [Measurements](people-body/entry.md)

In the giant and crowd still, the wet paving and the people’s shoes
give the viewer a scale. Borrow that idea for a diagnostic shot.
Fix a 25 cm grid in the street. Keep both cameras still and the two
walkers the same size. Draw the amber player and the original body
outline on the ground. Leave a coral mark where the sole last carried
weight. When the whole body jumps, the ground gives it away.

On 112 go back one frame and advance again. The blue figure moves
off the dashed circle. The foot mostly goes with it. On
[99](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=99&frame=425&view=plan)
one forefoot moves past the other while the correction is small.
On [166](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=166&frame=326&view=raised)
the peak in the chart is real even where the travel has a gap. Keep the
gaps visible in any painted version. A reflection can suggest a planted
foot even as the load moves to another point.

The recording, [plate](studies/05-figures/entry.html) and
[film](../scripts/entry-film.mjs) share the [same projection](studies/05-figures/entry-draw.js).
**Open page** in the cinema preserves the chosen walker, angle and paused
frame. The fixed cameras and controls belong to the study. Only the
[contact sampler](../src/engine/characters/motion-sample.js) runs in the
street and market.

## Time to land · what happens after first contact?

[Step through the poses](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.html)
· [Download the film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.mp4)
· [Measure the change](people-body/descent.md)

Begin with 158 in profile. Go back two frames from the opening pose.
The knees separate before the feet do. Turn to 60° and watch the ring
under the left shoe. The figures follow the same camera and the charts
share one scale. The MP4 plays each second twice at quarter speed, once
per angle. The interactive plate can stop at every recorded pose.

Try [walker 9](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.html?walker=9) next.
Select the green peak and look just behind the ball of the foot.
A slower first touch still leads to a harder second contact. Keep the
failed take available alongside the film. For a close study of the next
turn, show the floor point and the movement of the pelvis separately.
A camera following the body can hide a sideways shift.

## Through the sole · where did the pressure go?

[Inspect the nine ticks](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html?study=roll&walker=75)
· [Results and rejected trials](people-body/roll.md)

The two outlines line up almost exactly. Look below them. Walker 75's
highest force comes a tick later and the average hardly moves. At 60°
the ring under the trailing foot disappears on the right. Step forward
twice to see the midsole take the load. Switch to walker 23 for a case
where the peak drops and the average rises. For the next film, keep a
fixed floor mark and record the force over the whole landing alongside
the best-looking frame. The pressure plot can change the design brief
even when the silhouette looks convincing.

## One foot down · which part of the shoe holds?

[Compare the turns](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html)
· [Reproduce](people-body/pivot.md#reproduce)

The grey foot in the film below moves 112 mm under load. The next
drawing follows the world joints from both builds with one camera.
Look at the trail of the right toe, then the ring on the ground. The
toe can move during an ordinary roll. A slide of the same loaded point
is a different problem. Turn the view 60° and switch to the second
walker. The current build leaves more time to swing through a pivot.
Then select [walker 75](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html?walker=75).
The nine bars reveal a harder landing that the two poses alone hide.
Keep the original film as the record of what prompted the change.

## After the stop · the foot behind the hip

[Two angles and two walkers](studies/05-figures/README.md#after-the-stop)
· [Choose a frame](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/recovery.html)
· [Test results](people-body/arrival.md)

The street still puts the eye behind a walker. For contact the more
revealing view is low and across the direction of travel. Use the solved
joints as the drawing, mark the pelvis height the controller wanted, and
keep the last 32 samples of the left ankle in world space. Turning 60°
shows which leg is carrying the forward step. The change keeps a short
stride under a push. The test on a second walker keeps
a failed right-foot contact visible. Inspect the grey foot at 354–355.
For the next change keep the same cameras, require a smaller slide
and recheck the left midsole load on seed 97.

## From one film frame to a moving face

[Line of sight](studies/05-figures/README.md#line-of-sight) uses frame 222 of
*On the return* to ask where Crumb is looking. The generated study made
the broken line of the brow easy to see. The first technical fix was to
preserve the existing smooth joins when displaying the field as a mesh.
We could then use the reverse angle to catch detached cheek shapes and
the lift to check the pupils as the hand rose. The five pairs in the
[record](studies/05-figures/gaze/capture.json) share exact poses and
cameras. The [art brief](studies/05-figures/gaze/prompt.txt) and target
stay separate from the game. The release, grip and scoring rules are unchanged.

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
· [Earlier lines](studies/02-metal/after.json)
· [New wire-wool finish](#wire-wool-under-a-moving-light)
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

**First change.** In `materials.js`, the same function modulates the exposed metal on fittings and the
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

### Wire wool under a moving light

[Compare finishes](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/)
· [Move the light](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/#lamp)
· [Full frames](studies/02-metal/wire.json)
· [Small screen](studies/02-metal/phone.json)
· [Swatches](studies/02-metal/wire-parity.json)
· [Pixel counts](studies/02-metal/wire-check.json)

Dan saw flaking paint. The desired mark is a scratch through one colour to another.
Keep the generator's proposal, the same camera, gait phase, seed, lights and red pack.
Change the finish. Test it on a second part, under a moving key and at phone resolution.

| First crossing strokes, rejected | New field | Light from the right |
| --- | --- | --- |
| ![The grid](studies/02-metal/grid.webp) | ![Wire wool](studies/02-metal/wire-pack.webp) | ![Side light](studies/02-metal/wire-pack-rake.webp) |

**Material.** The [first crossing strokes](studies/02-metal/grid.webp) formed a regular lattice.
Shorter strokes looked stamped. A third direction left too many bright dashes. The current
[material](../src/engine/materials.js) uses two sets with different orientations, lengths and
spacing. Each stroke bends, tapers and changes pressure. A strand affects the lacquer colour
and broadens its highlight. Where a cut goes deeper, the colour changes to blue-green primer.
A few short sections reach bright metal. The polished android uses the same coverage to scatter
the glint, without the primer. No textures, new geometry, lights or render passes are needed in play.

The two sets use part coordinates in millimetres. As the estimated sample footprint grows, a
group of wires approaches its average coverage, then fades. At a 2 mm shader footprint, both
sets are skipped. This footprint is a quality setting scaled by range and field height. It is an
approximation to the true pixel width. The phone comparison renders at 432 × 540 with a
216 × 270 field, then upsamples. The scuff remains while individual strands merge. A small
screen also makes some curves look like repeated dashes. The next change should try wear tied
to the shape of a rim or a handle and observe a moving small screen.

**Why a close view mattered.** A dolly towards a fixed worker originally *lost* the strands.
In a fleet the camera uniform could hold zero or the previous actor’s local eye. Both field
paths now pass the hit distance of the current unit ray into the material. To isolate this,
the [studio script](../scripts/metal-study.mjs) temporarily colours the fitting green below a
0.6 mm shader footprint and red above. At 200 rows that puts the boundary at about 1.04 m.
The old standard path gave red at the close camera. With source `9016a84`, both standard and
portable paths returned centre RGB (9, 234, 9) near and (234, 9, 9) far. Neither the test
colour nor its threshold enters the app.

**Independent checks.** The old 3 m swatch sphere starts 10 m from its eye. A 5 mm footprint
skipped all scratches. Keep those swatches and add two with a 12 cm part radius and about
0.5 mm footprints. On the new and original shell and fitting samples, WebGPU and WebGL2
agree within one channel step in 255 on Chromium 156 SwiftShader. This tests the two
implementations of the material, not the different geometry used by each renderer.

In the same 56,550-pixel rectangle as above, the original had 4,509 pale pixels, the earlier
lines had 48 and the wire finish has 3. The longest pale run is one pixel. Relative to the
earlier lines, 890 pixels lost at least 12 red levels and gained at least 12 green or blue
levels at the **same locations under both lights**. No complete 3 × 3 patch met that rule.
This detects a narrow colour change. It cannot measure the true depth of a cut. Run
[the test](../scripts/metal-check.mjs) on the published lossless WebP files or on fresh PNGs.

**Studio cost.** At full size, three draws per view, 182 triangles for the pack or 206 for
the android. Moving just the key writes 752 bytes to buffers per frame. The phone tier uses
five draws including the half-resolution passes. No physical phone or headset was measured.
The [48-frame loop](studies/02-metal/lamp.mp4) holds the camera and pose while the sun
direction changes. [Frame 48](studies/02-metal/lamp.json) repeats the opening frame as a
check and stays out of the film. The older turn below still shows the earlier lines.

Reproduce from `lucidleangoose/` with Chromium, Node and FFmpeg. Use the same output paths
only for the corresponding captures.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/metal-study.mjs /tmp/wire
node scripts/metal-study.mjs /tmp/wire-phone --phone
node scripts/metal-study.mjs /tmp/wire-close --footprint
node scripts/metal-study.mjs /tmp/wire-portable --footprint --portable
node scripts/metal-study.mjs /tmp/wire-lamp --lamp
node scripts/metal-check.mjs /tmp/wire
node scripts/materials-parity.mjs --out /tmp/wire-swatches
ffmpeg -framerate 24 -i /tmp/wire-lamp/lamp-%03d.png -frames:v 48 -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart /tmp/lamp.mp4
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

### The pack at two distances

[Open the paired views](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/distance/).
The question came from the red pack on the market worker in the fourth
reference. If the red mark helps a viewer follow a worker, does it stay
in the same place as the crowd renderer changes level?

At c02e9fe run these commands from `lucidleangoose`. The control repeats
the incorrect light conversion of the first attempt.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/metal-study.mjs /tmp/pack --distance
node scripts/metal-study.mjs /tmp/pack-control --distance --raw-light
node --test --test-isolation=none tests/pack-distance.test.js
```

Use the [capture](studies/02-metal/distance/capture.json) and
[unscaled control](studies/02-metal/distance/unscaled.json). File names round
39.6 to 40. The camera looks at half body height along the studio viewing
direction. The eyes are parallel, 64 mm apart. At a 29° vertical field of
view on a 256 × 320 canvas, a body of height 1.696 m at 8.970 and 26.502 m
gives 117 and 39.6 projected pixels. These are 90% of the Quest crowd
thresholds for a person moving away. The normal change starts just below
each value. Scale, available slots and CPU load can move the change. Force
both endpoints in `createBodies` and finish the 0.35 s fade between levels.
Keep both eyes at the same level. This uses the game's field and instanced
mesh paths with the studio lights and full resolution in Chromium. The
two fields share the idle bones. The mesh uses its own standing bake.

Render with pack, without pack, then with pack again. The two copies match
by SHA-256 in every view. All 16 images also matched an independent run.
Changing only the pack flag identifies pixels where an sRGB channel differs
by more than 6 of 255. Overlap is the intersection divided by the union.
Positions use pixel centres. Y is mean relative luminance on the changed
pixels after sRGB decoding, with weights 0.2126, 0.7152 and 0.0722.

| Distance and eye | Level | Pixels A → B | Overlap | Shift x, y in px | Y A → B |
| --- | --- | ---: | ---: | ---: | ---: |
| 9 m left | Near → mid | 685 → 689 | 99.4% | +0.01, +0.07 | 0.166 → 0.166 |
| 9 m right | Near → mid | 681 → 688 | 99.0% | −0.02, +0.13 | 0.169 → 0.168 |
| 26.5 m left | Mid → far | 79 → 89 | 86.7% | −0.59, −0.11 | 0.163 → 0.199 |
| 26.5 m right | Mid → far | 78 → 84 | 76.1% | −1.12, +0.10 | 0.175 → 0.196 |

All the pack pixels in the distant views have a red channel more than 24
steps above both green and blue. The colour remains a useful cue here.
The simpler field keeps the outline. The mesh has a different pose and
sharp corners. Check the head and collar in the enlarged views as well.
Measure the gap and pack motion over a stride before adding more material
detail. This still test does not measure shimmer, fade quality or comfort
on a headset.

**A lighting trap.** Sending the same intensity to the mesh and field made
the far pack much darker (Y 0.064 left and 0.063 right). The mesh shader
divides by π. Apply the same π conversion as Titan's `DRIFT_LIGHT` to both
the key and ambient mesh lighting. All six field views were byte-identical
in the control. The market also has coloured fill, haze and local lamps.
Do not adjust the game's palette on the evidence of an unscaled studio shot.

### A row of sky below the helmet

[Switch eyes on the before and after views](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/distance/#neck).
The pack comparison revealed a second fault. In both far views, row 145
(counting from zero) had no person pixels at all. The figure spanned rows
138–180. Repeat the distance command above. After the repeat frame, hide
the entire person, render the same stage and compare each pixel with this
empty view. Count an occupied row if any channel differs by more than 6
of 255 at any pixel in the row. The same test on the six views drawn by
fields gave no missing rows.

The mesh builder tessellates the simpler field. It has no separate neck.
The top of the reference chest was at 1.4560 m. The bottom of the helmet
was at 1.4971 m. The 41 mm gap is in the geometry. For a bare head, the
gap was 57 mm. At 540af09 the upper tip of the chest sits halfway between
the neck and head joints, at 1.5673 m. The unchanged top triangles now
reach inside the head. Both mesh levels use the change. The solver, two
live fields and character palette stay the same.

[Before](studies/02-metal/distance/scan-before.json) and
[after](studies/02-metal/distance/scan-after.json). All eight final views
have continuous rows. The six field views have the same image hashes.
All eight pack masks have the same area, red count, centre and luminance
as before. Both far views used four draws and 808 triangles each including
the studio. The torso still has 60 triangles in the far mesh and 18 in
the smallest mesh. The zero-gap result applies to these two eyes and this
pose. It does not test all directions, the cross-fade or movement.

### One frame too soon

[Play the first switch at one twelfth speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/distance/fade/).
The red collar and the white boot bands flash on, disappear and return.
The pack in Dan's Titan market reference gave us a way to notice this.
The two stills at either end of a change of detail miss the problem.

The studio uses the same standing worker, light and two cameras as the
distance test. Hold the pose and the camera still. Take the settled frame,
request the other level, then advance by 1/72 s until the 0.35 s fade ends.
The requested sizes are 117 and 39.6 pixels. Select the levels explicitly
to test both directions at the same distance. A live camera also has
hysteresis. Use 64 mm between the eyes. Each run renders 28 frames per
transition including the control. Timing here is the simulation clock on
software WebGPU. No headset capture or inference about comfort.

| From and to | Changed pixels on frame 0, left / right | Back to original on frame 1, left / right | Original → revised studio triangles on frame 0 |
| --- | ---: | ---: | ---: |
| Near → mid | 96 / 106 | 90 / 101 | 316 → 184 |
| Mid → near | 640 / 658 | 603 / 624 | 316 → 136 |
| Mid → far | 39 / 34 | 36 / 29 | 940 → 136 |
| Far → mid | 321 / 332 | 294 / 304 | 940 → 808 |

Those pixel counts are for [929625e](studies/02-metal/distance/fade/before.json).
An RGB channel must change by more than six byte values to count.
At [2a2434c](studies/02-metal/distance/fade/after.json) all eight counts
on frame 0 fell to **zero**. Each studio shot went from five draws to four
on that frame. The shared city batch can still be in use by another walker.
The [original film](studies/02-metal/distance/fade/film-before.json) and
[revised film](studies/02-metal/distance/fade/film-after.json) include hashes
of all 256 × 320 RGBA frames for mid → near. Only frame 0 differed in
either eye. The viewer uses 96 × 152 crops of those frames.

The fields and the baked mesh interpret a zero fade code as fully visible.
At the switch the incoming share was zero. Both models were drawn in full.
Keep the live slot, but wait for a positive share before submitting it.
On reversal, keep each surface on the same side of the hash threshold.
The whole district uses its own fade, so it must hand back the level that
actually appeared. When a fast turn skips a level, free a contested live
slot before assigning it. The first fix failed the reversal and saturation
tests. The revised version passes both, including a waiter first in the list.

From `lucidleangoose/` with Chromium and Playwright installed, run

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/metal-study.mjs /tmp/goose-fade --distance --fade --check
node scripts/metal-study.mjs /tmp/goose-film --distance --fade --film --check
node --test --test-isolation=none tests/{crowd-sdf,pack-distance}.test.js
```

For the original, use a separate checkout of 929625e and copy only
`scripts/pack-fade.mjs` from 1fbc821 for the film export. Omit `--check`
to record failures. The first trial at 0254268 and the later 2a2434c
gave identical uninterrupted traces. The two film sheets from 1fbc821
and 2a2434c matched byte for byte.

**Still visible.** At the midpoint, gaps can reveal the background.
For each eye, take the pixels that differ from an empty view at *both*
ends. Count how many match the empty view at any one intermediate step.
The worst far → mid sample in the right eye lost 44 of 315 such pixels.
The first-frame fix left this peak unchanged. The live surface and its bake
can hash different points along one camera ray. Test this with an offset
light and a moving camera before changing the shader. Keep a shared position
in both eyes and measure the extra cost of a second surface.

### The camera moves

[Moving-camera test and data](studies/02-metal/distance/gaps/README.md).
One proposed shader filled more gaps on all 16 fixed replays. A small
head movement exposed more abrupt changes with portable fields at half
resolution. We kept the measurement and removed that shader. Check
each level alone, then the blend halfway through a switch.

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

### Original walk

The [starting trace](studies/03-hand/before.json) uses the near Crumble document from
8a76f97. To reproduce it, use a checkout at d2a2622, the last revision before changing the hand.
Run `node scripts/crumble-plant.mjs` for an overview or add `--json` for the full record. The sim settles for two seconds, then walks straight at `crumbleWalk` on flat ground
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

### Roll the hand into contact

[Walk with Crumble](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#crumble)
or [scrub through the landing](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/03-hand/#motion).
The amber streak in the proposal needs a convincing interruption. Fixing that edge meant
matching the point that carries the weight to the shape people can see.

In 8b041da the centre of the 0.60 m support sphere moves with the wrist. Fit the difference
between the end of the hand and the sampled surface, less the radius, to a cosine and a sine
of hand pitch over loaded poses of both hands. Their coefficients were −0.050 and 0.240 m,
with a 1.64 mm RMS residual. The centre lies 5 cm up and 24 cm forward from the old endpoint
in the hand frame. Scale these dimensions with the animal. A single offset sole supplies the
same target in swing and stance. Friction acts at the tangent on the paving. The three soft
knuckles yield by up to 10 cm without moving the bones. The distant hand uses one reshaped
ellipsoid. Counts hold at 67 shapes in nine regions near and 25 in six far.

[Original measurements](studies/03-hand/rolling/impact-before.json) and
[rolling pad](studies/03-hand/rolling/impact-after.json) cover frames 180–500 at the
same walk speed. Heights use every loaded frame. Each pair below is left / right.

| Measure | Original | Rolling pad |
| --- | ---: | ---: |
| Near mean absolute height error, mm | 58.27 / 62.62 | 8.29 / 7.76 |
| Far mean absolute height error, mm | 302.42 / 297.18 | 8.39 / 7.70 |
| Median knuckle travel, mm per frame | 5.04 / 3.46 | 0.45 / 0.38 |
| 95th percentile travel, mm per frame | 23.65 / 21.03 | 0.85 / 1.01 |

The largest remaining gap is 3 mm near and 5 mm far. The deepest cuts are 18 and 20 mm.
The [left hand trace](studies/03-hand/rolling/after.json) gives −9 mm and 2,036,429 N at
246 and −12 mm and 1,609,079 N at 277. The finer grid agreed to the nearest millimetre on
all 60 loaded frames. For travel, carry the previous frame's lowest point forward with the
middle knuckle for one frame, including the treadmill displacement. This approximates skin
motion in the smooth blend. A sequence of fresh minima would count rolling as sliding.

At 720 Hz the first left hand contact now begins at frame 236 step 10, carries load through
296 step 8 and releases at 299 step 9. The zero at 252 has gone. Peak force went from
44.50 to 3.13 MN, the first 20 ms impulse from 112,577 to 52,211 N·s and the whole plant
from 1,567,999 to 1,697,355 N·s. Each of five complete plants has one loaded interval and
peaks between 3.13 and 4.39 MN. The original four each had two intervals and peaked at
36.40–70.18 MN. A right plant now starts inside the window at 183. These are simulation
measurements for this body and gait. They do not establish a biological target.

### Try to break the change

Use a second checkout at d2a2622 with dependencies installed to reproduce the baseline.
Run the same probes with its path after the script name. Omit the path for today's body.

```sh
node scripts/crumble-contact.mjs /path/to/d2a2622/lucidleangoose
node scripts/crumble-contact.mjs
node scripts/crumble-contact.mjs --pace=0.5
node scripts/crumble-contact.mjs --pace=1.5
node scripts/crumble-contact.mjs --gaits
node scripts/crumble-plant.mjs --substeps
node --test --test-isolation=none tests/crumble-contact.test.js
```

The [original](studies/03-hand/rolling/gaits-before.json) and
[new](studies/03-hand/rolling/gaits.json) 26 s trials at 60, 72 and 90 Hz all give one
touchdown per stance. At 60 Hz, mean centre travel across limbs as a percentage of stride
fell from 3.9 to 2.8 at normal speed but rose from 2.3 to 3.5 at half speed and 2.1 to 4.2
at 1.5×. The centre travels as the hand rolls. The independent check on the surface matters.

| Pace | 95th percentile knuckle travel in mm per frame, left / right at 60 Hz | Evidence |
| --- | --- | --- |
| Half | 10.20 / 16.18 → 0.70 / 0.78 | [Before](studies/03-hand/rolling/pace-0.5-before.json) · [After](studies/03-hand/rolling/pace-0.5-after.json) |
| Fast | 21.14 / 21.58 → 3.62 / 6.12 | [Before](studies/03-hand/rolling/pace-1.5-before.json) · [After](studies/03-hand/rolling/pace-1.5-after.json) |

There is residual slide. The `slides` entries in the reports group consecutive solver
steps that reach the friction limit. At each such step reconstruct the horizontal velocity
from the trunk rates and joint columns after the impulse solve. Subtract ground velocity
and integrate the speed to get a path length. This tracks the solver point, which moved
from the centre to the tangent. For comparisons between models use the knuckle measure above.

- At half speed all 50 sliding steps of the right plant at frame 336 occur on unloading.
  Ten steps beginning at 460 step 11 account for 2.79 mm and forty beginning at 462 step 7
  account for 36.45 mm. Together they carry 0.194% of the plant's upward impulse.
- At fast pace there is also a brief landing skid. The right hand at frame 365 step 3 has
  13.22 mm in a single step at 9.516 m/s. That is easy to miss at 60 Hz. Check whether the
  wrist can slow before touching down without delaying the plant. Keep the test on both hands
  and repeat on a turn before using this contact on a curved branch.

Three useful failures shaped the decision.

- Moving the sphere alone left the 95th percentiles at 26.32 / 23.90 mm. Apply the
  impulse at the surface and include angular velocity there.
- Applying soft contact on approach to every body hurt one fast walker. Seed 29, age 25,
  1.2× pace at 60 Hz went from 23.3 to 181.2 mm median travel. Restrict this behaviour
  to a limb with positive `padTravel`. The 84 rows of `node scripts/person-body-measure.mjs --roll`
  then matched the original again.
- With a three-second settle, a straight lift over 12% of swing left a worst stance at
  35.5% of stride in one trial. Crumble uses 10%, zero lead and `swingNull` 0.8.
  Keep the two-second and three-second starts in the tests.

### Replay the landing

[The four new views](studies/03-hand/rolling/capture.json) cost the same draws, triangles
and uploads as the original studio. The [film](studies/03-hand/rolling/plant.mp4) replays
96 consecutive engine poses, walk frames 216–311, at 24 fps for 0.4× speed. It keeps the
8 cm camera and its horizontal field of view. The [frame record](studies/03-hand/rolling/motion.json)
contains positions and hashes of the original JPEGs before video compression. Revision
5e4ffbf packages the same model as 8b041da. The chart uses the final force sample of each
60 Hz frame. Use the substep probe to see shorter peaks.

```sh
node scripts/crumble-plant.mjs --motion > /tmp/hand-motion.json
CHROMIUM=/usr/bin/chromium node scripts/crumble-studio.mjs /tmp/hand-motion.json --out /tmp/hand-frames
ffmpeg -framerate 24 -start_number 216 -i /tmp/hand-frames/paving-%d.jpg -frames:v 96 -an -c:v libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart /tmp/plant.mp4
CHROMIUM=/usr/bin/chromium node scripts/crumble-study-browser.mjs /tmp/hand-frames
```

The last command verifies the archived hashes if the original JPEGs are available. Omit
the directory after a fresh capture on a different GPU or browser. The check still
verifies all eight saved stills, switches the two models at both frames, seeks the film,
compares the chart with the force trace and plays to the end. Use a browser with H.264.

Next try one strip of reflected office light, anchored to the street. Look for a break
under the hand that closes as the pad leaves, from both heights and with a moving eye.
Keep this separate from the force test. The released game still uses the existing paving.

### Return to the street

The low camera in the dusk concept suggested a reflection under a loaded hand.
Before adding light, [check the actual surface](crumble-patrol-20261216.md#the-street-is-higher-than-the-road).
The two studio poses still press 9 and 12 mm into their flat floor. On the opening
patrol, the footway is 120 mm higher than the road. The near hand cuts as much as
138 mm into the granite. Keep a frame at the worst gap (left, 112 at 60 Hz) and
a second at the next kerb crossing. Compare the same route and times after the fix.

The granite panels use the texture in `src/worlds/wharf-detail.js`. The road uses
`ldnQuay` in `src/engine/gpu-facade.js`. A highlight added only to the road would
miss 525 of 534 loaded samples in this test. Keep the office light fixed to the
buildings as the camera moves. Check the break in the reflection against the force
trace and the height of the receiving surface.

### Give an effect a time as well as a place

[The missing 0.8 seconds](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/03-hand/stomp.html)
returns to the same question as the dusk still. Which hand carries the weight?
Switch between the old cue and the new load while stopped on frame 661. Jump
to first load and step back one frame. In the side view watch the rear feet
as the hands fall. The [patrol notes](crumble-patrol-20261216.md#the-missing-08-seconds)
give the measured forces, the new agent signals and the failed attempts to keep
the feet still.

To reproduce, use this study's scripts with the game at ab5309c and a second
checkout of fedf2b7, both with dependencies installed. From `lucidleangoose/` run

```sh
node scripts/crumble-stomp.mjs /path/to/fedf2b7/lucidleangoose > /tmp/stomp.json
cmp /tmp/stomp.json docs/studies/03-hand/rolling/stomp.json
CHROMIUM=/usr/bin/chromium node scripts/crumble-study-browser.mjs
```

The recorder steps two patrols at 60 Hz. It checks that joint positions, pad
heights and forces agree at the stored precision, and that each dust burst
starts at its intended event. The 163 frames use the street axes at frame 594
throughout. The diagram joins joint centres and projects the actual particle
centres. Positions are rounded to centimetres, upward force to kN. The chart
shows pad height above the road. The earlier close-up uses a flat studio floor
and a different time origin.

For the next motion study, keep three frames around the change in contact.
Show the moment before, the first positive force and the release. Record the
surface under each effect and test whether the camera and the body can move
independently of a mark left on the ground.

## Study 04 · The early footfall

[Play or step through the landing](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/04-ankle/).
The people in the street and market references have to carry their weight
between stills. Here is a test for an artist checking the interpolation.
Use the same instants in the original and the revised walk. Do not line
up the impacts. The time difference is the result.

The diagram uses the actual leg and the three rigid sole points. It shows
the left side of walker 5, aged 9, at 1.4× preferred speed on flat ground.
The camera looks along the lateral axis. Both views use the same fixed
origin on the ground, in millimetres. The dot shows the selected sole
point before the solve. The arrow and rate show the outcome of that
substep. The toes that bend for drawing are outside this measurement.

[Recorded substeps](studies/04-ankle/steps.json) · [Loads and regressions](people-ankle-20261216.md)

* At frame 135, step 2 the original ball of the foot carries 3.3984 BW
  for a single substep. The next display frame misses it.
* At 137, step 7 the original contact is only a candidate. It carries
  no weight. A candidate and an impact need separate marks.
* The revised first load at 144, step 3 comes 64 substeps later than
  the original first load. This is 102 ms at 630 Hz. The revised foot
  stays loaded through the end of this sample.

To remake this study, use two clean lucidleangoose directories at
7c4c2fe and 4666edf with their dependencies. From the study checkout
run `node scripts/ankle-study.mjs BASE CURRENT`. The script checks each
projected contact point against the solver and replays the contact
benchmark for all 154 samples per side. Substep numbers start at one.
This diagram is a motion diagnostic. It adds no scene geometry.
Next inspect the ground force and the flexible toe together on a turn.

## Study 05 · Through the floor

The [side view of Crumb](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=shift)
leaves the supporting fist in almost the same silhouette at 30 N and
172 N. What can a viewer infer from the outline alone? Try changing the
camera before adding a new tissue model.

[Look up through glass](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/press.html?scene=reserve&tick=216).
Keep the two simulations independent. Use the same floor plane, clock
and scale. Draw the supports, actual ground reactions and projected
centre from each solve. The 3D fur and grid are an offline treatment of
the studio fields. Each glowing disc marks a single solved point. The
model has no pressure map of individual fingers.

The unexpected detail was the amber triangle in the passing take.
The white dot has already moved beyond its edge. That led us to count
the part of a reach that the original score overlooks. We repeated all
480 simulations with that extra observation. The [scores, steps and
print recipe](studies/05-figures/README.md#through-the-floor) record the
result and the failed intervention. Keep the new camera available for
other support tests. Leave the extra effort off in the street.

For the next experiment, keep a predeclared set of strides unseen.
At the same instants compare body velocity, the ground impulse and
the position of the planted pads. Check whether the body returns
over the loaded area without a catch step. Record the scene cost
separately if this view moves into realtime.

## The coat in the street

[Step through the stride](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/coat.html?frame=4)
· [Method and limits](people-body/aisle.md#room-for-a-coat).

Take one cue from the first supplied still. Even at a similar value to
the body of the coat, the sleeve has an edge you can follow. Frame 4
of the first London walk lost half a hand. Keep the lighting and colours
fixed. Use the coat dimensions to guide the wrist and elbow. Check both
hands as they move past the waist. Keep the same support impulses.

The front and 45° renders agree on the arm path. Accept this change for
free walking. Leave garment shape open. In frame 3 a purple knee breaks
the front contour. The hem is round where the reference cloth hangs in a
line. Fit the cut to the moving legs, then rerun the arm checks. Widening
a single sphere would put the hands back inside the coat.

### Return to frame 3

[Look at the cut](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/coat.html?study=hem&frame=3)
and switch between Sleeve and Hem. Match the leading foot and shoulder.
Follow the lower edge from left to right, then look along the leg at 45°.
The flat cap alone failed. The legs must take up the slack on the wide
step. The first straight cut also left a shelf around the waist. Bringing
the jacket out to the full width of that shelf cost sleeve clearance.
Leave a small seam and measure all three surfaces. See the
[rejected cuts and clearance table](people-body/aisle.md#a-moving-hem).
The remaining stiff line across the hem is a good test for local cloth
deformation. Preserve the planted feet and the bag strap when testing it.
