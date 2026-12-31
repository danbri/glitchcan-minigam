---
name: goose-visual-studies
description: Turn a Lucid Goose realtime scene into a still or motion study, then test one idea in a reusable model, SDF, material, light or physical interaction. Use for concept art from previz, visual comparisons, scene captures, material experiments or handover of visual work across contributors. Includes the London and Titan canopy example.
---

# From a game frame back to the engine

For Ana read [Ana and Holosuite](../ana-holosuite/SKILL.md) first. The fruit tasks below are archived. Use the shared actor in Holosuite for present work and check motion over sequences across multiple seeds.

## Comparing Atlas with the source

Use [the app map](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse) and keep the pose, clock and tide fixed while switching Atlas surface between Original colour and Live. Check contact shadows at the feet and near silhouettes. Then use Depth to check the water or ground and Orbit samples to expose missing surfaces around corners. Return to Live before judging animation. Compare [the earlier app](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/classic.html) on a matching route. Keep the original still, another angle and the failure in the [player record](../../docs/atlas-worlds.md).

## Archived orchard and Drift market comparisons

Test [Portrait](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=portrait&time=5) at 1, 5, 7.4, 11.8 and 16 seconds. Check both eyelids, the hairline, the collar and occlusion by fruit, foliage and the sleeve during the highest reach. Check [Fingers](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=fingers&time=1.1) against the Hand and Bough views. See [Faces](../faces/SKILL.md) for the coordinate frames. A head at rest follows the last apple until it settles.

Open [Ana’s orchard](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard) in portrait, then inspect Hand, Bough and Basket in Settings. Check the wrist and thumb from opposite sides. Require the fruit to follow its simulated centre through contact, release, bounce and rest. Score only settled fruit wholly inside. Test with wind, an unreachable target and zero strength. The fitted mesh and gesture are approximate. Do not infer physical finger contact from a single frame. Run `CAPTURE=/tmp SITE_ROOT=dist node scripts/orchard-browser.mjs` and use the [arm and cache checks](../../docs/orchard.md). Preserve the real costume and portrait when changing the arm.

Inspect the [fruit stall](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_fruit&time=night), the aisle at night and the opposite side at dusk. Inspect lamp highlights in motion. They should move with reflection angle while paving wear stays fixed to the lot. The stall stock is scenery and has no inventory link to the orchard.

## Canary Wharf · 22 December 2026

Compare [the same moonrise on still water](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/wharf.html?view=river&light=night&time=1.1&water=glass) and [in chop](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/wharf.html?view=river&light=night&time=1.1&water=chop) before changing the reflection pass. Vary only one setting per comparison. Check [the landing](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/wharf.html?view=pier&light=dusk) and a close animal view in both aspect ratios. Keep the OSM attribution in published captures. The field material library rolls off and gamma-encodes its output. Undo that transform once when compositing into this HDR target. A faded red coat and white legs are a warning. Verify actual contacts by sampling the fields at the paws and webbed feet. See the [measurement and failure record](../../docs/studies/titan-atlas/README.md).

## Drift after dark · 22 December 2026

Use [Orchid Walk](../../docs/studies/titan-atlas/README.md) to check whether the old art direction survives a new renderer. First read the scene at phone size. The dragon's gaze, moth and Parkie's paddle should form a visible exchange. Keep the heart tower, indigo distances, warm paper lamps, side stalls and broken wet reflections legible without competing with the eyes. Change the distance and azimuth. In the first right-hand view Parkie obscured Squibb. Recheck noses, hands, satchels and pressure collars from the onlookers' side. The people are still stylised. A strong wide view is insufficient evidence for close character work.

Capture the real frame with `?site=market&time=1.1` and a 1184 × 756 viewport. Wait for the map and queue, hide header, footer and touch controls only for the still, then repeat with controls at 390 × 720. Material codes must remain flat across triangles. The first heart tower speckled because an interpolated ID was truncated to its neighbour. Compare a second time sample before accepting the lighting. See [planet-splats](../planet-splats/SKILL.md) for probes.

## Cast, surfaces and review on the Heath · 21 December 2026

Read [the session map](../scene-direction/session.md), [fitted sources](../../docs/people-body/heath-human.md) and [the attention comparison](../../docs/people-body/variation.md). Preserve the owner's judgement that the early shuffle, rigid costumes and same-face crowd were inadequate. Live body behaviour has priority over another showreel.

* Keep separate presets for the old kit and the two clothed adult scans. Source of truth is `scripts/heath-presets.mjs`. The requested clothed defaults both weigh 110 kg, with a 20 N·s shoulder control. In mm for thighs, calves, upper arms, abdomen, glutes, jaw, chest respectively, the F reference is 19.9, 15.8, 39.6, 22.1, 33.6, 18.0, 32.5. The M reference is 19.0, 13.5, 23.4, 23.8, 32.0, 17.0, 18.2. These are user-selected controls. Never present them as measured anatomy from the scans. The earlier training kit used 109 kg and 22 N·s.
* Keep mass and regional volume independent of damping, passive support, tissue attachment and garment stiffness. Larger bodies must stay available. Model underarms, abdomen, glutes, jowls and chest with different attachments and phase lag. Limit chest motion during a run and model the support of a bra or sports garment underneath clothing. The requested 10% reduction was a motion correction. Do not progressively shrink anatomy to conceal oscillation. Hard suit shells must stay joined to their ring, pack and controls. Test both turns and impacts.
* Everyday clothes should form the default crowd. Keep the space suit, business wear, loose combat clothes, field fatigues, silk robes, swimwear, senior UK surgeon, fire brigade, UK police and baker as explicit context-specific choices. Do not infer a role or personality from an outfit. Avoid a crowd of uniforms, sports teams, or the same heavy winter clothing in every climate.
* Mira, Mira2 and Ana are separate identities. Preserve the reference sheets as design input. Mira2 has dark, loose hair, olive and terracotta summer clothes and the optional warm knit. Ana has short dark curls, freckles, goggles, scarf and orange work gear. Preserve distinct face structure, hairline, part, volume, gaze, blink and mouth motion. Check the older Mira, Ruth and Anya for regressions. Avoid a pasted-on photographic face or extra floating hair geometry. Inspect every person side by side, in profile, from behind and in motion on a small screen.
* Fine wire-wool scratches, directional worn metal, thinning layers and occasional exposed colour are the Crumb target. Reject broad flaking paint, cow patches or grain that swims with the camera. Compare a grazing light and a distant moving view. For Titan revisit the supplied sunlit square, layered haze, roof profiles, high planters, market stalls and tiny human scale cues in the five-still study workflow.
* Keep the face and canvas reachable while settings are open. Use drawers, scope touch and zoom to the canvas, check safe areas, and test pointer capture on camera changes. Give public HTML pages with ordinary links to each study, direct file links with download names, and ZIP alternatives for films on iOS. Do not rely on a chat player, long press or a share sheet. Label older films and any fallback still with the controller they actually show.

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

## Pinches stay in the demo

The camera itself (what each gesture does) is defined in the [camera-gestures skill](../camera-gestures/SKILL.md).

For every interactive study, load the shared [styles](../../docs/studies/picture-house/gestures.css) and
[gesture guard](../../docs/studies/picture-house/gestures.js) early in the demo document. Keep the parent
document untouched. Use `touch-action: pan-x pan-y` on `html` and `touch-action: none` on the scene canvas.
Route two captured canvas pointers to camera zoom. Pinching anywhere in the demo must never zoom or resize
the browser page or surrounding frame. Viewport metadata alone is insufficient.

Scope `user-select: none`, `-webkit-user-select: none` and `-webkit-touch-callout: none` to play surfaces
and buttons, including nested labels. Use `data-touch-bar` only on fixed control bars where a finger can
stay down without scrolling. Preserve selection in prose and editable fields, link menus, native inputs
and one-finger drawer scrolling. Keep native buttons, visible focus, accessible names and click handlers.
Cancelling every touch can break taps. Never block keyboard or screen reader activation.

Run `node scripts/heath-gestures-check.mjs` and `node scripts/heath-streets-smoke.mjs --director` in
`lucidleangoose/`. Check the following in both an iOS in-app browser and Safari. Record any untested devices.

* Hold **Brake** on the label, slide slightly and release. Check for unwanted selection handles, magnifier
  or callout. Verify the next tap works once. Check keyboard and VoiceOver activation separately.
* With a drawer open, spread and squeeze on the canvas and across controls. Only the canvas pinch should
  change camera distance. Check that `visualViewport.scale` and frame dimensions stay constant and the next
  single drag works. Repeat embedded and standalone. Also test Safari gesture events and Ctrl-wheel trackpad pinch.

## Pictures of Ana without a browser or a build

`scripts/node-pictures/run.sh` draws the real app code with Dawn in Node on the software Vulkan driver of Chromium. It needs a folder with `npm install webgpu jpeg-js pngjs` (`PACKAGES`).
A portrait of 832 x 1248 takes 20 to 60 s on a busy computer. Use it for quick rounds and for variants of the shader text. Limits: no page around the picture, no real speed, no device faults. The last check stays the app in a browser.
Expressions come with the mix argument, `{"Smile":0.6}`; they need more than 1 s of time to arrive. Always show at least a front, a turned head and a smile: one good still proves little.
