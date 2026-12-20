# The two clothed human models on Hampstead Heath, Earth −1

[Walk in a blouse and trousers](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=human) · [Run in a sports kit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=human)

On the [Heath entrance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/) choose **F walk**, **F run**, **M walk** or **M run** under **Clothed humans**. From Live balance, open the menu and select **Model or view → Clothed human**. Both use the [110 kg profiles](heath-gait.md#four-starting-profiles), including in the updated MP4. Their mesh reference thicknesses stay fixed as the sliders change.

## Models and rights

Both source models and the adapted meshes with textures are licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

* **F** uses [Free 018 Kana Walk](https://sketchfab.com/3d-models/free-018-kana-walk-f465652729944a66aed790cd88fa0b0f) by [ddd](https://sketchfab.com/endonoriko). [Original GLB via Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-070/f465652729944a66aed790cd88fa0b0f.glb). 10,753 vertices and 19,422 triangles.
* **M** uses [MALE CHARACTER V10](https://sketchfab.com/3d-models/male-character-v10-6da835cb255146fb9efdf0bc8ae1cf09) by [prajivtv](https://sketchfab.com/prajivtv). [Original GLB via Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-001/6da835cb255146fb9efdf0bc8ae1cf09.glb). 25,586 vertices and 42,712 triangles.

Lucid Goose changes the reference posture, scale, limb alignment, shoe fit, joint weights, materials and lighting. The [asset builder](../../scripts/build-heath-human.py) reads the original geometry, normals, texture coordinates, joint weights and inverse bind matrices. It omits the animation tracks. The textures stay in their source formats. Both bodies share the [live simulation](heath-gait.md) and its limits.

Download both GLBs into one folder using the names in the links. With Python, NumPy and SciPy, run the following commands from lucidleangoose. The first command checks both SHA-256 digests and the embedded licences.

```sh
python3 scripts/build-heath-human.py /path/to/glbs
node scripts/build-heath-screen.mjs
```

## Compare the motion

[Download the 5 s comparison](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/walk-run-gallop.mp4) · [Run the lioness at quarter speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lion.html?speed=0.25)

The movie also uses [Free strong lioness - 4k](https://sketchfab.com/3d-models/free-strong-lioness-4k-84d56e6cfcf247cb8fe468312f371677) by [Pebegou](https://sketchfab.com/Pebegou), adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We packed the mesh, adjusted the pads and supplied the motion. See the [lioness model and checks](../studies/picture-house/lion.md). The [capture script](../../scripts/heath-motion-sample.mjs) advances each demo in 1/48 s steps after warmup. The 120 frames play at 24 fps. Each camera follows its own subject. Compare timing and shape, as the panels use different scales.

Pause the human, drag to the side and change **Model or view**. Both forms can walk, run or stand. The garments belong to the textured surfaces. There is no independent cloth solve on these two models. The simulation moves the surface using the same joint and tissue state as the anatomical view. Switching views preserves the time and loads. The source hand weights set a relaxed finger pose before the build joins the fingers to the forearm. The face, gaze, hair and grip remain fixed. The bodies are separate surface fits to a common rig. The fit does not recover an individual's internal anatomy.

The first fit let the shin rotate parts of each sole. The builder now transfers that weight to the foot below the ankle. [Both shoes on each form](../../tests/heath-human.test.js) reach the resting plane 82 mm below the ankle at heel and forefoot. The narrow heel uses the same two contact pads as the trainer. Footwear-specific contact, dynamic toe flexion and shoe deformation remain open. At 74 kg the walking peak of 1,429 N in the [30 s trials](heath-gait.md#walking-references) is still high.

## What runs where

| Stage | Clothed humans | Lioness |
| --- | --- | --- |
| Motion | WebGPU advances the reduced body at 240 simulated Hz. Sensing and recruitment use the same state as contact. A phase controller still schedules swing and lift-off. | JavaScript schedules four paw loads, integrates vertical motion and solves the joint angles by inverse kinematics. |
| Surface | GPU vertex weights and seven local tissue responses. The same vertices cast a depth shadow and draw the surface. | GPU skinning and shadow from the joint matrices. |
| Host | JavaScript sets controls and time, decodes textures once and submits work. No per-frame body readback. | JavaScript uploads the posed matrices each frame. |

The human simulation currently assigns one GPU invocation to a walking body. This limits parallelism within one character. The main integration loop and the binding passes have fixed connections. They do not yet provide an editable network like [Houdini 21](https://www.sidefx.com/docs/houdini21.0/muscles/overview.html).

The [loaded calf test](calf-bench.md) now runs in a separate WebGPU workgroup per leg, with one lane per tissue section. The next step is to bind those sections to the anatomy. The [longer plan](muscle-walk.md#towards-houdini-21) calls for replaceable stages with explicit input and output buffers. A delayed feedback edge must carry sensed state into the next solve so the graph cannot apply a load twice.

## Verification

Chromium with SwiftShader passed both human forms, two camera directions, close head views, paused changes, running impacts and a phone viewport. The lioness test sampled 500 phases. Each paw landed once and the greatest loaded height error was 0.097 mm under the planned contact constraint. These software tests give no Quest frame rate. A no-WebGPU check downloaded the MP4 from both failure screens and compared the bytes. The controller still needs force, yaw and head stabilisation work.

```sh
export CHROMIUM=/usr/bin/chromium
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-screen-smoke.mjs --human
node scripts/lion-browser.mjs
node scripts/heath-downloads.mjs
# Optional rebuild of the comparison. Requires ffmpeg.
node scripts/heath-motion-sample.mjs
```
