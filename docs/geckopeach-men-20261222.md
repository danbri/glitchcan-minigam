# Geckopeach: reference values from seven real men (2026-12-22)

Question: which values of the live man voice are outside the range of real men, and which "faults" of the earlier records are only a difference to one
man (bdl)? This study measures. It changes nothing in `geckopeach/src` or `geckopeach/data`, and it adopts nothing.

- Plan and rule, pushed before any value was read, and how to run: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/men-20261222
- Full table, 739 measures, each man and each engine condition: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/men-20261222/table.md
- Targets for a later fit (means, spreads, ranges; no recordings): https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/men-20261222/reference.json
- Script that compares a voice with the targets: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/men-20261222/scripts/compare.py

## 1. Short answer

1. **The live man voice differs from a real man, but in a limited list of measures.** 82 of 545 simple measures are robust faults (section 2 gives the rule).
   The list of section 3 is the main result.
2. **A count of flags does not prove much.** The engine is outside the range of the seven men in 43 % of the measures. A real man who is not in the
   reference (jmk) is outside in 42 %. Faults: engine 16.0 %, jmk 9.9 %, each of the seven men against the other six 1.8 to 8.8 %. The engine is different
   in the LARGE distances: more than 6 SD in 3.7 % of the measures, against 0.5 % for jmk and 0 to 0.9 % for the seven men.
3. **Real faults of those that the earlier records name:** F4 of the back vowels and of ER; a voice source that is too regular; vowels that stand still; no
   level fall in the sentence; closures that are too long (mostly the slow rate); the levels of /th/ and of the bursts of /p d g/.
4. **Only a difference to one man (bdl):** the mean level at 3 to 3.5 kHz; H1-H2 and the spectral tilt; the /k/ transitions; the level of the voice bar in
   /b d g/; the late velum by this acoustic measure; the voice onset times of /p t k/. Do not tune these to bdl.
5. **New faults:** no flaps; the F1 of the schwa; too little F2 change in single vowels; a spectrum of /dh v th f/ with too little low-frequency energy; a
   difference between /m/ and /n/ at the wrong frequency; pitch falls too little.

## 2. Method

**Speakers.** Seven US men: bdl, rms, aew (CMU ARCTIC) and p311, p334, p345, p360 (VCTK 0.92). jmk (CMU ARCTIC, Canadian) is not in the reference; he is a test of
the rule. 94 to 100 sentences for each man. Licences: CMU ARCTIC, free licence of Carnegie Mellon University (2003); VCTK, CC BY 4.0 (University of
Edinburgh). No recording is in the repository.

**Engine.** Live man; `man168`; the man of master 92546e23 (2026-12-20); live man with the VCTK texts; live man at rate 1.35. 100 sentences each. ARCTIC men and
the engine say the same 100 ARCTIC prompts. No Harvard sentence was used.

**Same code on both sides.** PocketSphinx forced alignment (also for the engine), Burg formants, releases found in the signal. Check of the aligner on the engine:
its starts are -1 ms (median) from the planner, IQR +-11 ms. Check of the tract estimate: 15.96 cm for a known 15.8 cm.

**Rule.** d = (engine - mean of the men) / SD between the men. *Fault*: outside the range of all seven, |d| more than 2.62 (95 % limit for one new man), and
more than 2 SE from the nearest man. *Robust*: also outside with other texts and, for spectra, with the second VCTK microphone; the tables here also need "outside
with jmk". SE: bootstrap over sentences, 300 draws, the same draws for the ARCTIC texts. *Not decided*: outside, but not a fault.

**Changes after the plan** (both are in the README): the release detector was replaced after a look at closure durations; the rate 1.35 condition was
added before values were read. After the first table I added "F1 and F2 change inside a vowel" and the check with jmk. These two are not blind.

## 3. Main result: measures outside the range of all the men

Robust faults only, one row for each independent measure. The full list with 88 names (also derived ones) is `faults_of_man_20261222` in `reference.json`.

**Vowel spectrum and resonances**

| measure | men: mean (SD) | range of 7 men | held-out man jmk | engine, live man +- SE | distance, SD | man168 | live man, rate 1.35 |
|---|---|---|---|---|---|---|---|
| F4 of AO, Hz | 3343 (79.5) | 3267 to 3509 | 3300 | 4415 +- 18.5 | +13.5 | 3316 | 4440 |
| F4 of OW, Hz | 3286 (127) | 3006 to 3366 | 3390 | 4504 +- 2.43 | +9.6 | 3296 | 4493 |
| F4 of UW, Hz | 3393 (99.9) | 3229 to 3564 | 3418 | 4454 +- 8 | +10.6 | 3311 | 4378 |
| F4 of ER, Hz | 3261 (241) | 2954 to 3719 | 2899 | 4362 +- 7.67 | +4.6 | 3246 | 4365 |
| F4, mean of 11 vowels, Hz | 3372 (158) | 3061 to 3569 | 3429 | 3987 +- 5.13 | +3.9 | 3467 | 3975 |
| tract length from F1 to F4, cm | 18.2 (0.746) | 17.3 to 19.7 | 17.9 | 16 +- 0.0135 | -3.0 | 17.5 | 16 |
| UW, 3-3.5 kHz, dB | -33.7 (5.53) | -42.5 to -26.8 | -41.7 | -56.3 +- 0.188 | -4.1 | -39.7 | -54.9 |
| back vowels, 4.5-5 kHz, dB | -52.5 (6.58) | -64.5 to -44.5 | -54.9 | -34 +- 0.355 | +2.8 | -50.7 | -34 |
| IY, 4.5-5 kHz, dB | -49.8 (4.84) | -60 to -46.5 | -48 | -28.3 +- 0.69 | +4.4 | -30.8 | -28.1 |
| F1 of the schwa, Hz | 434 (19.6) | 395 to 454 | 350 | 577 +- 1.33 | +7.3 | 571 | 556 |
| F2 of IH, Hz | 1747 (74.9) | 1630 to 1833 | 1642 | 2024 +- 15 | +3.7 | 2000 | 2018 |
| F2 of EH, Hz | 1612 (75.4) | 1522 to 1746 | 1535 | 1861 +- 5.02 | +3.3 | 1813 | 1851 |
| F3 of IY, Hz | 2587 (188) | 2240 to 2859 | 2788 | 3152 +- 20.1 | +3.0 | 2889 | 3174 |
| B3 of IY, Hz | 316 (82.8) | 152 to 399 | 415 | 994 +- 27.2 | +8.2 | 843 | 971 |

**Voice source and sentence contour**

| measure | men: mean (SD) | range of 7 men | held-out man jmk | engine, live man +- SE | distance, SD | man168 | live man, rate 1.35 |
|---|---|---|---|---|---|---|---|
| cepstral peak, dB | 1.73 (0.294) | 1.48 to 2.18 | 1.5 | 4.34 +- 0.0651 | +8.9 | 4.34 | 4.1 |
| harmonics to noise, all bands, dB | 11.7 (2) | 8.01 to 14.5 | 17.3 | 19.7 +- 0.17 | +4.0 | 17.1 | 17.6 |
| harmonics to noise, 2-5 kHz, dB | 4.34 (1.5) | 2.37 to 6.67 | 2.54 | 10.7 +- 0.173 | +4.2 | 10.5 | 9.46 |
| jitter, % | 3.22 (0.451) | 2.64 to 3.93 | 3.11 | 1.73 +- 0.0302 | -3.3 | 1.68 | 2.12 |
| shimmer, % | 9.57 (1.54) | 7 to 11.1 | 9.62 | 5.41 +- 0.0949 | -2.7 | 6.72 | 6.59 |
| pitch fall, first to last third, semitones | 3.61 (0.579) | 2.94 to 4.29 | 2.94 | 1.44 +- 0.0875 | -3.8 | 1.43 | 1.44 |
| vowel level fall, first to last third, dB | 4.6 (1.06) | 3.46 to 6.7 | 2.6 | 1.46 +- 0.138 | -3.0 | 1.67 | 1.21 |

**Movement**

| measure | men: mean (SD) | range of 7 men | held-out man jmk | engine, live man +- SE | distance, SD | man168 | live man, rate 1.35 |
|---|---|---|---|---|---|---|---|
| F2 speed in long vowels, % in 10 ms | 2.71 (0.422) | 1.97 to 3.21 | 5.05 | 1.17 +- 0.059 | -3.7 | 1.2 | 1.44 |
| F1 speed in long vowels, % in 10 ms | 3.47 (0.546) | 2.75 to 4.34 | 5.1 | 1.55 +- 0.0601 | -3.5 | 1.76 | 1.84 |
| F2 change inside a monophthong, % | 8.04 (0.738) | 7.1 to 8.92 | 11.4 | 5.38 +- 0.295 | -3.6 | 5.41 | 6.12 |
| F1 change inside a monophthong, % | 9.32 (1.43) | 7.42 to 11.4 | 16.3 | 5.54 +- 0.313 | -2.7 | 5.42 | 6.45 |
| F2 at /n/ release for a vowel of 1500 Hz | 1621 (63.8) | 1547 to 1721 | 1718 | 1824 +- 9.21 | +3.2 | 1804 | 1815 |
| F1 20 ms after /b/, share of mid-vowel | 0.952 (0.0297) | 0.915 to 0.996 | 0.98 | 0.788 +- 0.0411 | -5.5 | 0.792 | 0.762 |

**Stops: closures**

| measure | men: mean (SD) | range of 7 men | held-out man jmk | engine, live man +- SE | distance, SD | man168 | live man, rate 1.35 |
|---|---|---|---|---|---|---|---|
| /t/ before a weak vowel: closure, ms | 26.5 (5.44) | 22 to 37 | 32.5 | 89 +- 1.25 | +11.5 | 84 | 67 |
| /d/ before a weak vowel: closure, ms | 27.9 (8.48) | 17 to 44.5 | 30.5 | 83 +- 6.08 | +6.5 | 82 | 63 |
| /t/ closure, ms | 45.6 (5.78) | 38 to 52 | 44 | 87 +- 1.66 | +7.2 | 80 | 65 |
| /k/ closure, ms | 45.9 (6.5) | 34.5 to 53 | 51 | 89 +- 3.91 | +6.6 | 83.5 | 58 |
| /g/ closure, ms | 48.9 (3.9) | 44 to 54 | 46.5 | 79 +- 3.55 | +7.7 | 80 | 55 |
| /d/ closure, ms | 44.2 (8.37) | 33 to 56 | 38 | 81 +- 2.41 | +4.4 | 74.5 | 61 |
| /p/ closure level, dB | -24.5 (5.39) | -34.1 to -17.8 | -26.9 | -43.8 +- 1 | -3.6 | -45.6 | -40.6 |

**Fricatives and bursts (level re the neighbouring vowel; share re the sound itself)**

| measure | men: mean (SD) | range of 7 men | held-out man jmk | engine, live man +- SE | distance, SD | man168 | live man, rate 1.35 |
|---|---|---|---|---|---|---|---|
| /th/ level, dB | -22.1 (3.32) | -26.4 to -17 | -10.8 | -6.72 +- 0.774 | +4.6 | -12.1 | -7.31 |
| /th/ share below 1 kHz, dB | -2.61 (3.35) | -9.47 to -0.05 | -0.03 | -29.2 +- 0.767 | -8.0 | -32.7 | -27.6 |
| /dh/ centre of gravity, Hz | 2263 (798) | 1193 to 3141 | 2571 | 5929 +- 77.4 | +4.6 | 6037 | 5457 |
| /v/ centre of gravity, Hz | 1636 (783) | 944 to 3270 | 2889 | 4532 +- 105 | +3.7 | 4471 | 3204 |
| /v/ peak above 1 kHz, Hz | 1357 (141) | 1172 to 1594 | 1734 | 5078 +- 233 | +26.4 | 4875 | 1516 |
| /f/ share below 1 kHz, dB | -5.03 (3.61) | -9.43 to -0.795 | -2.47 | -21.8 +- 0.126 | -4.6 | -21.7 | -20.5 |
| /h/ share at 1-2 kHz, dB | -16.7 (2.23) | -19.4 to -13.6 | -26 | -8.14 +- 1.36 | +3.8 | -8.85 | -10.7 |
| /p/ burst, dB | -16.3 (2.18) | -20.3 to -13.7 | -3.4 | -24.2 +- 0.915 | -3.6 | -25.2 | -24.8 |
| /p/ burst share at 4-8 kHz, dB | -20.6 (3.77) | -26.3 to -15.5 | -27.5 | -9.27 +- 0.151 | +3.0 | -9.4 | -8.88 |
| /d/ burst, dB | -11.8 (1.76) | -14.6 to -9.96 | -11.6 | -5.33 +- 0.578 | +3.6 | -5.42 | -4.21 |
| /g/ burst, dB | -14.1 (1.55) | -16.2 to -12.4 | -17.4 | -9.09 +- 0.84 | +3.2 | -7.72 | -8.55 |

**Nasals**

| measure | men: mean (SD) | range of 7 men | held-out man jmk | engine, live man +- SE | distance, SD | man168 | live man, rate 1.35 |
|---|---|---|---|---|---|---|---|
| /m/ minus /n/ at 1.3-1.7 kHz, dB | -1.45 (3.15) | -7.25 to 1.51 | -1.01 | 10.1 +- 1.53 | +3.7 | 11.3 | 9.4 |
| /m/ minus /n/ at 3-4 kHz, dB | 0.0357 (2.71) | -3.91 to 4.62 | 5.97 | 11.8 +- 0.802 | +4.3 | 12.6 | 10.8 |
| /ng/ at 2.2-3 kHz, dB | -32.6 (5.45) | -39.4 to -23.4 | -41 | -57.2 +- 0.77 | -4.5 | -53.4 | -57 |

**Durations**

| measure | men: mean (SD) | range of 7 men | held-out man jmk | engine, live man +- SE | distance, SD | man168 | live man, rate 1.35 |
|---|---|---|---|---|---|---|---|
| stressed vowel, ms | 85.7 (15.1) | 70 to 110 | 80 | 170 +- 1.31 | +5.6 | 170 | 120 |
| unstressed vowel, ms | 47.1 (4.88) | 40 to 50 | 50 | 80 +- 4.89 | +6.7 | 80 | 60 |
| vowel of a function word, ms | 52.9 (7.56) | 40 to 60 | 50 | 90 +- 4.37 | +4.9 | 90 | 60 |
| /t/, ms | 51.4 (12.2) | 40 to 70 | 70 | 100 +- 0 | +4.0 | 100 | 80 |
| /n/, ms | 61.4 (12.2) | 50 to 80 | 60 | 100 +- 4.79 | +3.2 | 90 | 70 |

Notes, measured:

- **Rate.** The engine says 8.6 phones in 1 s, the men 9.9 to 15.4 (mean 12.9), jmk 12.5. At rate 1.35 (11.5 phones in 1 s) most vowel durations are in the range again.
  The closures of /t k g d/ and of the flap position are not. A faster voice costs words (rate 1.2: +1.6 +- 0.6 points in an earlier test), so the
  slow rate is a choice, not an error.
- **Flap.** In "city" or "ready", US men close the tongue tip for 22 to 37 ms (/t/) and 17 to 45 ms (/d/). The engine makes a complete stop of 83 to 89 ms. The
  engine has a flap phone (DX) but uses it only for "and a". The measure found 56 such places in 100 sentences.
- **man168** brings 13 of the 88 names into the range: all F4 names, both tract lengths, UW at 3 to 3.5 kHz, and the back vowels at 4.5 to 5 kHz. It changes none of the others.
- **The repairs of 2026-12-22 moved the voice to the men**: locus slope of /n/ 0.91 to 0.43 (men 0.36 to 0.48), /d/ 0.66 to 0.34 (0.32 to 0.63), /k/ voice onset 32 to
  62 ms (25 to 72).
- Some faults are small in size: the low-band share of /v/ and /dh/ (0.3 and 0.5 dB) has a large d only because the men agree closely.

## 4. The named faults of the earlier records

"Real" = robust fault. "One man" = the engine is in the range of the seven men. Values: men mean (range); bdl; live man; man168.

| named fault | men | bdl | live man | man168 | verdict |
|---|---|---|---|---|---|
| 3-3.5 kHz weak, mean of 11 vowels, dB | -31.1 (-40.6 to -19.8) | -19.8 | -39.4 | -28.3 | **one man**: bdl is the loudest of all here. Only UW is a real fault (-56 dB), ER and OW are outside too: this is the wrong F4 |
| 4.5-5 kHz, dB (not named before) | -49.6 (-63.0 to -41.4) | -44.8 | -31.3 | -43.2 | too STRONG; back vowels are a real fault, the mean is not decided (d 2.5) |
| F4 too high, Hz | 3372 (3061 to 3569) | 3356 | 3987 | 3467 | **real** in AO OW UW ER; AA and AH +2.3, front vowels +0.7 to +1.7 SD: not decided or in the range |
| tract length, cm | 18.2 (17.3 to 19.7) | 17.8 | 16.0 | 17.5 | **real**, but F3 alone gives 17.1 (in the range): the error is F4 |
| /k/: F2 distance at voice onset, % | 13.4 (3.8 to 26.7) | 16.9 | 7.5 | 7.5 | **one man**; also locus slope 0.74 (0.58 to 1.03) and F3-F2 |
| /g/: F2 distance after 8 ms, % | 22.4 (14.7 to 27.5) | 27.5 | 9.8 +- 5.2 | 11.3 | not decided (17 or fewer tokens; in the range with other texts) |
| locus slope of /n/, /d/ | 0.40, 0.49 | 0.42, 0.63 | 0.43, 0.34 | 0.38, 0.30 | repaired. Left: F2 at the release is 200 Hz too high (/n/ real; /d/ d 4.2, not robust) |
| locus slope of /t/ | 0.56 (0.27 to 0.69) | 0.49 | 0.81 | 0.83 | not decided (d 1.7) |
| voice bar of /b/, /d/, /g/, dB | -7.6, -7.7, -9.8 | -8.3, -7.9, -8.0 | -8.1, -8.4, -8.0 | -8.2, -8.8, -8.0 | **no fault**, not even against bdl. The men stop the voice in 0 to 40 % of the closure, the engine never |
| /b d g/ closure, ms | 62, 44, 49 | 69, 37, 50 | 88, 81, 79 | 88, 75, 80 | **real** at the normal rate; at rate 1.35: 62, 61, 55 |
| H1-H2, dB | -0.8 (-3.7 to +4.8) | -3.7 | +2.1 | +2.2 | **one man**: bdl has the lowest value of all |
| spectral tilt: H1-A3, dB; slope 1-4 kHz, dB in 1 kHz | 18.0; -5.5 | 9.8; -0.2 | 18.1; -7.5 | 13.3; -4.0 | **one man**: bdl has nearly no slope |
| harmonics to noise at 2-5 kHz, dB | 4.3 (2.4 to 6.7) | 5.2 | 10.7 | 10.5 | **real** (four source measures agree) |
| /s/ too loud, dB | -9.4 (-15.0 to -1.5) | -7.8 | +3.9 | +6.1 | outside all eight men by 5.3 dB; d 2.3, so "not decided" by the rule; man168 is a fault |
| /th/ too loud, dB | -22.1 (-26.4 to -17.0) | -23.6 | -6.7 | -12.1 | **real** |
| /t/ burst too bright, Hz | 3465 (2043 to 4235) | 3944 | 4173 | 4689 | **one man** |
| /k/ voice onset short, ms | 43 (25 to 72) | 46 | 62 | 62 | repaired; in the range |
| velum shuts late: A1-P1 change 35 ms after a nasal, dB | 6.8 (2.8 to 10.2) | 10.1 | 5.4 | 6.1 | **one man** by this indirect measure |
| /m/ minus /n/ at 1-1.3 kHz, dB | 7.5 (3.1 to 11.6) | 11.6 | 0.9 | 2.5 | not decided (d 1.8); the **real** fault is at 1.3-1.7 kHz: +10 dB, men -7 to +1.5 |
| vowel level SD, dB; level fall, dB | 4.2; 4.6 | 3.6; 4.0 | 2.1; 1.5 | 2.2; 1.7 | the fall is **real**; the SD is outside (d 2.5), not decided |
| spectral contrast at 0.5-1 kHz, dB | 4.6 (4.1 to 5.1) | 5.1 | 3.7 | 4.2 | outside, not decided (d 2.2); jmk 3.8; man168 is in the range |
| formants stand still: F2 speed, % in 10 ms | 2.7 (2.0 to 3.2) | 2.9 | 1.2 | 1.2 | **real**; also at rate 1.35 (1.4) and as change inside a monophthong |

## 5. What this means for the engine (inferred)

- "Do not match bdl" is now a measured rule. He is not unusual in general, but he is the extreme man at 3-3.5 kHz (the loudest in 13 of 15 rows), in H1-H2 and in tilt. Three
  repairs that the records proposed have no target: more level at 3-3.5 kHz, a lower H1-H2, and a flatter spectrum.
- The regular source, the still formants and the flat sentence contour agree with the word "computery". No listener and no judge tested this here.
- F4 in AO, OW, UW is the largest distance, but the replacement test says that the spectrum above 2.5 kHz gives no words. It is work for sound quality.
- The F1 of the schwa is far from the men (+7 SD), but an earlier test of a neutral schwa did not gain words. Change it only in a joint step.

## 6. Limits and what was not run

- Seven men and one held-out man. The SD has 6 degrees of freedom: its own 95 % range is 0.64 to 2.2 times the value. So each d is rough.
- The spread between men contains the microphone, the room, the texts and the reading rate. The VCTK microphones differ by up to 6 dB at 3-3.5 kHz. Such spread makes the
  range wide, so a true fault in an absolute level (/s/) can stay "not decided".
- 547 measures are tested and many are correlated. By the same rule a real man has 2 to 10 % faults. So single rows with d near 3 can be chance. Rows over 6 SD are safe.
- PocketSphinx gives times in steps of 10 ms and phones of 30 ms or more. It has errors in fast speech (15 to 19 % of the VCTK phones are at the 30 ms minimum).
- In back vowels of the engine Burg can take the larynx-tube resonance for F4 (geometry record). The energy at 4.5-5 kHz is there in both cases.
- Noise and room sound in a recording lower the harmonics-to-noise values and raise jitter. The clean engine has none. A part of the source fault can come from this.
- The open quotient was not measured directly (H1-H2 is the proxy). The velum was not measured (acoustic nasality is the proxy).
- No judge, no listening test, no woman or child voice, no fit. No claim about words or naturalness is measured here.

## 7. Next steps, in this order

1. **Fricative and burst levels** (a repair is in work on another branch): limits for the fit. /s/ at -1.5 dB or lower (now +3.9), /th/ -17 or lower (now -7), /d g/ bursts 5 to
   6 dB lower, /p/ burst 8 dB higher and duller.
2. **A less regular source**: harmonics to noise at 2-5 kHz from 10.7 to 6.7 dB or lower, jitter from 1.7 to 3 %, cepstral peak from 4.3 to about 2 dB. Keep H1-H2 and the tilt.
3. **Flaps**: use DX for /t d/ between a vowel and a weak vowel (closure 25 to 30 ms). About one place in two sentences.
4. **Movement in vowels**: 50 % more F1 and F2 change inside single vowels; F2 at the release of /n d/ 200 Hz lower.
5. **The /n/ zero** about 300 Hz lower (from 1.3-1.7 to 1-1.3 kHz).
6. **Sentence contour**: 2 semitones more pitch fall, 3 dB more level fall. Do it after 1 to 4: in the replacement test real contours on the engine's sound made UTMOS22 lower.
7. **F4** (`man168`) only together with a joint step of the levels in the new tract.
