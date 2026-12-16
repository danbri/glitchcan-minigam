# Geckopeach: voiced stops, /g/, "glue" and "hogs" (2026-12-16)

Goal (owner: intelligibility first): fewer word errors from the voiced stops /b d g/, mainly /g/, and the open words
"glue" (Harvard sentence 1, heard as "blew"/"blue") and "hogs" (sentence 7, heard as "hods", "odds", "hards").
Data, scripts, transcripts and clips: `geckopeach/research/stops2-20261216/`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/stops2-20261216/README.md). Lesson: the
geckopeach skill, "Voiced stops 2". Engine: master 1a10f377 (nose losses) and later; no other engine change in this work.

## 1. Measurements against CMU ARCTIC (150 sentences per speaker)

References: CMU ARCTIC bdl and slt, 150 sentences each, PocketSphinx phone times (`research/coda-20261216/cref.py`).
Engine renders of the same texts (`tools/errors/vowel-render.mjs`). Tools: `tools/errors/stops.py measure` and `bars`,
`research/coda-20261216/gon.py` (onset burst bands). Tables: `meas-base.txt`, `meas-ww.txt`, `gon-*.txt`.

Voice bar (60-400 Hz in the closure, dB re the same band of the vowel), stressed word onsets:

| stop | bdl | engine man | slt | engine woman (wall 2.4) | woman wall 1.2 | woman wall 0.8 |
|---|---|---|---|---|---|---|
| B | -19.5 | -12.2 | -12.3 | -1.0 | -8.1 | -12.8 |
| D | -12.0 | -12.5 | -10.3 | -2.0 | -8.8 | -12.7 |
| G | -11.3 | -9.6 | -9.2 | +0.2 | -6.9 | -11.5 |

- The woman's voice bar is 9-11 dB over slt for all three places; the man's is within 0-7 dB of bdl. The level scales
  with the voice's `wall` (2.4 to 0.8: -9.5 dB in 0-200 Hz); wall 1.0 puts it on slt (by interpolation).
- With wall 2.4 only 54-68% of her stressed /b d g/ onsets show a release (a rise of 10 dB or more above the closure);
  slt 100%. At wall 0.8 or 1.2: 89-100%. The loud bar hides her releases.
- Release bursts, /g/ before a back vowel (bands 0-.5 / .5-1 / 1-2 / 2-3 / 3-4 / 4-8 kHz re the vowel):
  bdl -12 / -17 / -8 / -7 / -11 / -1; engine man -3 / -12 / +1 / -2 / +6 / +8 (5-9 dB too loud below 3 kHz, 10-16 dB
  at 3-8 kHz); slt -7 / -15 / -5 / +1 / 0 / +2; engine woman -1 / -6 / -2 / +1 / -8 / -5 (5-8 dB weak at 3-8 kHz).
  `gBurst` 2 (woman) gives -1 / -6 / -2 / 0 / -3 / -3; `gBurst` 0.5 (man) -2 / -10 / -2 / -6 / +3 / +3.
- /g/ before /l/ ("glue"): bdl -17 / -16 / -16 / -32 / -25 / -4; engine man -5 / -24 / -10 / -10 / +5 / -6: a 3-4 kHz
  peak and no 1-2 kHz energy. The tip of the /l/ is raised during the velar closure, so the burst excites the short
  cavity between the two constrictions.

## 2. Screening (50 Harvard sentences; Parakeet, then the other judges)

| variant | knobs | voice | result |
|---|---|---|---|
| ww1.0 | woman wall 1.0 (wallGain x 1/2.4) | woman | Parakeet -0.3 / +1.3; Whisper clean +2.0 +- 0.8 (> 2 SE); UTMOS22 +0.035 +- 0.010 |
| ww0.8 | woman wall 0.8 | woman | Parakeet +0.3 / +0.3; UTMOS22 +0.026 +- 0.011 |
| wg2 | woman wall 1.0 + gBurst 2 | woman | four judges: mean +1.34, FAIL (Whisper clean +1.5 +- 0.7, Moonshine clean +1.8 +- 0.8); UTMOS22 +0.040 +- 0.010 |
| g2 | woman gBurst 2 | woman | four judges: mean +0.35 (worse), no cell > 2 SE; UTMOS22 -0.000 +- 0.005 |
| mgb | gBurst 0.5 | man | four judges: mean +0.13 (worse), no cell > 2 SE; UTMOS22 -0.001 +- 0.002 |
| ml4 | lVelarGap 0.04 (was 0.02) | man (the woman's /l/ has no body gesture: renders unchanged) | four judges: mean -0.06, pass; UTMOS22 -0.002 +- 0.002 |
| velarTipL/F 0, -0.015 | new knobs: the tip of /l s z/ after /k g/ waits for the velar release | both | probe: "hogs" > "hards"/"odds" more often; /gl/ 3-4 kHz peak higher. Not taken |
| velarBack 0.63/0.7, vExpandEnd 0.02, velLp 3000 + velPk 1800, gBurst 2 (man), lVelarGap 0/0.03/0.05 | | both | probe (6 /g/ sentences): no word fixed |

Probe transcripts: `probe-parakeet.json`, `probew-parakeet.json`, `probem-parakeet.json` (knob sets `pv.json`, `pw.json`,
`pm.json`). Only two variants fixed a target word on the probe: woman `gBurst` 2 ("hogs" right in clean and telephone)
and man `lVelarGap` 0.04 ("Glue" in clean). On the 50 sentences "glue" stays "blew"/"blue" for the woman in every
variant.

## 3. The full rule

Rule (owner): adopt only if, on the 150 held-out sentences and on the usual 50, the four-judge WER mean improves,
no judge-condition cell is worse by more than 2 paired-bootstrap SE, and UTMOS22 does not fall by more than 2 SE.
The 150-sentence check was run only for a candidate that passed on the 50 sentences (ml4); the others already failed.
WER change in points (candidate - master) +- paired-bootstrap SE; 2000 draws over sentences.

Woman (master: woman wall 2.4, gBurst 1):

| cell | wg2: wall 1.0 + gBurst 2, 50 | g2: gBurst 2, 50 |
|---|---|---|
| Whisper small.en clean | +1.53 +- 0.69 (2.2 SE, FAIL) | +0.00 +- 0.00 |
| Whisper small.en tel | +2.29 +- 1.67 | -0.25 +- 0.26 |
| Parakeet-TDT clean | -0.25 +- 0.83 | +0.76 +- 0.55 |
| Parakeet-TDT tel | +0.76 +- 1.57 | +0.76 +- 0.74 |
| Moonshine base clean | +1.78 +- 0.79 (2.3 SE, FAIL) | +0.51 +- 0.35 |
| Moonshine base tel | +2.29 +- 1.57 | +0.51 +- 1.17 |
| HuBERT large clean | +1.02 +- 0.95 | +0.51 +- 0.35 |
| HuBERT large tel | +1.27 +- 1.03 | +0.00 +- 0.35 |
| mean of 8 cells | +1.34 (worse) | +0.35 (worse) |
| UTMOS22 | +0.040 +- 0.010 | -0.000 +- 0.005 |
| decision | not taken | not taken |

Man (master: lVelarGap 0.02, gBurst 1):

| cell | mgb: gBurst 0.5, 50 | ml4: lVelarGap 0.04, 50 | ml4: lVelarGap 0.04, 150 |
|---|---|---|---|
| Whisper small.en clean | +0.00 +- 0.86 | +0.00 +- 0.00 | +0.09 +- 0.09 |
| Whisper small.en tel | +0.51 +- 0.79 | +0.00 +- 0.00 | +0.00 +- 0.21 |
| Parakeet-TDT clean | -0.25 +- 0.25 | -0.25 +- 0.26 | +0.09 +- 0.08 |
| Parakeet-TDT tel | +0.00 +- 0.00 | +0.00 +- 0.00 | +0.60 +- 0.33 (1.8 SE) |
| Moonshine base clean | +0.25 +- 1.07 | +0.51 +- 0.91 | +0.09 +- 0.19 |
| Moonshine base tel | +0.76 +- 0.75 | -0.51 +- 0.80 | +0.09 +- 0.26 |
| HuBERT large clean | +0.00 +- 0.50 | -0.25 +- 0.43 | +0.00 +- 0.42 |
| HuBERT large tel | -0.25 +- 0.44 | +0.00 +- 0.37 | +0.26 +- 0.28 |
| mean of 8 cells | +0.13 (worse) | -0.06 | +0.15 (worse) |
| UTMOS22 (50) | -0.001 +- 0.002 | -0.002 +- 0.002 | not run |
| decision | not taken | | not taken (150 mean worse) |

Master corpus WER (50 sentences, clean / tel): woman Whisper 14.8 / 19.6, Parakeet 10.2 / 14.2, Moonshine 22.6 / 29.5,
HuBERT 20.9 / 24.7, UTMOS22 3.530; man Whisper 13.7 / 17.8, Parakeet 6.1 / 7.9, Moonshine 19.6 / 26.2, HuBERT 23.9 /
27.5, UTMOS22 3.605. Man, 150 sentences: Whisper 15.4 / 19.6, Parakeet 7.9 / 10.9, Moonshine 23.7 / 30.5, HuBERT
22.9 / 26.4.

Decision: no change for either voice. The engine defaults are those of master. The new knobs `velarTipL`, `velarTipF`
are off (-1), so renders are unchanged.

Clips (64 kbps; "before" is master):
- woman "Glue the sheet...": https://danbri.github.io/glitchcan-minigam/geckopeach/research/stops2-20261216/clips/woman-glue-before.mp3
  and .../woman-glue-wall1.mp3 (wall 1.0)
- woman "The hogs were fed...": .../woman-hogs-before.mp3 and .../woman-hogs-gburst2.mp3
- woman "The girl at the booth...": .../woman-girl-before.mp3 and .../woman-girl-wall1-gburst2.mp3
- man "Glue the sheet...": .../man-glue-before.mp3 and .../man-glue-gburst05.mp3
- man "The hogs were fed...": .../man-hogs-before.mp3 and .../man-hogs-gburst05.mp3

## 4. Error counts, voiced stops (both judges, Whisper small.en and Parakeet, clean + tel, 50 sentences)

`tools/errors/classes.py` then `tools/errors/stops.py classes` (tables `*.w.stops.txt`, `*.m.stops.txt`):

| voice, variant | B | D | G | voiced total | all stops |
|---|---|---|---|---|---|
| woman, master | 5 | 6 | 3 | 14 | 23 |
| woman, wg2 (wall 1.0 + gBurst 2) | 4 | 6 | 3 | 13 | 22 |
| woman, g2 (gBurst 2) | 5 | 6 | 3 | 14 | 23 |
| man, master | 1 | 5 | 1 | 7 | 17 |
| man, mgb (gBurst 0.5) | 1 | 5 | 1 | 7 | 16 |
| man, ml4 (lVelarGap 0.04) | 1 | 5 | 1 | 7 | 17 |

## 5. Findings

1. The woman's voice bar is 9-11 dB louder than slt's, and it hides her releases. Bringing it to slt's level raises
   UTMOS22 by 0.03-0.04 (3-4 SE) but costs the judges with the strongest and weakest language models (Whisper,
   Moonshine) 1.5-2 points on clean speech. This repeats the four-judge tie-break of 2026-12-15 (wall 2.4 over 1.6).
   The judges use the loud bar as a voicing cue; real listeners and UTMOS22 may not need it.
2. The /g/ burst levels can be put on bdl/slt with `gBurst` (man 0.5, woman 2), but neither change lowers the WER.
   "hogs" is fixed for the woman on Parakeet and lost elsewhere.
3. "glue" > "blew" is not a burst-level fault. In the engine the /l/ tip closes during the velar closure, and the
   release has a 3-4 kHz peak with no 1-2 kHz energy. Letting the tip wait for the release (velarTipL) made it worse.
4. The voiced-stop error counts do not move with any variant: 14 (woman) and 7 (man) both-judge errors on 50
   sentences. The remaining voiced-stop errors are coda /d/ (deletion, D>N) and onset /b/ in clusters, not /g/.
