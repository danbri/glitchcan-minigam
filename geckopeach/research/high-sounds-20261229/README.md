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
