# Muscles of the face and jaw of Ana (29 December 2026)

The owner looked at Ana on a phone (layer Muscles, task Speak) and wrote: "Muscles layer shows no facial (or even vocal) muscles".
This is the record of the face and jaw part. Tongue, soft palate and larynx: `docs/voice-muscles-20261229.md`. That step also took the floor of the mouth, the digastric and the tongue bone out of this file: they are now with the voice, and the sentences about them below are the state before.

## What there is now
- 25 pairs, the same as in the face physics (`lucidleangoose/docs/studies/faces/muscles.json`): 50 thin bodies with a front and a back surface, each side separate.
- One name and one switch for each pair: Ana, Anatomy, Muscles, "Face and jaw muscles". In the address: `P.ana.masseter:c0`. Rows 59 to 83 of `src/engine/person-layers.js`; `LAYER_COUNT` is 84.
- The Anatomy panel lists the 50 muscles with activation and force of the face physics.
- The painted smooth head is no longer in the Muscles view. The Fat view keeps its own surface.
- The quick view Muscles keeps the eyes. Teeth come with the bones.
- A cartilage of the nose, our own form, goes with the layer Joints and is drawn with the muscles. Without it the nose is a hole in the skull.

- The jaw openers are one sheet, the floor of the mouth (digastric and mylohyoid), from the inner side of the jaw to a tongue bone (hyoid) that we also made. The front muscles of the neck end there; before, the picture had a hole between them and the jaw.
- Fat that is whole hides the muscles of face and neck, as it did for the rest of the body. Before, the temporal muscle and neck muscles came through it.

## Where the forms come from
Our own simple forms. No mesh of an atlas is copied, and no geometry of BodyParts3D was added (it is on hold for new use). But BodyParts3D is not without a part: `bake.mjs` uses the skull that is already in Ana (`public/characters/ana-head-bones.bin`, made from BodyParts3D) as a wall, and the muscles lie on its surface. The owner of the project decides if that is a use of the source under its licence.
- Attachments: `muscles.json`, moved by at most some millimetres to the bone of her own skull.
- Which bone, which muscle lies over which, and the way of the fibres: Henry Gray, *Anatomy of the Human Body*, 20th edition 1918 (public domain), "The Muscles of the Head"; Susan Standring (editor), *Gray's Anatomy*, 41st edition, the chapters on face and scalp and on the infratemporal region. These were used from knowledge, without a page at hand: inferred, not checked against the books.
- Sizes: thickness 0.4 to 3.6 mm (half), chosen by eye and by the room between skin and bone. Not measured on a person.
- The neck muscles, the skull and the jaw bone are from the older general anatomy model (credit in the layer text). They did not change.
- The broad neck muscle (platysma) stops after a third of the neck, so that the neck muscles under it can be seen. The layer text and its name say this.

## How it is made
| step | file |
|---|---|
| lines from origin to insertion, depth, thickness | `lucidleangoose/scripts/face-muscles/forms.mjs` |
| each point is put between skin and bone; skull, jaw, teeth and eyes are in the way | `scripts/face-muscles/bake.mjs` (3 s) → `public/characters/ana-face-muscles.bin` (278 kB) |
| the head for bake and check | `scripts/face-muscles/head.mjs` |
| picture without a GPU, to judge a form in 10 s | `scripts/face-muscles/look.mjs` |
| check by numbers in five faces | `scripts/face-muscles/check.mjs` (15 s) |
| shader and buffers | `src/engine/ana/face-muscles.js` |
| file format and the rule of movement, for shader, check and test | `src/engine/ana/face-muscles-data.js` |

**Movement.** A point has a share of the jaw bone and a share of the movement that the skin over it makes beside the jaw bone. The shader reads the points of the skin that the face physics
has made (`face.pos` is in a buffer already) and the matrix of the jaw. So a muscle that ends in the skin gets shorter because the physics pulls the skin, not because a picture is played.
The processor writes only 54 numbers, the activations. Thickness: up to 80 % more at full activation, and never more than there is room under the skin at rest. Colour: up to 42 % brighter and redder.

**Activation.** The one of the face physics (reflexes, moods, speech). In speech the physics gets the jaw angle and has no load for the jaw muscles; then the picture shows the load that
its own jaw model needs for this angle and this speed (`activationOf`). It is a value of the model, not a measured one.

## Numbers (measured in Node with `check.mjs --all`, 29 December)
Distance in mm at the 99th percentile of all points; negative is on the correct side. Limits: skin 0.3, lining of the mouth 5, bone 0.6, teeth 0.8, eye 0.3.

| face | jaw, rad | out of the skin | into the mouth lining | into skull or jaw | into teeth | into the eye |
|---|---|---|---|---|---|---|
| rest | 0.000 | -0.40 | -1.23 | -0.15 | -3.19 | -1.33 |
| wide open | 0.300 | -0.41 | -0.51 | -0.01 | -3.02 | -1.54 |
| M | 0.000 | 0.19 | 0.52 | -0.15 | -1.54 | -1.33 |
| UW | 0.060 | -0.24 | -1.49 | -0.14 | -2.88 | -1.39 |
| smile | 0.000 | -0.18 | -1.13 | -0.15 | -2.84 | -1.27 |

These are limits for 99 % of the points, not for all. Since the check of 29 December (below) each muscle must be inside them, not only all muscles together; the exceptions are named in `MORE` of `check.mjs`. The largest single values: skin 3.86 mm (inner side of the pressed lips in M), bone 1.76 mm (wide open), and a few points of the first row of the floor of the mouth that start 3 mm or more in the left jaw bone (not visible), mouth lining 7.6 mm (mentalis in M, behind the lip),
teeth 0.1 mm (M), eye none. The bodies are drawn without the skin, so a point outside the skin cannot be seen through it.

Length along the fibres, mm, and activation:

| muscle | rest | working |
|---|---|---|
| zygomaticus major | 62.2 (19 %) | smile 53.2 (85 %) |
| depressor labii | 31.2 (0 %) | wide open 24.0 (100 %) |
| ring of the mouth, outer | 67.1 (20 %) | UW 61.4 (100 %) |
| ring of the mouth, inner | 54.9 (3 %) | M 50.6 (100 %) |
| masseter | 69.3 | wide open 77.5 (gets longer, at rest) |
| temporalis | 115.3 | wide open 128.1 (gets longer, at rest) |

## Time for each picture (measured in this container, software WebGPU, other programs running; it says nothing about a phone)
`node scripts/ana-face-muscles-live.mjs <site> <pictures> --times`, 780 x 1688 at half scale, 10 pictures each, in turns, median: page 7.2 ms with and 6.5 ms without the bodies of the face; until the software GPU has drawn it
5190 ms with and 5153 ms without (+0.7 %). The activations alone: 0.003 ms. An earlier run at 0.67 scale: 17085 ms and 16794 ms (+1.7 %).
With the layer hidden the file (290 kB) is not loaded, no buffer is made and nothing is drawn (`ana-snapshot-check.mjs`).

## Not good yet
- The broad neck muscle ends in points under the jaw. In the side view they stand off the neck.
- A thin white line shows between the eyeball and the lower lid ring, and a line in the middle of the lips where the two halves meet.
- No tongue: with the mouth wide open the back of the mouth is empty.
- The posterior belly of the digastric and the ear muscles are absent.

## Check by a second reader, 29 December
Found with an own measurement of the distance from each end of a muscle to its bone, and repaired:
- **Temporalis.** Its tendon ended 13 to 18 mm above the jaw bone, in the air. Now it goes inside the cheek bone to the coronoid process (0.3 to 1.2 mm from the bone).
- **Nasalis.** Its origin was 3 to 7 mm from the bone, inside the wing of the nose. Now it is on the maxilla (0.2 to 0.6 mm).
- `check.mjs` took 99 % of all 24,000 points together. So one bad muscle was lost among the good ones, and no check looked at the attachments. Now each muscle has its limit, and 18 attachments (each side) must be on the bone: at most 1.5 mm for the nearest point of the end. The old file fails this check.
- The number for teeth is the distance to points on the tooth. It has no sign: a point deep in a tooth is not found. The surface of a muscle that goes through a tooth is found where it crosses.
- Not repaired: the ring of the lips stands up to 3 mm outside the skin line at the edge of the lips, and the lid ring 1.5 mm. The skin turns in there, so the sign is not certain. The skin is hidden in this view.
