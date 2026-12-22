# Geckopeach: a longer tract with a real larynx tube for the man voice (2026-12-21 and 2026-12-22)

Question: the physics audit (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-physics-20261221.md,
fault F) found that the man's F4 is wrong and that the band 3-3.5 kHz is about 22 dB too weak. Its closed-form search said that
a longer tract, a longer larynx tube and a shorter piriform branch, with F4 in the vowel fit, repair most of it. Is this true
in the rendered voice, and do the judges agree?

Data, scripts, tables, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/geometry-20261221

## 1. Short answer

**Not adopted. The new tract `man168` is a second, selectable voice for a listening test ("man, longer throat (test)" on the pages).**

1. Measured: the longer tract with a real larynx tube moves the energy to the correct place. F4 of the man goes from 3.67-4.53 kHz to 3.24-3.68 kHz (bdl
   3.26-3.46). The mean difference to bdl at 3-3.5 kHz goes from -22 to -11 dB. So it repairs one half of the band fault, not all of it.
2. Measured: the confirmation failed. Two cells are worse by more than 2 SE, both in the telephone band: Moonshine on the fresh set (+2.50 +- 1.12 points) and
   Parakeet on ARCTIC (+1.19 +- 0.52). Clean speech is better (-1.46 +- 0.55 and -1.10 +- 0.65, three judges), telephone speech is not (+0.29 +- 0.62 and
   +1.17 +- 0.55). The mean of the six cells that were run is -0.59 +- 0.49 (fresh) and +0.04 +- 0.49 (ARCTIC). UTMOS22 does not change (+0.012 +- 0.008, +0.014 +- 0.009).
3. During this work the man voice changed on master (release repairs and a joint step of about 350 values, 16.0 to 9.3 % word errors). In that voice the new tract **costs words**: Moonshine and
   Parakeet, 80 screen sentences, two seeds: +1.96 +- 0.73 points (Moonshine clean +3.4 +- 1.8, telephone +4.0 +- 1.5; Parakeet +0.1 to +0.4). Independent check:
   https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/verify-20261222/README.md . The CTC loss did not show it
   (CTC loss -0.021 +- 0.022 and +0.022 +- 0.015 on two screen sets) and a small UTMOS22 gain (+0.007 +- 0.017, +0.046 +- 0.013).
4. So a correct F4 changes the sound quality; for the words, the gain in clean speech of the old voice did not repeat in the present voice (clean +1.7 +- 0.9 points, worse). Do not put this tract into the live man voice; a new joint step in this tract must come first. This agrees
   with the replacement test (words need only 0-2.5 kHz).
5. The other three voices, and the man without the new field, are byte-identical to master.

Caution: "too weak at 3-3.5 kHz" is a comparison with ONE speaker. A second real man has the same level there as the engine
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-way-forward-20261221.md, section 3). The F4 frequency has better support: means of 32 to 42 men per vowel.
The sections 2 to 8 are about the man voice of 2026-12-21 (commit 0507a5f53); section 9 is about the present one.

## 2. The F4 difference: 3.6-3.97 kHz in the closed form, 3.7-4.5 kHz by Burg

Both are correct. They measure different resonances (`f4settle.mjs`, `f4settle.py`: steady vowels, no noise, no movement).

| vowels | F4 in the closed form | its level re F1 | larynx tube resonance | its level | Burg "F4" (5 formants to 5 kHz) |
|---|---|---|---|---|---|
| IY IH EY EH AE | 3623 to 3714 Hz | -2 to +6 dB | 4588 to 4851 Hz | -5 to +6 dB | 3641 to 3730 Hz |
| AA | 3890 Hz | -8 dB | 4537 Hz | -10 dB | 3943 Hz |
| AO OW UH UW AH ER | 3854 to 3965 Hz | -16 to -41 dB | 4528 to 4723 Hz | -5 to -13 dB | 4328 to 4527 Hz |

In back and central vowels the old man's F4 is almost not there: it is 11 to 35 dB weaker than the resonance of the larynx tube at 4.5 to
4.7 kHz, and the zero of the piriform branch (4.0 kHz) is next to it. Burg then puts its fourth pole on the stronger one. A
listener has the same input. So the fault is not only the F4 frequency: the energy that must be at 3 to 3.7 kHz was at 4.5 kHz.

## 3. What was built

- **A tract geometry per voice.** `GEOMETRIES` in `src/articulators.js`; a voice selects one with the field `geometry` in
  `src/voices.js`. Fields: tract length, larynx tube (length, diameters, ramp), piriform branch (place, length, area), start of the
  modes, shape modes, closed-glottis reflection, boundary-layer loss, tube level. `tract-core.js`, `transfer.js`, `gpu-fit.js` (WGSL),
  `formant.js` and `engine.js` read the same object. A voice without the field has the old tube, byte for byte (4 voices, 3 backends,
  3 sentences and a song: `same.mjs`).
- **Six cosines, still four weights.** The planner sends 4 mode weights, and `planner.js` had to stay as it is. So a geometry
  can define each of its 4 modes as a sum of 6 cosines (`modes`, 4 rows). The rows are the 4 main directions of the 12 vowels when each
  vowel is fitted freely with 6 cosines (singular value decomposition), turned to lie near cos 1-4. This is the method of Story
  (modes from measured shapes), here with fitted shapes. The 4-mode fit is as good as the free 6-cosine fit (table below).
- **F4 in the fit.** Targets: F1-F3 as before, F4 from the same 45 men (Hillenbrand 1995, vowdata.dat; now in
  `data/hillenbrand1995-means.json`, `f4`). The fit also has a pull towards the old man's log area function (weight 0.002), so that the
  new shapes stay near the shapes that the consonants and the judges know.
- **Training.** `node geckopeach/tools/train-vowels.mjs --geometry man168` refits the 12 steady shapes and the 20 % and 80 %
  shapes; durations are kept. Table `man168` in `data/vowels.json`; the table `man` did not change.
- **Checks.** `tools/check.mjs` compares the time domain with the closed form (0.1-7 kHz) and F1-F4 for every geometry;
  `tools/gpu-check.mjs` compares the WGSL with the CPU for every geometry (largest difference 0.01 Hz).

## 4. Geometries, closed form

`fitgeo.mjs`; each row is a new fit of 12 vowels. "HF error": RMS difference to bdl in seven bands, 2 to 8 kHz. "Path": formants
of the half-way shape of all 66 vowel pairs against the mean of the ends (F1, F2, F3, RMS %): a measure of smoothness.

| geometry | F1-F4 error (RMS %) | B1-B4 (Hz) | 2-2.5 2.5-3 3-3.5 3.5-4 4-5 5-6 6-8 kHz (dB) | HF error (dB) | log-area distance to the old shapes | path (%) |
|---|---|---|---|---|---|---|
| present man (15.8 cm, larynx 2.05, piriform 6 sections, 0.9), F1-F3 fit | 0.1 0.1 0.2 9.8 | 90 104 132 100 | -20 -22 -32 -29 -31 -40 -40 | 9.2 | 0 | 11.1 7.6 2.9 |
| the same tube, F4 (vowel means) in the fit | 0.2 0.1 0.2 2.9 | 88 108 116 326 | -20 -22 -31 -28 -32 -41 -40 | 8.5 | 0.24 | 13.5 7.8 3.5 |
| 16.5 cm, larynx 2.6, piriform 5, 0.97, F4 means | 0.3 0.3 0.2 0.1 | 86 102 114 172 | -19 -20 -28 -22 -29 -40 -39 | 6.1 | 0.15 | 12.3 7.4 2.5 |
| 16.8 cm, larynx 2.6, piriform 4, 0.97, F4 means | 0.6 0.9 0.5 0.5 | 86 104 120 176 | -19 -20 -26 -21 -26 -38 -40 | 5.3 | 0.17 | 12.2 7.4 2.9 |
| **16.8 cm, larynx 3.0, piriform 4, 0.97, F4 means** | 0.5 0.6 0.4 0.5 | 88 106 118 162 | -19 -20 -26 -22 -27 -38 -33 | 5.2 | 0.19 | 11.9 7.4 2.5 |
| 16.8 cm, larynx 3.0, piriform 4, 0.97, F4 3400 Hz | 0.3 0.4 0.2 0.1 | 88 106 142 162 | -18 -18 -21 -29 -29 -40 -34 | 5.6 | 0.14 | 10.9 8.0 2.4 |
| 17.2 cm, larynx 3.0, piriform 4, 0.97, F4 means | 1.3 1.3 1.0 1.4 | 88 104 128 166 | -18 -20 -24 -20 -26 -37 -33 | 4.3 | 0.2 | 11.7 7.1 3.0 |
| 17.2 cm, larynx 3.0, piriform 4, 0.97, F4 3400 Hz | 0.7 0.9 0.7 0.3 | 88 106 138 162 | -18 -18 -19 -25 -29 -38 -34 | 4.0 | 0.17 | 12.3 7.8 2.6 |
| the same, closed glottis 0.9 | 0.7 0.9 0.7 0.2 | 90 116 150 264 | -18 -19 -20 -25 -30 -38 -35 | 4.4 | 0.17 | 11.8 7.8 2.5 |
| 17.2 cm, larynx 2.8 narrow (0.4-0.5), piriform 4, 0.97, F4 3400 Hz | 0.5 0.6 0.4 0.1 | 84 104 138 188 | -18 -18 -19 -24 -30 -40 -34 | 4.0 | 0.16 | 11.2 7.8 2.4 |
| **man168** as shipped (16.8 cm, `viscous` 0.0015) | 0.5 0.7 0.5 0.5 | 66 80 110 116 | -19 -20 -27 -21 -27 -38 -33 | 5.3 | 0.19 | 12.9 7.8 3.2 |

- With the length and the larynx tube, F4 is right in all vowels and the vowels stay smooth. F1-F3 are exact at 16.8 cm or less. At 17.2 cm
  the most forward vowels (AE, IY) miss F2 by 3 to 5 %: the mean man of Hillenbrand has a shorter tract than 17.2 cm.
- The new shapes are near the old ones: RMS log-area difference 0.15 to 0.2 (neighbouring vowels differ by 0.48). Neighbour distance
  0.477 (old 0.479), path error 11.4 7.6 2.8 % (old 11.1 7.6 2.9): as smooth as before (`smooth.txt`).

## 5. Rendered audio

85 sentences of CMU ARCTIC bdl, the same texts; Burg at the vowel middle; band levels in dB re 0-8 kHz.

| vowel (n) | F4 bdl | F4 present man | F4 man168 | 3-3.5 kHz re bdl: present | man168 | 3.5-4 kHz: present | man168 |
|---|---|---|---|---|---|---|---|
| IY (110) | 3358 | 3728 | 3576 | -16 | -10 | -8 | -1 |
| IH (90) | 3462 | 3741 | 3593 | -21 | -12 | -13 | -6 |
| EY (48) | 3360 | 3722 | 3615 | -15 | -9 | -7 | +2 |
| EH (71) | 3402 | 3667 | 3677 | -15 | -11 | -5 | +4 |
| AE (39) | 3397 | 3710 | 3597 | -13 | -7 | -4 | +3 |
| AH (130) | 3420 | 4175 | 3362 | -24 | -8 | -13 | -11 |
| ER (77) | 3262 | 4158 | 3244 | -26 | -9 | -11 | -14 |
| AA (33) | 3346 | 4212 | 3623 | -20 | -10 | -9 | +4 |
| AO (35) | 3287 | 4446 | 3358 | -26 | -9 | -18 | -10 |
| OW (41) | 3349 | 4534 | 3333 | -38 | -21 | -35 | -25 |
| UW (28) | 3350 | 4488 | 3352 | -28 | -12 | -22 | -16 |
| mean of the 11 vowels | | | | **-22.0** | **-10.7** | -13.3 | -6.5 |

Mean band differences to bdl, dB, at 2-2.5, 2.5-3, 3-3.5, 3.5-4, 4-5 kHz: present -1.8 -8.9 -22.0 -13.3 +3.9; man168 +1.2 -4.8 -10.7 -6.5 +2.9
(17.2 cm with F4 at 3400 Hz, `g3`: `f4-g3.txt`). So the repair is about half of the band fault. F4 of the back and central vowels is now 3.24 to
3.36 kHz (bdl 3.26 to 3.42 kHz). F4 of the front vowels and AA stays 130 to 275 Hz above bdl, because the target is the mean man of Hillenbrand and
not bdl. The back rounded vowels OW and UW are still 12 to 21 dB weak at 3-3.5 kHz: their level comes from the narrow lips and the source, not from F4.

## 6. Judges on the screen sentences

CTC loss: negative log-likelihood of the correct text, nats per character, w2v2-base and hubert-large, clean and telephone (a copy of
the tool on branch wip/geckopeach-loss is in `loss/`). Change against the present man +- paired SE over sentences. Lower is better.

Final screen, 40 sentences of each set, 2 noise seeds per sentence:

| set | variant | w2v2 clean | w2v2 tel | hubert clean | hubert tel | all four | UTMOS22 |
|---|---|---|---|---|---|---|---|
| old 150 | present man | 0.598 | 0.573 | 0.248 | 0.323 | 0.436 | 3.690 |
| | present, `viscous` 0.002 | -0.004 +- 0.005 | -0.008 +- 0.011 | -0.012 +- 0.005 | -0.004 +- 0.007 | -0.007 +- 0.005 | +0.030 +- 0.003 |
| | **man168** | -0.004 +- 0.043 | -0.003 +- 0.028 | -0.048 +- 0.017 | -0.074 +- 0.037 | **-0.032 +- 0.020** | **+0.004 +- 0.015** |
| | man168, levels 2 | -0.011 +- 0.043 | +0.000 +- 0.028 | -0.049 +- 0.017 | -0.077 +- 0.040 | -0.034 +- 0.022 | +0.006 +- 0.014 |
| ARCTIC aa | present man | 0.620 | 0.633 | 0.260 | 0.253 | 0.441 | 3.521 |
| | present, `viscous` 0.002 | +0.010 +- 0.005 | -0.017 +- 0.010 | +0.002 +- 0.003 | +0.003 +- 0.003 | -0.000 +- 0.003 | +0.031 +- 0.003 |
| | **man168** | +0.005 +- 0.027 | -0.062 +- 0.032 | -0.042 +- 0.022 | -0.040 +- 0.025 | **-0.035 +- 0.017** | **+0.059 +- 0.015** |
| | man168, levels 2 | -0.006 +- 0.028 | -0.045 +- 0.029 | -0.048 +- 0.024 | -0.048 +- 0.024 | -0.037 +- 0.017 | +0.044 +- 0.016 |

"Levels 2" = `sGain` 0.83, `tGain` 0.76, `dGain` 0.81, `dhGain` 1.7 (section 8). Geometries, first 40 sentences of the old 150, 1 seed, `viscous` 0.003:

| geometry | loss, all four | UTMOS22 |
|---|---|---|
| g3: 17.2 cm, larynx 3.0, F4 3400 Hz | -0.016 +- 0.022 | -0.050 +- 0.017 |
| g3n: 17.2 cm, larynx 2.8 narrow, F4 3400 Hz | -0.030 +- 0.023 | -0.096 +- 0.018 |
| g5: 16.8 cm, larynx 3.0, F4 3400 Hz | -0.026 +- 0.023 | -0.057 +- 0.015 |
| g3h: 17.2 cm, larynx 3.0, F4 vowel means | -0.043 +- 0.024 | -0.032 +- 0.016 |
| **g5h: 16.8 cm, larynx 3.0, F4 vowel means (now man168)** | -0.043 +- 0.019 | -0.027 +- 0.016 |
| g6h: 16.5 cm, larynx 2.6, F4 vowel means | -0.026 +- 0.018 | -0.017 +- 0.012 |

The differences between the geometries are smaller than their SE; 16.8 cm was taken because it had the largest z-score of the loss, exact F1-F3 and
the smaller fall of UTMOS22.

What the screens showed:
- **Every 16.5 to 17.2 cm geometry lowered the loss** (6 of 6), most of it from HuBERT (-0.05 to -0.09, 20 to 25 % of its loss).
- **UTMOS22 does not like a constant F4 of 3400 Hz** (as bdl): -0.05 to -0.09. With each vowel's mean F4 it is -0.02 to -0.04. In the old tube
  too: F4 in the fit costs -0.015 +- 0.010 with the vowel means, -0.068 +- 0.012 with 3400 Hz.
- **The larynx tube length matters for UTMOS22:** 3.0 cm -0.027 and -0.032, 2.6 cm -0.053 and -0.056.
- **The boundary-layer loss must go down with a longer larynx tube.** `viscous` 0.003 was tuned with a 2.05 cm narrow tube. With 0.0015
  the new geometry gains 0.042 UTMOS22 (-0.025 to +0.017). The value for a smooth tube is about 0.0011.
- **The same knob helps the old tube:** `viscous` 0.002 alone gives the present man UTMOS22 +0.030 +- 0.003, loss -0.007 +- 0.005. So
  the correct comparison for the geometry is with this variant too (section 7).
- Closed-glottis reflection 0.97 in place of 0.9: UTMOS22 +0.010 +- 0.001 in the old tube, +0.046 in the first 17.2 cm geometry; loss
  unchanged. 0.985: +0.006 to +0.009 more. 0.97 was taken.
- **Part of the UTMOS22 gain can be a preference for narrow formants.** With `viscous` 0.0015 the closed-form B1 and B2 are 66 and 80 Hz (present man 90 and
  104). The loss study (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-loss-20261221.md, section 5) found that UTMOS22 likes narrow
  formants and that bdl's B2 is about 150 Hz. With `viscous` 0.003 the same geometry (B1 88, B2 106) had UTMOS22 -0.027 +- 0.016 on the old 150 and +0.027 +- 0.015
  on ARCTIC aa. So the geometry itself is neutral for UTMOS22, and it passes the limit of -0.05 with both values.
- No gain from Rd, the return phase, breath noise, the piriform area, or a narrower larynx tube (0.4-0.5 cm: UTMOS22 -0.09).

## 7. Confirmation (man voice of 2026-12-21 against the same voice in man168)

Fixed before the run: one candidate (`loss/final.json`), Harvard lists 21-35 (150 sentences) and 100 CMU ARCTIC prompts, clean and telephone, **3 noise
seeds per sentence**. Word error rate, %; change in points +- paired bootstrap SE over sentences. The container restarted during the
judging; the run continued with the same renders and no clip was judged two times.

| judge | fresh 150: before | after | change | ARCTIC 100: before | after | change |
|---|---|---|---|---|---|---|
| parakeet-tdt clean | 6.2 | 6.5 | +0.33 +- 0.49 | 6.0 | 6.3 | +0.28 +- 0.49 |
| parakeet-tdt tel | 10.2 | 9.7 | -0.53 +- 0.80 | 7.1 | 8.3 | +1.19 +- 0.52 |
| whisper-small clean | not run | | | not run | | |
| whisper-small tel | not run | | | not run | | |
| moonshine-base clean | 23.2 | 20.1 | -3.16 +- 0.99 | 27.8 | 25.1 | -2.63 +- 1.41 |
| moonshine-base tel | 28.8 | 31.3 | +2.50 +- 1.12 | 30.0 | 30.9 | +0.95 +- 1.33 |
| hubert-large clean | 23.8 | 22.2 | -1.55 +- 1.02 | 21.0 | 20.1 | -0.95 +- 1.06 |
| hubert-large tel | 26.2 | 25.1 | -1.11 +- 0.93 | 21.1 | 22.5 | +1.37 +- 0.85 |
| **mean of the 6 cells** | | | **-0.59 +- 0.49** | | | **+0.04 +- 0.49** |
| UTMOS22 | | | 3.606 -> 3.618: +0.012 +- 0.008 | | | 3.504 -> 3.518: +0.014 +- 0.009 |

- **The rule fails** on both sets: Moonshine telephone (fresh), Parakeet telephone (ARCTIC). On ARCTIC the mean does not improve.
- **Clean gets better and telephone gets worse, on both sets.** Mean of the three judges (`loss/split.py`): fresh clean -1.46 +- 0.55, telephone +0.29 +- 0.62; ARCTIC clean
  -1.10 +- 0.65, telephone +1.17 +- 0.55. The difference of the two conditions is +1.75 +- 0.65 and +2.27 +- 0.67 (2.7 and 3.4 SE), so it is probably not chance.
- A possible cause (an inference, not tested): the telephone filter of the test is 300 to 3400 Hz. The old tract has almost no energy at 3 to 3.4 kHz, and the new
  tract puts F4 on the edge of the filter. The filter leaves a part of F4, which a recogniser can take for a displaced F3.
- The CTC loss on the screens did not show this: it was lower in both conditions. So the loss was not a sufficient test for a change above 3 kHz.
- **Whisper small was not run.** It needs some hours on this shared machine, and it could not change the decision: one cell worse by more than 2 SE is sufficient to fail.

## 8. Obstruents, voice bar, level

`tools/obstruents.py` on the 85 sentences, level re the neighbouring vowel (dB):

| sound (n) | bdl | present | man168 | | sound (n) | bdl | present | man168 |
|---|---|---|---|---|---|---|---|---|
| s (112) | -7.7 | 0.3 | 1.3 | | p burst (66) | -17.0 | -23.8 | -25.5 |
| z (96) | -9.3 | -3.5 | -3.8 | | t burst (186) | -12.3 | -8.2 | -5.8 |
| sh (35) | -8.0 | -7.0 | -7.6 | | k burst (80) | -18.1 | -13.8 | -13.5 |
| f (80) | -28.8 | -25.4 | -26.2 | | b burst (43) | -11.2 | -14.5 | -14.0 |
| v (37) | -11.4 | -13.7 | -13.2 | | d burst (143) | -9.6 | -8.1 | -6.8 |
| th (16) | -26.6 | -6.6 | -15.1 | | g burst (36) | -14.7 | -11.4 | -10.7 |
| dh (82) | -17.8 | -15.1 | -19.7 | | b closure, voice bar | -38.6 | -25.7 | -26.1 |
| h (82) | -10.6 | -11.0 | -8.9 | | t aspiration | -11.8 | -14.7 | -12.7 |

The consonant places are fractions of the tract, so the front cavities are 6 % longer in cm. The centres of gravity stay: /s/ 5.12 -> 5.12 kHz (bdl 5.28),
/sh/ 3.87 -> 3.76 (bdl 4.26), /k/ 2.27 -> 2.36 (bdl 2.34), /t/ 4.67 -> 4.85 (bdl 3.61). The sounds that bypass the tube (/f/, /p/, the voice bar) keep
their level re the vowel within 1.7 dB, so `outGain` stays 3.85.
The largest moves are /th/ (-8.5 dB, towards bdl), /dh/ (-4.6 dB, now 2 dB under bdl), the /t/ burst (+2.4) and /h/ (+2.1).
"Levels 2" puts /s/, /t/, /d/ and /dh/ back to the levels of the present man. It did not change the loss (difference 0.002) and gave UTMOS22 +0.002 and
-0.015 on the two sets, so no level knob was changed.

## 9. The same tract with the present man voice (2026-12-22)

`VOICES.man168` = the present man (`voice-man.js`) with `geometry: 'man168'`. The joint step also moved the vowel shapes (`shapeOffsets`). These offsets are added to
the man168 table: the 4 modes are nearly the same, and F1-F3 agree with the present man within 1.2 % RMS (`newman.mjs`; without the offsets 3.9 %).

Screen, 40 + 40 sentences, 2 noise seeds, change against the present man:

| set | loss, present man | w2v2 clean | w2v2 tel | hubert clean | hubert tel | all four | UTMOS22 (present man) |
|---|---|---|---|---|---|---|---|
| old 150 | 0.274 | +0.001 +- 0.044 | -0.033 +- 0.036 | -0.026 +- 0.020 | -0.026 +- 0.034 | **-0.021 +- 0.022** | **+0.007 +- 0.017** (3.858) |
| ARCTIC aa | 0.254 | +0.053 +- 0.019 | +0.023 +- 0.023 | -0.005 +- 0.020 | +0.018 +- 0.020 | **+0.022 +- 0.015** | **+0.046 +- 0.013** (3.748) |

No gain in words, so no confirm set was used for it. The spectrum changes as before: F4 in back and central vowels 3.98-4.50 -> 3.26-3.57 kHz; 3-3.5 kHz re bdl -19.0 -> -8.1 dB
(`f4-newman.txt`, `f4-newman168.txt`). In man168 /s/ is 2.5 dB and /t/ 2.1 dB louder re the vowel (`obstruents-newman.txt`), and /s/ was already 12 dB louder than
bdl's. The consonant levels of the present man were fitted in the 15.6 cm tract. So a fair test of this tract needs its own joint step.

Listen, present man against the test voice (same text, same peak level):

| sentence | man | man168 |
|---|---|---|
| The birch canoe slid on the smooth planks. | [1 man](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-1-before.mp3) | [1 man168](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-1-after.mp3) |
| Four hours of steady work faced us. | [2 man](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-2-before.mp3) | [2 man168](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-2-after.mp3) |
| A large size in stockings is hard to sell. | [3 man](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-3-before.mp3) | [3 man168](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-3-after.mp3) |
| We are open every Monday evening. | [4 man](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-4-before.mp3) | [4 man168](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-4-after.mp3) |
| She called his name many times. | [5 man](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-5-before.mp3) | [5 man168](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-5-after.mp3) |
| You must be home by noon, or all the food will be cold. | [6 man](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-6-before.mp3) | [6 man168](https://danbri.github.io/glitchcan-minigam/geckopeach/research/geometry-20261221/clips/new-man/man-6-after.mp3) |

The pairs of the judged voice of 2026-12-21 are in `clips/2026-12-21-man`. Live: choose "man, longer throat (test)" at https://danbri.github.io/glitchcan-minigam/geckopeach/ or https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html .

## 10. The other three voices

Closed form at the trained shapes (`others.mjs`, `others.txt`) against the F4 means of the Hillenbrand groups. Nothing was changed.

| voice | tract | larynx tube | piriform | F4 against the group mean | vowels |
|---|---|---|---|---|---|
| woman | 37 sections, 13.5 cm | 1.75 cm | 5 sections, 1.82 cm | mean 6.6 % too high, RMS 10.9 % | front vowels and AA are right (within 4 %); the others are 10 to 20 % high (4.6 to 4.7 kHz for 3.9 to 4.1) |
| boy | 34 sections, 12.4 cm | 1.61 cm | 4 sections, 1.46 cm | mean 19.7 % too high, RMS 22.6 % | front vowels 5 to 11 % high; the others 23 to 50 % high (5.3 to 5.7 kHz for 3.7 to 4.3) |
| girl | 33 sections, 12.0 cm | 1.56 cm | 4 sections, 1.46 cm | mean 20.2 % too high, RMS 22.4 % | front vowels 7 to 15 % high; the others 16 to 45 % high (4.9 to 5.8 kHz for 3.9 to 4.4) |

Each voice needs the same four steps: (1) F4 targets of its group (they are in `hillenbrand-f4.json` of the physics audit; copy them into
`hillenbrand1995-means.json` as was done for the men); (2) a search with `fitgeo.mjs` over the tract length, a larynx tube of about 17 to 18 % of
the tract and the piriform length in whole sections; (3) a table with `train-vowels.mjs --geometry <name>`; (4) level checks and the same
confirmation. The woman needs a
small change, in the back and central vowels only. In the children the front vowels too are high, which points to a tract that is too short (an
inference, not a test). The boy and girl also have the warp `pharynx` 0.906; the geometry object must carry it, and the search must include it. Their
piriform length is in steps of 0.36 cm, 3 % of the tract. Set `viscous` again for each voice. In the old man's tube, F4 in the fit alone moved F4
to within 2.9 % (section 4) but not the band levels, so for each voice test this simpler step first and look at the bands, not only at F4.

## 11. Limits

- One reference speaker (bdl) for the spectrum; the F4 means are of 32 to 42 men in h-V-d words.
- UTMOS22 is one model. No person has listened yet. A listening test is the best next check.
- The screens used 40 + 40 sentences and 1 or 2 noise seeds; 20 variants were compared, so the best one is selected with some luck.
- bdl's vowels still have more energy than the engine's at 2.5-4 kHz in back rounded vowels (OW -14 to -25 dB).
- Not tested: a change of the velum place or of the nose with the longer tract (the nose scales with the tract, 10.6 cm now), and a
  joint step of the consonant levels and vowel shapes in the new tract. The new tract with the present man voice was only screened (section 9), not confirmed.

## 12. How to run again

    cd geckopeach/research/geometry-20261221
    node f4settle.mjs <dir>; python3 f4settle.py <dir>                      # section 2
    node newman.mjs; node fitgeo.mjs out.json 'g5h|g3h'; node traingeo.mjs g5h                # closed form; candidate -> cand/
    node ../../tools/train-vowels.mjs --geometry man168; node smooth.mjs man man168; node same.mjs
    node render48.mjs <refdir> <out> g5h; python3 ../physics-20261221/bdlform.py <out> x.json <out>/ref.json; python3 ../physics-20261221/f4.py bdl.json x.json
    cd loss; python3 screen.py run 0 1 v9.json aa 40 2; python3 screen.py report v9.json aa 40 2
    python3 confirm.py render fresh final.json 3; python3 confirm.py judge fresh final.json 3 hubert-large; python3 confirm.py report fresh base m 3
