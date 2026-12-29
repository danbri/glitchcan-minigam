# Muscles of the voice of Ana (29 December 2026)

The owner looked at Ana on a phone (layer Muscles, task Speak) and wrote: "Muscles layer shows no facial (or even vocal) muscles".
This is the record of the second half: tongue, soft palate, tongue bone, larynx and windpipe. The face and jaw: `docs/face-muscles-20261229.md`.

## What there is now
| part | bodies | layer (row) |
|---|---|---|
| tongue with its own muscles | 1 | `tongue` (85) |
| genioglossus, hyoglossus, styloglossus | 3 pairs | 86 to 88 |
| floor of the mouth: mylohyoid, geniohyoid | 2 pairs | 89, 90 |
| digastric, both bellies | 1 pair | `openers` (82, with the jaw muscles) |
| stylohyoid | 1 pair | 91 |
| soft palate and its lifter (levator veli palatini) | 1, 1 pair | 92, 93 |
| thyrohyoid (lifts the larynx), sternothyroid (lowers it) | 2 pairs | 94, 95 |
| cricothyroid (pitch) | 1 pair | 96 |
| vocal folds with the thyroarytenoid | 1 pair | 97 |
| muscles that shut the folds (lateral and transverse arytenoid), that open them (posterior cricoarytenoid) | 1 pair and 1, 1 pair | 98, 99 |
| tongue bone (hyoid) | 1 | `joints` |
| thyroid, cricoid and arytenoid cartilage, epiglottis, windpipe to its first branches | 9 | `airway` (7) |

- The layer "Muscles of the voice" (`voice`, row 84) has 15 names with a switch for each. It goes away with the layer Muscles, unless a person asks for it alone. `LAYER_COUNT` is 100.
- Nothing is there twice. The sternohyoid and omohyoid of the older model stay. The floor of the mouth, digastric and tongue bone of the face step were taken out of `ana-face-muscles.bin`.
- **Anatomy, Voice** (one button) or `view=voice` in the address: her head and neck from her left side. The near half of the muscles is cut away in the middle; the near half of bones and cartilage stays partly clear.
- The cut plane of a layer has a new number, "Other side": how solid the side stays that is cut. Address: `xs-13a_25` = side plane at -13 mm, 25 % of the other side stays. 0 is the old cut.

## Where the forms come from
Our own simple forms, made of rings along lines (`lucidleangoose/src/engine/ana/voice-forms.js`). No mesh of an atlas is copied. No geometry of BodyParts3D was added. Their places were fitted by hand to the skull and neck bones that are already in Ana, which come from BodyParts3D.
- Which bone, which way: Henry Gray, *Anatomy of the Human Body*, 20th edition 1918 (public domain), "The Tongue", "The Muscles of the Neck", "The Larynx"; Susan Standring (editor), *Gray's Anatomy*, 41st edition. From knowledge, without a page at hand: inferred, not checked against the books.
- Place and size: from the room in her own head and neck, which I cut at some levels (measured). Depth of the larynx: 0.8 of the first form, because the front muscles of the neck must pass before it.
- The tongue for each sound: a table by hand (13 postures), after the usual drawings of phonetics, with heights fitted to her palate. Not from an MRI and not from the voice.

## How it moves: designed
The voice (`geckopeach/geckospeach.js`) has no muscles. `mouth()` says which sound is heard, how near tip and body of the tongue are, how open the way to the nose is. The pitch comes from the times at which the vocal folds of the voice shut (`hertz()`).
`voice-pose.js` makes a pose from that, by simple rules:
- The tongue is a mean of the postures from 50 ms before to 100 ms after now, so a sound is coloured by its neighbours. M, P, B, F, V and H have no posture of their own. At a touch of the voice the form touches too.
- The jaw carries the front of tongue and floor; the tongue bone goes with it a little (0.12). The tongue keeps its volume by its width, inside limits.
- The soft palate goes from low (nose open: M, N, NG, breathing) to high.
- Higher pitch: the thyroid cartilage tips over the cricoid cartilage, the folds get longer and thinner, the cricothyroid works more, the larynx goes up. Low pitch: the sternothyroid works.
- The folds are together with voice, half open without voice, open in breathing. **Their vibration is not shown.**
- A working muscle is thicker (up to 45 %) and brighter. These activations are values of the rules, not measured and not a simulation. The Anatomy panel does not list them, because there is no force to show.

## How it is drawn
| step | file |
|---|---|
| names and rows | `src/engine/ana/voice-muscle-list.js` |
| forms, rings, movement of each part with the pose | `src/engine/ana/voice-forms.js` |
| sound to pose | `src/engine/ana/voice-pose.js` |
| shader: 207 rings to 14,724 points, 28,272 triangles | `src/engine/ana/voice-muscles.js` |
| picture without a GPU | `scripts/voice-muscles/look.mjs` |
| check by numbers | `scripts/voice-muscles/check.mjs` |
| pictures in the app, times | `scripts/ana-voice-muscles-live.mjs` |

There is no file to load. Nothing runs while the inside of her body is not in the picture.

**Skull and bones in a cut.** A ray finds these bodies. The old cut threw the first hit away, so the far half was absent too. Now the ray begins at the plane, and the side that stays partly clear is a second drawing.
This also gives a correct side cut to the bones of the left arm and leg, which are mirrored pieces (the cut had looked at the place of the right one).

**The neck bones.** In the general model that is fitted to her, C5 to C7 stood 2 to 3 cm in front of T1 (measured): no room for larynx and windpipe. `BACK` in `neck-back.js` moves C3 to C7 back by 3, 9.5, 14.5, 20 and 24 mm at drawing time. The file of the bones did not change. The better repair is a new fit of the neck.

## Numbers (measured in Node with `scripts/voice-muscles/check.mjs`, 29 December)
Limits, in mm, for 99 % of all points: bone 1.5, teeth 1.5, skin 1; tongue volume 15 %. All 17 sounds are inside them. Only the end of a body that is fixed in bone (`ROOT` in the check) is not in the bone number. A negative number is on the correct side.

| sound | in bone | in teeth | tongue volume | tip to roof | back to hard roof | tongue to soft palate | gap of the folds |
|---|---|---|---|---|---|---|---|
| breathing | -0.47 | -3.27 | 32 cm3 | 3.0+ | 2.9 | 4.7 | see below |
| AA | 0.03 | -2.44 | -5 % | 3.0+ | 3.0+ | 17.5 | 0.1 |
| IY | -0.22 | -2.91 | -13 % | 2.9 | 0.9 | 5.8 | 0.1 |
| UW | -0.24 | -3.61 | -9 % | 3.0+ | 2.9 | 5.1 | 0.1 |
| S | -0.35 | -3.24 | -5 % | 2.0 | 2.9 | 9.1 | 0.3 |
| T | -0.39 | -3.54 | -4 % | 1.1 | 3.0+ | 9.4 | 0.1 |
| K | -0.22 | -4.11 | -2 % | 3.0+ | -0.6 | 1.5 | 0.1 |
| L | -0.40 | -4.10 | -14 % | 1.3 | 3.0+ | 13.1 | 0.1 |
| M | -0.42 | -3.19 | 0 % | 3.0+ | 3.0+ | 4.9 | 0.1 |

- Lengths in mm. "3.0+": the stored distance to bone ends at 3 mm. The largest single points in bone are 1.4 to 1.6 mm.
- The gap of the folds is the smallest one, near the front end where they join. At 8 % of their length: 6.4 mm in breathing, 4.9 mm without voice, 0.6 mm with voice.
- The tongue keeps its volume to 14 %. A real tongue keeps it almost exactly (read: general knowledge). So the form is not a solid that is pushed.
- Pitch from 75 to 170 Hz (AA): folds 14.8 to 17.0 mm long, larynx 5.6 mm higher. Both are set by our rules, not found.

**Time for each picture** (`ana-voice-muscles-live.mjs --times`, view Voice, software WebGPU at half scale, 12 pictures with and 12 without in turns, median; other programs used the machine): page 12.4 ms with and 9.0 ms without; until the software GPU has drawn it 7,613 ms and 7,134 ms (+6.7 %). Forms for one picture: 0.4 ms. This says nothing about a phone.

## Known faults
- In M the muscles of the lips come near each other, but a small gap stays. The skin of the lips, which closes it, is hidden in this view.
- The tip is at the correct place for T, but in S the smallest gap is 2.0 mm; a real S has about 1 mm (general knowledge).
- The windpipe comes through the back of the sternohyoid (older model) in two short places: some rings are seen in the cut muscle below the larynx.
- The neck of Ana bends to her right on its way down, so in the front view the windpipe is not in the middle of the picture.
- The pharynx has no wall and no constrictor muscles. The digastric has no pulley, and its two bellies are one body.
- In the side view the lips and the neck muscles of the older model are cut flat, without a fresh cut face of flesh inside.
- The neck bones have a step at C7 to T1 after the shift.
- A person who knows anatomy has not judged the forms.

## Check by a second reader, 29 December
Repaired:
- **Tip of the tongue in the jaw bone.** At rest and in most vowels about the first centimetre of the tongue was up to 2.7 mm inside the jaw bone behind the lower teeth. The check did not count these rings, because it left out the ends of all bodies. The postures with a low tip now begin behind the gum, and the check counts the tip.
- **TH.** The tongue went through the lower front teeth (105 points of its surface). The number for teeth is a distance without a sign and did not show it. The tip now goes over the edge of the teeth, and the check has a test for it.
- **Arytenoids in the neck.** At 170 Hz the larynx went straight up, and the arytenoid cartilages went 3 mm into C4. The larynx now goes up along the front of the neck bones, and C4 is drawn 9.5 mm back in place of 7. The check now covers the neck bones at 75, 130 and 170 Hz: at most 1 mm for any point (measured 0.7).
- **Styloid process.** Her skull has none (the source has no such spike), so styloglossus and stylohyoid began 9 mm from the bone, in the air. We added a simple one of our own, with the layer Joints.
- **Digastric.** The rear end was 5 mm from the mastoid process and its belly touched the first neck bone. Now it is on the bone.
- **Roots.** The mylohyoid began up to 4.3 mm deep in the jaw, now about 2 mm; the soft palate was up to 3.1 mm in the side of the hard palate, now 2.4 at its root.

Not repaired: about 10 to 45 % of the points of larynx, sternothyroid and cricothyroid are inside the neck muscles of the older model (measured on a grid of 2 mm, so too high a number). The older model filled this space. A new fit of the neck is necessary.

Movement in two spoken sentences (measured, 60 pictures a second): the tip of the form follows the tip of the voice 17 ms later, the back and the soft palate 33 ms later. In M, N and NG the soft palate goes down only to 0.4 to 0.6 of its way, because the voice gives such a number.
