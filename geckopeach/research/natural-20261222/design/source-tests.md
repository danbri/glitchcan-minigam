# Which freedom of the voice source is missing? (2026-12-23)

The plan agent made the fits (04:47 to 05:16 UTC); it hung at 04:48 and was started again, so the coordinator made the scores (05:31 UTC). Script: `scripts/patch.py`. Scores: `scores/ds-*.json`.
Space a of the differentiable model (four shape modes), fitted to ten ARCTIC sentences of bdl, 250 steps, same start. `ear` x 100, real about 0, our live man 110. Lower is better. No person listened, and no word test was made.

| source | free values | `ear` | against the present source, paired |
|---|---|---|---|
| present: LF pulse, gated noise (`a`) | - | 82 | |
| + 20 free noise bands (`nb`) | 20 tracks | 70 | -12.0 +- 2.6 |
| + free smooth filter (`fl`), not physical | 16 tracks | 49 | -33.2 +- 5.7 |
| **+ pulse shape that is not only LF (`wv`)** | 48 constants, 4 shapes with tracks | **36** | **-46.2 +- 4.3** |

For comparison, same sentences: present source with 750 steps 56; free area function with 750 steps 45; WORLD 36; recording -10.

Not proved: `wv` changes 24 harmonics (up to about 3 kHz) in time, so it can also do work of the mouth. Control `wv0` (one constant shape for the whole sentence, no tracks) started at 05:35 UTC.
All these fits copy a recording. A controller must still learn the tracks from text.
