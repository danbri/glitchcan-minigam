# Which freedom of the voice source is missing? (2026-12-23)

**CORRECTED at 07:35 UTC: these differences are too large, because all fits have only 250 steps.** An independent repeat on new sentences gives -33 +- 7 with 250 steps, but -13 +- 6 with 750 (n = 4) and -8 +- 13 with 2,250 (n = 2, old sentences). The new pulse makes the fit faster; the gain at the end is small. See `../attack/verdict.md`.

The plan agent made the fits (04:47 to 05:16 UTC); it hung at 04:48 and was started again, so the coordinator made the scores (05:31 UTC). Script: `scripts/patch.py`. Scores: `scores/ds-*.json`.
Space a of the differentiable model (four shape modes), fitted to ten ARCTIC sentences of bdl, 250 steps, same start. `ear` x 100, real about 0, our live man 110. Lower is better. No person listened, and no word test was made.

| source | free values | `ear` | against the present source, paired |
|---|---|---|---|
| present: LF pulse, gated noise (`a`) | - | 82 | |
| + 20 free noise bands (`nb`) | 20 tracks | 70 | -12.0 +- 2.6 |
| + free smooth filter (`fl`), not physical | 16 tracks | 49 | -33.2 +- 5.7 |
| **+ pulse shape that is not only LF (`wv`)** | 48 constants, 4 shapes with tracks | **36** | **-46.2 +- 4.3** |

For comparison, same sentences: present source with 750 steps 56; free area function with 750 steps 45; WORLD 36; recording -10.

## Control: ONE constant shape for the whole sentence (`wv0`, scored 05:46 UTC)

`ear` x 100 on the same ten sentences: **56 +- 6**. Against the present source: **-26 +- 4** (paired). The four shapes that change in time (`wv`) are better by a further 20 +- 3.

- So more than half of the gain (26 of 46) comes from a constant pulse shape: 48 numbers and no control. A constant shape cannot follow the movements of the mouth. It can still correct a mean error of the spectrum below about 3 kHz.
- The rest (20) needs a shape that changes in time. It can be source state or work of the mouth. See `wvs` below (`scripts/patch-state.py`).
- Parts: the constant shape changes mostly UTMOS22 (-89 +- 12); `fault7` stays (-4 +- 5). The changing shapes lower `fault7` (-35 +- 4).
- The ten shapes are alike: 78 % of their energy is in their mean; median correlation between two sentences 0.77 for 24 harmonics, 0.91 for the first 8. So one shape for the voice is probable (not tested by a fit).
- Fault in the control: a comment in the patch removed the factor 1 / sqrt(harmonic). The possible sounds are the same; only the step size of the optimiser for the high harmonics is different.

## Is it a source? The weights as a function of the source state (`wvs`, scored 06:08 UTC)

The four shapes stay, but their weights have no tracks. They are one second-order function of Rd, pulse level and pitch (36 constants). `ear` x 100, same ten sentences, 250 steps: **46 +- 7**.
Paired: against the present source **-36 +- 5**; against one constant shape -10 +- 2; free tracks (`wv`) are better by 10 +- 2.

- So 36 of the 46 points need no new control track. This part can be a rule of the engine: a pulse whose shape follows effort, tension and pitch.
- The last 10 points need free tracks. They can be work of the mouth. The plan leaves them out.
- Limit: each sentence has its own constants (48 + 192 + 36). One set for the whole voice is not tested.

## The constant shape put into the live voice, without new training (05:48 UTC)

The mean shape (`scores/shape-mean.json`) was added to the pulse of the live man, from text, same ten sentences, in a copy of the engine. `ear` x 100: live 110 +- 5; half of the shape 125 +- 5 (paired +15 +- 2); full shape 130 +- 5 (+20 +- 2).
**So it makes the live voice worse.** The shape helps only when the other values of the source, the equaliser and the mouth are fitted together with it. There is no quick repair of the live page here.

All fits copy a recording. A controller must still learn the tracks from text.
