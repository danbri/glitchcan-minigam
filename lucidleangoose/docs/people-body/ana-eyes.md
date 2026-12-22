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
- In 20 ordinary trials the paper balls pulled her eyes 24 times and the core 15 times. So red rubbish does attract her.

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
