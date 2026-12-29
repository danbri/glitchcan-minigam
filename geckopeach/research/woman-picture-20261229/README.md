# The woman gets her own sound picture (started 29 December 2026, 17:00 UTC)

Branch `wip/geckospeach-woman2`, from `wip/geckospeach-woman` (f75c32abc). M measured, R read, I inferred, N not tested. **No person has judged these voices. Computer scores do not prove a good voice.**

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
The way from text to sound has three networks: times and melody -> picture of the sound (40 bands, each 10 ms) -> movements of the mouth. The woman of `../woman-20261229/` has her own times and melody (from Kokoro's synthetic woman af_heart, Apache 2.0). Her picture and her mouth come from the synthetic man am_michael.
The check of that work (section 11 there) found that the mouth network `hear-0` (it learned from several real speakers), with the condition "speaker clb" and a tube of 39 sections, makes good vowels when it hears af_heart's own sound (R: 2.79 dB, F2 error 5.5 %). So text to speech needs a picture network of a woman. This work trains it.

## 2. Plan
1. **Speech:** about 24 minutes of af_heart, made here with Kokoro from the labels of the rhythm training (branch `ml/geckospeach-labels`; sentences of Common Voice, CC0). A script checks that no text of a test and no listening text is in it. More sentences (ids `h`) are kept out of the training to measure the error.
2. **The one training:** the picture network T (`../text-20261229/scripts/tnet.py`), start `tmove-14h.npz` (am_michael), 24 minutes of speech, one run, one seed, 25 minutes of time (limit of the task: 60). Same cost as his (`--move 0.25`), half of his learning rate. No second run, whatever the result is.
   T sees her melody at his middle pitch (10.0 semitones lower), as the page does it.
3. **Mouth:** `hear-0`, part 2, unchanged. **Voice:** engine of the page (`new-voice.js`), not the Python copy, with `folds` = `breath` for the clips and `soft` for the tables, as before.
4. **Another person than clb** (a real reader of CMU ARCTIC): at most two more forms, by conditions and by the body. The numbers are chosen on the 20 dev sentences.

## 3. Forms
| form | picture | mouth | person |
|---|---|---|---|
| `vowels` | am_michael | am_michael (`hear2`) | the woman of today, for comparison |
| `picture` | **af_heart** | `hear-0` as clb | tube of 39 sections, no rule for the vowels, no colour filter. **Only to decide, not a product voice: too near to clb (expected)** |
| `mix` | af_heart | `hear-0`, a mix of the conditions of slt, clb and their copies with other lengths | the body as the mix needs it |
| `body` | af_heart | the better of the two above | also length, throat, larynx, softness of the folds and pitch as in `PEOPLE` |

The dev sentences are `../text-20261229/scripts/dev.json`. The tables use the 30 texts of `../newlive-20261229/texts.json`. The nine listening texts choose nothing.

## 4. Measures, forecasts and limits (before any number)
Methods: the scripts of `../identity-20261229/`, `../woman-20261229/` and `../text-20261229/`. "Highest of two different women" = the highest likeness of two of the five ARCTIC women: 0.53, 0.52, 0.45 (R).

| | forecast (I) | good enough | stop |
|---|---|---|---|
| T, sentences that it never saw: error of the picture | 3.9 dB (his after 14 h: 3.4; after 24 min from zero: 4.2), movement 0.95 | 4.2 or less, movement 0.90 or more | over 5.0: no clips |
| distance to af_heart, 15 listening texts: her own sound, pulses of the recording | 2.79 (R) | | |
| the same, pulses by rule | 3.2 dB | | |
| picture from text (T), her times, pulses by rule | 3.7 dB | 4.0 or less | over 5.0 |
| `picture`: F1, F2, F3 against the mean of slt and clb, % (`vowels` 6.2 8.2 2.1; af_heart 14.4 9.1 2.8) | 9, 7, 3 | F2 9 or less, F1 not over af_heart's | F2 over 13 |
| `picture`: likeness to clb, three models | 0.48 0.62 0.45 | for the page: 0.35 or less | |
| likeness, women less men (`vowels` 0.04 0.01 0.03; af_heart 0.14 0.10 0.05) | 0.16 0.13 0.11 | 0.08 0.06 0.03 or more | not over `vowels` |
| **`mix` or `body`: likeness to each of the ten ARCTIC speakers** | 0.35 0.50 0.35: the limit is missed in TitaNet | 0.35 or less in all three models | over the highest of two different women in one model |
| `mix` or `body`: likeness to af_heart | 0.35 0.45 0.25 | not over the highest of two different women | over it in two models |
| price of the way from clb: F2; words | 2 points; 3 words | F2 9 % or less; not more than 4 over `vowels` | F2 over 13 %; 13 more words |
| wrong words of 430, Whisper small.en / Parakeet (`vowels` 23 / 15) | 16 / 14 | 27 / 19 | 36 / 28 |
| melody and times against af_heart | as `vowels` (same network) | within 0.1 of `vowels` | |
| colour, 14 bands, against slt and clb (`vowels` 1.8 dB) | 2.0 | 2.5 | |
| clicks; values not finite | 0; 0 | 0; 0 | any |
| loudness of the clips | -23 LUFS | within 0.5 | |
| other persons of the page: samples | equal | all sha256 equal | one is different |
| page: more data, only for the woman | 2.1 MB, 1.8 MB with gzip | under 2.5 MB | |
| page: first sound | as today, under 300 ms | | |

TitaNet gives higher values than the other two: af_heart herself, another person, has 0.49 to her nearest ARCTIC woman (R, `../woman-20261229/`). So 0.35 in TitaNet is a hard limit. I do not change it.
My forecast for the ear (I): `picture` sounds clearly more like a woman than `vowels`, with a small roughness of the picture; the voice is still too regular.

## 5. Clips
`clips/<text>-<form>.mp3`; text = k1 to k6, t1, t6, p1; form = section 3; `folds` = `breath`; -23 LUFS before the mp3 coder. `vowels` is byte for byte the clip of `../woman-20261229/clips/`.
**First clips: `picture` beside `vowels`, commit b9ac68208** (branch `wip/geckospeach-woman2`). This is text to speech: no sound, label or weight of Kokoro is in the path. `picture` is only to decide: it is too near to the real reader clb (section 7).
**The two other forms, `mix` and `body`, commit CLIPCOMMIT.** `scripts/forms.json` has their numbers.
