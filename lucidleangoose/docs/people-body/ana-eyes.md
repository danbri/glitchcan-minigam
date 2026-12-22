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

## Long practice: new eyes against old eyes

CI run 51035863741, 270 minutes on 4 cores for each seed, body 2, the same start network (`ana-start`, 89 % of 500 practice cases), a cost for hard
knocks on the bin. Three seeds with the wide retina (25 minutes of lessons, then practice) and three with the two old images (practice only).
Wins in %, then belief error. Validation cases: page bins 80 and the next 400; other sets 400 cases each (before: 200). Raw tables:
`rummage/ana/eyes-practice/`, `rummage/ana/eyes-before-start2.txt`.

| Set | Before | New eyes, 3 seeds | Mean | Old eyes, 3 seeds | Mean |
|---|---:|---:|---:|---:|---:|
| Page, 80 bins | 82; 47 mm | 99, 100, 99; 30-32 mm | 99.2 | 94, 96, 99; 50-53 mm | 96.3 |
| Page, next 400 bins | 88; 49 mm | 100, 100, 98; 31-32 mm | 99.4 | 94, 96, 94; 49-51 mm | 94.8 |
| Practice | 87; 54 mm | 99, 100, 100; 31 mm | 99.5 | 96, 94, 92; 50-55 mm | 94.0 |
| Bin height | 70; 96 mm | 99, 99, 98; 35-36 mm | 99.0 | 94, 94, 90; 62-69 mm | 92.6 |
| Bin place | 50; 106 mm | 96, 96, 92; 47-48 mm | 94.3 | 79, 78, 70; 100-109 mm | 75.4 |
| Strength | 82; 61 mm | 98, 98, 100; 31-32 mm | 98.7 | 94, 92, 91; 53-55 mm | 92.1 |
| All together | 21; 131 mm | 90, 92, 90; 49-50 mm | 90.6 | 69, 72, 61; 101-112 mm | 67.3 |
| Push | 86; 54 mm | 99, 99, 98; 32 mm | 98.7 | 96, 94, 94; 50-55 mm | 94.8 |
| Other shape of the core | 65; 93 mm | 91, 95, 88; 62-63 mm | 91.6 | 76, 74, 76; 83-95 mm | 75.4 |
| Practice, eyes closed | 16 | 16, 11, 21 | 16.3 | 20, 24, 20 | 21.5 |
| Practice, no colour | 8 | 11, 14, 30 | 18.3 | 8, 6, 8 | 7.3 |

- All three seeds with the new eyes are better than all three with the old eyes on the 400 page bins and on each of the other seven sets.
- Most of the gain from the start network comes from practice (old eyes: 88 to 95 % on the page bins). The new eyes add to it, most where the
  place of the bin changes (Bin place +19 points, All together +23).
- In the same time the new eyes had about half of the practice steps (seed 1: 42 million against 92 million in seed 4): lessons take 25 minutes
  and each step costs more.
- The two groups differ in two things: the eye, and the lessons with a teacher that looks at the true core. This test does not separate them.
- Parts removed after practice, practice cases, 3 seeds: no field beyond 25 degrees 96, 100, 97 %; no detail inside 12 degrees 84, 85, 83 %;
  equal weight for all patches 4, 12, 14 %. These cuts show what she uses, not what a part is worth.

### Physics check

`honest3`, 60 cases for each seed (`honest.txt`): wins 59, 60, 60; with 40 solver sweeps 60, 60, 60. No falls, about 3 N on the bin. Wins with no
overlap over 3 mm: 44, 48, 48; deepest 7.6, 6.9, 5.0 mm. **So condition 5 of the pass rule is still not met in about a quarter of the wins.**

With friction 0.05 the new networks still win 13, 31 and 16 of 60. That could be a fault, so `hold3` measured what carries the core
(`hold.txt`). The contact normals push it up with 0.61 N and friction pulls down with 0.12 N; the hand is at most 1.3 mm inside the core. She
holds it from below its wide ends, like a cradle. It is not a contact fault.

### Limits

- A win ends the practice trial. She has not learned what to do next, and on the page she sometimes drops the core after the lift.
- No depth from two eyes, no movement signal, one core, one kind of rubbish that is red.
- The final test (cases that nobody has used) is not run for these networks.
- The page still has the network with the old eyes. The network with the new eyes is `rummage/checkpoints/ana-eyes.pi`.
