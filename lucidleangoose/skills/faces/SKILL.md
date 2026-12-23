---
name: faces
description: >-
  Work on the muscle-driven faces of the twelve people of Lucid Goose (lucidleangoose/docs/studies/faces/) - 25 face muscle pairs with bone and skin
  attachments, a skin layer solved offline (linear finite elements), a jaw with hinge and slide, eyeballs with lids that follow, lip contact, wrinkles,
  designed reflexes from the body state (arousal, danger, effort, tiredness, breath, gaze, push, dry eyes) and the lip and jaw link to the tongue gym.
  Use for changing a muscle, a face or a reflex, for feeding a body signal into the face, for putting the head on another figure, or for a fault such as
  a gap in the lids, teeth through the lip or a slow page. Covers the build from ICT-FaceKit, the checks and the faults already found.
---

# Faces: muscles, skin and reflexes

## Orchard integration

The [WebGPU orchard](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=portrait&time=5) runs the shared Face and Reflexes on the CPU. See [the orchard record](../../docs/orchard.md). Use `src/engine/orchard-face.js` to send the world target through the inverse neck turn before solving the eyes. The head mesh and the hair in the suit shader read the same pitch, yaw, lift and pivot. Do not shift the eyes by the body floor offset again. Run `node --test --test-isolation=none tests/orchard*.test.js`, verify `Planet.gaze_roundtrip` via Lake and inspect the moving lids, lashes and final expression. Time links replay the 60 Hz signal history. Reset must rebuild reflex state too. The point grasp and the sensory proxies are described in the record.

Record with sources, numbers and limits: `lucidleangoose/docs/people-body/faces.md`. Page:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/faces/

## Where things are

| To change | Edit | Then |
|---|---|---|
| A muscle (attachment, force, length) | `docs/studies/faces/muscles.json`; its target movement is `AIM` in `scripts/build-face.py` | Build, then both checks |
| The shape of a person | `SHAPE` in `scripts/build-face.py` (never fit a person to a picture of a real person) | Build, then `check-faces.mjs` |
| Skin, eyes, teeth, lashes | `docs/studies/faces/head.js` (shaders), `paint()` in the build | Photograph from several sides |
| A reflex | `docs/studies/faces/drive.js`. Name it as designed | `check-face-drive.mjs` |
| The signals of a moving body | `docs/studies/faces/body.js`, or write `mesh.userData.signal` from outside | Open the bin page and the push page |

## Commands

    nice python3 scripts/build-face.py <folder with the ICT-FaceKit light OBJ files> <heads.json> [skin]
    node scripts/face-heads.mjs <heads.json>
    nice node scripts/check-faces.mjs [out.json]
    nice node scripts/check-face-drive.mjs

`skin` also paints the two pictures again. The build takes 1 to 2 minutes and needs numpy, scipy and Pillow.

## Faults already found

- **Lip contact pairs.** A pair with the wrong side gives a negative diagonal, and the mouth inflates when the jaw opens. Pair by normal and by jaw share.
- **Inside of the mouth.** Give it the jaw share from the jaw-open shape of the source. A distance rule tears it.
- **Neck.** The share of the chest at the neck must be zero on the chin and on every point that the jaw moves. If not, the lower mouth stays behind when the head nods.
- **Lids.** Interpolate exactly at the lid rim. A smooth fit leaves a gap of 4 mm.
- **Dark inner lip.** The baked shade is for a closed mouth. The shader makes the lip lighter when the mouth opens (`gape`).
- **Speed.** Only points that can move get new normals. `body.js` moves the face 32 times in a second and `follow` turns it in each frame.
- Look at rest, at a nod, at a turn and at full drive. A picture from the front hides most faults.

## Hair

Record, interface, sources and costs: `docs/people-body/hair.md`. Values of a style: `hair-styles.js`. After a change of a head or of clothes run `nice node scripts/build-hair.mjs ana`.

- **Two shader texts.** A change in `hair-shader.js` (GLSL) must also go into `hair-gpu.js` (WGSL). Check with `hair-gpu.html`. In headless Chromium read a texture back; the canvas is black there.
- **Alpha to coverage with a low equal alpha** covers the same sample in each layer, and the hair disappears. Draw full ribbons and fewer of them.
- **Straw look.** Random waves and much fuzz do that. Use one wave phase for near locks (`sync`), little fuzz, a strong pull and darker strands at the edge of each lock.
- **A line between fringe and sides** comes from a hard border of zones. Let each lock choose its zone with noise (`blur`).
- **Crumpled hair in wind.** Take the mean of the movement over near guides and along the guide, for the picture only.
- **Hair that sinks at the start.** The groom already has its weight. Do not add gravity to it. `Motion` turns the groom: each piece that hangs keeps hanging along the gravity of the room when the head tilts.
- **Matted hair in a deep bend.** Gravity against a groom fixed to the head folds the hair. Turn the wanted place (see above) and keep the length of each piece. Test the bend: `node scripts/check-hair-motion.mjs`.
- **Hard dark lines on the forehead** are long single hairs at the thin edge of the hair line. Make hairs there short (`small` in `grow`).
- **Bald part.** The scalp under dense roots must have the colour of the hair (`underHair`).
- **Wrinkles after a change of the rest points.** `Face.L0` holds the rest lengths; compute it again.
- `underHair()` finds lines of `skin.js` by their text. If the scalp loses its colour, look there first.

## Skin

Record: `docs/people-body/skin.md`. Code: `skin.js` (light), `uneven.js` (shape), `scripts/build-skin.py` (marks).

- **Change pigment, not colour.** Set `mel` and `blood` in `PEOPLE_SKIN`. A tint on the result makes dark skin orange and light skin mauve.
- **Uneven melanin must be small.** It looks olive and dirty when blood is low at the same place. Put most of the variation in blood, and keep a floor under low blood.
- **Pigment noise acts as an exponent.** The same amount is far too strong on dark skin. The shader makes it weaker as `base.x` rises.
- **The dark-eye mask is a level of the shared picture.** It also matches the skin round the mouth. Limit it by height from the eye (`uEye`).
- **Lips:** much blood and a sharp edge look like lipstick. Use a blurred mask (LOD bias), broken by noise, little film and vertical lines.
- **Gloss:** one smooth film gives a wet spot. Break the film with noise of 2 to 5 mm. Keep the smooth film for sweat.
- **Small drops of sweat look like salt from far away.** Fade the drops with distance and let the film stay.
- **Light from behind:** a point that faces away is always in its own shadow. If you ignore the shadow there, orange rings appear on the nose. Look 5 mm nearer to the light.
- **Fuzz scatters forward.** With a warm light from behind it turns yellow. Keep it thin and in shadow.
- **Shadow functions:** put code that uses `texture2DCompare` after `shadowmap_pars_fragment`. A shader error removes the whole face while all number checks pass, so stop on "Shader Error" in the console.
- **Judge at the usual distance on a phone (390 wide) and close.** A first version was correct in numbers and too clean, like a beauty photo.
- Ana's default look is the owner's "best face": awake lids, warm skin, amber eyes. Make the reference view (yaw -0.55, 0.56 m, eyes to the camera) after each
  change of colour, light, lids or hair, and look also at the dance page at whole-body distance. Whole persons use `personLight()` of `light.js`; do not set
  other lights or tone mapping on a page. Record: `docs/people-body/skin.md`.
