# The high sounds, 6 to 12 kHz (started 29 December 2026, 21:32 UTC)

Branch `wip/geckospeach-high`, from `wip/geckospeach-womanfolds` (f145cb600). The independent check in `../woman-repair-20261229/README.md` (section 12) found this fault; its scripts and data come from `wip/geckospeach-woman3`. M measured, R read, I inferred, N not tested. **No person has judged the new forms. Computer scores do not prove a good voice.** No training in this work.

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
S of the teacher af_heart is -9.7 dB against the vowels at 7.5 to 9.5 kHz, that of our trained woman -17 dB, that of the other forms -34 dB (R). The networks learned at 16 kHz, so they know nothing over 8 kHz. The fixed filters hold their value of 8 kHz for all higher frequencies, and the hiss of the mouth has a low-pass at 8.3 kHz. So all our voices of this kind are dull there. **Can a small addition to the engine give the hiss, the bursts and the breath their high part, for the woman and for the man, with no buzz and no sharp S?**

The two teachers (Kokoro, voices af_heart and am_michael) are made at 24 kHz. So they are a reference up to about 11 kHz, and no higher. They are synthetic. Real readers with sound over 8 kHz are not part of this work.

## 2. Plan
1. **Measure** 6 to 12 kHz sound by sound: S Z SH ZH CH JH F V TH DH T D K P HH, vowels, and the silence, for af_heart and am_michael, our woman `air` and our man `present`, on the 20 dev sentences and 60 other sentences.
2. **Repair:** one more noise source in the audio thread for the part over 7 kHz, only for persons with the number `high`. The page gives its loudness each 10 ms. First idea: the picture network already says how loud 40 bands up to 8 kHz must be, at each step. From the bands near 8 kHz and the sound, a few numbers can say how loud the part over 7 kHz is. No pulses go there, only noise, so there is no buzz; in a voiced sound the noise follows the folds.
3. **Levels of single sounds** (`hiss`) for the woman and the man, on the dev sentences.
4. **Test one time** on 30 new texts, `scripts/new-texts.json` (285 words), written before any sound. Then clips.

## 3. Forms
Woman `air` (as in the record of the folds) and `airhigh`. Man `present` (choice B of the folds, as on `snapshots/new-voice-live-4`) and `presenthigh`.

## 4. Measures, forecasts and limits (before any number)
Levels: power of a sound in a band against the mean power of all vowels, each sound against the same sound of the teacher in the same text (af_heart for the woman, am_michael for the man), middle value, dB. Sounds with fewer than 5 examples are named, not judged.

| on the 30 new texts | now (R or forecast I) | forecast after (I) | good enough | stop |
|---|---|---|---|---|
| S, Z, SH, CH, JH, T at 7.5 to 9.5 kHz, against the teacher | woman -7, man -20 | -2 to 2 | each within 4 | one over +6 |
| the same at 9.5 to 11 kHz | woman -20, man -35 | -4 to 2 | each within 5 | one over +6 |
| F, TH, K, P, D, HH in both bands | -20 | -4 to 4 | each within 6 | one over +8 |
| vowels at 7.5 to 11 kHz, against the teacher | -10 to -20 | -5 to 0 | not over +2 | over +4: buzz or hiss |
| part of the power over 7.5 kHz of the vowels that repeats with the pitch | | not more than in the teacher | not more than the teacher + 0.1 | |
| power from 12 to 24 kHz, against the vowels | | under -60 dB | not more than now + 3 dB | |
| silence between words over 7 kHz | | as now | not more than now + 1 dB | |
| levels of all consonants, 0.6 to 11 kHz, loudness with the K filter, against the teacher | woman: SH +2, T -6, DH +4.5 | each within 2 to 3 | each within 4, SH CH S within 3 | one worse by 2 |
| sharp S: loudest 10 ms of S and Z at 5 to 11 kHz against the loudest vowel of the text | | as the teacher | not over the teacher + 2 | over + 4 |
| wrong words, small.en and Parakeet (both hear only to 8 kHz) | | the same | not more than 4 over the old form, each | 8 more |
| UTMOS22 (16 kHz: it does not hear the new part) | | the same | not under the old form by more than 0.1 | |
| likeness of the woman to each of ten ARCTIC readers, three models, with a range (16 kHz) | 0.25 0.34 0.10 | the same | value 0.35 or less; the upper end of the range is named | value over 0.35 |
| clicks; values not finite; largest sample | 0; 0 | 0; 0; under 1 | the same | any |
| work of the audio thread | | +5 % | +15 % | |
| other persons and the old forms | | the same samples | sha256 equal | one different |
| page: all persons, first sound, Stop | | under 200 ms | under 300 ms, no errors | |

**For the ear (I):** the voice gets clearer, more "open"; S becomes sharp instead of dull. Risks: a hiss over the voice, S that hurts, a high part that sounds as a second source beside the voice. No measure here can hear that.

## 5. Clips
`clips/<text>-<form>.mp3`; text = k1 to k6, t1, t6, p1; folds = `breath`; -23 LUFS; mp3, 128 kbit/s if it keeps the range up to 11 kHz, else 160.

**Final clips:** `clips/`, commit 57731b750 (with the repaired folds of section 11; c9bc29217 has them before it), the same names, 128 kbit/s, -23.5 to -23.4 LUFS. The coder changes the bands up to 12 kHz by less than 0.7 dB (M), so 160 is not necessary. `air` and `present` are the sound of the pages of today.
- `airhigh`: more sound over 7 kHz in "s", "z", "t", "k", "f" and the breath; "the" and "this" start softer; last "t" and "p" are stronger.
- `presenthigh`: softer "sh" and "ch"; last "t", "k", "p" are stronger. The rest is as in `present`.

First clips: commit 28a921a66 (forms `scripts/forms-first.json`, not final): `clips-first/`, 128 kbit/s. The coder changes the bands up to 12 kHz by less than 0.6 dB (M).

## 6. The high range before the repair (M; 80 sentences: 20 dev, 60 others)
Middle value over all sounds of a kind, dB against the mean power of the vowels; then our voice less the teacher in the same place. `data/before-woman.json`, `data/before-man.json` have all sounds and bands (`scripts/levels.py`).

| | number | af_heart 7.5-9.5 / 9.5-11 kHz | `air` less af_heart | am_michael 7.5-9.5 / 9.5-11 | `present` less am_michael |
|---|---|---|---|---|---|
| S | 120 | -11.9 / -11.4 | -7.0 / -19.1 | -19.7 / -25.1 | **+3.3 / +1.4** |
| Z | 75 | -11.8 / -12.0 | -8.6 / -20.3 | -21.6 / -29.0 | -0.6 / -0.5 |
| SH | 21 | -17.6 / -25.5 | -3.1 / -2.6 | -24.9 / -26.8 | **+6.3 / +4.4** |
| CH | 11 | -19.4 / -28.1 | -3.1 / -2.7 | -29.9 / -31.2 | **+8.3 / +5.8** |
| JH | 15 | -21.5 / -29.6 | -6.9 / -5.3 | -30.9 / -33.7 | +2.4 / +1.5 |
| F | 40 | -29.4 / -27.6 | -3.6 / -12.7 | -22.5 / -23.6 | -1.0 / -5.4 |
| V | 36 | -34.8 / -32.4 | -6.7 / -16.2 | -27.6 / -29.1 | -3.0 / -5.4 |
| TH | 14 | -31.4 / -33.3 | -4.8 / -12.3 | -24.9 / -24.4 | +0.6 / -5.4 |
| DH | 67 | -35.5 / -37.0 | -9.7 / -17.2 | -35.7 / -38.8 | +0.8 / -1.4 |
| T | 182 | -29.9 / -30.7 | -8.4 / -12.8 | -35.3 / -41.9 | -1.6 / -0.8 |
| K | 73 | -40.2 / -38.7 | -7.8 / -15.5 | -36.8 / -41.1 | -2.1 / -0.6 |
| P | 44 | -40.5 / -42.3 | -4.6 / -10.2 | -37.5 / -42.6 | -0.6 / +2.1 |
| D | 128 | -36.3 / -37.0 | -11.5 / -18.4 | -38.0 / -44.3 | -2.9 / +0.5 |
| HH | 56 | -36.5 / -37.2 | -5.5 / -11.5 | -32.8 / -38.8 | -1.6 / +0.7 |
| vowels | 916 | -37.1 / -33.1 | -13.4 / -23.9 | -30.1 / -37.5 | -6.9 / -1.9 |

**Real readers** (HiFi-TTS, CC BY 4.0, 44.1 kHz, 60 sentences each; `scripts/readers.py`, `data/readers.json`). Other method: S and SH are found by their spectrum, without labels.

| dB, bands 5.5-7.5 / 7.5-9.5 / 9.5-11 kHz | S | SH | vowels |
|---|---|---|---|
| reader 92 (woman) | -13.6 / -15.9 / -20.8 | -15.4 / -24.2 / -30.5 | -37.3 / -40.4 / -43.5 |
| af_heart | -16.0 / **-12.3 / -12.8** | -17.2 / -19.2 / -27.3 | -45.0 / -40.1 / **-36.8** |
| `air` | -15.5 / **-19.7 / -31.9** | -17.3 / -23.3 / -30.8 | -44.3 / **-56.4 / -61.7** |
| reader 6097 (man) | -12.4 / -19.0 / -21.3 | -20.0 / -25.9 / -30.3 | -36.8 / -46.3 / -50.4 |
| reader 9017 (man) | -18.3 / -22.5 / -23.5 | -22.5 / -25.6 / -28.7 | -47.2 / -50.7 / -54.8 |
| am_michael | -9.5 / -18.2 / -22.1 | -12.6 / -21.1 / -25.9 | -31.5 / -32.7 / -40.4 |
| `present` | (his S counts as SH here) | -10.5 / **-16.8 / -23.6** | -31.4 / -38.9 / -41.1 |

1. **The woman is dull over 7.5 kHz in all sounds**, most in S, Z, T, D and the vowels: this is the fault that the check found.
2. **The man is not dull there. My forecast (-20 dB) and the sentence "all our voices of this kind" are wrong for him.** His S is as strong as that of am_michael and stronger than that of two real men. He has the opposite fault: SH and CH are 6 to 8 dB too bright over 7.5 kHz.
3. **af_heart is brighter than the real woman** in S (4 dB at 7.5 to 9.5 kHz, 8 dB over it), and in the vowels over 9.5 kHz (7 dB). So her numbers are the upper limit, not the goal. One real woman is few.
4. Over 12 kHz `air` is under all references, `present` is under the real men in S and 4 to 13 dB over them in the vowels.

## 7. The repair (JavaScript; numbers in the person, `scripts/forms.json`)
- **The noise over 7 kHz** (class `High` in `geckospeach-core.js`): white noise in two bands, 7.3 to 9.3 and 9.3 to 11.2 kHz, added after the filter of the microphone. It goes through the valve of the lips and the tongue, so it has the silence and the burst of a P, T or K, and in a voiced sound it is loudest when the folds are open. No pulse goes there.
- **How loud it is** (`highOf()` in `new-voice.js`): the picture network already says how loud 40 bands up to 7.9 kHz are, each 10 ms. Five parts of this picture and a constant, 6 numbers for each band, give the loudness over 7 kHz. The numbers come from a least-squares fit on 80 sentences of the teacher (`scripts/fit.py`; not a training of a network). Error for sentences that the fit did not see: 5.6 and 7.4 dB for each 10 ms (af_heart), 5.4 and 5.5 dB (am_michael), where the values spread by 20 dB.
- **One correction for each kind of sound**, dB, `high.sounds`, chosen on 80 sentences (20 dev, 60 others) by `scripts/tune.py`. A third number makes all other sound over 8 kHz weaker (for SH and CH of the man).
- **The goal is a little under af_heart** (S: -2 and -4 dB; vowels -4 and -7), because the real woman has less there (section 6). For the man S, Z, HH and the vowels get nothing: they had enough.
- **Levels of single sounds** (`hiss`): the woman: S, Z, D, JH and last T and P stronger. The man: S, SH and CH 1 to 1.5 dB weaker, last T, P, K and D stronger.
- **DH of the woman** (4 dB too strong in all forms before): the noise was not the cause. The vowel after it started 10 ms too early: 11 dB too loud at 10 ms after the middle of the DH. So `hiss` can have two more numbers for the pulses: 11 dB weaker, 10 ms late.

A form without `high` has no new code in its way, and gives the same samples.

## 8. Test on 30 new texts (M)
285 words. No text and no five words in a row are in 53,896 texts of labels, 3,528 texts of ARCTIC, or about 1,700 older test texts and sentences. The numbers of the forms were pushed before the test (2a52a1782).

**One change after the first look:** Z of the man missed its limit (+6.1 dB at 7.5 to 9.5 kHz; the stop value is +6). I had made it 2 dB stronger, and the test showed the opposite need. I took this change back and measured the man again on the same texts; so for his Z the test is not new (`data/test-man-first.json`).

Our sound less the teacher in the same place, dB, old form -> new form (`data/test-woman.json`, `data/test-man.json`; loud = 0.6 to 11 kHz with the K filter):

| | number | woman 7.5-9.5 kHz | woman 9.5-11 kHz | woman loud | man 7.5-9.5 | man 9.5-11 | man loud |
|---|---|---|---|---|---|---|---|
| S | 56 | -5.7 -> **-0.3** | -16.9 -> **-1.6** | -2.7 -> -0.1 | +3.9 -> +2.9 | +2.7 -> +1.7 | +3.2 -> +2.2 |
| Z | 37 | -6.2 -> **+0.2** | -17.4 -> **-0.9** | -3.6 -> +0.5 | +4.2 -> **+4.2** | +3.3 -> +3.3 | +1.6 -> +1.6 |
| SH | 16 | +1.4 -> +3.0 | +0.2 -> +2.4 | +2.7 -> +2.8 | +9.0 -> **+3.3** | +6.4 -> **-0.8** | +3.7 -> +1.3 |
| ZH | 7 | -1.5 -> -0.4 | -2.9 -> -0.6 | +0.9 -> +1.0 | +6.4 -> +2.7 | +7.1 -> +2.0 | +1.4 -> +0.9 |
| CH | 21 | -2.9 -> -1.0 | -2.1 -> -0.2 | +0.4 -> +0.6 | +9.0 -> **+3.3** | +5.5 -> **-2.0** | +2.6 -> +0.4 |
| JH | 11 | -4.7 -> -0.4 | -4.4 -> +0.2 | +0.4 -> +1.3 | +2.3 -> +1.1 | +2.0 -> +0.1 | -1.6 -> -1.7 |
| F | 29 | -0.8 -> +0.4 | -10.3 -> -1.9 | -1.5 -> -0.9 | 0.0 -> +0.4 | -3.5 -> -1.6 | +0.2 -> +0.4 |
| V | 16 | -4.3 -> -1.2 | -14.9 -> -5.1 | -1.0 -> -0.7 | -2.4 -> -2.1 | -5.0 -> -3.0 | -1.6 -> -1.7 |
| TH | 10 | -3.2 -> 0.0 | -10.1 -> -3.1 | -1.2 -> -1.8 | +3.5 -> +3.6 | -0.8 -> +0.2 | +0.2 -> +0.2 |
| DH | 47 | -9.2 -> -1.8 | -16.2 -> -3.3 | +3.2 -> **-1.5** | +0.9 -> +1.1 | +0.2 -> +0.4 | +1.2 -> +1.2 |
| T | 61 | -5.6 -> +0.8 | -9.0 -> -3.2 | 0.0 -> +0.6 | -0.1 -> +1.2 | 0.0 -> +2.3 | +0.7 -> +0.9 |
| T, no vowel after it | 24 | -7.1 -> -0.4 | -15.4 -> -3.8 | -4.8 -> **-2.9** | -3.3 -> +0.8 | -2.7 -> +0.8 | -4.1 -> **-0.6** |
| K | 35 | -3.4 -> +3.4 | -12.7 -> +1.1 | +0.7 -> +0.8 | -0.3 -> +1.3 | 0.0 -> +1.6 | -1.2 -> -0.6 |
| P | 27 | -3.7 -> +0.7 | -9.8 -> +0.1 | -1.2 -> -1.0 | +0.3 -> +0.4 | +4.6 -> +5.4 | -0.4 -> +0.1 |
| D | 30 | -11.1 -> +1.7 | -16.9 -> -3.6 | -1.0 -> -0.5 | -2.1 -> -1.1 | +0.6 -> +1.1 | -0.8 -> -0.8 |
| G | 8 | -11.9 -> -2.3 | -24.6 -> -2.9 | -3.2 -> -2.6 | -4.3 -> -2.4 | -1.1 -> 0.0 | -1.6 -> -1.5 |
| B | 25 | -9.6 -> +0.2 | -15.9 -> -2.8 | +2.7 -> +2.7 | -3.5 -> -2.3 | +3.0 -> +2.8 | +2.4 -> +2.4 |
| HH | 15 | +1.0 -> +3.4 | -4.1 -> +0.9 | +0.4 -> +0.6 | +3.1 -> +3.1 | +6.3 -> +6.4 | +0.8 -> +0.9 |
| vowels | 360 | -11.0 -> **-1.1** | -21.9 -> **-4.8** | +0.1 -> 0.0 | -5.7 -> -5.8 | -0.7 -> -0.7 | +0.4 -> +0.4 |

| other measures (M) | teacher woman | `air` | `airhigh` | teacher man | `present` | `presenthigh` |
|---|---|---|---|---|---|---|
| wrong words of 285, small.en / Parakeet | 3 / 3 | 3 / 2 | 3 / 2 | 3 / 2 | 6 / 4 | 5 / 4 |
| UTMOS22 (standard error 0.04 to 0.05) | - | 4.12 | 4.07 | - | 3.97 | 3.97 |
| highest likeness to one of ten ARCTIC readers, three models | - | 0.25 0.31 0.10 | 0.26 0.31 0.11 | not in the task | - | - |
| its range, 200 random choices of the texts | - | highest end 0.32 | highest end 0.32 | - | - | - |
| likeness to the teacher | 1 | 0.33 0.68 0.28 | 0.33 0.67 0.28 | - | - | - |
| clicks; values not finite | - | 0; 0 | 0; 0 | - | 0; 0 | 0; 0 |
| largest sample (before the gain of the page, 0.62) | - | 0.76 | 0.76 | - | 1.16 | 1.17 |
| loudest 10 ms of S / Z against the teacher, dB | 0 | - | +0.8 / +0.9 | 0 | +2.0 / +0.2 | +1.0 / +0.2 |
| 7.5 to 11 kHz in vowels: the wave repeats with the pitch (white noise gives 0.23) | 0.37 | 0.30 | 0.29 | 0.34 | 0.26 | 0.26 |
| the same: the loudness beats with the pulses (white noise 0.12) | 0.36 | 0.53 | **0.64** | 0.53 | 0.58 | 0.58 |
| audio thread, ms for 1 s of sound, best of 12 | - | 153 | 173 (+13 %) | - | 173 | 186 (+7 %) |

- **Other persons and old forms: the same samples** (M): 216 sounds (`data/same.txt`; sha256 of old and new engine), and `creak` and `air` in the engine of the page (8 sounds).
- **Size of the pieces:** 1, 7, 10 or 50 steps at a time give the same samples at 48, 44.1 and 24 kHz, no value that is not finite (`scripts/pieces.mjs`).
- **The clicks of the teacher** (4 by the same rule) are its own stops; the rule is only a warning.

**Limits of section 4**
- Woman: kept, but for one: the silence between words has 1.7 dB more at 9.5 to 11 kHz than before (limit 1 dB). Its level is about -70 dB against the vowels.
- Man: two misses that the old form also has and that I did not repair: Z +4.2 dB at 7.5 to 9.5 kHz (limit 4) and HH +6.4 dB at 9.5 to 11 kHz (limit 6). Z had one more miss before the change above.
- Not a limit, but a risk: SH of the woman is still the loudest in its peak (+4.7 dB; +4.3 before), and **her new noise beats more with the pulses than in her teacher** (0.64; af_heart 0.36, am_michael 0.53). If a listener hears a rough or buzzing hiss in the vowels, reduce this first: a flatter `open` for the class `High`. (Corrected by the check, section 12: six real women have 0.58 to 1.06 in its measure, `airhigh` 0.93, af_heart 0.52. So this beat is normal and af_heart is the exception.)
- Sounds with few examples: ZH 7, G 8, TH 10, JH 11.

**The forecast was wrong for the man:** I expected him 20 to 35 dB too dull. He was not dull (section 6).

## 9. The live page
`scripts/page.mjs <folder of people-live-5> <new folder>` makes it: the old page with the engine of this branch and two more persons, `airhigh` (chosen at the start) and `presenthigh`: nine persons, no new data file. `airhigh` and `presenthigh` have the numbers of `scripts/forms.json`; the seven old persons keep theirs, but `air` and `creak` sound a little different, because the check of the folds repaired the engine, and `creak` gets its new limit `top`.

Test in Chromium at phone size (`scripts/page-check.mjs`, M): each of the nine persons speaks with each of the four choices of the folds; first sound after 59 to 81 ms (limit 300); Stop gives silence; one load of the files of the woman; no errors. Not tested: a real phone, Safari.

## 10. Open
- Nobody has listened. All values are measures against two computer voices (Kokoro) and three real readers.
- The range over 7 kHz follows a rule with 12 numbers, not a network. Sound of 24 kHz as the goal of a training would be the next step if the ear asks for more.
- Over 11 kHz our "s" goes on weaker, as before; Kokoro has nothing there to compare after 12 kHz.
- `lower`, `higher`, `woman`, `away`, `creak` do not have the repair.

## 11. The repaired folds, and a second test
The independent check of the folds changed the engine while I tested (branch `wip/geckospeach-womanfolds`, commit 5cc4854a5): a number such as `T-` now works only after a vowel, L, R, W or Y ("hat", not "lift"), and the breath at the start of vowels after H, P, T, K is less. My forms had the same two faults, so I merged the repair (a3e6a5d49). The first test (section 8), and the clips of c9bc29217, are the engine before it. On the 80 choice sentences all goals are still met (M), so I changed no number of `scripts/forms.json`.

Second test, written before its first number: the 64 texts of that check (`../woman-folds-20261229/scripts/check/texts.json`, `texts-2.json`), which no step of this work used. Limits as in section 4. Forecast (I): the same picture; T without a vowel after it weaker than in section 8 (about -4 dB), because the T of "lift" gets no help now.

**Results of the second test (M)**, our sound less the teacher, dB, old form -> new form (`data/test2-*.json`):

| | number | woman 7.5-9.5 kHz | woman 9.5-11 kHz | woman loud | man 7.5-9.5 | man 9.5-11 | man loud |
|---|---|---|---|---|---|---|---|
| S | 86 | -8.5 -> -3.0 | -20.6 -> -4.2 | -5.2 -> -2.5 | +2.1 -> +1.1 | +0.5 -> -0.5 | +0.4 -> -0.5 |
| Z | 50 | -9.6 -> -2.6 | -22.2 -> -4.7 | -5.7 -> -2.1 | -1.1 -> -1.1 | -1.0 -> -1.0 | -2.4 -> -2.3 |
| SH | 6 | -4.3 -> -1.7 | -4.4 -> -2.3 | 0.0 -> +0.2 | +5.7 -> 0.0 | +3.3 -> -4.1 | +1.1 -> -1.2 |
| CH | 18 | -5.7 -> -3.8 | -4.2 -> -2.4 | -0.9 -> -0.8 | +5.5 -> -0.5 | +3.8 -> -4.1 | +1.3 -> -1.1 |
| JH | 8 | -7.8 -> -3.6 | -6.8 -> -0.1 | -2.4 -> -1.8 | +2.6 -> +1.4 | +1.6 -> -0.3 | -2.6 -> -2.7 |
| F | 45 | -4.7 -> -2.8 | -13.7 -> -5.8 | -3.7 -> -3.2 | -1.1 -> -0.9 | -5.5 -> -4.2 | -0.1 -> +0.1 |
| TH | 9 | -7.1 -> -4.3 | -15.0 -> **-6.3** | -2.1 -> -2.8 | -1.1 -> -0.9 | -6.1 -> -5.3 | -1.6 -> -1.5 |
| DH | 91 | -10.6 -> -4.1 | -18.2 -> -4.6 | +3.6 -> -1.3 | -1.3 -> -1.0 | -2.6 -> -2.5 | 0.0 -> 0.0 |
| T | 154 | -8.8 -> -2.3 | -13.2 -> **-5.6** | -2.6 -> -2.0 | -2.4 -> -1.0 | -1.4 -> +0.6 | -2.1 -> -1.8 |
| T, no vowel after it | 64 | -9.9 -> -6.1 | -18.8 -> -8.5 | -6.9 -> **-5.7** | -5.8 -> -2.7 | -5.9 -> -2.1 | -6.0 -> **-4.9** |
| K | 57 | -7.8 -> +0.1 | -16.0 -> -0.9 | -3.1 -> -2.8 | -1.0 -> -0.6 | -1.7 -> -1.3 | -1.3 -> -1.2 |
| P | 50 | -6.0 -> 0.0 | -11.0 -> -2.2 | -3.5 -> -3.2 | -0.3 -> 0.0 | +1.3 -> +2.2 | -1.7 -> -1.5 |
| D | 102 | -13.2 -> -4.4 | -21.5 -> **-6.5** | -1.4 -> -0.6 | -3.4 -> -2.4 | +1.0 -> +2.1 | -0.2 -> +0.3 |
| HH | 65 | -3.3 -> +0.4 | -8.0 -> +2.0 | -2.1 -> -2.0 | +0.1 -> +0.1 | +4.1 -> +4.1 | +0.8 -> +0.8 |
| vowels | 825 | -13.8 -> -4.4 | -24.2 -> -7.3 | -0.1 -> -0.2 | -6.7 -> -6.7 | -2.2 -> -2.3 | 0.0 -> 0.0 |

| other measures (M) | `air` | `airhigh` | `present` | `presenthigh` |
|---|---|---|---|---|
| wrong words of 246 (the 24 texts d01 to d24), small.en / Parakeet; af_heart 1 / 1 | 2 / 2 | 3 / 2 | 2 / 2 | 2 / 1 |
| UTMOS22, 64 texts (standard error 0.02 to 0.03) | 4.16 | 4.13 | 3.98 | 3.98 |
| highest likeness to one of ten ARCTIC readers, three models | 0.21 0.32 0.09 | 0.21 0.32 0.09 | - | - |
| highest end of its range | 0.33 | 0.32 | - | - |
| clicks; values not finite; largest sample | 0; 0; 0.67 | 0; 0; 0.67 | 0; 0; 0.71 | 0; 0; 0.71 |

- **Misses, all on the weak side:** woman at 9.5 to 11 kHz: T -5.6 (limit 5), TH -6.3 and D -6.5 (limit 6). T with no vowel after it, woman: -6.1 at 7.5 to 9.5 kHz (limit 4) and -8.5 at 9.5 to 11 kHz (limit 5) (added by the check). **The last T is still 5.7 dB (woman) and 4.9 dB (man) too weak** (limit 4). The rule of the check helps only a T after a vowel; I did not raise it again, because the same check found one that was too loud.
- The silence between words of the woman has again 1.8 dB more at 9.5 to 11 kHz (limit 1), and is there as loud as in af_heart (+0.2).
- In the first 30 texts S and T were 2 to 3 dB nearer to the teacher than here, in the old and the new form alike. So one set of texts can be 3 dB away from another. No sound is too strong by more than 3 dB in this test, but HH of the man at the top (+4.1, as before).
- **Persons without `high`:** 216 sounds in this engine and in the engine of 5cc4854a5 are the same samples (`data/same.txt`).
- **Page made again** with this engine: nine persons, each with four choices of the folds, first sound after 61 to 77 ms, Stop, no errors (`data/test-page.txt`).
- Not measured again with the repaired folds: buzz, thread time, pieces. The repair adds no noise source and no filter.

## 12. Independent check (started 29 December 2026, 22:49 UTC)
Another agent. I had read sections 1 to 11, the scripts and the code of the engine before. No training. **This plan was pushed before the first number of the check.** Own scripts: `scripts/check/`, results: `data/check/`.

**Texts:** 40 new ones, `scripts/check/texts.json`: many S, Z, SH beside vowels and stops, sentences with almost only voice ("My uncle owns eleven yellow umbrellas"), short sentences with pauses, last T and D. Folds `breath`, one time. Voices: `air`, `airhigh`, `present`, `presenthigh`, and af_heart and am_michael in the same texts. Real readers: HiFi-TTS (44.1 kHz) from the local copy.

| question | measure | limit, or forecast (I) |
|---|---|---|
| Test text in a training or in the choice of the numbers? | own program: the 30 texts of section 8, the 64 of section 11 and my 40 against the speech of the networks, the 80 choice sentences, ARCTIC | no equal text; five common words are named |
| Limits changed after numbers? | sections 1 to 4 against their first commit; every value of the tables against the limits, not only the named misses | equal; all misses named |
| Clips from the committed code? | all 36 clips made again | equal byte for byte |
| Level of each sound, 7.5 to 9.5 and 9.5 to 11 kHz, and loudness | own program; middle value and the 95 % value (one loud sound does not move a middle value) | middle as in section 4; 95 % value not over the teacher by +9 dB, and not over the old form in the loudness by more than 2 dB; forecast: S of the woman 2 to 4 dB weak |
| The same against real speech | sentences of HiFi-TTS that our voice says too; times from an alignment of the two sounds (DTW, only under 8 kHz), sound by sound | woman S inside af_heart and reader 92 by 3 dB; named, no limit for the others |
| S that whistles or hurts | narrowest peak in the spectrum of each long S and Z, 4 to 11 kHz, in dB over its neighbours; middle of the energy; loudest 10 ms of S against the loudest vowel | peak not over the teacher's by 3 dB; loudest 10 ms not over the teacher + 2; hole between the old and the new part (6.5 to 8.5 kHz) not deeper than in the teacher by 4 dB |
| Low and high part at the same time | start and end (half of the level) of 7.5 to 11 kHz against 3 to 7 kHz in each S, SH, F and release of T, K | middle value of the difference within 5 ms of the teacher's; 90 % within 20 ms |
| Do the two parts swell together? | correlation of the loudness each 10 ms of the high and the low part inside long S | not under the teacher's by 0.2 |
| Noise that stays on | level at 7.5 to 11 kHz in pauses, in the closure before T, K, P, and in long voiced parts (R, L, W, M, N, vowels), against af_heart | pauses and closures not over the teacher by 3 dB; voiced parts not over +2 dB |
| Buzz or rough hiss in the vowels | own measure of the beat with the pulses at 7.5 to 11 kHz (depth of the loudness over one period, after the noise of the measure is taken away), for each form, the teachers and real readers | not over the largest of the teacher and the readers by 0.1; forecast: `airhigh` misses it |
| Pops | loudest 2 ms over 7 kHz against its 40 ms round it, outside the releases of stops; steps of the shelf `less` | number for 100 s not over the teacher's; 0 clicks |
| Words | small.en, Parakeet, my 40 texts | not over the old form by more than 4 in each |
| UTMOS22 | with standard error | not under the old form by 0.1 |
| Likeness | three models, ten readers, range over texts; my 40, and 40 + 64 + 30 together | value 0.35 or less; the upper end named |
| Other persons | sha256 against the engine of `snapshots/people-live-5` (same samples but for the named repair of the folds) and against the folds branch, with other rates, pitches and folds than in `data/same.txt` | equal |
| Real time on a slow processor | audio thread, ms for one second of speech, with the final engine; page with a processor 4 and 6 times slower | under +15 %; no gap at 4 times |

The first fault that a listener hears, and the smallest next step, come from these numbers only: I cannot hear.

### Results of the check (M if not marked)
**Kept:**
- *Test texts:* no equal text and no five words in a row between the 134 test texts (30, 64, 40) and the 80 choice sentences, 542 sentences of the picture networks, 492 of the mouth network, 885 of ARCTIC, or between the three sets.
- *Limits:* sections 1 to 4 are equal to their first commit (a6b22bfd7, 21:34:46); the first sound file is later. The numbers of the forms changed one time after a test (Z of the man), as section 8 says.
- *Clips:* all 36 made again: equal byte for byte. They are the clips on `snapshots/high-1` (there with other names), and `forms.json` is equal to the persons on `snapshots/people-live-6`. The table of the second test, made again from new sound: no value differs.
- *Whistle:* the highest narrow peak in S and Z is 6.1 and 6.5 dB (af_heart 5.4, 5.9); man 6.3 (am_michael 9.8). *Hole* between the old and the new part: +0.9 dB, so none (af_heart -4.1). Loudest 10 ms of S: +1.2 dB over af_heart, man +2.0 over am_michael (limit 2).
- *Time:* the high and the low part of S, SH, T, K start and end within 0 to 4 ms of each other (`scripts/check/timing.py`); inside S they swell together as in af_heart (correlation 0.55; 0.61). The high part of S begins 10 to 16 ms earlier than in the teacher, in the old forms too (10 to 12 ms).
- *Noise that stays on:* pauses -67.5 dB (af_heart -68.2), closures before T K P -68.5 (-66.4), voiced sounds -43.4 (-36.9).
- *Pops:* 0 in 88 s, each form.
- *Beat of the noise with the pulses at 7.5 to 11 kHz:* `airhigh` 0.93, `air` 0.81; **six real women 0.58 to 1.06**, four real men 0.93 to 1.10; af_heart 0.52. So my forecast (a miss) and the risk of section 8 are wrong: this is how real hiss behaves. Do not make it flatter.
- *Words* (334), small.en / Parakeet: `air` 5 / 1, `airhigh` 5 / 1, `present` 2 / 0, `presenthigh` 2 / 0; af_heart 2 / 0. *UTMOS22:* 4.19, 4.15, 3.96, 3.95 (error 0.03 to 0.04). *Clicks* 0.
- *Likeness* of `airhigh` to the nearest of ten readers (ljm), my 40 texts: 0.25 0.32 0.13, upper end 0.26 0.33 0.15; with the 64 texts: 0.23 0.31 0.11, upper end 0.32.
- *Other persons:* `present`, `lower`, `higher`, `woman`, `away`, four choices of the folds, three pairs of rate and pitch, four texts: 240 sounds equal between the engine of `people-live-5` and of `people-live-6`.
- *Work of the audio thread*, final engine, least of 9 runs: `air` 165, `airhigh` 172 ms for 1 s (+4 %); `present` 181, `presenthigh` 190 (+5 %). So less than section 8 says. A processor 5 times slower than this one cannot keep up with any of these persons, old or new (I).
- *Live page with a slower main thread* (`people-live-6`, a text of 17 s, `data/check/slow.txt`): no wait at 4 times slower; at 6 and 10 times slower `air` and `airhigh` wait for the same time (2 and 14 s; 1.5 and 15 s), `present` too. Chromium does not slow the audio thread.

**Wrong or incomplete:**
1. **The teachers were the only goal for single sounds, and they are not like real readers.** I took ten readers of HiFi-TTS (44.1 kHz; 6 women, 4 men), let our voice say their sentences (151 and 111), and laid both sounds on each other (`scripts/check/real.py`; error of the borders in a test with af_heart: 8 ms). Level against the own vowels, dB: ours (middle of the readers; lowest to highest):

| | n | woman 7.5-9.5 kHz | woman 9.5-11 | woman loud | man 7.5-9.5 | man 9.5-11 | man loud |
|---|---|---|---|---|---|---|---|
| S | 223, 170 | -12 (-15; -22 to -6) | -15 (-20; -32 to -6) | -1 (0; -6 to 8) | -16 (-17; -22 to -13) | -23 (-21; -23 to -20) | **+6 (2; -6 to 4)** |
| SH | 44, 40 | -18 (-27; -28 to -14) | -26 (-34; -40 to -19) | +1 (-2; -3 to 7) | -21 (-27; -31 to -19) | -28 (-35; -39 to -24) | **+5 (2; -4 to 3)** |
| CH | 24, 23 | **-20 (-30; -34 to -26)** | **-28 (-39; -41 to -34)** | **0 (-6; -10 to -1)** | -26 (-30; two readers) | -31 (-40) | +2 (-5) |
| F | 107, 73 | -30 (-31; -43 to -24) | -31 (-33; -47 to -24) | -13 (-15; -26 to -7) | **-23 (-33; -36 to -29)** | -27 (-35; -38 to -27) | **-8 (-16; -17 to -11)** |
| K before a vowel | 82, 56 | -31 (-37; -44 to -28) | -33 (-43; -48 to -31) | -12 (-14; -18 to -7) | **-29 (-42; -45 to -36)** | **-34 (-44; -48 to -40)** | -8 (-10; -15 to -7) |
| T, no vowel after it | 121, 64 | -43 (-41; -53 to -26) | -46 (-47; -59 to -27) | -15 (-16; -24 to -12) | -46 (-47; -57 to -40) | -47 (-55; -58 to -45) | -23 (-21; -24 to -20) |
| HH | 145, 104 | -35 (-38; -49 to -32) | -37 (-50; -58 to -35) | -10 (-11; -15 to -9) | **-34 (-43; -46 to -41)** | **-38 (-49; -54 to -43)** | -9 (-10; -11 to -6) |
| vowels | 1729, 1325 | -41 (-34; -48 to -29) | -41 (-42; -55 to -33) | -2 | **-37 (-42; -44 to -40)** | **-39 (-49; -50 to -47)** | -6 (-3) |

   - **Woman:** S, Z, F, T, K, the breath and the vowels are now inside the range of real women. So the repair is right. CH (and J, one reader only) is stronger than in every reader; SH is 3 dB louder than the middle reader, 9 dB at 7.5 to 11 kHz.
   - **Man: he is too bright, in the old form and in the new.** The vowels, L, N, V, F, K, P, HH have 5 to 14 dB more over 7.5 kHz than in the middle man, most of them more than in any of the four; S is 4 dB, SH 2 dB louder than in the middle one. am_michael has this noise too, so "nothing wrong" against him was no proof. On my 40 texts S is also too loud against am_michael: `present` +4.8, `presenthigh` **+3.8 dB: limit 3 missed** (first test +2.2, second -0.5: three sets of texts, three answers).
   - Last K of the woman is 9 to 13 dB weaker than in the middle woman over 7.5 kHz, a little under the weakest one.
   - Last T: against af_heart -4.4 dB, but against six real women right in the middle. ARCTIC (slt, clb) says too weak. So the fault "last T too weak" depends on the reader; do not raise it more.
2. **Over 11.3 kHz the woman still ends like a wall:** S at 12 to 20 kHz -40 dB; six women -33 to -12. The man -32; four men -28 to -22. Kokoro cannot show it, because it ends at 12 kHz. A young ear can hear this (I).
3. My 95 % limit is missed: single last T, K, D, P and HH of the woman are 13 to 20 dB over af_heart at 7.5 to 11 kHz. These are places where af_heart has almost no release; The loudness of the loudest last T is +9.4 dB (`air` +6.5: my limit of 2 dB more is missed too). T of "street" (v26) is the largest: +9.6 dB.
4. SH: the two parts swell less together than in af_heart (0.39; 0.71; 11 sounds). `air` had 0.3.

**The first fault that a listener hears (I, from the numbers; nobody has listened):**
- **Woman (`airhigh`): "ch", "j" and "sh" are too strong and sharp** ("chair", "judge", "she") beside a now normal "s".
- **Man (`presenthigh`): "s", "sh" and "f" are too loud, and a hiss lies over the whole voice.** It is not new: `present` has it too, and more in "sh".

### The smallest next step (trial, no training)
`scripts/check/trial-forms.json`, only numbers of the person, chosen by hand from the table above. `womantrial`: SH and CH 2 to 2.5 dB weaker, J 2, and 3 to 4 dB less over 8 kHz in them. `mantrial`: S 2.5 dB weaker, SH and CH 2, F 4, V and TH 3, and 6 dB less over 8 kHz in all sounds but S, Z, SH, CH, J.

| | `airhigh` | `womantrial` | | `presenthigh` | `mantrial` |
|---|---|---|---|---|---|
| SH / CH / JH loud, against af_heart (40 texts) | +2.7 / +0.6 / 0.0 | +1.2 / -0.9 / -1.4 | S / SH / F loud, against am_michael | +3.8 / +2.0 / +0.4 | +1.4 / +0.1 / -3.6 |
| the same against the middle woman | +3.0 / +5.5 / +8.2 | +1.7 / +3.8 / +6.7 | the same against the middle man | +4.0 / +2.4 / +8.6 | +1.8 / +0.4 / +4.5 |
| | | | vowels at 7.5-9.5 / 9.5-11 kHz, against the middle man | +6 / +10 | +2 / +6 |
| wrong words of 334 | 5 / 1 | 5 / 1 | | 2 / 0 | 2 / 0 |

Clips of the trial: `clips-trial/`, 18 files, same texts, loudness and coder. **Next: the owner hears k5 and p1 as `presenthigh` and `mantrial`, then k5 and k2 as `airhigh` and `womantrial`.** If he prefers the trial, give it a test on new texts with real readers (not only Kokoro) as the goal. The trial is not a finished form: its numbers come from the same readers that show its effect.

**Repaired by the check:** only the record and the skill: the beat (section 8), the last T in the high bands (section 11, a miss that had no name), the real readers. No number of a form, no code of the engine and no clip of `clips/` changed.
**Not tested:** a person's ear; a real phone; Safari; a slow audio thread (Chromium cannot slow it); the folds C and D of the new forms; more than one reader for J; sound over 12 kHz against a teacher.
