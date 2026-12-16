---
name: goose-visual-studies
description: Turn a Lucid Goose realtime scene into a still or motion study, then test one idea in a reusable model, SDF, material, light or physical interaction. Use for concept art from previz, visual comparisons, scene captures, material experiments or handover of visual work across contributors. Includes the London and Titan canopy example.
---

# From a game frame back to the engine

Work in `lucidleangoose/`. Read [the method, reference list and record template](../../docs/visual-studies.md)
and the current sprint record linked from the handoff. Check for an existing study before starting one.
Give the experiment a specific question that can be answered from a second angle or a moving light.

1. Capture a production object or scene with a repeatable camera, clock and seed. Save the original and
   a challenging angle before editing. For a clip, log the inputs and contact times. Use the same replay
   to inspect motion across the full interval. See `scripts/awning-study.mjs` and
   `docs/studies/01-canvas/shot.json` for a studio capture. Keep the shot file fixed for comparisons.
   Check `capture.json` for the commit, changes, settings, image hashes and measured costs.
2. Give the original to the artist or generator. Preserve the camera, scale, action and anchors. Ask for
   one change. Record the prompt, image source and any invented details. Label the proposal clearly.
   Keep private inputs out of public commits unless the owner has cleared them.
3. Find the smallest reusable change that can explain the effect. Move the eye to test a silhouette,
   move the light to test a finish and move the actor to test a constraint. Check the field and its
   bake for an SDF change. Keep surface detail fixed to the object and filter it at distance.
4. Use the same views, light and replay to compare. Try the change on a second subject. Include a close
   view where attachments cross the surface. The first London canopy hid protruding posts from above.
   Check both eyes on a device when available. Report any missing tests.
5. Count draws, triangles and uploads. For costs in a populated scene use `skills/quest-webxr/SKILL.md`.
   Test the populated scene as well as the studio. The first canvas study kept the studio draw count
   but split two batches in Titan. Run `node --test --test-isolation=none tests/titan-stream.test.js`
   for the city check. Keep the studio and game results distinct. Save the evidence, including failures, in
   `docs/studies/<number>-<subject>/`. Update the study record, sprint and worklog. State the decision
   and give the next contributor one command and a testable prediction.

Example · [Under canvas](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/01-canvas/).
London and Titan share one instanced shape. The darker seams and folded edge use the original lighting.
A future wind test must hold each tied corner still in both markets.

For a material, add the finish to the swatches in `scripts/materials-parity.mjs`. A passing swatch
cannot tell you whether a scratch floats over a moving part. Rotate the actual shape in a test and
compare the part coordinates. Move the camera and then the light separately. See the
[metal study](../../docs/visual-studies.md#study-02--hard-wear) and `scripts/metal-study.mjs`.

For a loaded limb, measure the gap and force independently of the picture before asking
for art. Fix a low camera to the ground. If the simulation runs on a treadmill, add the
distance travelled to the actor's root in the replay. Capture the same times even if a
change moves the landing. The [hand study](../../docs/visual-studies.md#study-03--a-hand-on-the-paving)
uses `node scripts/crumble-plant.mjs --studio` to turn two measured poses into four shots.

For motion use `node scripts/crumble-plant.mjs --motion` and the
[studio and encoding commands](../../docs/visual-studies.md#replay-the-landing).
The film renders every simulation pose at 60 Hz and plays at 24 fps. Map the displayed
frame back to its source using the media timestamp. Scrub to two known poses and compare
the readout to the saved forces. A frame may miss a brief impact. Check `--substeps`.
When the pad rolls, carry a surface point through one frame in bone coordinates. Compare
its travel with the centre's travel, then test another pace and the distant model.

Return the same measurement to a real street. Transform the loaded point with the actor,
then test the actual mesh beneath it. Count uncovered samples. A treadmill on the road
plane missed a 120 mm kerb in [the Crumble patrol](../../docs/crumble-patrol-20261216.md#the-street-is-higher-than-the-road).
Use `node scripts/crumble-paving.mjs --fine` before adding a contact shadow or reflection.

For an effect tied to motion, save two runs in one fixed street frame. Prove the
poses match before offering a switch between effects. Check the first frame
with positive load, the frame before and the release. Compare the recorded
effect centres with the receiving surface. Keep time units and rounding in the
record. See [the stomp replay](../../docs/visual-studies.md#give-an-effect-a-time-as-well-as-a-place).

### Compare a feature in two eyes

Use [the pack study](../../docs/visual-studies.md#the-pack-at-two-distances)
as a worked example. Call the production crowd renderer, select the same
level for both eyes and compare both levels at one distance. Record the
actual field resolution. Capture with the feature, without it, then with
it again. Require a match between the two copies before measuring the
difference. Record the lighting convention. The Titan mesh lights take
a factor of π before the shader's division by π. A still cannot test
shimmer, motion through a fade or comfort on the device.

For an apparent break in a figure, capture the same view without the actor.
Check for complete background rows between the first and last occupied rows.
Then measure the separation of the actual mesh parts in metres. Check both
eyes again after the change. See [the helmet test](../../docs/visual-studies.md#a-row-of-sky-below-the-helmet).

For a level change, hold the camera, pose and light still first. Compare the
settled frame, the request itself and the next step before testing movement.
Use `node scripts/metal-study.mjs /tmp/goose-fade --distance --fade --check`.
Add `--film` to export the two views of the collar appearing. Verify a reversal,
a pause, a district change and a full set of live slots. A still on either
side of the [first frame](../../docs/visual-studies.md#one-frame-too-soon)
missed the fault. Keep missing coverage during the blend as a separate count.

Hold the blend at half share for a [moving-camera check](../../docs/studies/02-metal/distance/gaps/README.md).
Use `--distance --pan`, then add `--oblique`. Repeat both with `--quest-pipeline`.
The field tier alone sets the crowd caps. The last option also verifies
that the stage uses portable fields at half resolution. Report the actual
pipeline. A software camera sweep cannot establish headset comfort.

For [short contacts between frames](../../docs/visual-studies.md#study-04--the-early-footfall),
replay both versions at the same instant. Mark the selected point, contact
candidate and actual load separately. Use the bone transforms from the start
of each solve with the impulse it produced. Compare to the ordinary bench.
