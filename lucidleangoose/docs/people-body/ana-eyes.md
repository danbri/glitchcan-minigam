# Ana's eyes: a wide field with a fovea, red pops, attention

Owner, 2026-12-22, verbatim: "Also wider visiom with foveatiom  (attention IS all you need!) and higher definition, plus red POPs for her
(and all like her) like for berries or fire or danger..."

Status: work in progress. Code: `rummage/src/d3/eye.rs`, `brain.rs`, `task.rs`, `trial.rs`; programs `eyes3`, `see3`, `open3`, `exameyes3`,
`oracle3`, `why3`.

## What limited her before (body 1, page network, 80 page bins)

| Belief that the network gets | Wins of 80 |
|---|---:|
| her own (63 mm wrong before the first grip) | 64 |
| the truth | 65 |
| the truth plus an error of about 20, 40 or 80 mm | 65, 63, 62 |
| the truth, eyes closed | 0 |
| her own, eyes closed | 0 |

- **The old network almost did not use its belief.** A perfect belief gave 1 more win. The network steers the hand from the pictures directly.
  So a smaller belief error alone does not give wins; the network must also learn to use it.
- **The aim of the hand is a large part of her losses.** In 9 of the 16 lost bins the hand came no nearer to the core than 38 to 158 mm.

## The eye

| | Two old images | Wide retina |
|---|---|---|
| Field, sideways | 92 degrees | 200 degrees |
| Field, up and down | about 75 degrees | 60 up, 75 down |
| Pixels | 48 + 192 | 480 (462 inside the field) |
| Pixel size in the middle 2 degrees | 1.9 degrees | 0.1 to 0.5 degrees |
| Pixel size at 6 degrees | 1.9 degrees | about 1.6 degrees |
| Pixel size at 50 degrees | outside | about 13 degrees |

- 20 rings by 24 sectors. Each ring is 1.33 times farther out than the one before. One gaze for the whole image.
- Brightness and redness with the same noise as before, 10 images each second, 0.1 s late. No distance, no coordinates, no names of things.
  Her arms, hands, trunk and legs and the bin hide what is behind them.
- **Eyes that turn.** At most 500 degrees each second; 38 degrees to each side, 25 up and 55 down in the head. By default they go to the place
  where she believes the core is. The network can move the gaze, and its neck muscles turn the head.

## Red pops

- A pop is a pixel that is much redder, against its brightness, than the ring of pixels two steps away. It comes from the noisy signal, over
  the whole field. It does not know what the red thing is.
- The strongest new pop pulls the eyes for 0.3 s. After that this place does not pull for 4 s. She knows where her own arms are, so the colour
  of her skin does not pull. The network can hold the reflex back.
- Test (`eyes3`), a paper ball 35 degrees from the gaze and no core there, 20 trials each. Red: she looks at it in 20, after 0.58 s (mean).
  Grey: 0. Green: 0. Red, but the network holds the reflex back: 0.
- In 20 ordinary trials the paper balls pulled her eyes 17 times and the core 17 times. So red rubbish does attract her.

## Attention

- The image is cut into 40 patches of 12 pixels. A patch also carries the point where its line of sight meets the height of the believed core.
- Four queries come from her own senses: hand, gaze, belief, memory. Each one weighs the 40 patches (softmax). The result corrects her belief,
  gives 32 features to the main network, and drives the eyes.
- She is born with one habit: one query looks at the patch with the most red pops. Practice can change it.
- The gradient is written by hand. Against finite differences: agreement 1.0000, size 1.0000 (`eyes3`).

## How the skill was kept

1. The new part starts with zero weight to the main network. 12 of 12 trials are identical to the last bit (`eyes3`). `open3` does this for any
   network file with the old layout, and tests it.
2. Lessons (`see3`): the new part learns to give the main network what the old pictures gave it, and to correct the belief toward the truth.
   The main network does not change. Then the old pictures are removed.
3. Practice (`train3`) goes on with the wide retina only.


## Lessons, body 2 (human joint limits)

The teacher is her own network of 22 December, 08:30 UTC (`ana-start.pi` before commit f35eac35). `aid3` measured what help for the teacher
gives, 100 cases: no help 65 wins; no noise 65; the old pictures look at the true core 81; true core and no noise 82. So **the place where she
looked was the limit, not the noise.** The teacher in the lessons looks at the true core. She never gets this help: her wide retina looks where
she believes the core is, or where a red pop pulls it.

CI run 51024979400, 25 minutes of lessons on 4 cores, wide retina only, three seeds each. Wins in %, then belief error. Validation cases.
Page bins: 80 and the next 400. Other sets: 200 cases each. Raw tables: `rummage/ana/eyes-lessons-2/`, `rummage/ana/eyes-before-body2.txt`.

| Set | Before: two old images | Wide retina, attention, 3 seeds | Wide retina, one dense layer, 3 seeds |
|---|---:|---:|---:|
| Page, 80 bins | 79; 51 mm | 85, 84, 86; 26-29 mm | 74, 79, 76; 32-35 mm |
| Page, next 400 bins | 70; 52 mm | 84, 84, 86; 27-30 mm | 79, 78, 80; 33-34 mm |
| Practice | 71; 55 mm | 81, 78, 79; 28-29 mm | 75, 75, 78; 32-34 mm |
| Bin height | 54; 92 mm | 72, 72, 73; 31-35 mm | 66, 64, 64; 38-41 mm |
| Bin place | 30; 100 mm | 37, 40, 34; 39-41 mm | 34, 32, 31; 46-49 mm |
| Strength | 64; 58 mm | 74, 74, 74; 28-30 mm | 75, 66, 70; 35-37 mm |
| All together | 10; 123 mm | 22, 20, 16; 43-46 mm | 18, 17, 16; 52-59 mm |
| Push | 68; 60 mm | 80, 78, 78; 28-31 mm | 72, 75, 74; 34-35 mm |
| Other shape of the core | 42; 84 mm | 52, 60, 57; 57-58 mm | 56, 48, 44; 62-69 mm |

- The new eyes and the helped teacher came together, so this table does not separate them. In the first lessons (body 1, teacher without help,
  `rummage/ana/eyes-lessons-1/`) the wide retina won as often as the old eyes (59-71 of 100 against 63) with a smaller belief error
  (33-38 mm against 57). The larger part of the gain in wins therefore comes from what the teacher shows her.
- Attention against one dense layer, same lessons: more wins in all three seeds on the 400 page bins. In 25 minutes attention made fewer
  learning steps, because each step costs more.
- Physics check of seed 2 (`honest3`, 60 cases): no force without a cause, no falls, 1.9 N on the bin; 46 wins with 40 solver sweeps against 53
  as practised; 0 wins with friction 0.05. In 30 of the 53 wins an overlap was more than 3 mm (deepest 5 mm).

## What each part of the eye gives

One part was removed for the whole of the lessons and for the test, so the network could adapt to the loss. Same start, teacher and time as the
table above. Three seeds each, attention unless stated. CI runs 51024979400 and 51030976011; raw tables `rummage/ana/eyes-parts/`.

| Eye | Page, 400 bins: wins of the 3 seeds | Mean | Belief error | Bin height, mean | Bin place, mean | Shape, mean |
|---|---:|---:|---:|---:|---:|---:|
| Complete | 84, 84, 86 | 84.7 % | 27-30 mm | 72 % | 37 % | 56 % |
| No field beyond 25 degrees | 86, 81, 85 | 84.1 % | 28-31 mm | 69 % | 36 % | 52 % |
| No detail inside 12 degrees | 78, 80, 77 | 78.4 % | 35-37 mm | 62 % | 28 % | 47 % |
| One dense layer in place of attention | 79, 78, 80 | 79.0 % | 33-34 mm | 65 % | 33 % | 50 % |
| No colour (no redness, no pops, no reflex) | 38, 47, 31 | 38.7 % | 75-90 mm | 27 % | 0 % | 22 % |

- **Colour gives the most**, about 46 points on the page bins. This test removes redness, pops, reflex and the inborn habit together. It does not
  tell which of them does the work.
- **Detail gives about 6 points and attention about 6 points.** In both cases all three seeds are below all three complete seeds.
- **The field beyond 25 degrees gives no measured gain in this task.** The core is always in a bin in front of her, so there is nothing to find at the
  side. It is needed for things that appear at the side (the red ball test in `eyes3` is at 35 degrees).
- A network that learned with the complete eye loses more when a part is taken away afterwards: with no colour it wins 7 % (practice cases) and
  not 37 %. Use the table above for the value of a part, and the cut afterwards only for "does she use it".

## Identity at step 0

`open3` with the new start network (89 % of 500 practice cases): 80 page bins, 9747 control steps, 0 with a different output, 66 wins before and
after.
