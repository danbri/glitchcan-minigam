# Faces: twelve persons with a face that muscles move

22 December 2026. Before this work the faces on the meshes did not move, all women had the same scanned face and all men had the same scanned face.

- Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/faces/
- The same faces at the bin: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/ana.html
- The same faces with the push: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/ana-push/
- All twelve persons: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/people.html
- Code: [`docs/studies/faces/`](../studies/faces/), [`scripts/build-face.py`](../../scripts/build-face.py), [`scripts/face_layer.py`](../../scripts/face_layer.py).
  Skill: [`skills/faces/SKILL.md`](../../skills/faces/SKILL.md)

This is a model for characters. It is not a medical model.

## Is it learned or designed?

The light and the marks of the skin have their own record: [skin.md](skin.md).

**Designed.** No part of the face is learned. The muscles, the skin and the jaw are physics with numbers that we chose. The rules from the body to the face muscles are
reflexes that we wrote by hand from sources. One exception: when a person says "aba", the lip and jaw drives come from the tongue gym, and that controller did learn by practice.

## The face

| Part | Model | Reduced |
|---|---|---|
| Muscles | 25 pairs, 50 muscles. Left and right are separate. Each has an attachment on bone, an insertion in skin, and can only pull. The pull becomes less when the muscle becomes shorter | No single fibres. No change of force with speed. Lines are straight or follow a ring |
| Rise and fall | Activation rises with 15 ms and falls with 50 ms. The skin follows with 35 ms | One value for all face muscles |
| Skin and fat | One layer that slides on the skull. It resists stretch, shear, bend and change of volume. We solve it one time for each muscle, before the page starts | The answer is linear: two muscles add. Large movements are less correct. No separate skin, fat and fascia |
| Bulge | The volume term pushes the skin out where it becomes short | The belly of a muscle does not swell |
| Folds | The stretch of the skin near each point gives the depth of forehead lines, frown lines, crow's feet and lip lines. Age adds folds | Folds are in the light and colour, not in the shape |
| Jaw | One rigid bone with mass. It turns and slides forward at the same time. Masseter, temporalis and the openers move it | One path for the slide. Little movement to the side |
| Eyes | Eyeballs turn. The lids turn about the eyeball. At rest the upper lid covers the top of the iris. The upper lid follows the eye down and up | No tear fluid. No third lid |
| Lips | Nine contact areas. A contact can push, but not pull | Contact of lip and teeth is not solved. A fixed rule keeps the inside of the lip in front of the teeth |
| Mouth | Teeth, gums, tongue surface and lining | The tongue surface does not move. The soft tongue of the tongue gym is not in the face |

## Muscles and what they do

The list with attachments, lengths and forces is [`muscles.json`](../studies/faces/muscles.json). FACS is the usual list of visible face movements (action units, AU).
The movements are for one person (Leon) at full drive, measured by [`check-faces.mjs`](../../scripts/check-faces.mjs).

| Muscle pair | FACS | Measured movement |
|---|---|---|
| Frontalis, inner part | AU1 | Inner brow 9.1 mm up |
| Frontalis, outer part | AU2 | Outer brow 7.4 mm up |
| Corrugator | AU4 | Inner brow 2.7 mm in, 2.6 mm down |
| Procerus | AU4, AU9 | Inner brow 3.5 mm down |
| Orbicularis oculi, orbital part | AU6 | Cheek 2.6 mm up, outer brow 1.4 mm down |
| Orbicularis oculi, lid part | AU7, AU45 | Lids shut |
| Levator palpebrae | AU5 | Upper lid up |
| Zygomaticus major | AU12 | Mouth corner 8.0 mm out, 5.6 mm up, 2.9 mm back (10.2 mm in total) |
| Zygomaticus minor | AU11 | Upper lip 2.4 mm up, 1.7 mm out |
| Levator labii superioris | AU10 | Upper lip 6.4 mm up |
| Levator labii alaeque nasi | AU9 | Side of the nose 2.6 mm up, upper lip 3.9 mm up |
| Levator anguli oris | AU13 | Mouth corner 5.7 mm up |
| Nasalis | AU38, AU39 | Side of the nose 1.2 mm back |
| Risorius | AU20 | Mouth corner 4.6 mm out, 4.8 mm back |
| Buccinator | AU14 | Mouth corner 3.5 mm out, 4.4 mm back |
| Orbicularis oris, outer part | AU18, AU22 | Mouth corner 8.9 mm in, upper lip 2.9 mm forward |
| Orbicularis oris, inner part | AU23, AU24 | Upper lip 3.1 mm down, 1.4 mm back |
| Depressor anguli oris | AU15 | Mouth corner 5.3 mm down |
| Depressor labii inferioris | AU16 | Lower lip 8.0 mm down |
| Mentalis | AU17 | Chin skin 10.8 mm up, lower lip 6.2 mm up |
| Platysma | AU21 | Mouth corner 4.4 mm down |
| Masseter, temporalis | AU31 | Bite 309 N in the model |
| Jaw openers | AU26, AU27 | Jaw 32.4 degrees |

**Comparison with measurements.** According to PubMed, healthy adults move the mouth corner 11 to 14 mm in a smile
([Dusseldorp and others 2021](https://doi.org/10.1111/ocr.12400)). Zygomaticus major alone gives 10.2 mm here, thus it is a little below that range. A real smile also uses other muscles.
We did not find open measured values for the other muscles. For these we compared only the direction with FACS, and the size is our choice.

## Age

The age of a person changes the shape and the colour, not only the depth of the folds. All sizes are our choices, from the usual descriptions of an older face.

- **Shape, from 42 years up:** thinner and longer lips, jowls, hollow cheeks and temples, a fold beside the nose and mouth, bags under the eyes, a lower outer brow, a lower nose tip,
  and loose skin under the chin.
- **Colour:** paler lips and faint spots. Ian (67) has grey hair and brows now.
- **Hair line:** it goes up to 14 mm higher for men above 45.
- **Hair shell:** the front edge now lies near the skin for all twelve persons.

## Checks

All checks pass for all twelve persons. The numbers are in [`checks.json`](../studies/faces/checks.json).

| Check | Result |
|---|---|
| Movement with no drive | 0 mm |
| Difference between left and right drive (mirror) | 0.54 mm or less |
| Gap between shut lids | 0.12 mm or less |
| Lids that cross; lid in the eyeball | 0.01 mm or less; 0 mm |
| Lips that go through each other | 0.30 mm or less |
| Lips open at the widest jaw | 53 to 69 mm |
| Change of head volume for one muscle pair | -7 to +14 ml of 2238 ml |
| Blinks in a minute: rest, attention, dry air, tired | 16.2, 4.7, 31.0, 25.3 |
| Blink: shut, open again | 25 ms, 275 ms |
| First eye muscle after a push | 42 ms |
| "aba": lips open in the vowel, least gap in the b | 14.2 mm, 0.0 mm |
| Lip gap of the face against the tongue gym, for "aba", "eeba", "ada" | Correlation 0.91, 0.94, 0.97 |
| Time to move one face (Node, one core) | 1.5 ms |

The volume check has a wide limit (22 ml), because one layer cannot keep the volume of the cheek exactly. The jaw opens wider than usual for an adult, which is a fault of the model at full drive.

## The rest face of Ana (23 December 2026)

Beside the new skin of her body the face looked grey, tired and worried. Most of that was the expression, not the colour. Three things made it: a pull on the inner brows, upper lids that hung over the iris, and mouth corners that went down.

- `RESTING.Ana` in [`expressions.js`](../studies/faces/expressions.js): upper lid 0.25 (was 0.14), no pull on the inner brow, 0.08 on the outer brow, large zygomatic muscle 0.10 and 0.14. A lid value of 0.42 already looks startled.
- The smile of build F (0.44 and 0.53) was too strong for a face at rest: it made the mouth wide and thin and folded the skin at both corners into a dark point, which looked unhappy. How it was found: one picture with no muscle pull had clean corners; pictures without fold lines, with a smooth surface, and with a shallower groove below the corner still had the fault. So look for a fault of a face in the expression first.
- Cheeks, nose and lips have more blood. The cheek is wide and uneven; a small strong spot reads as make-up. The hollow above the eye is lighter.
- Face and body take their tone from one value, `GROUND` in `src/engine/ana/skin-material.js`.
- To try a colour without a build: change the text of the shader in the page before `createShaderModule` gets it. One try takes 30 s in place of some minutes.

## From the body to the face

[`drive.js`](../studies/faces/drive.js) holds the reflexes. Another part of the body writes a plain object; each value can be left out.

| Signal | Range | Effect |
|---|---|---|
| `arousal` | 0 to 1 (0.3 quiet) | Lids and pupils open more |
| `danger` | 0 home and safe, 1 danger | Brows up and together, wide eyes, tight corners, pale skin, larger startle. Safe: almost no tone and a little warmth in the cheek |
| `effort` | 0 to 1, share of the strength | Frown first, then narrow eyes, then corners out and teeth together. Red cheeks |
| `tired` | 0 to 1 | Heavy lids, brow helps the lid, corners sink, slow blinks, red eyes |
| `breath`, `vent` | -1 to 1; 0 to 1 | Nostrils open before air goes in. With a large need the mouth opens |
| `gaze`, `busy` | Point in m; 0 to 1 | Eyes and lids turn. Attention gives fewer blinks. The eyes also make small jumps of 0.3 to 1.5 degrees, and at rest a look to the side now and then |
| `dry` | 0 to 1 | More blinks, dull lips, red eyes |
| `mouth` | Jaw angle and three lip values | From the tongue gym ([`tongue.js`](../studies/faces/tongue.js)) |
| `push(size)` | Event | Startle: blink, neck and mouth, then brows up |

**For another agent.** On the bin page and the push page, [`body.js`](../studies/faces/body.js) estimates these signals. Write `mesh.userData.signal = { danger: 0.4, tired: 0.7 }` and your
values replace the estimates. Today they come from this:

- Effort: root mean square of the drives of the body muscles. Tiredness: a slow sum of the effort (our choice, minutes).
- Bin page: the gaze of the eyes of the solver, and the strength of a red pop as attention.
- Bin page, Ana, when “Body state” is on: the page writes `arousal`, `danger` and `busy` from the state of her body (see [ana-eyes.md](ana-eyes.md)). These values win over the estimate.
- Push page: the button gives the startle. There is no gaze signal, thus the eyes look forward.
- A fall: danger 0.6 (our choice).

## Sources

According to PubMed, unless a different source is given:

- Lengths of the face muscles: [Happak and others 1997](https://doi.org/10.1002/(SICI)1097-0185(199710)249:2%3C276::AID-AR15%3E3.0.CO;2-L).
- Lids: the blink muscle acts while the lid lifter lets go, and the lids follow the eye: [Evinger and others 1991](https://pubmed.ncbi.nlm.nih.gov/1993591/).
- Blink rates (17 at rest, 26 in talk, 4.5 in reading): [Bentivoglio and others 1997](https://doi.org/10.1002/mds.870120629).
- Tired faces (hanging lids, red eyes, sinking mouth corners): [Sundelin and others 2013](https://doi.org/10.5665/sleep.2964).
- Frown muscle and effort: [de Morree and Marcora 2010](https://doi.org/10.1016/j.biopsycho.2010.08.009).
- Pupil and arousal: [Bradley and others 2008](https://doi.org/10.1111/j.1469-8986.2008.00654.x).
- Ring muscle of the lips and its effect on lip shape: [Stavness and others 2013](https://doi.org/10.1044/1092-4388(2012/12-0200)).
- Jaw opening with hinge and slide in a dynamic model: [Peck and others 2000](https://doi.org/10.1016/s0003-9969(00)00071-6).
- Mean head, shape changes, teeth: [ICT-FaceKit light](https://github.com/ICT-VGL/ICT-FaceKit), MIT licence, copyright 2020 USC Institute for Creative Technologies
  ([licence text](../studies/faces/ICT-FaceKit-LICENSE.txt)). This source is not from PubMed.

**Our own choices.** The places of attachments and insertions are placed by hand on the mean head from general anatomy. The forces are set so that the movement has the wanted size.
They are not measured strengths. The stiffness of the skin layer, the shortest length of a muscle (45 % shorter), the size of each reflex and the delays after a push are also our choices.

## Ethics

The faces are invented. Each is the mean head with three shape changes that we chose by hand and others drawn at random with a fixed seed. No face was fitted to a picture of a person.
We did not use the expressions of ICT-FaceKit for the muscles. We used its jaw-open shape to find which part of the mouth goes with the jaw.

## What is still wrong

- The smile goes more to the side than up, and there is a small sharp fold at the mouth corner at full drive.
- The pucker is weak.
- At the widest jaw a crease shows at the angle of the jaw.
- The upper lip hides the upper front teeth when only the jaw opens. The lower front teeth are low.
- The hard shell of hair was replaced by single strands on 2026-12-22: [hair.md](hair.md).
- When a person bends far, the collar can open and show a part of the earlier neck (Finn at the bin).
- In "ada" the lips nearly shut (0.4 mm), but they must stay open.
- The faces of the women are about 6 % smaller than the scanned face before.
- The speed test used a software renderer on a busy machine. No phone was tested.

## Newest look for all (owner, 2026-12-22)

The owner first asked for the version in a recording (commit e209a340), then wrote: "No no we want latest greatest new look and functionality. Skin should glow. People shoyld look like people. Lumps and wobbles and acne scars and asymmetries and hairy hair." So all twelve have the newest look. The switch `FIRST` in `docs/studies/faces/head.js` (sets `face.openLook`) still gives the first look, for a comparison.

Fault made on the way: a flag called `first` replaced the stored surface directions of the same name in `face.js`, and the face became black. All numeric checks passed, because they do not test the surface directions. After a change in `face.js`, always look at a picture too.

## Expressions together

24 December 2026. Code: `src/engine/ana/expression-mix.js`, used by `actor.js` in each task of Ana.

- Each designed expression is a set of muscle strengths. The mix adds them with their amounts and holds each muscle between 0 and 1. So the face solver still gets one set of muscles, and the cost does not grow with the number of expressions.
- An expression can be held (a slider, or `mix=smile.60_worried-brows.30` in the address) or shown for a short time: 0.08 s to come, 0.2 s to stay, 0.2 s to go. This is the length of a microexpression. Short ones add to the held ones.
- In a program: `route.express(choice)` in `src/worlds/ana.js`, `ana.mix.set(...)` and `ana.mix.flash(...)` in the engine.
- Not done: sound, senses or the task choose no expression through the mix yet; the effort of the task has its own path as before.
