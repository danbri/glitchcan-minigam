# Geckopeach: a longer tract with a real larynx tube for the man voice (2026-12-21 and 2026-12-22)

Question: the physics audit (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-physics-20261221.md,
fault F) found that the man's F4 is wrong and that the band 3-3.5 kHz is about 22 dB too weak. Its closed-form search said that
a longer tract, a longer larynx tube and a shorter piriform branch, with F4 in the vowel fit, repair most of it. Is this true
in the rendered voice, and do the judges agree?

Data, scripts, tables, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/geometry-20261221

## 1. Short answer

@@SHORT@@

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

@@GEOTABLE@@

- With the length and the larynx tube, F4 is right in all vowels and the vowels stay smooth. F1-F3 are exact at 16.8 cm or less. At 17.2 cm
  the most forward vowels (AE, IY) miss F2 by 3 to 5 %: the mean man of Hillenbrand has a shorter tract than 17.2 cm.
- The new shapes are near the old ones: RMS log-area difference 0.15 to 0.2 (neighbouring vowels differ by 0.48). Neighbour distance
  0.477 (old 0.479), path error 11.4 7.6 2.8 % (old 11.1 7.6 2.9): as smooth as before (`smooth.txt`).

## 5. Rendered audio

85 sentences of CMU ARCTIC bdl, the same texts; Burg at the vowel middle; band levels in dB re 0-8 kHz.

@@F4TABLE@@

## 6. Judges on the screen sentences

CTC loss: negative log-likelihood of the correct text, nats per character, w2v2-base and hubert-large, clean and telephone (a copy of
the tool on branch wip/geckopeach-loss is in `loss/`). Change against the present man +- paired SE over sentences. Lower is better.

@@SCREEN@@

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
- No gain from Rd, the return phase, breath noise, the piriform area, or a narrower larynx tube (0.4-0.5 cm: UTMOS22 -0.09).

## 7. Confirmation

@@CONFIRM@@

## 8. Obstruents, voice bar, level

`tools/obstruents.py` on the 85 sentences, level re the neighbouring vowel (dB):

@@OBS@@

The consonant places are fractions of the tract, so the front cavities are 6 % longer in cm. The centres of gravity stay: /s/ 5.12 -> 5.14 kHz,
/sh/ 3.87 -> 3.93 (bdl 4.26), /k/ 2.27 -> 2.38 (bdl 2.34), /t/ 4.67 -> 4.86. The sounds that bypass the tube (/f/, /p/, the voice bar) keep
their level re the vowel within 1.3 dB, so `outGain` stays 3.85.
@@LEVELS@@

## 9. The other three voices

@@OTHERS@@

## 10. Limits

- One reference speaker (bdl) for the spectrum; the F4 means are of 32 to 42 men in h-V-d words.
- UTMOS22 is one model. The owner has not listened yet. A listening test is the best next check.
- The screens used 40 + 40 sentences and 1 or 2 noise seeds; 20 variants were compared, so the best one is selected with some luck.
- bdl's vowels still have more energy than the engine's at 2.5-4 kHz in back rounded vowels (OW -14 to -25 dB).
- Not tested: a change of the velum place or of the nose with the longer tract (the nose scales with the tract, 10.6 cm now), and the
  geometry together with the release and locus repairs (`relLead`, `corBody`) of the audit.

## 11. How to run again

    cd geckopeach/research/geometry-20261221
    node f4settle.mjs <dir>; python3 f4settle.py <dir>                      # section 2
    node fitgeo.mjs out.json 'g5h|g3h'; node traingeo.mjs g5h                # closed form; candidate -> cand/
    node ../../tools/train-vowels.mjs --geometry man168; node smooth.mjs man man168; node same.mjs
    node render48.mjs <refdir> <out> g5h; python3 ../physics-20261221/bdlform.py <out> x.json <out>/ref.json; python3 ../physics-20261221/f4.py bdl.json x.json
    cd loss; python3 screen.py run 0 1 v9.json aa 40 2; python3 screen.py report v9.json aa 40 2
    python3 confirm.py render fresh final.json 3; python3 confirm.py judge fresh final.json 3 hubert-large; python3 confirm.py report fresh base m 3
