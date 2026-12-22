# Geckopeach: level of the hiss sounds and the bursts (2026-12-22)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/
Data, scripts, scores, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/hiss-20261222

## 1. Result

The joint steps of 2026-12-22 made the hiss sounds of all four voices louder than in any real speaker that we measured. New gains put them back.

| voice | setting on master | word errors, live before to new, % | difference, points | UTMOS22 |
|---|---|---|---|---|
| man | R (mean of 7 real men) | 12.1 to 12.7 | +0.68 +- 0.23 | -0.092 +- 0.006 |
| girl | R (mean of 4 real women) | 18.1 to 19.0 | +0.83 +- 0.32 | -0.085 +- 0.009 |
| boy | U (loudest of 4 real women) | 15.9 to 16.6 | +0.71 +- 0.35 | -0.108 +- 0.009 |
| woman | **not changed**: R and U both failed the rule | 13.1 to 14.8 (R), 14.2 (U) | +1.74 +- 0.34 (R), +1.11 +- 0.28 (U) | -0.109, -0.083 |

- **The woman still has the fault**: her hiss sounds are 6 to 14 dB too loud, and 9 of 70 sentences clip in the page.
- Each new voice loses some words: 0.7 to 0.8 points. All three losses are more than 2 SE. The rule allows this (less than 1.0 point), because real levels come before fitted levels.
- The loss is larger in telephone sound for the boy and the girl. In clean sound it is +0.3 to +0.9.
- UTMOS22 falls by about 0.1 in all voices. It gives higher values to the loud hiss. Real speech has less hiss than UTMOS22 likes here, so its value is not a reason to keep the fault.

## 2. The fault

The recognisers get sound with equal peaks. They do not lose words when /s/ is too loud, so the fits increased it. No check measured the level.

The level is the power of the sound against the neighbouring vowel, in dB (`tools/obstruents.py`; median over the tokens of 100 sentences; +- is the SE over sentences).
The affricates /ch jh/ are new in the tool: the loudest 30 ms.

**Correction to earlier values.** The table that started this work gave /s/ -3.6 dB for the man before the joint step. The voice directly before the joint step had +1.0 dB
(the voice before the change of 2026-12-21 had +0.2 dB). So a part of the fault is older than the joint step: the man's /s/, /ch/ and /th/, and the woman's /s/ and /ch/, were already
louder than all real speakers. The joint step added about 3 dB (man) and 5 to 10 dB (woman, boy, girl).

