# The look of people: skin, hair and shape

2026-12-22. Owner direction: the newest look and functions; skin with light in it; people who look like people, with uneven forms, scars, asymmetry and real hair. The hair in the orchard was judged very bad.

## Who does what (proposal of the character session)
| Part | Session |
|---|---|
| Skin, hair, face, hands, body shape, soft tissue: the model, the data and the shading functions | character session (Claude) |
| Scenes, lights, shadows, temporal samples, frame budget, fast SDF, WebGPU passes in the orchard and the city | renderer session (Codex) |

Rule between them: the character session supplies one module for each part, with plain WGSL and GLSL functions, buffers and a stated cost. A scene imports it and does not copy or change it. A wish or a fault goes into this file.

## Work
1. **Skin** (`docs/studies/faces/skin.js`): live since 2026-12-22. Record: [skin.md](skin.md)
2. **Hair** (`docs/studies/faces/hair.js`): single strands, live since 2026-12-22. Record: [hair.md](hair.md). For the orchard: `hair-gpu.js` (WGSL)
3. Later: body shape and soft tissue that moves (belly, cheeks, upper arm, thigh), driven by the present physics.

## Only Ana (owner, 2026-12-22)
"Suspend all characters except Ana as they are lower quality". The pages show only Ana (`SHOWN` in `docs/studies/rummage/people.js`; `EVERYONE` still has all twelve for the build scripts). No data, network or result is deleted. New practice, skin, hair and hands are for Ana only. The others return when they are as good as Ana.

## The rolled cuff at the elbow (2026-12-22)
The owner saw that the limbs, above all the right forearm, look badly attached. Measured in the rest pose, the rolled cuff of the source mesh had a corner behind the elbow,
10.6 cm (right) and 9.3 cm (left) from the arm axis; the rest of the sleeve is 5 to 6 cm. When the elbow bent, the corner stood out as a point. `CUFF` in
`docs/studies/rummage/figure.js` now limits it to about 6.3 cm, from 13 cm below to 7 cm above the elbow. The solved arm did not change.
The hunch is a different fault, in the learned dance: pelvis 25 degrees and chest 11 degrees forward (medians), knees never straight.

## The arm (2026-12-22)
The owner saw that the arm is lumpy. Causes, all in the source mesh or in the way we moved it:
1. The source mesh is one skin. The sleeve, the rolled cuff and the forearm have no layers: the cuff was a sharp hook, up to 2 cm wide, and no arm was inside.
2. The two arms had different places for the change from upper arm to forearm (1.5 cm below and 2.5 cm above the joint).
3. The elbow had two bones. A mix of two matrices with a large angle between them loses width: at 90 degrees the section fell to 78 % of the rest pose, at 130 degrees to 72 %.
4. The shoulder weights had a step between chest and arm, and the sleeve a step of 1.8 cm there.

Now, in `docs/studies/rummage/`: `sleeve.js` makes the sleeve and the forearm smooth tubes with up to 3.5 mm of their old folds, smooths the shoulder, and puts a real cuff on the
forearm (folded cloth, two rolls, soft edges, an opening and a lining). `twist.js` gives each elbow a bone that turns by half of the bend. The pages and the app (`#ana`) use the same code.

Measured with `scripts/arm-check.mjs` from 12 cm below the shoulder joint to the wrist, both arms, area of the section against the rest pose:

| Pose | Smallest area before | Smallest area now |
|---|---|---|
| Stand | 98 % | 99 % |
| Reach | 94 % | 98 % |
| Elbow 90 | 78 % | 99 % |
| Elbow 130 | 72 % | 99 % |
| Elbow 90, palm turned | 77 % | 98 % |
| Dance | 93 % | 98 % |
| Arm up | not measured | 94 % |

- Largest area at the elbow: 143 % at 90 degrees and 181 % at 130 degrees. The plane of the measurement cuts the bend at an angle there, so a larger area is correct for a tube (1.4 times at 90 degrees).
- The two dance poses are not the same: the learned dance changed between the measurements.
- Roundness of the cuff region in the rest pose (short axis against long axis): 72 to 92 % before, 92 to 98 % now. At the elbow at 130 degrees: 4 to 62 % before, 46 to 75 % now.
- 6 to 10 cm below the joint, at the armpit, the measure is not reliable: the section also cuts the trunk (values 85 to 108 %, before 89 to 122 %).

Pictures: [before, 0.6 m](arm/before-near.jpg), [now, 0.6 m](arm/after-near.jpg), [now, 3 m](arm/after-far.jpg). Each pose from the front, the side and the back.

## The clothes (2026-12-22)
From a review that the owner sent. `clothes.js` (geometry), `../faces/skin.js` and `src/engine/ana/skin.js` (colour). [Pictures](arm/after-clothes.jpg).
- Belt: it was paint on a lumpy shirt. The waist is now smooth, and a leather belt of 3.8 cm with thickness, a loose end and a buckle lies 4.5 mm outside it. Pelvis and chest move it by one half each, as the shirt below it.
- Sleeve edge: the pale band was skin of the source mesh above the painted edge. The new cuff covers it.
- Trousers: they are longer by 12 cm and end in a turned-up hem. The black ankle straps are hidden in the leg.
- Shoes: the sandals are now plain closed shoes. The heel stays, because it is a part of the mesh; the simulated foot is flat.
- Collar: the edge is a fold with thickness, the fold line is round, and the new cloth at the back goes smoothly into the old shirt.

Second pass, 2026-12-23. [Pictures](arm/after-clothes-2.jpg).
- Numbers for each garment: `rummage/parts.js` cuts the mesh along the real line of the shirt hem and gives each triangle a number (1 skin, 2 shirt, 3 trousers, 4 belt, 5 shoes; `userData.part`, one for each point; no point belongs to two garments). Colour no longer decides what is shirt or trousers, on the study pages and in the app. The shirt tail lies 4 mm on the trousers and has a folded edge and a line of stitches.
- Collar: a stand close to the neck and a fallen leaf of 2 mm, in place of a thick tube.
- Line on the left shoulder: gone. Cause: the smoothing of the seam behind the neck took the first 416 new points, but in each column 13 points of shoulder cloth are followed by 16 of the collar. So only the right half was smooth.
- Shoes: cut level under the old ankle strap, with a smooth shaft of 25 mm inside the trouser hem.
- Cloth: a fine weave (only near), side seams on shirt and trousers, small folds at elbow, waist, hip and knee. They are in the shader, so they do not change the outline, and they do not move with the joints.
- Still wrong: the front collar points are those of the source mesh; a small dark mark at the tip of the belt end; the lower point of the shirt opening is rough; the clothes are one mesh with the body, not cloth that moves.

## Ana: the target look (owner, 2026-12-22, about 22:00 UTC). This replaces earlier notes about her.
"make her look like this one (photo is distorted with a vertical stretch but orherwise this a screenshot of first good muscle face). Add real hair hands and dance skills and orchard/rummage skills. The hair should be shoulder length with bangs/fringe. Slightly reddish brown. Green eyes. Resting puzzled face."

Reference with the stretch removed: `ana/look-target.jpg`. State after the first step: `ana/look-now.png`.

| Item | Value | State |
|---|---|---|
| Face | the 25 muscle pairs, no left-right difference, no lumps | done (`PLAIN` in `faces/head.js`) |
| Skin | the smooth skin of the first version (`oldSkin`); no spots, scars, redness. The detailed skin stays behind a button of the faces page and for other people | done |
| Eyes | green, iris [.085, .115, .055] linear; eyes 10 % larger (`wide` in `faces/face.js`), larger iris and pupil, upper lid a little over the iris, fine lower lashes and short upper lashes (see "Lashes"), neat brows | done |
| Resting face | relaxed and confident (second message of the owner, below; it replaces "puzzled", which stays as an expression): `RESTING.Ana` in `faces/expressions.js`, muscle pulls that an expression, danger or effort replaces | done |
| Hair colour | slightly reddish brown, melanin [1.05, .95] | done, to be judged with the new cut |
| Hair cut | shoulder length, even ends, full straight fringe down to the brows, smooth fall | in work |
| Hands | the five-finger hands with muscles on the same body | on the hands page; other tasks with body 3 |
| Skills | dance, bin (rummage), orchard | dance and bin on study pages; all in the app `#ana`, see `../one-platform.md` |

Second message of the owner, about 22:15 UTC, about the live look: the haircut is strange, the eyes are too small, the resting face looks frightened and the skin is blotchy. Wanted: no make-up, a relaxed and confident look, not distressed and not servile. Larger eyes and pupils are acceptable.
What made the face look distressed: inner brows up, lids wide open, small pupils, dotted lashes under the eyes, red and dark patches in the skin colour. All are changed.

Third message, about 22:20 UTC: "Eyes look like CGI marbles, balding eyelashes and eyebrows." Changes: the eye has a soft-lit base and a separate wet coat, an iris behind a clear front (refraction), shadow of the lids, a wet lower edge; lashes and brows thinner than a pixel become fainter and are not left out.
Fourth message, about 22:30 UTC: "Hair needs to move (disney 12 principles animation is a good guide - secondary movement etc.)." The movement must come from the physics of the hair (inertia, stiffness, damping, air, contact with head and shoulders); the principles are the test: follow-through, overlap of the ends, arcs, settling.

Fifth to seventh message, about 22:35 to 22:50 UTC: "The character named here as 'Ana is unambiguously a cis woman with 'conventional 1990s-2020s mainstream western dress and gender presentation"; "Make clear she is 25-30 yo. Currently looks schoolkid awkward. Possibly it is the bad hair and schoolish clothes"; "Think what a highly skilled hairdresser would say".
- Shape (`soften` in `faces/face.js`): narrower jaw and nose, flatter brow ridge, fuller lips, clear cheekbones with a flat cheek below. Eyes 1.045 of the source (1.1 looked like a child), chin of full length.
- Colour (`ZONES` in `faces/head.js`): faint rose on cheeks, nose, ears; no lipstick or blusher look. Rim of the lids wet and pink, pink inner corner, soft window in the eye.
- Clothes (`DYE` in `faces/skin.js`): ink blue shirt, grey trousers, leather belt; the photographed folds stay. The outfits of `scripts/heath-wardrobe.mjs` look like a cartoon at this distance and are not used.
- Hair: curtain fringe, layers in front of the ears, root lift, even chestnut colour (in work).

Hair, 23:00 UTC: the blunt fringe with hair behind the ears looked like a mullet and is gone. Now: long bob to the shoulder, part 13 mm off centre, open curtain fringe, sides in front of the ears. Picture: `docs/people-body/ana/look-adult.jpg`. Rule for pictures (owner): always show the whole head and all of the hair.

23:05 to 23:25 UTC, the owner: the hair is better and the fringe goes; the face is a little grey and shapeless with cheekbones that are too strong; she must not resemble a known actor; the eyes look dead; pictures must show the whole face and all of the hair; the arm is lumpy.
- No fringe: loose waves to the shoulder, part 16 mm off centre. Brows have 2.4 times the pigment of the hair.
- Shape: jaw, cheekbones, nose and lips go back most of the way to the source; a round, soft outline. Ana must not look like a real person: no very full lips, no strong cheekbones.
- Skin: warmer base, more rose, a few faint freckles.
- Eyes: lighter iris and white, larger soft window, and a goal: with no task she looks at the camera for 7 of 9 s (`meet` in `faces/body.js`), with small jumps of the eye. A slight smile at rest.
- The face view (`faceFar` in `faces/orbit.js`) holds the whole head and all of the hair on each page.
- The arm, the collar and the clothes: see "The arm" and "The clothes" above.

Skin, 23:15 UTC, after the third Gemini text: light spreads under the skin with a different reach for red, green and blue; ears and nostrils let light through; pores from `micro` in `faces/skin.js`; forehead, nose and chin shine a little, cheeks are matt. Pictures: `docs/people-body/ana/look-2-*.jpg`. Open: neck tendons, collar, weave of the cloth, single hard hairs at the forehead, brows look too pale from 1 m.

Eyes, 23:30 UTC, after the fourth Gemini text ("mildly cross-eyed"): the pupil stands 4 degrees outward of the line of sight (angle kappa, `wanted` in `faces/face.js`). Brows darker from 1 m. Sleeve edge, belt, ankles, relaxed hand: hands subagent. Hair line: hair subagent. Resting stance: dance subagent.

## Lashes

Changed on 24 December 2026.

- **Fault 1: dots.** One of the three triangles of each lash was missing, so each lash was widest in its middle. In the app each lash is now a bent ribbon of four parts, at least 1.1 pixels wide, and thinner hairs are drawn weaker instead of narrower.
- **Fault 2: a pale rim.** The roots stood on a curve that was fitted to a few points, about 1 mm above the edge of the lid. They now stand on a line on the skin itself, 0.3 mm from the place where a viewer in front sees the lid begin to cover the eyeball. `scripts/lash-line.mjs` calculates it and writes `docs/studies/faces/lash-line.js` (33 places a lid, each a triangle of the skin and two shares). The roots therefore go with the lid in a blink.
- **Fault 3: lids that ran into each other.** In a blink the upper lid went 4 mm on into the lower one, because the lids stopped at `up + low = 1`. Measured on Ana: the edges touch and no eyeball shows at 0.77 (`MEET` in `face.js`, only with the open look). The analytic head adds a small overlap, so that its soft edges show no slit.
- **Lower lashes** are back: short, fine and with gaps, not dots.
- No make-up: 200 upper lashes of at most 7 mm, in the colour of the brows.

After a change of the form of the face or of the resting expression, run `node scripts/lash-line.mjs` again, then `node --test tests/ana-lashes.test.js`.

Known limit: with closed eyes a short fold line shows at the outer corner.

## Natural portrait (2026-12-24)

After a review of a picture as if it were a photograph: warm grey canvas behind her, one window as the light, uneven skin with pores
and small marks, less regular eyes, and a weak camera and film step. Her proportions did not change. Numbers, addresses, proofs and
costs: [film-20261224.md](../film-20261224.md). The hairline and single strands: the hair record.
