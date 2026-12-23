# Geckopeach: glottal pulse of the woman, and /t d th/ before /r l/ (2026-12-22)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/
Data, scripts, scores, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/pulse-20261222
The independent check that found the faults: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/hiss-20261222/independent-check.md

## 1. Result

**Corrections after the independent check (2026-12-23, 04:52 UTC;
https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/pulse-20261222/independent-check.md):**
- The repair of /t/ before /r/ works only INSIDE a word. Across a word boundary ("did not rush", "right road") the pulse is still there: woman +3.4, boy -1.4, girl +0.9 dB re the vowels, against
  -28.8 and -26.4 dB in two real speakers. The cause is the same-word condition of `liqG` in `src/planner.js`. Not repaired.
- The man CAN clip: 2 of 60 plays of sentences with many /tr thr/ (raw peak 1.16). The 0 in section 6 is valid only for its 70 sentences.
- `check.mjs` has three holes: no lower limit for /t r/ (an almost silent /t/ passes), no ceiling for a KNOWN fault (a much worse man passes), and no /t/ before /r/ across words.
- Confirmed: the closed pulse, the vowel spectrum, the levels inside a word, the word scores, the unchanged man, the bake and the live page.

The independent check of the hiss repair found two faults that no recogniser hears. Both are repaired in the woman, boy and girl. The man has the knobs, but his voice is not changed (section 5).

| voice | what changed on master | word errors before, now, % | difference, points (240 sentences; boy, girl 120) |
|---|---|---|---|
| woman | glottal pulse closes; breath noise low-passed; /t d th/ before /r l/; **hiss and burst levels (setting U)** | 12.3, 12.1 | -0.22 +- 0.30 |
| boy | /t d th/ before /r l/ | 15.2, 15.3 | +0.11 +- 0.15 |
| girl | /t d th/ before /r l/ | 17.35, 17.34 | -0.01 +- 0.10 |

- Measured: 43 % of the woman's voiced periods were cut. Now 0 %. Her vowels at 5 to 16 kHz were 10 to 17 dB over the loudest of ten real women. Now they are inside the range.
- Measured: the pulse and release repairs together (P) make the woman EASIER for the recognisers: -0.97 +- 0.24 points. The levels of real hiss cost +0.67 +- 0.23 of that again. The sum is not different from zero.
- Measured: the woman's loud hiss (5 to 14 dB over real women) is gone, and her largest raw peak falls from 1.79 to 0.59. Before, 9 of 70 sentences clipped in the page; now none (section 6).
- UTMOS22 of the woman falls by 0.067 +- 0.008. It gives higher values to loud hiss (docs/geckopeach-hiss-20261222.md), so it is reported and not used.
- **No person listened.** These are repairs of faults. They do not make the voices natural: the owner heard the man before and after the hiss repair as "Almost indistinguishable". The machine sound is
  the work of section 6a of docs/geckopeach-way-forward-20261221.md. (Inferred: the woman loses a harsh, buzzing part, because the energy that is gone is mostly over 4 kHz.)

Clips of the woman, before and after, 3 sentences: https://danbri.github.io/glitchcan-minigam/geckopeach/research/pulse-20261222/clips/woman-before-after.mp3
(start times: https://danbri.github.io/glitchcan-minigam/geckopeach/research/pulse-20261222/clips/woman-before-after.txt)

## 2. The cut pulse (woman)

**Cause.** The LF pulse has one closure instant (Te) in each period. After Te there is a return phase of length Ta. A short return phase (`returnPhase` 0.42) together with a high Rd (median
1.5) puts Te after the end of the period. So the pulse does not close: it jumps from about -0.94 to 0. On 20 sentences this was 43 % of her voiced periods.

**Repair.** `SOURCE_KNOBS.returnRoom` = 3 (`lfShape()` in `src/tract-core.js`): the return phase becomes just so long that three of its time constants are between Te and the end of the
period. Then the flow is 95 % back at zero. The condition moves Te and Ta together, without a step. Over all Rd (0.3 to 2.7) and `returnPhase` (0.05 to 1.6): no Te at 1 or later. A pulse that
already has this room does not change.

- The live value is 3 for the woman, boy and girl. The boy and the girl are sample-identical with it (13 texts, three seeds; they always had the room). It protects them in later fits.
- The man is not changed (0). 0.2 % of his periods are cut (12 of 5841).
- `lucidleangoose/tonguegym` does not change: the default is 0. Its pulse is cut too when its Rd is over 1.7 (inferred from the formula, not measured there).

**Vowel spectrum** (24 sentences; median over the vowels, dB re 50 to 1000 Hz of the same vowel). Real: ten women with US accents (VCTK, microphone 2, up to 45 sentences each).

| | 1-2 kHz | 2-3.5 | 3.5-5 | 5-6.5 | 6.5-8 | 8-10 | 10-12 | 12-16 | H1-H2, dB | HNR, dB | HNR 2-5 kHz, dB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ten women, lowest | -20.2 | -26.6 | -39.9 | -57.3 | -60.6 | -60.3 | -60.3 | -62.3 | -2.3 | 13.4 | 5.1 |
| ten women, highest | -13.4 | -14.9 | -24.4 | -33.9 | -42.5 | -46.4 | -43.7 | -44.3 | -0.4 | 18.8 | 8.6 |
| woman, before | **-11.6** | **-13.4** | **-21.4** | **-23.5** | **-31.2** | **-31.0** | **-28.8** | **-27.8** | **-3.0** | **19.3** | **12.8** |
| valid pulse only | -15.7 | -20.2 | -30.6 | **-33.4** | **-40.5** | **-41.3** | **-39.0** | **-38.8** | -1.1 | **20.9** | **12.9** |
| woman, now | -16.6 | -20.8 | -31.3 | -34.9 | -44.0 | -46.9 | -46.6 | -47.5 | -1.0 | **21.4** | **9.4** |

Bold: outside the range of the ten women. Bands at the noise floor of a recording are left out, so 8 or 9 women count above 8 kHz.

- The valid pulse alone is not sufficient above 5 kHz. So P also has `returnPhase` 0.8 (was 0.42) and a new low-pass on the breath noise (`hfTop` 3000 Hz, `hfNoise` 0.05, was 0.022). The noise
  was flat up to 24 kHz. These values come from this table, not from the recognisers.
- Not repaired: her vowels have less noise than those of real women (HNR 21.4 dB against 13.4 to 18.8).

## 3. The pulse of noise before /r/ and /l/

**Causes** (one part of the sound switched off at a time, five seeds):

1. **/t/ before /r/ and /t d/ before /l/: the release noise.** The gain of the release noise is fitted to an opening into a vowel, which takes about 5 ms. Before /r/ and /l/ the tongue tip does not go
   away. It moves back along the palate, and the gap stays under 0.1 cm^2 for 15 to 25 ms under full pressure. So the same gain makes 10 to 20 dB more noise.
2. **/th/ before /r/: a false closure.** In the woman, boy and girl the fitted degree of the /th/ constriction (1.00) shuts the tract for 60 to 75 % of the sound: silence, then a release under
   full pressure. A real /th/ has a narrow gap all the time. In the man the gap stays open, but the tip touches the palate for a moment on its way to the /r/ place. The engine takes this as a
   stop and adds a burst.

**Repair** (only before /r l/):

- `relR`, `relL`: lower release gain of /t/ before /r/ in a word (woman 0.2, boy 0.3, girl 0.33), and of /t d/ before /l/ (0.1, 0.15, 0.2). /d/ before /r/ was in range and is not changed.
- `thrDeg` 0.86, `relTHR` 0.15, `rTipWait` 0.04 s: /th/ before /r/ has a gap of about 0.06 cm^2, a weak noise all through, and the tip opens before it moves to the /r/ place.

Limits: `relR` and `relL` are gains, not a new movement. A slower or later movement of the tip did not help for /t/ (three waiting times tested: +5 dB worse in the man).

**Levels**: the largest 1 ms at 2 to 7.5 kHz, dB re the mean vowel power; median over the tokens.

| | /t r/ | /th r/ | /d r/ | /t l/ | /d l/ | not changed: /t/ + vowel | /d/ + vowel |
|---|---|---|---|---|---|---|---|
| three real men (bdl rms aew) | -10.2 to -8.7 | -16.0 to -11.5 | -20.6 to -15.4 | -21.9 to -14.8 | -21.2 to -8.2 | -9.2 to -2.9 | -6.8 to -4.2 |
| four real women (slt clb lnh ljm) | -9.4 to -8.2 | -18.8 to -15.3 | -16.4 to -8.7 | -28.9 to -21.1 | -28.2 to -7.2 | -9.1 to -6.8 | -9.4 to -7.8 |
| woman, before; now | +8.2; **-12.9** | +5.4; **-16.7** | -16.4; -17.9 | +0.1; **-24.9** | +0.2; **-17.0** | +1.2; -4.8 | -6.4; -7.3 |
| boy, before; now | -1.6; **-12.4** | +1.2; **-15.1** | -12.8; -11.6 | -2.5; **-19.1** | +3.0; **-13.5** | -4.8; -4.6 | -6.1; -5.8 |
| girl, before; now | +0.8; **-8.6** | +1.1; **-15.5** | -10.9; -11.0 | -7.1; **-20.7** | -4.1; **-17.2** | -6.5; -5.7 | -10.0; -8.0 |
| man: live; recommended values | -5.2; -9.6 | +1.5; -17.5 | -12.4; -11.6 | -7.3; -19.7 | -3.1; -13.9 | -0.4; -1.1 | -4.7; -5.0 |

- 75 ARCTIC sentences. Before: two seeds. Now and the recommended values: five seeds, so 235 tokens of /t r/, 55 of /th r/, 65 of /t l/ and 15 of /d l/ for each voice. Real speakers: 47, 11, 13 and 3
  tokens each. The real /d l/ values are weak, because each speaker has three tokens.
- /t d/ before a vowel in the boy and the girl: the code does not touch these sounds; the small differences come from the other seeds. In the woman, /t/ before a vowel is 6 dB weaker, because setting U
  lowers her /t/ gain. It is still 2 dB over the loudest woman and in the range of the men.
- /th r/ of the boy is 0.2 dB over the loudest woman, and in the range of the men.
- The largest 30 ms of /t r/ is now 3 to 7 dB under the real speakers (-17 to -21.5 against -14 to -15 dB): our release noise after the repair is short.

**/t r/ by context.** The median over all contexts hides differences, so this table is the better one (`scripts/context.mjs`; five seeds):

| | start of a word ("tree") | after /s/ ("street") | in a word ("country") |
|---|---|---|---|
| three real men | -7.4 to -6.2 | -10.9 to -10.3 | -11.1 to -7.8 |
| four real women | -7.7 to -5.5 | -11.0 to -8.2 | -11.1 to -7.6 |
| woman with P and U as tested; now (F) | -13.1; **-7.0** | -17.9; -13.6 | -19.1; -14.0 |
| boy with P as tested; now (F) | -2.9; **-5.7** | -10.6; -14.4 | -10.3; -14.6 |
| girl (P) | -9.2 | -7.9 | -9.9 |

One gain cannot put all three contexts into the range. The rule was: no context louder than the loudest real speaker. So "street" and "country" are about 3 dB under the quietest real speaker in the woman and the boy.

## 4. Test with sentences

CMU ARCTIC prompts that no file of this repository used, 5 to 14 words, a random draw: 240 for the woman, the first 120 for the boy and the girl. Rule and settings were pushed before the first
score (`research/pulse-20261222/README.md`). Four recognisers, clean and telephone, noise seed 7. Differences in points of word errors, paired by sentence, +- SE (bootstrap over sentences).

| voice, comparison | all | clean | telephone | UTMOS22 | rule | verdict |
|---|---|---|---|---|---|---|
| woman, P - live | -0.97 +- 0.24 | -0.92 +- 0.32 | -1.01 +- 0.33 | -0.010 +- 0.006 | < +1.0 | adopted |
| woman, PR - P | +1.27 +- 0.26 | +0.54 +- 0.26 | +1.99 +- 0.41 | -0.079 +- 0.008 | < +1.0 | failed |
| woman, PU - P | +0.67 +- 0.23 | +0.42 +- 0.27 | +0.92 +- 0.33 | -0.058 +- 0.007 | < +1.0 | adopted |
| woman, PR - live | +0.30 +- 0.29 | -0.37 +- 0.37 | +0.98 +- 0.43 | -0.089 +- 0.009 | reported | |
| woman, PU - live | -0.30 +- 0.30 | -0.49 +- 0.37 | -0.10 +- 0.40 | -0.068 +- 0.008 | < +1.5 | may go live |
| boy, P - live | +0.07 +- 0.16 | +0.05 +- 0.17 | +0.10 +- 0.20 | +0.001 +- 0.002 | < +1.0 | adopted |
| girl, P - live | -0.01 +- 0.10 | -0.02 +- 0.14 | +0.00 +- 0.10 | -0.002 +- 0.002 | < +1.0 | adopted |
| woman, F - PU (F is on master) | +0.07 +- 0.04 | -0.01 +- 0.05 | +0.16 +- 0.06 | +0.001 +- 0.001 | < +1.0 | adopted |
| woman, F - live | -0.22 +- 0.30 | -0.51 +- 0.37 | +0.06 +- 0.41 | -0.067 +- 0.008 | < +1.5 | live |
| boy, F - P (F is on master) | +0.04 +- 0.07 | -0.02 +- 0.07 | +0.10 +- 0.09 | +0.000 +- 0.002 | < +1.0 | live |

- P = pulse and release repaired. PR, PU = P plus the hiss settings R (mean of real women) or U (loudest real woman) of the hiss record.
- No verdict of the first seven lines is nearer to its limit than one SE.
- **F was added after the first seven lines were read**, with its own rule, before any score of F. The levels by context (section 3) showed that `relR` was wrong in two settings: in the woman, U lowers
  the /t/ gain too, so the reduction counted twice; in the boy, the median over all contexts hid a loud /t r/ at the start of a word. F changes only `relR`: 14 of 240 clips of the woman and 6 of 120 of
  the boy. All other clips are byte-identical. So this test can only find a large harm.
- The gain of P comes mostly from one judge: moonshine-base -2.2 +- 0.9 (clean) and -2.5 +- 0.9 (telephone); parakeet-tdt and whisper-small -0.4 to -1.0; hubert-large no change.
- R and U cost the woman +1.74 and +1.11 points on top of the cut pulse (other sentences), +1.27 and +0.67 after the repair. The difference between the two tests is inside the noise.
- The mean of the women (R) is still not reached. Her hiss is at the loud end of real women.

## 5. The man: values for his next fit

His voice on master is not changed. Neutral value, then the recommended value (levels only, no judge score):

| knob | neutral | recommended | effect |
|---|---|---|---|
| `CONS_KNOBS.relR` | 1 | 0.6 | /t r/: -5 to -9.5 dB; his highest quarter of the tokens was +4 dB and more |
| `CONS_KNOBS.relL` | 1 | 0.25 | /t l/: -7 to -20 dB |
| `GESTURE_KNOBS.thrDeg`, `CONS_KNOBS.relTHR`, `GESTURE_KNOBS.rTipWait` | -1, 1, 0 | 0.86, 0.9, 0.04 | /th r/: +1.5 to -17.6 dB |
| `SOURCE_KNOBS.returnRoom` | 0 | 3 | 0.2 % cut periods to 0 |
| `SOURCE_KNOBS.hfTop` | 0 | 3000 | vowels at 12 to 16 kHz: -46.5 to -52.2 dB (limit from two men: -55.6); 8 to 10 kHz: -41.1 to -42.9 (four men: -47.9 or lower). Not sufficient |

## 6. Clipping and the check

The page's own chain (gain 1.2, limiter at -3 dB) in Chromium, 70 sentences, a random noise seed for each sentence (as the page); `research/pulse-20261222/clip.txt`:

| voice | largest raw peak | largest output | clipped sentences of 70 |
|---|---|---|---|
| woman, before | 1.79 | 1.14 | 9 |
| woman, now | 0.59 | 0.86 | 0 |
| boy, now | 0.76 | 0.92 | 0 |
| girl, now | 0.95 | 0.95 | 0 |
| man, not changed | 0.96 | 0.98 | 0 |

One play of each sentence. The smallest raw peak that ever clipped was 0.957, so the man, and possibly the girl, can clip with other seeds. Safari was not tested.

`node geckopeach/tools/check.mjs --only hiss` (about 1 minute) now also looks at /z jh th f/, the 1 ms pulse of /t th/ before /r/ (three noise seeds), Te of every period, and the vowel spectrum
at 5 to 6.5, 8 to 10 and 12 to 16 kHz.

- It has 0 FAIL on the live voices. It fails on the voices of commit 28b6b0b30 (man: hiss; woman: hiss, peak, release, Te, spectrum; boy: hiss, peak, release; girl: hiss, release). It fails when only the man's old /z/ gain (1.12) or only his
  old /th/ gain (1.0) comes back. The /z/ limit has no margin, because the old /z/ gain was only 1 dB over the loudest man in these sentences. Output: `research/pulse-20261222/check-fails.txt`.
- FAULT (known), not FAIL: the man's release, peak, Te and spectrum (section 5); the spectrum of the boy and the girl (section 7).

## 7. Open

0. From the independent check: **our voices release almost every /t d/ at the end of a word before a consonant; the two real speakers mostly do not** (10 to 30 dB). Inferred: this clicking is a part of the machine sound.
   And the voices are too regular: cepstral peak 0.49 to 0.63, against 0.18 to 0.33 in 8 real women. Both belong to the naturalness plan.

1. The owner's ears: nobody listened to the new voices.
2. The man: section 5. His values are not on master.
3. The boy's and girl's vowels at 5 to 16 kHz are 2 to 8 dB over the loudest of ten real women. Their breath noise is flat up to 24 kHz, as the woman's was, but no real child was measured, so there is
   no fair limit. `hfTop` is ready. `check.mjs` prints FAULT for it.
4. **/th/ is a stop in the woman, boy and girl.** Their constriction is shut for 60 to 100 % of the time of each /th/, in all places, not only before /r/ (`scripts/th-shut.mjs`). Here it is repaired only
   before /r/. Before a vowel, the noise gain must fall by about 16 dB at the same time.
5. /t r/ has one gain for all contexts. At the start of a word the woman and the boy are 7 to 9 dB louder than after /s/; real speakers differ by 2 to 4 dB. So "tree" is right and "street" is about 3 dB under the quietest real
   speaker in the woman and the boy. (Inferred cause: at the start of a word the open glottis gives more flow.) A slower release with a longer, weaker noise is the better form.
6. The woman's vowels have too little noise (HNR 21.4 dB, real women 13.4 to 18.8). This was so before the repair (19.3).
7. Not run: `man168`, Safari, real children, other noise seeds in the score test, a listening test.
