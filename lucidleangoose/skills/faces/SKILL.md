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

## Clay view

`node scripts/clay-head.mjs out.ppm 640 docs/studies/faces/face.js:.99:.1` draws the face without hair from the front, three-quarter and side in a few seconds, without a graphics chip. Give two copies of `face.js` for a before and after sheet.
Judge each change of the form here first. Hair and skin colour hide faults: the ears stood 18 mm off the head for days below the hair.

## Speech: Ana with the voice of geckopeach/

Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/ana-speaks-20261224.md. Task `speak` (`src/engine/ana/speak.js`), rules in `speech-mouth.js`.

    nice node scripts/ana-speak-check.mjs [--own | --mood Smile | --text "Mama."]   # lips and jaw against the voice, no browser
    node scripts/ana-speak-live.mjs <site> [pictures]                              # the built app in software WebGPU

- **After a change of the lips, the jaw, the contact or the times RISE, FALL and SKIN of `face.js`, run the first check.** The rules have numbers measured on this mesh (mm for each rad of
  the jaw, mm for each muscle pull). Change them with `--own`, not with the ten test sentences.
- A task gives the mouth in its `mood` (`{ mouth }`), not in `signals`: `body.js` takes the signals of the face from `mesh.userData.signal`. Silence is `mouth: null`, always given.
- A held jaw is not smoothed by the face: the task must limit its speed.
- A smile of the whole amount makes P, B and M impossible (the lips never touch). `moodOf` keeps a tenth of a mood round the mouth while she speaks.
- No input exists for the lower lip against the teeth (F, V) and for a small nod.

## Muscles of the face as a picture (29 December)
Files, forms and numbers: `docs/face-muscles-20261229.md` in the root of the repository. Part list: `src/engine/ana/face-muscle-list.js`.
- Change a form: edit `scripts/face-muscles/forms.mjs`, run `bake.mjs` (3 s), then `check.mjs` (15 s), then look at a picture in the app. A change of her face, skull or teeth also needs a new bake.
- Look first with `look.mjs`: skull and muscles without a GPU, about 10 s, while a picture in the browser takes a minute or more here.
- The nearest place of the skin is wrong for a ring round an eye or the mouth: the brow and the lips fold, and the band gets lumps. Take the skin in front of the point.
- A sign "inside or outside" against the outer skin alone is wrong near the line between the lips, because the mesh ends there. Add the lining of the mouth (part 1).
- Do not hang a muscle on the skin alone (it slides over the bone) or on the bone alone (it comes out of the skin in M and in a smile). Each point has both shares.
- A sheet that lies at skin depth over the neck stands off the neck muscles like a curtain. Let it go deeper toward its end.
- Speech holds the jaw at an angle, so the physics has no load for the openers: `activationOf` takes it from the jaw model.
- `active` is a reserved word in WGSL.
- The dev server of Vite loads the page again after each saved file and breaks a long picture: start it with `hmr: false`.

## Muscles of the voice as a picture (29 December)
Files, rules and numbers: `docs/voice-muscles-20261229.md` in the root of the repository. Part list: `src/engine/ana/voice-muscle-list.js`.
- The movement is DESIGNED (`voice-pose.js`): the voice has no muscles, only the sound, the nearness of tip and body of the tongue, the soft palate and the pitch. Say so on the page. Do not call it a simulation.
- A form is some rings along a line (`voice-forms.js`); the processor makes the rings, the shader the skin. There is no file to bake. Look first: `scripts/voice-muscles/look.mjs <folder> AA,IY,K` (10 s, no GPU; `ZOOM=1.7 DOWN=0.115 FORE=0.055` for mouth and throat), then `check.mjs` (5 s).
- Before you put something into the neck, cut skin, bones and muscles at some levels and look at the room. The general model had C5 to C7 2 to 3 cm too far in front: `BACK` in `head-field.js` puts them back at drawing time.
- The middle of the neck is not the middle of the head: it goes 13 mm to her right down to the root of the neck (`middleAt`). The skin is the measure, not the bones.
- A layer cut on a body that a ray finds (skull, bones) must begin the ray at the plane. If only the first hit is thrown away, the far half is absent too. The clear near side is a second drawing (`ghost`).
- M, P, B, F, V and H have no tongue of their own: the neighbours give it. A held sound without a neighbour shows the tongue at rest.
- **A check of muscles must look at each muscle, at both ends, and at the tips.** The first checks took 99 % of all points together and left out the ends of every body. So these faults passed: the temporalis ended 15 mm above the jaw, the tip of the tongue was in the jaw bone, TH went through the front teeth, and a high pitch put the arytenoids into C4. `ON_BONE`, `MORE` and `ROOT` in the two `check.mjs` files name each exception.
- A distance to stored points (`tooth()`) has no inside. Do not use it alone to show that nothing is in a tooth.

## Ana at 33 (direction of the owner, 23 December 2026)

One form for mesh, stored distance field and muscles: `Face` with `{ age: .1, wide: .99, soft: 1, uneven: 0 }`. All of it is in `soften()` of `face.js`, in mm from the middle between the eyes. A tool that uses other values tests another face.
- **What makes a face young:** large eyes, full cheeks, a short lower third, a narrow chin, a high forehead, ears that stand out. Change these, not the skin.
- **What was done:** eyes 5 % smaller, less volume below the cheekbone, a corner and an edge on the jaw, a broader front of the chin, a lower third 2 mm longer, less full lips, a shallow fold beside the nose, ears at half of their distance from the skull.
- **What makes it severe:** hollows below the eyes, a hard line round the mouth, deep temples. A hand-made head with these did not look like Ana.
- **Ears:** measure from the surface of the skull at that height. One fixed width presses a dent into the skull above the ear.

## Eyes and gaze

`node scripts/measure-gaze.mjs` gives the angle of each eye for four distances and the white above and below the iris in mm.
- **Startled look:** white below the iris at rest. The lower lid must touch or cover the iris edge (now 0.2 to 0.35 mm of cover), the upper lid 1.1 to 1.3 mm. The lower lid must rise when the eye looks up; it had the wrong sign.
- **Sleepy look, two causes that no angle showed.** (1) `body.js` draws the skin again only when a value of its list changes; the lids were not in the list, so after a blink they stayed partly shut in the picture. Each part that eases must be in the list. (2) The place of the viewer was taken only when a picture was drawn, so on a slow device she looked at an old place, or 7 degrees down. Compare the picture with the numbers: opening of the lids against the width of the iris (11.7 mm).
- **Side glance:** past 25 degrees people turn the head. `src/engine/ana/head-turn.js` turns the drawn head after the eyes (`ownHead` or a look of the task turns it off).
- **Camera in tests:** `heading` is the head without this turn. A camera that follows the turned head never meets her eyes.
- **Lashes above the lid.** The edge that a viewer sees lies 0.6 to 2.6 mm below the ridge that `lashU` follows.
- **Eye shadow that nobody asked for.** Red light below the skin makes the hollow above the lid orange. `socket` in `skin.js` limits it there.
- **Square brows.** Few and flatter hairs at the inner end, and only a faint paint below them.
- **Dotted lid edge:** shade the white near the lid with a wide soft curve, then one thin wet line.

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
- **Hair over the face.** `node scripts/check-hair-front.mjs` counts the strands in front of the face with the formula of the shader. Guides alone do not show the fault: a strand has its own root and the wave moves it 10 mm.
- **A lock that flies to the side.** The stored field ends 32 mm from the head, and outside it the direction to the head reads as "up". `grow()` pulls such a strand back to the axis of the head. The checks missed it, because they used another face than the app.
- **Hair in the nose when she lies on her side.** At the end of `pull()` contact goes before length, and the lost length goes to the next piece.
- **White points at the tips.** With alpha to coverage, the cover must not go into the alpha of the picture (`writeMask: 7`).
- **Ends that turn out.** The groom wanted the same distance (2 cm) from the shoulder as from the head, so the ends slid out along the shoulder. Near the body the wanted distance is a fifth, and some locks stop there (`land`). Do not stop all of them: that gives a blunt bob.
- **One hair like a wire.** `company()` leaves out strands with few neighbours on a part of their way, and strands over the face (`lone`: the limit).
- **Crown that burns out.** Look at her from behind too: the light through the thin hair was orange and white. The strand shader has a soft limit.
- After a change of the ears the stored field of the head is out of date (`build-hair.mjs`).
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

## Skin of the whole body (23 December)

- One function gives colour, relief and light for face, neck, body, forearms, hands and feet: `src/engine/ana/skin-material.js`. Input: the place in the rest pose (mm, x forward, y up, z side), normal, view, place in the world, openness, thickness, bend. No pictures and no bindings, so that a mesh and a distance function can both call it.
- Colour comes from the same tone as the face, times small factors: redder at elbows, knees, heels, balls of the feet, toes, knuckles and finger tips; paler on the inner arm and the trunk; browner on the outer forearm, the shoulders and the top of the chest. Two or three sizes of noise, each of a few per cent: more looks like blotches.
- The joint places come from `ANA_BODY.joints` (skin-shapes.js), so another body moves the regions with it.
- The factor on brown must not take much more blue than red away, or the forearm looks yellow beside the hand.
- `skinNear()` takes the screen derivatives. Call it outside an `if` (WGSL refuses derivatives there), then give its result to `skinLight()`.
- The old picture of the hands gives only the folds of the fingers and the place of the nails (blue against red, not brightness). The shader paints the nail: pink, a pale edge where the mask rises with the height in the rest pose, a darker fold at the other side. The picture ends before the wrist, because it has a watch and a seam there. The height of the wrist differs between the bodies of the tasks: `P.d..e` carries the difference.
- Relief from noise on the axes of the body looks like cloth. Turn the noise by a fixed matrix, bend it, and let the direction of the lines change from place to place.
- The neck needs three things: the muscle from behind the ear to the breast bone (2.6 mm) with the hollow in front of it, two broken lines across the throat that wander by about 1 cm, and the fine relief. A straight line of constant depth looks like a cut.
- `skinMaterialWGSL({ tone, of })` gives a text for each part that calls it: `neck` (the face), `hand`, `body`. Each part pays only for its own places. A place that a part leaves out must have ended before the join. The first split left a difference of 0.13 in the relief of the forearm, because the hand had no term of the leg: `node scripts/check-skin-joins.mjs` runs the material on the CPU at both sides of each join and must print 0.0000.
- The neck has its form also when she is dressed: it shows above the collar. A form that depends on the state of the clothes makes a jump when they go away.
- The head field shades after a branch, so the face shader has no free differences between pixels: `withSteps()` of `skin-shell.js` must know each one (`tests/ana-skin-steps.test.js`). Before a landing open the quick views "Organs" and "Bones" once.

## Hair: outline, floor, head down (23 December)

- `slim` (cm) limits the half width of the side hair under the temple. Without it each strand goes on in the direction that it has over the widest place of the skull, and the outline has its widest point at the ears.
- `dome` makes the top low; `crowd` in the shader takes light away where much hair is behind (no orange crown); `land` ends the strands near the shoulder; `cut.layer` and `cut.rag` make the lower edge uneven.
- Floor: `Motion.floor` is the height of a level floor. Three places know it: the goal (a lock that would go through the floor lies flat and goes away from the middle of the head, `centre`; the origin of the head matrix is in the neck and sends all hair to one side), the guides, and each strand in `strand()`. With only the last one the hair is pressed to a thin sheet under the head. Check: `scripts/check-hair-floor.mjs`. A head that creeps by 0.1 mm in a picture is enough to make pressed guides jump by 10 cm: limit the way of a point by the speed of the head, not by a threshold for "at rest". Falls: `scripts/check-hair-falls.mjs`, `tests/ana-hair-falls.test.js`.
- A gap in the hair or a sharp bend near one place: find the lock and its guides first (root in cm, angle of each link). Two guides with a corner at the rim of the ear made both the gap above the ear and half of the sharpest bends. After a change of one number in the groom run all checks for its neighbour values too: take a value in the middle of the range that passes, because the groom reacts in jumps.
- Single strands that look like wires: first make neighbours more equal (pigment, shade, reflection). It costs nothing, and the form stays.
- On her side the hair that hangs over the ear falls away and shows the hairline. The groom keeps skin free round the ear (`line.ear`), which left 1 to 2 cm bare. `line.close` (cm) puts more roots there. They have their own random numbers and take the place of the last strands of the list, thus the approved hair and the count stay. They are fine and short (5 to 45 % of the lock) and the skin under them has some colour of the hair. With full length they ran together in locks and stood on the skin like a comb: only the real renderer showed that, the picture from the CPU did not.
- A wave needs length. With one size of the wave for all (13 mm), the hairs of 5 to 12 cm at the nape turned 38 degrees in each cm and looked like curls; the loose waves turn 15. `wave[3]` (cm): a lock shorter than this has less wave, one third of it has none. It is in the number of the lock, not in the shader, and costs nothing.
- `node scripts/check-hair-side.mjs picture.png` measures both and draws head and hair on the CPU (8 seconds, no browser). It shows form and gaps, not light: use it before a picture from the real renderer, also for a change of the outline.
- Head 50 degrees down in a quarter of a second: the hair falls forward as a whole and rests after about 1 s. The swollen hair in older pictures of the apple task comes from an older version of the hair.
- Relief goes away before a picture point is wider than a field of the skin; else it crawls when she moves.
- Under the first metre of distance the light edge of the fine hair is enough; there are no single hairs on the arms.

### The edge of the hair

- Two faults made the hairline black. The distance to the tip was `far * (1 / t - 1)`, which is 0 at the root, so each root had the dark, narrow look of a tip. And a short hair is always near its root and near its tip, so both shades came together (about 0.22) and a hair of 2 cm was black on light skin. Now the distance comes from the length of the lock, and most of the shade goes away for short hairs.
- Style key `ends: 'thin'` in `hair-styles.js` (Ana only; the shader text of the other people is the same). `ENDS` in `hair-gpu.js` holds both forms.
- A hair must not be thin and clear at the same time. With four samples it covers 0 or 1 of them and becomes a row of points: light points of skin between the hairs, or light points of a bright hair on dark hair. The width stays at or over 0.35 and the cover at or over 0.5.
- Little pigment at the end of all hairs made golden points and lines on the dark hair. Only the shortest hairs have less than half of the pigment (0.45); the end of a long hair has 0.85.
- A shade of hair colour on the skin, as far as the hairs reach, does not work with the points of the head mesh: they are too far apart. It made brown marks at the nape and before the ear, and a line of arcs at the forehead.
- `rim` of `groom()` (0 to 255) says how much a strand belongs to the hairline. It goes to the shader as the fraction of the number of the lock (`root.w`), so there is no new buffer. Only these strands have a light root. With a light root for all strands the parting became twice as wide; now it is 2.0 pixels wide, as before (2.1).
- Strands of the hairline must be in the set with the soft edge, because the others have no cover value. They take the places of the least far strands: the numbers stay (16851 of 50002).
- `node scripts/hair-edge-picture.mjs out.png . p4` draws the edge with the numbers of the shader text on the CPU (5 seconds; another folder in place of `.` gives the state before). It is good for form, width and black ends. It is not good for the colour of the skin under the hair: the brown marks and the golden points did not show there. Decide in the real renderer.
- Static cost (`scripts/shader-cost.mjs`): vertices 1.01, pixels 1.00.

Lone hairs over skin, and the bend at the root (2026-12-23, the release after build E):

- **Why a lone hair looked like ink.** The light volume was not the cause: at the outline the sun is open (0.96). The app draws only a part of the strands (11,739 of 50,003 at 480 pixels) and makes each at least 0.75 pixel wide. So one hair on skin is two to four times too wide, and it is opaque and dark. The shade of the lock (0.64) came on top.
- **Correction** (`BEHIND` and `ALONE` in `hair-gpu.js`, only with `ends: 'thin'`). The strand knows the distance and the direction of the skin behind it. Where the volume has little hair (density under 0.05 to 0.40), up to 70 % of the colour is that of the lit skin: the part of the ribbon that is wider than the hair. The shade of the lock goes away there too.
- **Only bare skin may show through.** With the scalp as skin, the parting got a light rim. `shell()` now puts the share of hair at the nearest place of the head into the length of the direction (0.5 is bare skin, half of that is scalp with hair). It costs no memory. A new reader of this field must normalise the direction.
- **Why hairs had a sharp bend near the root.** The first piece of a guide is fixed to the head and the next piece followed gravity at once: 84 degrees in the median when she lies on her side. The push out of the ear bent short hairs up to 180 degrees.
- **Correction** (`turns()`, `pull()` and `straight()` in `hair.js`; `bend` in `hair-styles.js`, degrees for each joint of a guide). The guide turns in steps, and the move of one point goes on to the next points. A hair that the ear would fold is made shorter.
- **A hard limit of 25 degrees for each joint does not work.** Tried with 16 to 40 degrees: hair of a head on its side must turn by about 90 degrees in a few centimetres, so a hard limit makes loops over the ear and lines with corners. Thus the check has limits for the share of strands over 25 and over 60 degrees, not one hard limit.
- **Light lines at the forehead are gaps, not light.** A picture in false colours showed bare skin between the front hairs and the mass. The first piece of each guide turned toward the next piece also at rest, which moved the front hair up to 6.7 mm out of its groom. Now the first joint turns only for a bend that the groom does not have. At the sides it also turns at rest; at the forehead and the parting it does not, thus these keep the bends of the groom (at most 40 degrees).
- **Dark hairs under the ear lobe: the volume had too much hair at the ends.** Each lock counted with all its strands to its tip, but only 54 % of the strands reach 0.9 of the lock and 26 % reach 0.95. `Volume.left` holds this share for each half piece (only with `ends`). The density there went from 0.38 to 0.28 in the median, so more of these few hairs count as lone hairs. It makes all ends of the hair a little lighter: look at the ends on the shoulders too.
- **Light hairs on dark hair: the skin colour was put where no skin is behind.** The first form of `BEHIND` looked for skin up to 31 mm away and also took the hairline as skin. In the real renderer, lone hairs at the nape and above the forehead became straw, and there was a light patch at the side of the head. The CPU picture at 480 pixels did not show it clearly. Now only bare skin counts (0.25 to 0.375 of the field), and the share goes to none from 5 to 15 mm.
- **Two tests pull against each other.** Skin colour far from the skin gives light hairs on dark hair; skin colour only very near gives lone hairs that are darker than hair in full light. At 3 to 9 mm 15 % of the lone hairs were too dark, at 5 to 12 mm 9 % (limit 5 %), at 6 to 16 mm there were too many light hairs. 5 to 15 mm with a strength of 0.7 passed both, near the limit. Now it is 6 to 18 mm with 0.62: 1.0 to 2.2 % too dark, and 2,061 of a million light hairs (limit 3,000). On 2026-12-24 the strength went down to 0.5: many lone hairs together at the jaw looked like a grey band of skin over the hair. With 0.5 they are light brown, 3.6 % are too dark, and 1,123 of a million are light hairs; with 0.4, 11.8 % are too dark. Read the first lines of the check, not only the last ones.
- **The limit of this fourth number comes from pictures.** The share of the picture with skin colour in front of dark hair or scalp, in parts of a million, in the view `up`: 44,800 (straw at the nape), 8,780 (a light patch), 2,470 (good in the real renderer), 2,980 (good, with 5 to 15 mm) and 2,061 for the present version. The limit is 3,000. It was 1,500 before there were pictures.
- **The parting was a row of light points, because hair and skin had different paths for it.** The locks changed side along a noise line with steps up to 7 mm, and the skin shader drew its own line. The skin showed only where the two met. Now `partAt()` and `partHalf()` in `hair.js` hold one line (three sines, 0.4 to 1.6 mm wide, fading toward the crown) and `PART_WGSL` gives the same numbers to `skin.js`. The style key is `parted` (Ana only).
- `beside()` moves each root off the bare line by a different length and gives a lock of its own side; 32 % of the roots within 3.5 mm take a lock of the other side and lie across. It uses `hash()`, not the random numbers of the groom, so all other hairs stay in their places.
- A bare line with even roots and light skin looks like a crack. It needs all of these: narrow, uneven roots, a soft edge, uneven strength, and a scalp that is darker and redder than the forehead (`SCALP`). With 0.54 0.39 0.33 it still looked like a line that someone drew, most of all from the side and the back. With 0.29 0.155 0.118 it is 33 % darker in the picture (82 to 55 of 255) and a little redder (red to green 1.56 to 1.64): skin between hair roots lies in shadow. A factor of the light is not the factor in the picture: 0.62 of the light is only 21 % darker. Groups of hairs of about 4 mm cross the line, because gaps of 1 mm are not visible at 0.9 m. The line ends 3.4 cm in front of the crown (`OPEN`).
- The bare scalp at the outline of the head had the shine of skin seen from the side: one white point at the end of the parting. The light of all skin under hair has an upper limit now (0.5). With the limit only in the middle of the line the point stayed, because the line is weak at its end. **Compare such numbers only in the same pose of the head:** one wrong comparison of two poses gave 37 % in place of 21 %.
- A line narrower than a pixel is drawn as a weaker line (`fwidth`), because MSAA does not smooth a line inside a shader: it would become points again when she is far away.
- `tests/ana-hair.test.js` runs all five hair checks (edge, front, side, floor, motion) with the tests of a release, about 40 seconds. `node scripts/check-hair-edge.mjs` (no browser) tests this: the colour of lone hairs between hair in full light and skin, never darker than the dark hairs of the mass; the largest bend in the first 5 cm in six poses; and that the front hair stays in its groom when she stands (less than 1 mm). Another folder as argument tests an older version. It takes one strand in three, also those that lie on the floor.
- `scripts/hair-model.mjs` is the shader of the strand in JavaScript, for this check and for `hair-edge-picture.mjs`. After a change of `strandVertex`, `coreVertex` or the fragment code, change it too.
- Static cost against build E: vertices 1.07 (soft edge) and 1.06 (inner), pixels 1.04, beard and brows 0.98.
- **Thin dark loops beside the jaw came from the guides, not from the strands.** A guide that meets the collar slides along it with a corner of up to 102 degrees, and all the hairs of its lock draw the same loop. `short()` in `hair.js` ends such a guide at the first corner over 38 degrees, only under the jaw (5 cm under the middle of the head). Strands with a corner over 45 degrees: 4,531 before, 1,011 now. Without the limit of height it also cut guides at the ear and the crown, and the bends in the pose `front` went over the limit.
- **The last loops at the jaw were an effect of the view.** In space no corner was over 50 degrees, but the wave of the front locks folds back on itself when you look from the side: 100 degrees in the picture. The number check looked only in space and passed. `unfold()` in `hair.js` ends a strand beside the jaw where it folds by more than 50 degrees in one of four side views (level and 18 degrees from above). Folded strands in the side view: 114 before, 6 now. It makes 5,245 of 49,902 strands shorter and costs about 0.15 s once at the start, so look only at the part under the ear.
- **A change of the face must not change the hair.** The groom draws its random roots over a mesh with rejection, so one point that moves by 0.001 mm shifts all later random numbers and arranges all locks again. On 2026-12-23 a mouth correction put light hairs on her ear that way, and nobody saw it before the release. Now (style key `still`) `rootFace()` in `hair.js` builds the face from the stored points of the person without the forms of `face.js`; roots, chances, guides, lengths, brows and short hairs all come from it, and only at the end each root moves with its place on the real skin. `tests/ana-hair.test.js` changes the mouth, the age and all forms and compares number for number. The other people have no `still`: their hair changes with their face as before.
- **Choose the arrangement once, by number.** `draw` in the style is the seed of the locks only (parting and hairline keep `seed`). Of 17 draws only 3 passed all checks at 700 pixels: the view `up` goes from 631 to 6,894 of a million, and the bare skin behind an ear from 0 to 0.9 cm. So a new arrangement by chance fails most of the time. Draw 3 is in use: draw 15 had fewer bare places behind the ears by number, but two single hairs beside the brow and pale hairs on the cheek in the real renderer. After a change of the groom that needs a new draw, scan again and look at the best two in the real renderer.
- **Store the result of a slow step, not the strands.** `straight()`, `unfold()` and `company()` need 0.35 s for 50,000 strands, but they say only which strands go and which end earlier: 25 KB for both levels in `ana.hair.bin` (`node scripts/store-hair-cuts.mjs` after each change of `hair.js`, of her style or of the collision fields). A key over style, strands and guides says if it fits; if not, the page calculates it, slower but the same. The key is the same in V8 and in JavaScriptCore (tried with bun).
- **Fine hairs with less of the same pigment look green beside skin.** Less pigment turns the colour to a dark yellow (hue 31 to 35 degrees in sRGB). More pheomelanin does not help: 34.8 to 34.5 degrees at 30 % pigment, because in this model both pigments go yellow. `faint()` in `hair-gpu.js` takes up to 40 % of the absorption of red away instead: the red light of the skin goes through a thin hair. The hue stays between 28 and 30 degrees.
- **Brows: an even layer, not only good density.** Random roots make groups and gaps, and a wave in the density made bands. `apart()` takes the best of four points each time, every second hair is short, fine and lighter, and the outer end becomes narrow with 13 % of the density in place of a wide area with 2 %. With 30 % and strong hairs the end was a dark line that looked plucked and drawn; now nine of ten hairs there are fine and light.
- **Nape and ears need their own short hairs.** `faceHair()` had short hairs only at the forehead, so the edge at the nape was the painted scalp: a soft, even band. Now `round()` finds the places where the hair thins out in any direction, and short fine hairs of 1 to 9 mm lie there, longer inside and shorter on the skin. They are in the same draw as the short hairs of the forehead, so there is no new draw.
- The painted scalp there has an uneven edge too (`grown()` in `skin.js`). Its grain must be as fine as a hair (about 0.4 mm). With 1 mm it looked like teeth of a saw.
- Not solved: some dark arcs of hair behind the ear on the shadow side when her left ear is up (the ear lobe is clear), a few faint light hairs on the marks of the scalp at the nape, some gold hairs to the right of the parting (also in the release). The brown marks of the scalp behind the ear are much weaker since the edge has short hairs and a fine grain.

### The start of the page

- **The groom does not run on the page.** `makeHair()` in `hair-made.js` holds all that the CPU makes once for a head of hair. `hair-worker.js` runs it, `hair-maker.js` sends the face and the fields, and the arrays come back by transfer. If a browser does not start the worker, the page makes the same hair itself and writes one warning.
- A message drops functions, classes and names on an array (`person.a.p.k`). So `packFace`, `packFields` and `packHair` send data only, and `openHair` puts the classes, the style and **the page's own field objects** back. The hair must keep the same `fields.chest` object as the page: another shirt changes its `v`.
- `tests/ana-hair-start.test.js` compares each number of both ways, also after ten steps with a moving head.
- **New code is slow the first time.** After the groom had gone to the worker, the first step of the hair took longer than all later ones together, because the browser had not compiled that code yet. `warmUp()` runs the first steps before the picture, each in a task of its own, and puts the state back. It must use the same object: the browser compiles for the form of an object, and after a warm-up on a copy the first real step was slow again (38 to 83 ms in Node; 9 to 25 ms with the same object). The warm-up must also take the same ways through the code: with a head that stands straight, the first turned head was slow again (up to 90 ms), so it turns and nods. A field that is `null` in the warm-up and a number later (`floor`) is a new form too: set it before.
- `warmUp()` goes on until four steps in a row take less than 5 ms, or until the page waits only for it. The first real step takes one step of 1/60 s, not three.
- **Order of the start: the longest wait first.** The graphics driver needs seconds for the pipelines, and they need no hair. In the first form the page waited for the worker and started them then, so she came 1.7 to 2.7 s later than before. Now `hairPipes()` and the pipelines of face and clothes start first; pictures, hair and warm-up run beside them.
- **Start a worker before the page is busy.** The browser loads the program of a worker only when the page has a pause. `hairMaker()` runs at the first line of `createPerson()`; started later, the worker waited 1.1 s for the end of the head.
- **On a shared computer, compare CPU time.** In a trace, `dur` of a task counts the time of other programs too: a task of 0.72 s had 0.10 s of CPU time (`tdur`). Use `tdur` for the length of a step, and start old and new builds in turn for the time to the first picture.
- The light of the sky in the hair does not depend on her pose, so the worker makes it. Sun and fill need her pose and come with the first picture.
- A headless page is a computer for the app, also with `?tier=phone`: the hair looks at `(pointer: coarse)`. A phone picture needs a page with touch (`isMobile`, `hasTouch`).

### Hair and collar

- `node scripts/check-hair-collar.mjs` counts the strands that go through the shirt mesh in six poses of the head (limit 5 %). It also gives the distance from the collar to the nearest hair.
- The stored field of the chest has the body with the first clothes, not the shirt of today: 10 to 12 % of the strands went through the navy collar. `withCollar()` in that script puts the collar into the field for the cuts. The lining stays out of it, because it looks to the neck; with the lining the hair would stop inside the collar.
- **The locks must not know the collar.** With the collar in the field of the whole groom, the locks land in other places and more of them go through: 6.5 % in place of 3.3 % (standing). Only the end of each strand uses it.
- **Do not push hair out of a collar.** With the shirt in the field of the movement (9 mm, and also 2 mm) the count passes, but the ends turn out over the shoulder like a fan. Look at the picture from the front and from the back; the count does not see this fault. A second number that sees it: the share of ends flatter than 60 degrees (0.1 % is good, 1.4 % is a fan).
- **End the strands at the collar.** The part of a strand that goes into the shirt is hidden or comes out again through the cloth, so `atCollar()` leaves it out from 3 mm before the cloth, and the stored cuts keep the result. The movement needs no change. `store-hair-cuts.mjs` reads the shirt mesh, so run it again after a change of the navy shirt.

### Hair that does not look drawn

- **Corners come from the waves, not from the guides.** A strand of 22 cm with 16 segments has 14 mm for each; on a wave with a radius of 10 to 20 mm that is a corner of 40 degrees. `outline()` finds the 6 % of the strands that make the outline or lie beside the face; only these get many segments. Far away all sets get fewer.
- **A crisp hairline has three causes:** strands that run along the line, the painted scalp, and short hairs with equal width. All three must change together. The front rows stand back by a noise, the paint must fade over about 8 mm, and the short hairs are 0.03 to 0.06 mm wide, pale at the root.
- Long wild hairs on the forehead look like lashes. Keep nearly all under 9 mm.
- One strand in twenty is lighter. More than about 1.7 times lighter looks like yellow wire.
- **Brows:** upper hairs lean down, lower ones lean up, each with its own width, length and pigment. More than about 1 % of hairs outside the band looks untidy.
- A hair with alpha and no depth must be drawn after the place behind her, or the place covers it: `renderLoose()` in `person.js`, called from `after()`.
- Grey, dusty locks beside the cheeks were the first reflection without colour. In a lock this light also goes through other hairs, so it has two thirds of the colour of the hair.
- **Volume:** `flare` in the style gives the width of the side hair at four heights. Less lift at the root does not make volume safer: with a turned head the hair then parts above the ear and shows more skin. Look at `scripts/hair-edge-picture.mjs`, view `up`, before you change numbers.
- **Ends cut too high:** `atCollar()` measured the field of the collar outside the collar, where that field has no correct inside. More than 8.8 cm from the middle it now uses the body with 7 mm for the cloth. The straight end at the jaw came from this, not from the style.
- **Light flecks beside a gap:** a lone hair shows the skin only when it is less than 15 mm from the head. With more volume there is room for other hair behind it.
- **Wave numbers:** the bend radius of a wave is (length / 2π)² / width. 15 mm over 92 mm gives 14 mm, and with a step of 16 mm each strand has corners of 50 degrees: this looks frizzy. 15 mm over 130 mm gives 29 mm and looks like a soft wave, at no cost. Keep the radius at least twice the step.
- **Hair in the whole view costs vertices, not points.** The 9,750 short hairs of the brows and the edge took as many vertex runs as all the long hair, for hairs of a fiftieth of a pixel. From 0.9 to 2.1 mm for a pixel, `away` in `hair-gpu.js` lowers them to 12 % at the edge, gives brows one segment, and the shadow half the strands with twice the width. Count vertices for each draw first; that found it at once.
