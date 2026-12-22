# Glottal pulse of the woman and release into /r l/ (2026-12-22)

Status: running. Sections 1 to 3 (measurements, settings, rule) were pushed before any score was read; results are in section 4.
Record at the end: docs/geckopeach-pulse-20261222.md

## 1. Settings (from measurements only; `settings.json`)

- **P** (all four voices): the pulse and the release repaired.
  - `SOURCE_KNOBS.returnRoom` 3: the return phase of the LF pulse gets room for three time constants before the end of the period, so Te stays under 1.
  - `CONS_KNOBS.relR`, `relL`: release gain of /t/ before /r/ and of /t d/ before /l/. /th/ before /r/: `GESTURE_KNOBS.thrDeg` 0.86 (a narrow gap, not a closure),
    `CONS_KNOBS.relTHR` (its noise), `GESTURE_KNOBS.rTipWait` 0.04 (the tip opens before it moves to the /r/ place).
  - Woman only: `returnPhase` 0.8, `hfNoise` 0.05, `hfTop` 3000. The valid pulse alone left her above 10 real women at 8 to 16 kHz (section 4 of the record).
- **PR**, **PU** (woman): P plus the hiss settings R and U of `../hiss-20261222/set-woman.json`.

## 2. Sentences

`sentences.json`: 240 CMU ARCTIC prompts of 5 to 14 words, a random draw (seed 20261223) from the 476 prompts that no file of this repository used (`../hiss-20261222/scripts/unused.py`: text
and prompt number; the 150 of the hiss test and all acoustic reference prompts are out). No Harvard sentence.

## 3. Rule (fixed before the first score)

- Judges: parakeet-tdt, whisper-small, moonshine-base, hubert-large, clean and telephone, seed 7; UTMOS22. d = mean word errors of the four judges (clean and telephone) of a condition
  minus another, points, paired by sentence, SE by bootstrap over sentences.
- Woman, all 240 sentences: live, P, PR, PU.
  - P is adopted when P - live < +1.0.
  - Then PR is adopted when PR - P < +1.0. Else PU when PU - P < +1.0. Else P only.
  - PR - live and PU - live are reported. If this total loss is +1.5 points or more, the hiss change does NOT go live: the owner decides.
  - If P fails: nothing goes live, all numbers are reported.
- Boy and girl, the first 120 sentences: live and P. P is adopted when P - live < +1.0.
- Man: no score. His values belong to the second round of the man. He gets knobs (neutral on master) and recommended values.
- The point value decides, not the SE. A verdict nearer to the limit than one SE is reported as uncertain.
- UTMOS22 is reported, not used.

## 4. Results

