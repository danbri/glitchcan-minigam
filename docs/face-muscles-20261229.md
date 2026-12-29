# Muscles of the face and jaw of Ana (29 December 2026)

The owner looked at Ana on a phone (layer Muscles, task Speak) and wrote: "Muscles layer shows no facial (or even vocal) muscles".
This is the record of the face and jaw part. Tongue, soft palate and larynx are the next step and are not here.

## What there is now
- 25 pairs, the same as in the face physics (`lucidleangoose/docs/studies/faces/muscles.json`): 50 thin bodies with a front and a back surface, each side separate.
- One name and one switch for each pair: Ana, Anatomy, Muscles, "Face and jaw muscles". In the address: `P.ana.masseter:c0`. Rows 59 to 83 of `src/engine/person-layers.js`; `LAYER_COUNT` is 84.
- The Anatomy panel lists the 50 muscles with activation and force of the face physics.
- The painted smooth head is no longer in the Muscles view. The Fat view keeps its own surface.
- The quick view Muscles keeps the eyes. Teeth come with the bones.
- A cartilage of the nose, our own form, goes with the layer Joints and is drawn with the muscles. Without it the nose is a hole in the skull.

## Where the forms come from
Our own simple forms. No mesh of an atlas is copied, and BodyParts3D has no part in them (it is share-alike and on hold for new use).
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
The processor writes only 52 numbers, the activations. Thickness: up to 80 % more at full activation, and never more than there is room under the skin at rest. Colour: up to 42 % brighter and redder.

**Activation.** The one of the face physics (reflexes, moods, speech). In speech the physics gets the jaw angle and has no load for the jaw muscles; then the picture shows the load that
its own jaw model needs for this angle and this speed (`activationOf`). It is a value of the model, not a measured one.
