# The look of people: skin, hair and shape

2026-12-22. Owner, verbatim: "we want latest greatest new look and functionality. Skin should glow. People shoyld look like people. Lumps and wobbles and acne scars and asymmetries and hairy hair." About the orchard: "The hair is v bad."

## Who does what (proposal of the character session; the owner asked "Is it your job or codex")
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
The owner: "Limbs also look oddly attached especially her right forearm." Measured in the rest pose, the rolled cuff of the source mesh had a corner behind the elbow,
10.6 cm (right) and 9.3 cm (left) from the arm axis; the rest of the sleeve is 5 to 6 cm. When the elbow bent, the corner stood out as a point. `CUFF` in
`docs/studies/rummage/figure.js` now limits it to about 6.3 cm, from 13 cm below to 7 cm above the elbow. The solved arm did not change.
The hunch is a different fault, in the learned dance: pelvis 25 degrees and chest 11 degrees forward (medians), knees never straight.

## Ana: the target look (owner, 2026-12-22, about 22:00 UTC). This replaces earlier notes about her.
"make her look like this one (photo is distorted with a vertical stretch but orherwise this a screenshot of first good muscle face). Add real hair hands and dance skills and orchard/rummage skills. The hair should be shoulder length with bangs/fringe. Slightly reddish brown. Green eyes. Resting puzzled face."

Reference with the stretch removed: `ana/look-target.jpg`. State after the first step: `ana/look-now.png`.

| Item | Value | State |
|---|---|---|
| Face | the 25 muscle pairs, no left-right difference, no lumps | done (`PLAIN` in `faces/head.js`) |
| Skin | the smooth skin of the first version (`oldSkin`); no spots, scars, redness. The detailed skin stays behind a button of the faces page and for other people | done |
| Eyes | green, iris [.085, .115, .055] linear; eyes 10 % larger (`wide` in `faces/face.js`), larger iris and pupil, upper lid a little over the iris, no lower lashes, short upper lashes, neat brows | done |
| Resting face | relaxed and confident (second message of the owner, below; it replaces "puzzled", which stays as an expression): `RESTING.Ana` in `faces/expressions.js`, muscle pulls that an expression, danger or effort replaces | done |
| Hair colour | slightly reddish brown, melanin [1.05, .95] | done, to be judged with the new cut |
| Hair cut | shoulder length, even ends, full straight fringe down to the brows, smooth fall | in work |
| Hands | the five-finger hands with muscles on the same body | on the hands page; other tasks with body 3 |
| Skills | dance, bin (rummage), orchard | dance and bin on study pages; all in the app `#ana`, see `../one-platform.md` |

Second message of the owner, about 22:15 UTC, about the live look: "the rest looks like a prison documentary, weird haircut, eyes tiny pinheads, scared default face, blotchier skin. No makeup needed but shouldn't look default distressed. Eyes should be relaxed, confident and not "ai assistant" in tone. Larger eyes and pupils is acceptable but not make up /mascara. Just a face."
What made the face look distressed: inner brows up, lids wide open, small pupils, dotted lashes under the eyes, red and dark patches in the skin colour. All are changed.

Third message, about 22:20 UTC: "Eyes look like CGI marbles, balding eyelashes and eyebrows." Changes: the eye has a soft-lit base and a separate wet coat, an iris behind a clear front (refraction), shadow of the lids, a wet lower edge; lashes and brows thinner than a pixel become fainter and are not left out.
Fourth message, about 22:30 UTC: "Hair needs to move (disney 12 principles animation is a good guide - secondary movement etc.)." The movement must come from the physics of the hair (inertia, stiffness, damping, air, contact with head and shoulders); the principles are the test: follow-through, overlap of the ends, arcs, settling.

Fifth to seventh message, about 22:35 to 22:50 UTC: "The character named here as 'Ana is unambiguously a cis woman with 'conventional 1990s-2020s mainstream western dress and gender presentation"; "Make clear she is 25-30 yo. Currently looks schoolkid awkward. Possibly it is the bad hair and schoolish clothes"; "Think what a highly skilled hairdresser would say".
- Shape (`soften` in `faces/face.js`): narrower jaw and nose, flatter brow ridge, fuller lips, clear cheekbones with a flat cheek below. Eyes 1.045 of the source (1.1 looked like a child), chin of full length.
- Colour (`ZONES` in `faces/head.js`): faint rose on cheeks, nose, ears; no lipstick or blusher look. Rim of the lids wet and pink, pink inner corner, soft window in the eye.
- Clothes (`DYE` in `faces/skin.js`): ink blue shirt, grey trousers, leather belt; the photographed folds stay. The outfits of `scripts/heath-wardrobe.mjs` look like a cartoon at this distance and are not used.
- Hair: curtain fringe, layers in front of the ears, root lift, even chestnut colour (in work).

Hair, 23:00 UTC: the blunt fringe with hair behind the ears looked like a mullet ("Mulletty prison breakout stuff") and is gone. Now: long bob to the shoulder, part 13 mm off centre, open curtain fringe, sides in front of the ears. Picture: `docs/people-body/ana/look-adult.jpg`. Rule for pictures (owner): always show the whole head and all of the hair.

23:05 to 23:25 UTC, the owner: "This hair is better. Yes ditch fringe. Face a bit grey and potatoey and cheekbones to exagerrated like triangle faced alien. Also try not to look too much like Scarlett Johansen pls"; "There is a deadness in the eyes"; "many of your images only show lower half of face/hair"; "Arm also a bit lumpy and weird".
- No fringe: loose waves to the shoulder, part 16 mm off centre. Brows have 2.4 times the pigment of the hair.
- Shape: jaw, cheekbones, nose and lips go back most of the way to the source; a round, soft outline. Ana must not look like a real person: no very full lips, no strong cheekbones.
- Skin: warmer base, more rose, a few faint freckles.
- Eyes: lighter iris and white, larger soft window, and a goal: with no task she looks at the camera for 7 of 9 s (`meet` in `faces/body.js`), with small jumps of the eye. A slight smile at rest.
- The face view (`faceFar` in `faces/orbit.js`) holds the whole head and all of the hair on each page.
- Open: the arm (shoulder seam, folds and width of the sleeve), hard collar.

Skin, 23:15 UTC, after the third Gemini text: light spreads under the skin with a different reach for red, green and blue; ears and nostrils let light through; pores from `micro` in `faces/skin.js`; forehead, nose and chin shine a little, cheeks are matt. Pictures: `docs/people-body/ana/look-2-*.jpg`. Open: neck tendons, collar, weave of the cloth, single hard hairs at the forehead, brows look too pale from 1 m.

Eyes, 23:30 UTC, after the fourth Gemini text ("mildly cross-eyed"): the pupil stands 4 degrees outward of the line of sight (angle kappa, `wanted` in `faces/face.js`). Brows darker from 1 m. Sleeve edge, belt, ankles, relaxed hand: hands subagent. Hair line: hair subagent. Resting stance: dance subagent.
