# Geckopeach: why the live tract is worse than its differentiable copy (2026-12-23)

Work: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/natural-20261222/tract (until it lands: branch `wip/geckopeach-tract`).
Judge: `ear.py`, here x 100 (0 = real speech, 100 = our live voices of 2026-12-22). **Nobody listened.** One man (CMU ARCTIC bdl), copies of recorded sentences; no new text. All numbers are measured on the ten sentences of the earlier test, if not marked.

## Answer

1. **The gate is passed.** Cost of the live tract against the copy, same controls, paired, n = 10:

| controls | before | tract repaired, sources as before | **whole voice live, sample by sample** (`src/control-voice.js`) |
|---|---|---|---|
| one mouth target for each phone (`a-ph1`) | +16.2 +- 1.6 | +3.8 +- 0.8 | **+7.0 +- 0.8** |
| free tracks (`a-long`) | +23.7 +- 3.4 | +6.3 +- 1.3 | **+6.2 +- 1.7** |

   Absolute `ear`: 72 to 63 and 80 to 62; the copy has 56. The copy with other noise samples: -0.3 +- 0.8 and -1.1 +- 1.1 (chance).
2. **Two of the three large faults were in our test script, not in the live engine.** The third (hiss) is in the engine.

| cause | one repair taken away: `a-ph1` | `a-long` | where | correct side |
|---|---|---|---|---|
| The mouth came 5 ms late against the voice: the areas of a frame were reached at the END of the frame | +5.0 +- 1.2 | +4.0 +- 1.2 | script `td_render.mjs`. The live engine does not have it | copy |
| The shape for another number of sections came from straight lines between the 43 areas (this opens narrow places) and moved only each 5 ms | +5.4 +- 1.9 | +11.3 +- 2.5 | script `td_export.py`. The live engine calculates the shape from the articulators each 0.7 ms | copy |
| **Hiss source: the wave that goes back skipped the junction behind it** | +4.1 +- 0.9 | +3.9 +- 1.1 | `src/tract-core.js` | **copy.** This is the "13 dB at /s/" |
| Whole number of sections (tube length in steps of 0.36 cm; nose and side tubes scale with it) | +2.6 +- 0.6 | +3.3 +- 1.3 | engine: a real limit of this type of tract | both are possible tubes |

   On six new sentences (T20, one target for each phone): old script **+15.3 +- 3.9**, new live voice **+2.0 +- 2.6** (last section).
   A small rest is the frame method of the copy (it keeps the shape of the start of each piece): +1.2 +- 0.9 and +3.0 +- 0.9. Here the live tract is the correct side.
3. **Not causes:** losses, lip radiation, side branches and sample rate (engine and copy agree within 0.06 dB for constant shapes; no score); the noise floor (no change in dB); one or three sections for the hiss, the hiss out of the nose, the jumps of the area inside the live engine, the man's own values (0.5 points or less each).
   The voice pulse has the same samples in both, so it cannot be a cause. "The live engine does not have it" in the table is read from the code, not measured.
4. **The live voices of today did not change** (same bytes, five voices, two sentences each) and `tools/check.mjs` passes. The switch `TRACT_KNOBS.noiseExact` is off. On for the live man it changes nothing that `ear` can see (+0.7 +- 0.4, 25 sentences): his /s/ source is in a wide place, where the fault is small.
5. **It runs in real time in a real AudioWorklet** (headless Chromium, busy machine): 4.2 to 6.8 times real time, the same samples as in Node.

## Constant shapes (first test)

`static.mjs`, `static.py`: 28 shapes, voice source, and the hiss at 9 places.
- **Voice: at most 0.06 dB in all bands to 7.8 kHz.** A first look gave 0.78 dB; the reason was the test: the man has his own values for the side pocket of /l/ and for the level of the nose, and the old render script did not set them. In the sentences this is worth 0.4 points at most.
- **Hiss, engine before:** up to 25 dB different for a source close to a narrow place (/s/ shape: +10 to +15 dB directly in front of it, +9 to +25 dB one section later; /sh/: +5 to +20 dB). In a wide tube the difference is 0.
- **Why:** turbulence is a pressure source. It sends one wave forward and the opposite wave back. The wave that goes back meets the narrow place directly behind it, comes back almost complete and cancels most of the first wave. The engine let it go through. After the repair: 0.0 dB for all shapes with a closed velum.
- **One fault of the copy stays:** with an open velum the engine sends hiss also out of the nose, and the copy does not (3 to 7 dB for an open velum). This is a missing term in `tract.c`. It is worth 0.3 +- 0.2 and 0.5 +- 0.4 points, so we did not repair it. A closed mouth (/m n/) has no meaning for this test.

## Moving shapes

- Reference: areas that move in each sample, and everything follows (`smooth`). Against the engine's method (straight lines in the reflection, blocks of 32 samples): 0.0 +- 0.4 points. So the engine's method is good.
- Copy with the same whole number of sections against the engine tract, same noise: 0.80 dB in speech, 0.65 dB in vowels. (Two copies with different noise are about 2 dB apart.)
- The rest is the frame method: each piece of sound keeps the shape of its start. Shorter frames do not help (2.5 ms: 0.84 dB; 1.25 ms: 1.11 dB; longer FFT: 0.69 dB; 4 sentences). A shape 1 ms later: 0.75 dB. So 5 ms frames are good enough for the training.

## The whole voice live

`src/control-voice.js` takes the tracks that a controller will write (10 ms), the pulses, and the constants of the voice. It makes everything in the time domain: LF pulse, two breath bands, coloured hiss at a place that can be between two sections, voice bar, equaliser (64 taps), floor. No FFT, no Python. No page uses it yet.
- Band levels against the copy: within 0.25 dB in all four bands.
- CPU (Node, one core, busy machine, median of 15): whole voice 10.0 x real time; the live man of today 4.5 x.
- Tract alone, before to after: three measurements 11.8 to 9.2, 8.8 to 7.8, 9.7 to 9.0 x real time; best runs 13.7 to 12.3, 13.5 to 12.5, 13.6 to 12.4. So +8 to +28 % cost (best runs +8 to +11 %). My limit was 20 %; one of three measurements is over it. The exact hiss costs nothing that we can measure; the shape each 32 samples makes the difference, and the live engine does this already.

## To hear (29 s)

`geckopeach/research/natural-20261222/tract/clips/old-live-copy-recording.mp3`. Two sentences (a0007, a0009). For each: (1) the old live tract, (2) the new live voice, (3) the training copy, (4) the recording. Versions 1 to 3 copy one recording and cannot speak new text. Recording: CMU ARCTIC, speaker bdl.

## What the training must do

1. Nothing new in the copy is necessary. A training with a fixed whole number of sections (`fit.py --fixlen`) did NOT help: see the last section. Leave the length free and round it for the live voice. One shared length for a speaker is as in `joint.py`.
2. Render tests with `controls.py` and `live.mjs`, not with `td_export.py` and `td_render.mjs`.
3. The number of sections depends on the sample rate: 46 sections at 48 kHz are 42.3 at 44.1 kHz. The page must ask for an AudioContext of 48 kHz (not done; not tested).

## Rules (written 2026-12-23 07:35 UTC, before any score of this study)

- **Question:** the same controls cost +16 +- 2 (one mouth target for each phone, `a-ph1`) and +24 +- 3 (free tracks, `a-long`) through the live time-domain tract. Why?
- **Material:** the ten sentences of the earlier test (a0001-a0004, a0006-a0011), both sets of fits. All versions use the same noise samples (key 99). So a difference comes only from the tract.
- **Exchange test:** start from the old render, change one thing. Then start from the render with all repairs, take one repair away. A cause counts as "large" when one of these two paired differences is 3 points or more and more than 2 SE.
- **Constant shapes first:** engine and copy must agree within 1 dB in each band up to 5 kHz (voice AND hiss source).
- **Which side is correct:** the physics decides, not the score. The reference for moving shapes is a tract whose areas move in each sample.
- **Gate:** repaired live tract minus copy, paired, `ear` under 10 points as the mean of the ten sentences, for `a-ph1` AND for `a-long`. If only one passes, the gate is not passed.
- **Real time:** CPU cost before and after, same machine, same sentences. The repaired tract may cost 20 % more at most.
- **Live voices:** each new behaviour of `src/` is behind a switch that is off; renders of the live voices are the same bytes; `tools/check.mjs` passes.
- **Limit of the scale:** the copy with another noise key shows how much `ear` moves by chance.

## Second test on new sentences (rules written 07:52 UTC, before any fit of it)

- Sentences: the six highest ids of T20 (`/home/user/wt-diff-dl/t20.txt`, made by the gate study): b0109 b0111 b0122 b0129 b0130 b0131. One mouth target for each phone, 750 steps, as `a-ph1`.
- Arm 1: the copy as it was (43 sections, the length moves). Arm 2: the repaired copy: a whole number of sections for the voice of bdl (46 = the median of round(43 x length) in the ten `a-ph1` fits), the branches of that tract, length not fitted.
- Question 1: does the cost of the repaired live tract stay under 10 points in arm 1? Question 2: is it smaller in arm 2 than in arm 1 (expected: about 1 to 3 points), and is the copy of arm 2 not worse than the copy of arm 1 by more than 5 points?
- Six sentences are few. The gate stays on the ten sentences.

## Third test: the whole voice live (rule written 07:53 UTC, before the score)

`src/control-voice.js` makes pulse, breath, hiss, voice bar, equaliser and tract sample by sample from the control tracks (no FFT, other random noise). Same gate: under 10 points against the copy on the ten sentences, for `a-ph1` and `a-long`. This is the number that counts, because this is what a browser can run.

### Result (08:39 UTC, n = 6)

| version | `ear` | paired |
|---|---|---|
| recording | 3 | |
| arm 1, copy | 76 | |
| arm 1, old scripts | 91 | +15.3 +- 3.9 against its copy |
| **arm 1, new live voice** | 78 | **+2.0 +- 2.6** against its copy |
| arm 2 (46 sections, fixed), copy | 85 | +8.9 +- 4.2 against the copy of arm 1 |
| arm 2, new live voice | 82 | -2.4 +- 1.9 against its copy |

- **Question 1: yes**, under 10 on new sentences.
- **Question 2: no.** The cost of the live tract is smaller in arm 2 (by 4.7 +- 2.0), but the copy itself is worse by more than the limit of 5. So the live voice of arm 2 is not better (82 against 78). The spectral loss is almost the same (0.02 higher), and the difference is mostly UTMOS22.
  The fits of arm 1 chose 44.1 to 47.6 sections, so 46 was not the best length for each sentence. A new start of a fit also moves `ear` by about 7 points (earlier study). The reason is not known.
