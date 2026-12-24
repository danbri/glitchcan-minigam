# Hair of single strands

22 December 2026. Owner, verbatim: "The hair is v bad." and "hairy hair". Then: "Suspend all characters except Ana as they are lower quality".
All twelve persons have a style. From that message on, only Ana's hair was made better. The values of the other eleven are a first version.

- Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/faces/ — “New hair” switches to the old shell and back, “Turn the head” and “Wind” move the hair.
  Address options: `?hair=old`, `?hairlevel=near|middle|far|phone`.
- WebGPU check page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/faces/hair-gpu.html (`?level=`, `?samples=1`, `?wind=5`, `?yaw=`)
- Pictures (SwiftShader): [near](hair/ana-near.jpg), [phone level](hair/ana-phone-level.jpg), [phone level and light from behind](hair/ana-phone-and-back-light.jpg), [cards and shells](hair/cards-and-shells.jpg), [WebGPU](hair/ana-webgpu.jpg)

## Files and interface

| File in `docs/studies/faces/` | Content |
| --- | --- |
| `hair-styles.js` | the values of each person (all are choices) |
| `hair.js` | groom, movement, light volume, levels. No Three.js |
| `hair-shader.js`, `hair-view.js` | GLSL text and meshes for Three.js (WebGL2) |
| `hair-gpu.js` | `HAIR_WGSL(group)`, `LAYOUT`, `hairPipes()` (the pipelines, which can start before the hair is there) and the class `GpuHair` (WebGPU, no Three.js) |
| `<name>.hair.bin` | distance to head and to chest with clothes, made by `node scripts/build-hair.mjs [names]` |
| `hair-made.js` | `makeHair()`: all that the CPU makes once for a head of hair, as data that a worker can send. `warmUp()`: first steps before the picture |

In the app: `src/engine/ana/hair-worker.js` runs `makeHair()`, and `hair-maker.js` starts it.

Three.js: `makeHair(who, face, { level, most })` gives `{ group, level(name), update(dt, { H, C }, { wind, calm, light }), skin(facePoints), dispose() }`.
`H` and `C` move head and chest from the rest frame to the world. `wind` is in m/s. `calm` is 0 to 1. `light: null` takes the lights of the scene.
`head.js` makes it in `wear(mesh, who, rest, { hair })`; `hair: false` keeps the shell. `head.strands(on)` is the switch, `head.comb(dt, how)` is the step of one frame.

WebGPU: `new GpuHair(device, who, face, { head, chest }, { format, depth, samples, linear, level, compare })`, then in each frame
`update(dt, { head, chest }, { view, proj, height, light, wind, calm })` and `draw(pass)`. `linear: true` gives linear light and no film curve, for a renderer with its own.
Its frame is the rest frame of the body: metres, x forward, y up, z right.

| Buffer | Layout |
| --- | --- |
| strand, 24 bytes for each instance | `float32x4`: root from the root of its lock (m), number of the lock; `unorm8x4`: four random values; `unorm8x4`: start of the part that is drawn, its size, share of grey, length |
| guides, storage | 17 `vec4f` for each guide: place (m), length (m). Only this one changes when the hair moves |
| clumps, storage | 4 `vec4f` for each lock: root and random; three guides and length; three weights and side of the turn (its size scales the pull); side vector and phase of the wave |
| skull, volume | 3D `rgba8unorm`: direction and distance of the head; light 1, light 2, sky, density |

A strand is a triangle strip without a vertex buffer for its corners: `2 * (segments + 1)` vertices.

## Which method

Same head, 0.72 m, 640 x 640 pixels, drawn by SwiftShader (software on a shared CPU, load about 9 on 4 cores; the times change by 40 % or more between runs). **They are not GPU times.** They only show the order.

| Method | Triangles | SwiftShader, ms | Result |
| --- | --- | --- | --- |
| Strand ribbons from guides in the vertex shader | 606,840 | 3,900 | real single hairs, moves with the guides, all styles |
| Cards, 1,500 of about 6 mm from the same guides | 54,840 | 575 to 1,088 | flat leaves with visible edges near the camera; needs painted textures to look better |
| Shells, 24 layers on the scalp | 679,032 | 536 to 943 | good for a very short crop; cannot make long hair, a parting or a fringe |

Choice: strands at all distances. Far away the same strands become fewer and wider, so there is no jump between methods and only one set of data. Cards stay the plan if a weak phone is too slow.

## Levels

| Level | Strands, most | Segments | Triangles for Ana | SwiftShader at 640 x 640 |
| --- | --- | --- | --- | --- |
| near, 0.42 m | 44,000 (31,790 drawn) | 16 | 1,024,120 | 6,100 to 6,500 ms |
| near, 0.72 m | 44,000 (18,750 drawn) | 16 | 606,840 | 3,900 ms |
| phone, 0.72 m | 18,975 (all drawn near) | 12 | 462,240 with brows | 5,300 ms |
| middle, 1.6 m | 17,600 (8,510 drawn) | 8 | 143,000 | 690 ms |
| far, 5 m | 4,400 (2,737 drawn) | 4 | 21,900 | 175 ms |

No GPU was available. **The time on a real phone or desktop GPU is not known.** Measure it before you rely on it.
CPU work for Ana in Node on the loaded machine: groom 0.6 to 1.1 s one time; movement 2.4 to 6 ms for each step of 1/60 s (180 guides); one light direction 1.4 ms warm, at most two in a frame;
density of the hair again each 12 steps, 7 ms warm. Hair at rest costs no movement and no light work. GPU data: about 1.5 MB. Download: 75.7 KB for Ana.

## Groom

The scalp map is a function in centimetres on the mean head: hair line with noise, temples, ear, side burn, nape, crown. Guides (180) follow the comb direction: parting, whorl, fringe, sweep. They fall by weight, lie on the layer below and stay outside the head and the shirt.
Locks (about 530) take three near guides. Each strand goes to its place in a lock; then come the wave, the fuzz and a few loose hairs. All from one seed, not mirrored.
Ana: brown, parting almost in the middle, layers, soft waves that run together over near locks (`sync`), a fringe that ends above the brows and becomes longer at the temples. Fringe and sides mix over 2 cm (`blur`), so no line shows between them.
Brows and beard are short strands on the moving triangles of the face.

`heal()` makes the scalp smooth where the build of the faces pressed it in under the old shell (Taubin 1995).

## Light: sources

| Part | Source |
| --- | --- |
| Three paths R, TT, TRT, tilt of the scales | Marschner and others, “Light Scattering from Human Hair Fibers”, SIGGRAPH 2003 |
| The short form of the three paths | Karis, “Physically Based Hair Shading in Unreal”, SIGGRAPH 2016 course; it follows d'Eon and others, “An Energy-Conserving Hair Reflectance Model”, 2011 |
| Absorption of eumelanin and pheomelanin | d'Eon 2011; Chiang and others, “A Practical and Controllable Hair and Fur Model for Production Path Tracing”, 2016 |
| Colour of thick hair | the relation of colour and absorption in Chiang 2016, with a softer constant (3.3 in place of about 5.9). Choice: the original was too black here |
| Light through other hairs, with colour | the idea of Zinke and others, “Dual Scattering Approximation”, SIGGRAPH 2008, with one mean fibre |
| Own shadow, shadow on forehead, ears and neck | a volume of 12 mm cells with the hair density. Eight sky directions and two lights sweep through it. The skin shader reads the same volume |
| Dark gaps between locks | choice: a strand at the edge of its lock gets less light |
| Fewer, wider strands far away | Cook and others, “Stochastic Simplification of Aggregate Detail”, SIGGRAPH 2007 |
| Hashed edges without samples | Wyman and McGuire, “Hashed Alpha Testing”, 2017 (short form) |
| Constant length of a moving strand | Müller and others, “Fast Simulation of Inextensible Hair and Fur”, 2012 |

The sources are named from knowledge; the papers were not opened again in this work. No picture, scan or hair file of another person is used: all is procedural, so no licence is needed. The head is from ICT-FaceKit (MIT, licence text in `docs/studies/faces/ICT-FaceKit-LICENSE.txt`).

## Edges

Alpha to coverage with 4 samples. No ribbon is thinner than 0.75 pixel; the number of strands goes down in its place. A ribbon that is wide on the screen shows up to four hairs. The tips become thin and fade.

## Movement

Fixed step 1/60 s, at most three steps in a frame, so a slow page loses time and does not become unstable. Only the *change* of gravity in the head frame acts: upright hair at rest moves 0.00 mm from its groom.
Head and chest push the guides out. The picture takes the mean over near guides and along the guide; without this the hair looked crumpled in wind. Hair shorter than 10 cm is not simulated; the shader bends it.
With reduced motion the wind stops and the hair is damped more.

## Still wrong

- The speed on a real GPU is not known.
- The bare forehead at the outer end of the fringe has a sharp upper corner from some sides.
- The hair does not go behind the ear. It hangs in front of it and hides it.
- The hair gives no shadow on the shirt.
- Hashed edges (one sample) look like noise without a filter over time.
- On the WebGPU check page the head is plain, thus the scalp shows light at the parting.
- The other eleven persons did not get the second pass.

## Hair behind the ear (2026-12-22)

`tuck: -1` in `hair-styles.js` (Ana) sends the long hair in front of the right ear over the ear and lets it fall behind it. The short hair round that ear is a
zone of its own (4): a mix of a short and a long guide gave loose hairs through the ear. `fringe.from` and `fringe.drop` lengthen the fringe step by step to
its ends, so that it has no sharp corner.  The WebGPU version is the same: [picture](hair/ana-webgpu-ear.jpg)

To get a picture of `hair-gpu.html` in software WebGPU: open it with `?hold`, call `__hair.draw(time, texture)` once into a texture of the size of the canvas on
the page, and copy the texture to a buffer. A screenshot of the canvas is empty, and the free loop stopped the software device.

## The haircut of Ana (2026-12-22, approved by the owner)

A wavy cut to the shoulders, no fringe, parted 16 mm off centre, hair in front of the ears; its numbers are the `Ana` line of `hair-styles.js`. Earlier cuts with a blunt fringe
were rejected ("Mulletty prison breakout stuff"): never short hair in front with long hair behind the ears. Pictures: [all sides](hair/ana-haircut.jpg), [bend](hair/ana-bend.jpg).
- Hairs at the thin edge of the hair line are short (4 % of the length at the edge). Long single hairs there drew hard dark lines on the forehead.
- Roots absorb 25 % more than lengths, the ends have the colour of the lengths, strands differ by 0.82 to 1.22 (before 0.70 to 1.35).
- White shine .13 (was .32), light through the fibre .14 (was 1); the two together at most the colour of thick hair plus .10. These are choices by eye, for all persons, in GLSL and WGSL.
- Ends become thin only in the last 12 mm; before, the last fifth of a strand was half transparent and looked like straw.
- The scalp takes the colour of the hair, thus the part does not look bald (`underHair`, WebGL only).
- `cut.hang`: the long hair stays at this distance from the neck axis, outside the collar.

## Movement (2026-12-22, third version of `Motion`; pages and app use the same class)

Pictures, 8 times each: [turn](hair/ana-turn.jpg), [bounce](hair/ana-bounce.jpg), [push](hair/ana-pushed.jpg), [forward bend](hair/ana-forward.jpg), [rise from the bend in 0.7 s](hair/ana-rise.jpg). At the bin: [five pictures](hair/ana-bin.jpg).
Limit: at about 1 picture a second the hair is crumpled for one picture when she rises fast (second picture at the bin). With steps of 1/60 s the rise is clean. Made with SwiftShader and WebGL.

Owner: "Hair needs to move (disney 12 principles animation is a good guide - secondary movement etc.)." No wave is stored. Each guide has 17 points in the room:
- inertia: Verlet steps of 1/60 s. The head moves, the points stay behind.
- the wanted place: the groom from its root on the head, but each piece that hangs keeps hanging along the gravity of the room when the head tilts, and drapes over
  the head if it would go through it. All pieces keep their length. Before this step gravity pushed against a fixed groom: in a deep bend the hair folded and looked matted.
- pull to the wanted place as in a hanging chain: frequency about 1.2 sqrt(g / length) (textbook result for a chain), strongest at the root, which carries all the weight.
  Fringe 2.2 times as strong (short hair is stiff). Each guide has its own mass (0.55 to 1.45), so that locks do not move as one.
- friction between hairs (against the move of the head) 4.8 /s, air 0.6 to 2.6 /s from root to end, slow air in the room 0.05 m/s, wind of the page.
- bending 5 % each step, length by three passes that share the correction between two points; then contact with head, neck, shoulders and collar.
- the picture: mean with four near guides (64 % own), then exact length and contact again.
The constants of friction, air and mass are choices, set with the tests below.

`node scripts/check-hair-motion.mjs [old hair.js]` gives the numbers (60 steps a second, no browser):

| | before | now |
|---|---|---|
| turn of 40 degrees in 0.3 s: ends behind the head | 77 ms | 80 ms |
| the same, middle of the hair (overlap) | 71 ms | 54 ms |
| ends go past the head | 40 degrees | 8 degrees |
| ends are still (2 degrees) after the stop | 1.17 s | 1.15 s |
| bounce at 120 beats a minute, way of the ends of the long hair | 85 mm | 30 mm |
| push, the same | 219 mm | 91 mm |
| at rest | 4 mm | 2 mm |
| change of length, worst | 54 % | below 0.1 % |
| inside the head, inside the clothes, worst | 32, 10 mm | 4, 4 mm |
| she stands: 60 against 3 pictures a second, difference at the ends | 78 mm | 0.2 mm |
| median time of a step (loaded machine, Node) | 1.5 ms | 3 to 7 ms |

"Before" was measured with the cut with a fringe, "now" with the approved cut. Tests of a forward bend of 80 degrees and a side bend of 80 degrees are in the same script.

The hair that stuck out on the dance and push pages was a fault of the old model (shape against length against contact), also at 60 steps a second; the low picture rate made it worse.

## Parting, jaw and hairline of Ana (2026-12-23, live in master a00a6a35 from commit b229ce33)

Cost against the release e710979a, `scripts/compare-builds.mjs`, software WebGPU on a busy machine, middle of the paired ratios (limit 1.05):

| | ratio | rounds | triangles before | after |
|---|---|---|---|---|
| phone, whole figure | 1.04 | 15 | 187,699 | 192,062 |
| phone, face | 1.00 | 21 | 249,860 | 254,153 |
| computer, whole figure | 0.99 | 15 | 236,990 | 245,270 |
| computer, face | 0.97 | 21 | 448,141 | 456,105 |

Draws, passes and bytes for each picture are the same. The coordinator measured 1.00 for the whole figure and no loss in the face view for the complete release.

- Parting: light 82 to 55 of 255 in the same pose of the head (33 % darker), red to green 1.56 to 1.64; it ends 3.4 cm in front of the crown.
- **Not in that release:** commit 45cac6bb, `unfold()` in `hair.js`. In b229ce33 two or three hairs still make a loop under her left jaw in the side view with the head turned. Folded strands in that view, by number only: 114 before and 6 after with the face of that build; 187 before and 28 after with the face that is live now (the 28 lie behind the ear). The groom at the start of the page takes about 1.4 s in the release and 1.7 s with it (busy machine, Node, once). Pictures on the software renderer for a computer show no loop; they have the face before the mouth correction. Not measured: the cost of a picture with it, and the phone pictures.

Faults of that release that the next section corrects: short hairs at the forehead that look a little green (hue 21.7 degrees in the median and 25.4 in the most yellow tenth; the hair mass has 20.4 and the forehead 21.0), light hairs on her ear in the check of the view `up` (7,658 of a million, limit 3,000), and brows with gaps at the outer ends.

## Locks that do not depend on the face, brows, fine hairs (2026-12-24, branch wip/ana-hair-next)

- **Roots.** `rootFace()` in `hair.js` (style key `still`, only Ana) builds the face from the stored points without the forms of `face.js`. All chances, guides, lengths, brows and short hairs come from it; at the end each root moves with its place on the real skin. With another mouth, age, left and right side, or without any form, all numbers are the same (`tests/ana-hair.test.js`). The hair of the other 11 people, their brows and their shader text did not change.
- **Arrangement.** New style key `draw: 3`: the seed of the locks. 17 draws were measured, 3 passed all checks, two were compared in the real renderer.
- **Stored result.** `ana.hair.bin` holds which strands go and which end earlier for both levels: 17.7 + 8.8 KB. `node scripts/store-hair-cuts.mjs` writes it. Time of the hair code at the start of the page, Node on a busy machine, middle of 9 runs:

| | release e710979a | live a00a6a35 | now |
|---|---|---|---|
| level near (computer) | 947 ms | 1,113 ms | 751 ms |
| level phone | 723 ms | 786 ms | 595 ms |

- **Fine hairs.** `faint()` in `hair-gpu.js`: a hair with little pigment absorbs up to 40 % less red. The idea of the last section (more pheomelanin) was calculated and does not work: 34.8 to 34.5 degrees of hue at 30 % pigment.
- **Lone hairs** in front of bare skin show 50 % of the skin (62 % before).
- **Brows.** 1,050 roots on each side as before, but in an even layer (`apart()`), every second hair short, fine and lighter; the outer end is a narrow line.
- **Checks.** View `up` 1,123 of a million, `l4` 807, `p4` 18, `top` 0 (limit 3,000); bare skin behind the ears 0.6 cm on both sides (limit 0.7); bends, front, floor and movement pass. All five checks run in `tests/ana-hair.test.js` (39 s at a load of 8).
- **Cost** against the release e710979a, phone, whole figure, software WebGPU on a busy machine, 15 paired rounds: 1.03 (limit 1.05; b229ce33 had 1.04). Triangles 187,699 to 192,038; draws and passes the same. Measured one step before the last change, which moved only hairs of the brows and kept their number. Not measured: phone face view and computer.
- **Green tone** in the view from above, short hairs at the forehead: hue 23.7 to 22.0 degrees in the median, 27.0 to 24.1 in the most yellow tenth; forehead 21, hair mass 21.6. (This count takes more pixels than the count of the last section, so compare only these two.)
- **Ear.** In the real renderer, after a push, with the camera at the head, both the live version and this one show a clean ear. The fault of the live version was visible only in the CPU check, where she lies exactly on her side.

Still wrong:

- On the right side a narrow light band of lone hairs lies on the cheek in front of the ear. It is smaller than in the live version.
- In the front view a few short hairs beside her left ear show as a small light group at the outline of the cheek.
- In the side view the outline at the crown has small loops, as in all versions.
- The five checks look at still poses and at the movement of the guides; no check looks at a complete fall in the real renderer.

## Start of the page, collar, cheek and ear (2026-12-24, branch wip/ana-hair-start)

- **Start.** The groom, the short hairs and the light of the sky are made in a worker, which starts before the head. The page gets the same numbers to the last bit, on both levels (`tests/ana-hair-start.test.js`). The pipelines start first (`hairPipes()` in `hair-gpu.js`, and those of face and clothes in `person.js`), because the graphics driver needs the longest time for them. The pictures of skin and clothes go to the GPU while the worker makes the hair, each in a task of its own. The movement warms up beside the pipelines, with turned and nodding heads. The numbers: see the table below. Without a worker the page makes the hair itself and writes a warning.
- **Times of the start** (2026-12-24, build of `wip/orchard-release` 288a0279 against the same with this hair, d8e9e855; phone level, software WebGPU, shared machine, 8 starts of each in turn, median):

  | | before | after |
  |---|---|---|
  | page starts to first picture with Ana | 6.3 s (5.6 to 7.6) | 5.8 s (5.0 to 8.2) |
  | longest step on the main thread | 2,163 ms (1,920 to 3,003) | 763 ms (659 to 1,188) |
  | hair in the longest step | 640 to 680 ms | 0 ms (in the worker: about 1 s) |
  | hair in the first picture (`head.comb`) | 130 ms | 70 to 97 ms |

  The warm-up steps of the hair take 26 to 80 ms by the clock and 9 to 22 ms of CPU time. **The limit of 50 ms is not met**: by the clock the hair in the first picture and some warm-up steps are longer on this machine. The longest steps that stay are not hair: `makeHead`, `micro` and `skinUniforms` (725 ms) and `pictures()` of `textures.js` (up to 550 ms for one picture).
- **Collar.** A strand ends 3 mm before its groom goes into the navy shirt (`atCollar()` in `hair.js`). That part of a strand lay inside the shirt or between collar and neck. The cuts are stored in `ana.hair.bin` (133,835 bytes, 31,549 more), so the start takes no more time. The movement does not know the shirt, as before. Share of the strands that go through the shirt mesh (limit 5 %, `node scripts/check-hair-collar.mjs`, also in the tests), CPU count:

| pose of the head | before | shirt in the movement, 9 mm (not used) | cut at the cloth and shirt in the movement, 2 mm (not used) | now: cut 3 mm before the cloth |
|---|---|---|---|---|
| straight | 11.1 % | 2.6 % | 1.2 % | 0.2 % |
| turned left | 12.2 % | 3.8 % | 3.8 % | 4.0 % |
| turned right | 11.7 % | 4.4 % | 3.2 % | 2.4 % |
| bent down | 9.9 % | 2.4 % | 1.9 % | 1.5 % |
| looks up | 12.0 % | 2.8 % | 3.7 % | 4.0 % |
| tilted | 12.3 % | 2.4 % | 3.1 % | 3.6 % |
| ends flatter than 60 degrees | 0.1 % | 9.0 % | 1.4 % | 0.1 % |

  Both forms with the shirt in the movement passed the count, but in the picture the ends flew out over her left shoulder like a fan. The median distance from the collar to the nearest hair is 5.5 mm before and 14.1 mm now, because the hair between collar and neck ends higher.
- **Linen shirt** of `wip/clothes-orchard`, of 2026-12-24, 04:05 UTC, with these strands: 0.0 % in all six poses, without that shirt in the field. So that branch does not need `collarIn()` for the hair. The 13.2 % of that branch did not come again in this count.
- **Grey locks beside the cheeks.** The first reflection of a hair is white. Beside the cheeks many hairs lie in the direction where it shows, so the locks looked grey and dusty (89, 58, 41 beside 50, 20, 7 of 255). In a lock this light also goes through other hairs. Now it has 65 % of the colour of the hair and 70 % of its strength (`sheen` in `hair-gpu.js`, Ana only). With the square root of the colour the locks looked golden, as if dyed.
- **Light band on the right cheek.** Pictures with marked hairs show the cause: the far ends of hairs that grow at the forehead hang in front of cheek and jaw, and there they showed half of the *lit* skin, although the skin behind them lies in the shade of the hair. Now the skin that a far end shows has the shade of the hair too (`deep` in `hair-gpu.js`). The check of the edge (`scripts/check-hair-edge.mjs`) knows this: for these far ends 45 % of the full light is enough. Without that change of the check, 5.9 % (right) and 31.1 % (left) of the lone hairs would be under its limit.
- **Light group beside the left ear.** It is no hair: it is the lit ear lobe between the jaw and the lock. Now the skin of the head with hair close over it is darker and warmer (`BESIDE` in `skin.js`). The density of the hair is the fourth number of a texture that this place reads already, so there is no more reading.
- **Fewer hairs there did not help.** Without 70 % of the lone hairs in front of the ear more of the ear lobe and more skin between the hairs show. The number stays.
- **Floor.** No change was necessary: with three falls (back, right side, face down) and two more, 0.00 % of the points of the strands lie under the floor; the lowest is 1.2 mm over it.

## Hair as in a photograph (2026-12-24, branch wip/ana-hair-natural)

The owner's direction of 2026-12-24: hairline and strands must not look computer-made. Only Ana changes; the grooms of the other eleven people are the same to the last bit.

- **Outline:** a third set of strands (6 %) with more segments; up to 440 single hairs that leave the outline by 3 to 25 mm.
- **Hairline:** the front rows stand back by a changing distance; 6,400 short hairs (3,600 on a phone) lie over the edge, some over the forehead. The painted scalp in `skin.js` must fade in the same way, or the crisp line stays.
- **Strands:** own pigment, width, roughness and tilt of the reflection for each strand and lock; a weak shine of the room, different from strand to strand.
- **Brows:** angles that meet on the ridge, thinner toward the nose, own width and pigment for each hair.
- **Check of lone hairs:** it failed after the light changed. The lower sky (1.72 to 1.55) was the cause, not the lamp: with the old sky 1.0 % of the lone hairs were too dark, with the old lamp 4.8 %, with neither 4.9 % (limit 5 %). A lone hair now shows more of the skin behind it: 1.1 %. The limit did not change.
- **Shape (second step, same day):** the side hair is wider from the temple down, the waves are larger, and the ends lie on the shoulder in separate locks. Length, colour and parting are the same. All six hair checks pass without a change of a limit.
- **Far view:** from 2.1 mm for a pixel about 66,000 vertices in place of 117,000, and 11,000 in place of 29,000 in the shadow. Whole dressed body, phone tier, software GPU, 13 rounds: 0.97 processor time against the same app with the old hair (before: 1.04).

## Hair on the ground (2026-12-24, branch wip/ana-hair-ground)

Check: `scripts/check-hair-falls.mjs` (12 falls of the solver: front, back, right, left, with 50, 60 and 70 N s). Test: `tests/ana-hair-falls.test.js` (one fall in each direction). It fails with the hair code before this change.

| 12 falls | before | now |
|---|---|---|
| points of drawn strands more than 3 mm under the ground | 0.00 % | 0.00 % |
| largest movement in one picture, last part of the fall, mm | 0.03 to 3.99 | 0.00 to 0.56 |
| twelfths of the circle round the head with hair, falls of 60 N s: front, back, right, left | 6, 6, 7, 7 | 5, 9, 8, 8 |
| strands in the head, % (measured with the head as a field) | 1.5 to 4.8 | 1.7 to 4.4 |
| guides alone more than 3 mm under, % (the shader lifts them) | 0.8 to 2.8 | 0.8 to 2.9 |

- Before, all lying hair went to one side, because "away from the head" was measured from the origin of the head, which is in the neck. Now it is measured from the middle of the head.
- The shake came from guides under a head that creeps by less than 0.5 mm in a picture: they jump between two solutions, up to 118 mm. Now a point can move in one picture only a little more than the head moves (`Motion.rests`).
- Not solved: some locks under the head still go through it. The head hides them.

## Hair in near views (2026-12-24, branch wip/ana-hair-near)

Only Ana changes. Files: `hair-gpu.js` (light), `hair.js` (groom), `hair-styles.js` (`cut.low`), `ana.hair.bin`.

| | before | now |
|---|---|---|
| bend near the root, 99 % of the strands, she stands (limit 40 degrees) | 39.1 | 36.7 |
| head turned, view above the ear: skin between dark hairs, parts of a million (limit 3,000) | 1,193 to 1,693 | 0 |
| lowest end of a lock on her left, cm | -14.3 | -10.5 |

- **Wires.** Neighbour strands differed too much. The range of pigment is now 0.24 and not 0.42 (natural logarithm), the lighter strands have 0.82 and not 0.7 of the pigment, the shade in the mass goes to 0.50 and not 0.30, the inner strands have 0.68 and not 0.55, and the first reflection varies by 45 % and not 85 %. The drawn width did not change.
- **Long pointed lock.** Its guides ended lower than the others. `cut.low` (cm) shortens a lock whose guides end lower than this.
- **Dark strands under the jaw.** They come from the nape and pass forward beside the neck. They end there now, each at its own height, because with one height the ends made a straight edge.
- **Gap above the ear.** Two guides came to the rim of the ear and stepped over it with a corner of 57 degrees. `round()` makes such a corner a round bend. All limits from 30 to 42 degrees pass the checks; 34 is in use. With 20 a gap opened in the view l4, and with 25 one guide lost more length than permitted (2.16 %, limit 2 %).
- **Brows.** The tone varies from 0.74 to 1.08 (before: 0.55 to 1.25) and the width from 0.5 to 0.85 (before: 0.45 to 1.1), and the fine layer has more pigment, but less at the outer end. The number of hairs is the same.
- **Tried and not kept.** A lying head that pulls the hair on its upper side down to the skin: 17,000 parts of a million of skin between the hairs, limit 3,000.
