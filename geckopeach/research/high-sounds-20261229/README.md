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
