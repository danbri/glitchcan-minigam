# Geckopeach: lateral channel for /l/ (2026-12-20)

Question: the free-area study (docs/geckopeach-freearea-20261220.md, section 6) found that a closed side branch lowers
the closed-form /l/ fit floor from 5.19 to 3.43 dB and /r/ from 4.71 to 3.53 dB. Words with /l r/ are the class that the
judges miss most. Does a lateral side branch in the real engine (tract-core.js) make the voice more intelligible?

Short answer: **yes, by a small amount, for man and woman**. The branch at its fitted geometry with a port area of
0.5 cm^2 during /l/ (`CONS_KNOBS.latArea` 0.5) passes the four-judge rule on the 150 large-set sentences for both
voices: man four-judge mean WER -0.36 +- 0.19 points (all 8 cells better), UTMOS22 +0.007 +- 0.001; woman -0.41 +- 0.22
(no cell worse by 2 SE), UTMOS22 +0.004 +- 0.002. It is set in the man and woman `plan` in voices.js. Girl: mean -0.26 +- 0.30 (within
noise), no cell worse by 2 SE, UTMOS22 +0.001 +- 0.003: passes the rule as written, adopted, a weak result. Boy: mean
+0.02 +- 0.27: not better, not adopted. The same branch for /r/ (`latR`) did not help. The gain is much smaller than the closed form predicted,
because the engine's /l/ articulation is not fitted again around the branch.

Tools and data: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/lateral-20261220

## 1. The model

- `src/tract-core.js`: a second closed uniform side tube, as the piriform branch, at a three-port (Householder)
  junction. Geometry in a new knob table `LATERAL_KNOBS` = { at: 0.75, len: 0.23 } (fractions of the tract; man:
  junction 32 of 43, 10 sections = 3.6 cm, quarter-wave zero near 2.4 kHz). `latJunction(n)` moves the junction
  forward off a wall, velum or piriform junction. The port area is a control value per block:
  `Tract.setAreas(A, velum, latArea)`, `VoiceCore.setControl` field `lateral` (cm^2). Port area 0: the branch is not
  run (and its waves are cleared once when it shuts), so the cost is zero when it is off.
- `src/engine.js` (and the copy in `tools/freearea.mjs`): `lateral` is a smoothed source value (time constant 12 ms);
  under 1e-4 cm^2 it counts as shut.
- `src/planner.js`: with `CONS_KNOBS.latArea` > 0, an /l/ sets `lateral` to latArea at its tip gesture and to 0 at its
  release; `latCoda` multiplies it for a coda /l/ (no vowel after it in the word); `latR` > 0 does the same for /r/.
  With latArea 0 and latR 0 (the defaults) the planner writes no new events.
- Physical reading: during /l/ the tongue tip touches the alveolar ridge in the midline and the air goes round its
  sides; the cavity behind and above the contact is a dead-end pocket, which adds an antiresonance (Fant 1960; Zhang
  and Espy-Wilson 2004, JASA 115:1274). The narrow main-line section at the tip stands for the lateral passages.

## 2. Checks

| check | result |
|---|---|
| Tract impulse response vs transfer.js `responseAt(..., { lat })`, branch 0.05 / 0.3 / 1 cm^2 (`freearea-cf.mjs check`) | 6e-10 / 1.9e-9 / 2.7e-9 dB |
| prototype `respX` (ext branch at latJunction, latSections) vs transfer.js | 0 dB |
| WGSL kernel (gpu-fit.js, `run(..., { lat: 0.3 })`) vs formantsCPU, 512 random shapes (`gpu-check.mjs`, Dawn on lavapipe) | max 0.03 Hz |
| check.mjs (new line: time-domain tract = closed form with the branch open, 0.3 cm^2) | spread 0.000 dB; all checks pass |
| knobs off: man, woman, boy, girl and a song, render against master | byte-identical (md5) |
| after the adoption (section 6): boy against master | byte-identical; man, woman, girl and the man song differ (their /l/) |
| FreeEngine vs Engine (`freearea.mjs same`) | SAME |
| speed (check.mjs, latArea 0.5 / off) | 7.7x / 7.9x real time (shared machine; same within noise) |
| crest (check.mjs stability, latArea 1.5 and latR 1.5) | unchanged, 12.0-14.9 dB (limit 19) |

## 3. Geometry from the closed form

`tools/freearea-cf.mjs` new stage `shapelat`: the engine's 4-mode shape model (loose bounds) + a closed side branch of
fitted area, on a fixed grid of 4 places x 4 lengths, every geometry fitted on every /l/ (244) and /r/ (134) frame of
the 25 bdl sentences. Per-frame dB for each geometry is kept (`cf-shapelat-L.json`, `cf-shapelat-R.json`;
`geo.py` ranks them). Shape model without a branch: /l/ 5.62, /r/ 5.51 dB.

| geometry (place, length) | /l/ dB | median area cm^2 | /r/ dB | median area cm^2 |
|---|---|---|---|---|
| best per frame (16 tries each) | 3.73 | - | 3.83 | - |
| 0.75, 3.5 cm | **4.98** | 0.78 | 4.99 | 0.62 |
| 0.8, 3.5 cm | 5.29 | 0.16 | **4.81** | 0.37 |
| 0.7, 3.5 cm | 5.15 | 0.57 | 5.48 | 0.35 |
| 0.84, 4.5 cm | 5.74 | 0.27 | 5.72 | 0.35 |

One fixed geometry (0.75, 3.5 cm) gains 0.65 dB in /l/ and 0.52 dB in /r/; the best-per-frame number (1.9 dB) is mostly
the freedom to choose the geometry each frame. 3.5 cm on the man's 43 sections is 10 sections: `len` 0.23.

## 4. Rendered: the engine's own /l/ with the branch

Condition B of the copy-synthesis study (planner on bdl's phone times and f0, man) rendered with knobs
(`lat-render.mjs`), measured by `freearea-cf.mjs framedist` on the /l/ and /r/ frames and every 3rd vowel and /w y/ frame
(per-frame level and a static band offset removed). Base: /l/ 7.66, /r/ 8.10, vowel 7.32 dB. Table of all 98 settings:
`grid-B.md`.

| setting | /l/ | /r/ | vowel |
|---|---|---|---|
| base | 7.66 | 8.10 | 7.32 |
| area 0.5 (latArea = latR), at 0.75, len 0.23 | 7.60 | 7.83 | 7.32 |
| best /l/: area 1, at 0.8, len 0.28 | 7.55 | 8.07 | 7.34 |
| area 0.5 + lDeg 0.75 + lReduce 0.3 | 7.43 | 7.84 | 7.31 |
| lDeg 0.6 + lReduce 0.3, no branch | 7.42 | 7.81 | 7.30 |
| area 0.5 + lDeg 0.6 + lReduce 0.3 | 7.31 | 7.83 | 7.30 |
| latCoda 0.5 / 1.5 / 2.5 (area 0.5) | 7.61 / 7.60 / 7.62 | 7.83 | 7.32 |

Rendered, the branch gains only 0.06-0.11 dB in /l/ (0.27 dB in /r/): the closed-form gain needed the articulators to be
fitted again around the branch. A wider tip passage (lDeg 0.6-0.75) gains more in /l/ than the branch, and the two add.
The fitted geometry (0.75, 0.23) is near the best rendered one for both /l/ and /r/, so it is the default.

## 5. Tuning on 50 sentences (man; Parakeet + Whisper, clean + telephone)

Harvard training + held-out sets (`tools/errors/render.py`, `judge.py`), UTMOS22. Change against master, four-judge-rule
style (`research/prosody2-20261216/cmp4.py`), paired-bootstrap SE over sentences; /l r/: share of reference words with
/l/ or /r/ (CMUdict) that a judge misses, over both judges and conditions (base 11.4 %, other words 9.3 %).
Full table: `man-50-vs-base.txt`; transcripts `runs50/`.

| candidate | knobs | mean WER change | failing cell | UTMOS22 | /l r/ missed |
|---|---|---|---|---|---|
| M1 | latArea 0.4 | +0.13 | Parakeet tel +2.0 +- 0.9 | +0.007 +- 0.002 | 11.9 % |
| M2 | latArea 0.8 | +0.25 | - | +0.009 +- 0.003 | 11.9 % |
| M3 | latArea 0.8, latR 0.4 | -0.19 | - | +0.005 +- 0.005 | 11.6 % |
| C1 | latArea 0.5, latR 0.5 | 0.00 | - | +0.001 +- 0.005 | 11.0 % |
| C2 | latR 0.5 | +0.32 | - | -0.006 +- 0.004 | 11.6 % |
| **C3** | **latArea 0.5** | **-0.13** | - | **+0.007 +- 0.002** | 11.2 % |
| D1 | latArea 0.5, latR 0.5, lDeg 0.7, lReduce 0.3 | -0.25 | - | -0.022 +- 0.009 (drop) | 11.0 % |
| D0 | lDeg 0.7, lReduce 0.3 | +0.70 | - | -0.022 +- 0.007 (drop) | 11.8 % |

All WER changes are inside the noise of 50 sentences (SE 0.4-1.7 per cell). The wider tip (lDeg 0.7), which won on the
spectrum, costs UTMOS22 by 3 SE: not taken. /r/ alone (C2) is worse on both measures. C3 was the candidate with a better
mean, no failing cell and a UTMOS22 rise, and went to the 150-sentence set.

## 6. The four-judge rule on 150 sentences (C3: latArea 0.5)

Large set (Harvard lists 4, 7-20; research/largeset-20261216), four judges x clean / telephone, UTMOS22
(`research/prosody3-20261216/scripts/cmp5.py`). Base transcripts: the man base is release-20261216 `runs150/MVC`, the
woman base duration-20261216 `runs/T3` (master renders of those voices; UTMOS22 per clip identical to a fresh render of
this branch with the knob off, max difference 0.0). Tables: `C3-vs-base-150-<voice>.txt`; /l r/ counts:
`lrwords-150-<voice>.txt`; transcripts `runs150/`.

| cell | man base -> C3 | woman base -> C3 |
|---|---|---|
| Whisper clean | 15.5 -> 15.3 (-0.2 +- 0.4) | 17.3 -> 16.3 (-1.0 +- 0.7) |
| Whisper tel | 19.2 -> 19.0 (-0.2 +- 0.7) | 21.9 -> 21.3 (-0.6 +- 0.6) |
| Parakeet clean | 7.6 -> 7.4 (-0.2 +- 0.2) | 10.0 -> 9.7 (-0.3 +- 0.4) |
| Parakeet tel | 10.4 -> 10.2 (-0.3 +- 0.4) | 15.5 -> 15.1 (-0.3 +- 0.7) |
| Moonshine clean | 22.8 -> 22.4 (-0.4 +- 0.6) | 26.0 -> 25.4 (-0.6 +- 0.8) |
| Moonshine tel | 29.1 -> 28.2 (-0.9 +- 0.6) | 33.1 -> 32.9 (-0.3 +- 0.6) |
| HuBERT clean | 22.2 -> 22.1 (-0.1 +- 0.2) | 20.4 -> 20.5 (+0.1 +- 0.3) |
| HuBERT tel | 24.9 -> 24.3 (-0.7 +- 0.3) | 25.9 -> 25.6 (-0.3 +- 0.6) |
| **four-judge mean** | **-0.36 +- 0.19** | **-0.41 +- 0.22** |
| UTMOS22 | 3.620 -> 3.627 (+0.007 +- 0.001) | 3.557 -> 3.561 (+0.004 +- 0.002) |
| /l r/ words missed (4 judges x 2 conditions) | 21.4 % -> 20.6 % (682 -> 659 of 3192) | 23.7 % -> 23.2 % (756 -> 742) |
| other words missed | 15.9 % -> 15.8 % (982 -> 977 of 6176) | 18.0 % -> 17.8 % (1114 -> 1098) |

Both voices pass: the mean is better (1.9 SE each), no cell is worse by 2 SE, UTMOS22 rises. The gain is concentrated
in the /l r/ words (man -23 /l r/ words against -5 other words), as intended. Adopted: `latArea: 0.5` in the man and
woman `plan.CONS_KNOBS` (voices.js).

Boy and girl (bases: duration-20261216 `runs/B` for the boy, `runs/T1` for the girl; UTMOS22 per clip identical to a fresh
render, max difference 0.0):

| cell | boy base -> C3 | girl base -> C3 |
|---|---|---|
| Whisper clean | 21.2 -> 21.7 (+0.5 +- 0.5) | 22.3 -> 20.8 (-1.5 +- 0.8) |
| Whisper tel | 31.0 -> 30.7 (-0.3 +- 0.8) | 35.6 -> 34.2 (-1.5 +- 0.8) |
| Parakeet clean | 15.0 -> 14.7 (-0.3 +- 0.5) | 15.5 -> 15.1 (-0.3 +- 0.6) |
| Parakeet tel | 22.6 -> 22.3 (-0.3 +- 0.9) | 25.6 -> 27.2 (+1.6 +- 1.0) |
| Moonshine clean | 30.8 -> 30.1 (-0.8 +- 0.6) | 30.1 -> 29.9 (-0.3 +- 0.8) |
| Moonshine tel | 42.2 -> 43.2 (+1.0 +- 1.2) | 43.0 -> 43.5 (+0.5 +- 1.0) |
| HuBERT clean | 27.5 -> 27.0 (-0.5 +- 0.4) | 28.5 -> 28.1 (-0.4 +- 0.5) |
| HuBERT tel | 32.2 -> 33.1 (+0.9 +- 0.6) | 34.8 -> 34.5 (-0.3 +- 0.5) |
| **four-judge mean** | **+0.02 +- 0.27** | **-0.26 +- 0.30** |
| UTMOS22 | 3.234 -> 3.231 (-0.004 +- 0.003) | 3.233 -> 3.234 (+0.001 +- 0.003) |
| /l r/ words missed | 31.9 % -> 32.2 % (1018 -> 1029) | 33.9 % -> 33.1 % (1081 -> 1058) |
| other words missed | 23.3 % -> 23.4 % | 24.7 % -> 24.7 % |

Boy: the mean is not better: **not adopted** (latArea stays 0; the HuBERT and Moonshine telephone cells rise by 1-1.5 SE).
Girl: the mean is better but only by 0.9 SE, no cell is worse by 2 SE (Parakeet tel +1.6 SE), UTMOS22 is flat, and the
/l r/ words gain (-23) while the other words do not change: it passes the rule as written and is **adopted**
(`plan.CONS_KNOBS.latArea` 0.5), as a weak result. If a later change makes the girl's Parakeet telephone cell worse,
check this one first.

Summary of the adoptions: man, woman, girl `latArea` 0.5; boy off.

## 7. Clips (64 kb/s MP3, Harvard large-set sentences rich in /l/)

| sentence | man before | man after | woman before | woman after |
|---|---|---|---|---|
| 61 "Leaves turn brown and yellow in the fall." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/man-061-before.mp3) | [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/man-061-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/woman-061-before.mp3) | [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/woman-061-after.mp3) |
| 124 "Torn scraps littered the stone floor." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/man-124-before.mp3) | [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/man-124-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/woman-124-before.mp3) | [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/woman-124-after.mp3) |
| 95 "Pure bred poodles have curls." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/man-095-before.mp3) | [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/man-095-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/woman-095-before.mp3) | [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/woman-095-after.mp3) |

Girl, sentence 61: [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/girl-061-before.mp3),
[after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/lateral-20261220/clips/girl-061-after.mp3).

The difference is small: listen to the /l/ in "leaves", "fall", "littered", "floor", "poodles".

## 8. Limits and next steps

- The rendered acoustic gain is 0.06-0.11 dB in /l/, against 0.65 dB in the closed form with refitted articulators. The
  next gain is to fit the /l/ gesture (tip degree and place, body, the dark-l shape of the free-area fit) together with
  the branch, with UTMOS22 as a guard: a wider tip alone (lDeg 0.7) cost UTMOS22 -0.022.
- The branch has the flat wall loss only (as the piriform branch); a narrow real pocket loses more. Its port area steps
  once per 32-sample block (as the velum port).
- `latCoda` (dark coda /l/) had no measurable effect on the spectrum (section 4) and was not judged. `latR` (/r/) did
  not help the judges.
- One geometry for all voices (fractions of the tract); fitted on one male speaker (bdl).

## 9. How to run again

    node geckopeach/tools/freearea-cf.mjs check                           # agreement, branch open and shut
    S=<dir from tools/ceiling-ref.py>
    nice -n 10 node geckopeach/tools/freearea-cf.mjs fit $S shapelat out-L.json --bias cf-free24.json --frames frames.json --classes L
    python3 geckopeach/research/lateral-20261220/geo.py out-L.json cf-shape.json
    node geckopeach/research/lateral-20261220/lat-render.mjs $S tag '{"CONS_KNOBS.latArea":0.5}'
    node geckopeach/tools/freearea-cf.mjs framedist $S frames-LR.json B,tag --frames frames.json
    python3 -I geckopeach/research/lateral-20261220/lrwords.py . <run dir> [<run dir> ...]    # VOICES=woman
    VOICES=man python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base dir> <candidate dir>

Wall time (4 cores): closed-form shapelat stage 5 min (/r/) and 9 min (/l/); one rendered grid point 15 s; one
50-sentence candidate with two judges 5 min; one 150-sentence voice with four judges and UTMOS22 15 min.
