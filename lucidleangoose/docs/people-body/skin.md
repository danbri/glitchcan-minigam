# Living skin

Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/faces/
Owner: "Skin should glow. People shoyld look like people. Lumps and wobbles and acne scars and asymmetries and hairy hair." And later:
"Suspend all characters except Ana as they are lower quality". So the last corrections were made on Ana only.

The person is invented. No photo and no scan of a real person is in the skin. All marks are drawn by rules with a fixed seed.

## Files

| File | What it does |
|---|---|
| `docs/studies/faces/skin.js` | Tables of colour and scatter, shader functions `sk_*` in GLSL and WGSL, the material of the face, the skin of the body, the wobble. The interface is at the top of the file |
| `docs/studies/faces/uneven.js` | Left-right differences and lumps in the shape. `face.js` calls it, so the orchard has the same shape |
| `scripts/build-skin.py` | Paints `<person>-skin.jpg` (melanin, blood, height), `zones.jpg` (oil, pores, flush) and `skin.bin` (thickness and softness) |
| `docs/studies/faces/drive.js` | Signals to flush, paleness, cold, sweat and dryness |
| `docs/studies/rummage/figure.js` | Marks the points of the body mesh that are bare skin (`flesh`) |

Paint again: `python3 scripts/build-skin.py <ICT-FaceKit FaceXModel folder> Ana` (about 15 s), then raise the mark of the picture in `head.js`.

## The default look of Ana (owner, 2026-12-22)

The owner chose one close picture of the early face as "best face", and said: "Ana should not look sleepy and sick by default. Go back to earlier colour
scheme." The default is now that face with the strand hair and the skin detail:

- Lids: `openLook` in `head.js` (list `FIRST`). A person in that list gets tired lids only when the tiredness is large (`drive.js` uses its square), and the
  body pages give at most 0.45 of tiredness. The slider on the face page still gives the full value.
- Colour: melanin 0.0255, blood 0.0102, iris amber, lips matt coral. Compare each change with the reference view (yaw -0.55, distance 0.56 m, eyes to the camera).
- Light: `light.js`, `personLight(gl, scene, reach)`, is the one light for whole persons (bin, push, dance, people). It has the Khronos neutral tone mapping.
  The sun stands at about 40 degrees. The pages used ACES film tone mapping and a high sun of 2.7 before; that made the face dark and brown.

## The skin on another mesh

`bodySkin(mesh, who, u, light)` in `skin.js` works for each mesh in metres that has these things:

- `mesh.material`: an array of `MeshPhysicalMaterial` or `MeshStandardMaterial`, one for each group. A material without `map` gets plain skin.
- `mesh.userData`: `n` (number of points), `pos` (x, y, z at rest, metres), `flesh` (one number for each point: 1 is skin, 0 is not skin), and
  `lists` (one entry for each material: `[0, indexes of its points]`). The place at rest gives the pores and spots, so they do not swim when the body moves.
- `who.len`: the scale of the person. `u`: the uniforms of the head, `head.u`; so colour, flush, paleness and sweat are those of the face.
- `light`: `head.skin.userData.light`, true for the cheaper level.

Normals must be correct after the skin moves. The neck of the face mesh ends in the collar: a body without clothes needs its own join there.

## Method and sources

| Part | Method | Source |
|---|---|---|
| Colour | Light from 400 to 700 nm goes through an epidermis with melanin and comes back from a dermis with blood. The result is a table: melanin across, blood down, with and without oxygen | Absorption of melanosomes 6.6e11 λ^-3.33 per cm, bloodless flesh, reduced scatter 46 (λ/500)^-1.421: Jacques 2013, https://doi.org/10.1088/0031-9155/58/11/R37 |
| Light back from the dermis | Dipole for a half space, index 1.4 | Jensen and others 2001, "A practical model for subsurface light transport" |
| Blood | Extinction of haemoglobin each 10 nm, 150 g/l. Correction for blood that is packed in vessels | Table of S. Prahl, OMLC. **Written from memory: the site refuses this network, so nobody compared the numbers with the source** |
| Eye response | Sums of Gauss curves | Wyman and others 2013 |
| Light under the surface | Table over angle to the light and bend of the surface. Red goes 1.5 mm, green 0.7 mm, blue 0.4 mm (from the model) | Table idea: Penner 2011. Profile: Burley 2015 |
| Edge of a shadow | Red goes further into the shadow. A second look in the shadow map, 5 mm nearer to the light, tells if light can come in under the skin | Penner 2011 for the idea; the curve is a choice |
| Thin parts | exp(-thickness / reach) for each colour. Thickness is measured in the head mesh for each point | Beer's law; the gain 2.2 is a choice |
| Gloss | Two lobes: dry surface and film of oil. Reflection 0.028 at the front | GGX with the height-correlated term; index 1.4 |
| Hollows | Light that bounces more than one time gets the colour of the skin | Jimenez and others 2016 |
| Fine hair | One bounce in a thin layer, strong at a grazing angle | Koenderink and Pont 2003 for the idea |
| Pores and strain | Pores and lines are deeper where the skin becomes shorter and flat where it is stretched | Nagano and others 2015 for the idea; amounts are choices |
| Oil and flush zones | More oil on forehead, nose and chin. More blood at the nose and round the mouth | Wa and Maibach 2010, https://doi.org/10.1111/j.1600-0846.2009.00400.x (found with PubMed) |
| Left and right | Shifts of up to 3.4 mm: chin, nose, brows, mouth corners, cheeks, jaw, ears, eye opening | Lum and others 2020: more than half of young adults have more than 2 mm; 2 to 5 mm is called moderate, https://doi.org/10.1016/j.ajodo.2019.12.014 (found with PubMed) |

**Choices, not measurements:** melanin and blood of each person (inside the ranges of Jacques), yellow pigment, way of the light in the epidermis, number and size of
all marks, sizes of lumps, spring numbers of the wobble (5.2, 3.9 and 7 Hz), times of flush and sweat.

**Licence.** `skin.bin`, `zones.jpg` and the pictures use the head geometry and texture layout of ICT-FaceKit (MIT, copyright 2020 USC Institute for Creative
Technologies). The text is in `docs/studies/faces/ICT-FaceKit-LICENSE.txt`. No other data is used.

## State

| State | What you see | Signal in drive.js |
|---|---|---|
| Effort | Slow flush on cheeks, nose and ears, then drops of sweat and more shine | `effort`, `vent` |
| Danger | Pale skin and lips | `danger` |
| Cold | Red nose and ears, paler rest | `cold` |
| Tired, dry | Darker and bluer under the eyes, less film | `tired`, `dry` |

## Costs

Measured 2026-12-22 with **SwiftShader (software, no GPU)**, 420 x 480 picture, on a machine with other jobs (load 6 to 8). Milliseconds for each picture that the skin adds.
Two passes of 21 pictures, middle value. The spread is large. Use only the order, not the numbers. A real phone was not measured.

| Level | Pass 1 | Pass 2 |
|---|---|---|
| Old skin | 345 | 455 |
| `light` (phones) | 321 | 549 |
| `full` | 604 | 686 |

| Item | Size |
|---|---|
| Download for Ana | picture 171 KB, zones 28 KB, skin.bin 56 KB (16 KB packed), skin.js 38 KB (14 KB packed) |
| Texture memory with small copies | full: 5.6 + 1.4 + 1.4 MB; light: 1.4 + 1.4 + 1.4 MB; tables 32 KB |
| Start | tables 0.11 to 0.22 s and pores 0.2 to 0.3 s in Node on the busy machine, one time for each page |
| Wobble | 0.003 ms each step |

The light level has one scatter look in place of three, one pore layer, no drops, 7 shadow points in place of 14, and a picture of 512. A touch device starts there. Other devices
go there when pictures take more than 30 ms for two seconds.

## Checks

- `node scripts/check-faces.mjs`: all pass, limits not changed. Largest left-right error 0.79 mm (limit 0.8, Anya), lid gap 0.12 mm, lip overlap 0.30 mm.
- `node scripts/check-face-drive.mjs`: all pass. `node --test tests/orchard*.test.js`: 11 pass.
- WGSL text: compiles and runs in Chromium WebGPU (software) with sensible values. Nobody compared it with the GLSL number by number, and no scene uses it yet.

## What is still wrong

- The dark point at each mouth corner in a strong smile comes from the shape of the face, not from the skin.
- Arms and hands have the colour and the light of the face, but almost no moles, lumps or hair. A watch is part of the hand picture and has a rough edge.
- Light through the ears ignores hair that is in the way.
- The other eleven persons have pictures from an earlier setting of the script. Paint them again before they return.
- The mirror error of Anya is near its limit.
- The orchard has the new shape but not the new skin.

## Faults that were found

See `skills/faces/SKILL.md`, "Skin".
- The face was dark brown on the bin, push and dance pages, and right on the face page. The shader was not the cause: with the sun of the face page (4.5 in
  place of 2.7) and the same tone mapping the face is the same at 0.56 m, 2.2 m and 4 m. Test one light at a time, with shadows off, before a change of colour.
- The before button gave a black face after the third hair version: a text replacement put the name `tuft` in the old shader, which does not have it.
- Dark patches beside the collar. The source mesh of the shirt has no cloth under the old hair cap: the back of the collar, the top of the back and a strip
  on the left shoulder are absent, so one saw the inner side of the shirt. `shirt.js` (called at the end of `shape()` in
  `rummage/figure.js`, thus also for the app) makes the cloth: a yoke, a collar round the back
  and the strip, about 1,450 triangles. The colour comes from the shirt picture near the edge and the bones from the edge and the chest. Method to
  find it: hide the head and draw the back sides of triangles in red. Looked at from the front, the back and above, with the right arm raised by 126 degrees.
  `scripts/build-hair.mjs` uses the same cloth, so that the hair falls over the collar.
