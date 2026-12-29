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
**The two other forms, `mix` and `body`, commit 39bdab372.** `scripts/forms.json` has their numbers.

## 6. Result of the training (M)
One run, 25 minutes, 7318 steps, 492 sentences (24.5 minutes of speech); 20 sentences kept out. No text of a test is in it (`scripts/no-test-text.py`, 95 texts: nothing in common).

| sentences that it never saw | step 250 | step 1000 | end | forecast | limit |
|---|---|---|---|---|---|
| error of the picture, dB | 4.06 | 3.72 | **3.69** | 3.9 | 4.2 kept |
| movement against hers | 0.95 | 0.97 | 0.98 | 0.95 | 0.90 kept |

In the sentences of the training the error is 2.2 dB, and from step 750 (2 minutes) it falls no more in new sentences. So more time gives nothing; more speech of af_heart can (I).

**What is lost between "the engine hears her" and text to speech** (15 listening texts, her times, engine of the page, distance to her own sound; `scripts/chain.py`, `data/chain.json`; standard error 0.06 to 0.13):

| | `vowels` | `picture` | `mix` | `body` |
|---|---|---|---|---|
| her own sound, pulses of the recording | 5.61 | **3.06** (Python 2.79, R) | N | N |
| her own sound, pulses by rule | N | 3.24 | N | 5.22 |
| picture from the text (T), pulses by rule = text to speech at her times | 7.16 | **3.91** (forecast 3.7, limit 4.0) | 5.12 | 5.88 |

So of 3.9 dB, 3.1 is the mouth, the tube and the folds, 0.2 the rule for the pulses, and 0.7 the picture network. The mouth is now the largest part. `mix` and `body` are farther away because they must be another person.

## 7. Results on the 30 texts (folds `soft`), M

| | `vowels` | `picture` | `mix` | `body` | reference | limit |
|---|---|---|---|---|---|---|
| **likeness to clb** (ResNet34, TitaNet, ERes2Net) | 0.04 0.14 -0.02 | 0.50 0.62 0.43 | 0.30 0.38 0.21 | **0.15 0.26 0.07** | af_heart 0.13 0.25 -0.01 | 0.35 |
| likeness to slt | -0.08 0.11 -0.09 | 0.11 0.29 0.05 | 0.23 0.40 0.20 | 0.05 0.30 -0.02 | af_heart 0.25 0.35 0.26 | 0.35 |
| highest of the ten ARCTIC speakers | 0.20 0.25 0.19 | 0.50 0.62 0.43 (clb) | 0.43 0.45 0.41 (ljm) | **0.21 0.30 0.16** | af_heart 0.29 0.49 0.26 | 0.35: only `vowels` and `body` keep it |
| likeness to af_heart | 0.03 0.17 -0.02 | 0.31 0.40 0.19 | 0.41 0.56 0.38 | 0.04 0.45 -0.05 | two different women: up to 0.53 0.52 0.45 | `mix` is over it in TitaNet |
| likeness to am_michael | 0.11 0.32 0.12 | 0.06 0.14 0.08 | 0.03 0.09 0.02 | 0.05 0.09 0.01 | | |
| women less men | 0.04 0.01 0.03 | 0.24 0.19 0.20 | 0.23 0.18 0.20 | 0.17 0.09 0.17 | af_heart 0.14 0.10 0.05 | 0.08 0.06 0.03: the three new forms keep it |
| F1, F2, F3: error against the mean of slt and clb, % | 6.2 8.2 2.1 | 13.7 7.7 5.7 | 13.7 8.1 3.3 | 19.6 **9.2** 9.4 | af_heart 14.4 9.1 2.8 | F2 9: **`body` misses it by 0.2** |
| middle of all formants against slt and clb, F1 to F4 | 0.97 0.96 1.00 1.00 | 1.03 0.96 0.94 0.97 | 1.03 1.02 1.02 0.98 | 1.15 1.08 1.09 1.10 | af_heart 1.11 1.01 1.01 1.03 | |
| colour, 14 bands, difference from slt and clb, dB | 1.8 | 1.4 | **3.3** | **3.0** | af_heart 1.8 | 2.5: **`mix` and `body` miss it** |
| wrong words of 430: small.en / Parakeet | 23 / 15 | **17** / 15 | 19 / 15 | 18 / 14 | | 27 / 19 kept |
| median pitch, Hz; spread, semitones | 194; 3.09 | 192; 3.39 | 192; 3.42 | 186; 3.45 | af_heart 193; 3.29 | |
| melody against af_heart, semitones | 1.82 | 1.84 | 1.86 | 1.85 | | kept |
| fall at the end; error of it, semitones | -3.3; 1.8 | -5.4; 3.1 | -5.2; 3.0 | -5.3; 3.2 | af_heart -2.6 | **not within 0.1 of `vowels`** |
| times: error of ln length | 0.133 | 0.133 | 0.133 | 0.133 | | kept |
| clicks; values not finite | 0; 0 | 0; 0 | 0; 0 | 0; 0 | | kept |
| loudness before `gain`, LUFS | -23.7 | -24.4 | -24.8 | -16.6 | | the clips are all -23.5 to -23.4 after the coder |

*Fall at the end:* the melody is the same (checked in two texts, all values of `folds`: equal within the measure). The new forms keep the voice about 20 to 70 ms longer at the end, where the melody is lowest, and the measure reads it there. How it sounds: N.

### What moved her away from clb (dev sentences; `data/sweeps.json`, 63 trials)
1. **The mix alone is not enough.** Half slt, half clb, plus 0.4 of the difference bdl minus rms: clb 0.62 -> 0.37 in TitaNet, F2 stays good (5.5 %). And she is near to another reader, ljm (0.43 in all three models), and to af_heart (0.55). *(Corrected by the check: "then" was wrong. `picture`, which is clb only, already has 0.49 0.43 0.43 to ljm. The mix did not bring her there; it did not take her away.)*
2. **The shorter tube did the rest:** length 0.93 (34 sections) together with the mix: highest 0.31. At 0.945 (35 sections) TitaNet still has 0.38 to 0.45 to slt. One section makes the step.
3. The price is the size: all formants go 7 to 10 % up. She sounds like a smaller person (I). Without this common factor the error of F2 is 8.0 % (`mix` 7.7, `picture` 6.7, af_heart 8.7); I calculated this after the result, so it is not a limit.
4. Wide larynx (1.7) and shorter throat (0.95) bring F2 back by about 2 points. Pitch 1.72 in place of 1.78 changes the likeness by 0.01.
5. **It is not the microphone.** The constant filters of the women only (`w2W`, `w2S`) in place of the mix with men: the same likeness within 0.01. So the likeness goes away through mouth, tube and folds.
6. **Colour:** `mix` and `body` have 5 dB too much over 3 kHz and 3 to 6 dB too little at 0.5 to 1.5 kHz. Less of bdl minus rms (0.25 in place of 0.4) gives about 2.0 dB (trial `r`), with 0.33 to slt; a fixed filter (`w2C`) gives 1.85 dB, but F1 then reads 19 % wrong. Not used: my two forms were made, and I had seen the 30 texts.

## 8. Does a form keep the limits? The page
**No form keeps all limits.** `picture`: too near to clb, never as a product voice. `mix`: too near to ljm and, in one model, to af_heart. **`body` keeps all limits of the identity and of the words, but misses F2 by 0.2 points and colour by 0.5 dB.** No stop limit is reached. So Person "Woman" on the page is still `vowels`; I did not change it.
In my order (I, from numbers, no ear): `body` for the page after the owner hears it; `picture` shows how good this way can be.

What the page needs for `body` (15 minutes; I tried it in a copy outside the repository):
1. `python3 research/woman-picture-20261229/scripts/make.py research/woman-picture-20261229/scripts/forms.json <folder> body`, then copy `new-voice-body.json` and `.bin` over `data/new-voice-woman.json` and `.bin`. They hold her rhythm, picture and mouth. The other persons and the dictionary stay in the old files.
2. `PEOPLE.woman` in `new-voice.js`: `{ rhythm: 'woman', length: 0.93, throat: 0.95, larynx: 1.7, pitch: 1.72, soft: 3, gain: -7.1 }`; no `back`, no `colour`.
3. `tools/make-new-voice-data.py` must then make these files, a new `?v=`, and the text of the page about the networks and the size (0.25 MB is written there).

| | today's woman | `body` | limit |
|---|---|---|---|
| more files, only for her (M) | 0.31 MB | 1.79 MB, 1.50 MB with gzip | 2.5 MB kept |
| networks until the first piece of sound, Node, middle of 15 (M; `scripts/speed.mjs`) | 61 ms | 59 ms | |
| to read the files (M, Node) | | 150 ms, one time | |
| first sound on the page, this machine (M): text there before / press at once | 60 to 69 / 173 to 187 ms | 59 to 75 / 132 to 197 ms; all people-page checks pass in the copy | 300 ms kept |

**Engine:** `new-voice.js` now takes own networks, own tube and own pulse numbers from the file of a person (`others`). Checked (M): 180 sounds of the other persons and 40 of today's woman are sample for sample the same as in f75c32abc. The new mark is `?v=20261229woman2`. Page checks: new-voice-live, new-voice-people, homepage, sound lab and compact engine all pass; `a11y-check.mjs` has only the two old failures of `progress.html`. `new-voice-check.mjs` (needs a Python reference file) was not run.

## 9. Open
1. **The ear.** Nobody has heard these forms with a judgement. The first question: is `body` a woman, and does she sound too small or too bright?
2. The colour and F2 of `body` (section 7, point 6): start from trial `r`, choose on the dev sentences, and measure on texts that this work did not use.
3. The mouth is the largest loss (3.1 of 3.9 dB). `hear-0` never heard af_heart. A training of it needs the owner's agreement.
4. The folds are still more regular than hers.
5. The speaker models compare with ten readers of ARCTIC only. They cannot say that nobody has this voice.
6. SH in `body` is much too strong (found by the check, section 10).

## 10. Independent check (started 29 December 2026, 18:35 UTC)
Another agent, own scripts. This plan was pushed before the first number of the check. No training. I had read all numbers of sections 6 to 8 before.

| question | measure | limit, or forecast (I) |
|---|---|---|
| Is a test text in the training? | own program: the 95 texts of this work, the 30 other texts of the earlier check, the 20 kept-out sentences, against the 492 sentences; and against all texts that the start network (14 hours of am_michael) could see | no equal text, no five words in a row |
| Do clips and data come from the committed code and weights? | the data files and the 36 clips made again in a new folder, from the branch only | equal byte for byte |
| Is it text to speech? | list of all files that Node opens for a new text that no test has; search in code and data for a sound, a label or a weight of Kokoro | only files of the page and of the form |
| Were limits changed after numbers? | sections 1 to 4 against d1e548072; times of the commits against the times of the first files with numbers | equal |
| Is the likeness fair? (a) The clips have `breath`, the tables have `soft` | likeness of 30 other texts with `breath` | `body` 0.35 or less to all ten; forecast: yes, highest 0.33 |
| (b) Does `body` pass only because its sound colour is wrong? | the long-time spectrum of each form made equal to that of af_heart with a fixed filter, then the likeness again | forecast: changes of 0.05 or less. Over 0.35: the pass depends on the colour fault, and the planned repair of the colour can bring her back to a real reader |
| (c) How sure is a value? | 200 random choices of the 30 texts, 90 % range | a limit is kept only if the upper end is under 0.35; else "not sure" |
| (d) Did the mix bring her near to ljm (section 7)? | `picture` against `mix`, the same measure | already in `data/likeness.json`: `picture` has 0.49 0.43 0.43 to ljm, `mix` 0.43 0.45 0.41. So I expect that this cause is wrong |
| Faults that a listener can hear | (a) level of S, SH, F, TH and of T, K against the vowels, against af_heart; (b) steps of more than 4 semitones in 30 ms, from the closings of the folds; (c) harmonics to noise and the regularity of the folds; (d) fall at the end from the plan of both voices; (e) clicks, loudness, values that are not finite, for `breath` and `full` and both ends of the sliders; (f) distance between the back vowels | (a) within 3 dB of af_heart; forecast: S of `body` too strong by 4 dB; (b) not more than `vowels` plus 5; (d) forecast: the difference between the forms is under 0.1 semitone; (e) 0 clicks, all finite; (f) not under `vowels` (2.3 Bark) |
| Wrong words | 30 other texts of the earlier check, 255 words, `breath`, two recognisers | not more than 4 over `vowels` |
| Engine | sha256 of the present, lower, higher and today's woman against f75c32abc, other texts, four values of `folds`, ends of the sliders | all equal |
| Page | new-voice-page-check on this branch; the page with `body` in a copy | passes |

### Results of the check (M if not marked)
**Kept:**
- *Test texts:* no equal text and not even four words in a row between the 492 sentences and the 95 texts, the 30 other texts or the 20 kept-out sentences. In the 50,562 sentences from which the start network (am_michael) could get its speech there is also no equal text, but one common phrase is there ("Thames flows through Oxford, Reading and", text a10). It is of no weight.
- *Clips and data:* data files and all 36 clips made again from the branch: equal byte for byte. The 120 sounds of the tables too. `hear-0-leg2.npz` is the file of `ml/geckospeach-results`; `t-heart.npz` is the result of the one run.
- *Text to speech:* for a new text Node opens only the code, `words.txt`, the data files of the page and the two files of the form. No sound, label or weight of Kokoro. (The networks learned from Kokoro's sound; this is said in the files.)
- *Limits:* sections 1 to 4 are equal to d1e548072, but for the start time in the title. First file with a number: 17:09 UTC, after the plan (17:00).
- *Engine:* 216 sha256 sums equal to f75c32abc (present, lower, higher, today's woman; 9 other texts, four values of `folds`, ends of the sliders). `make-new-voice-data.py` still makes the same data files.
- *Pages:* new-voice-live and new-voice-people pass, also with `body` in a copy (first sound 68 to 74 ms, at once 131 to 145 ms). One earlier run had one press of five at 326 ms (limit 300) while the word test used the processor; the next run had 165 to 205 ms.
- *Clicks 0, all finite:* 168 sounds, `none`, `breath`, `full`, ends of both sliders. *Melody:* no step over 4 semitones in 30 ms in the plan; Praat finds 0, 1, 2 and 1.
- *Fall at the end:* the plan of all forms is equal (difference 0.03 semitone). The end is lower than the measure says for af_heart, because Kokoro marks her last creaking sound as "no voice". So the miss of this limit is a fault of the measure, not of the voice.
- *Words, 30 other texts, 255 words, Whisper / Parakeet:* `vowels` 2 / 5, `picture` 0 / 2, `mix` 2 / 1, `body` 2 / 1, af_heart 0 / 0.
- *Back vowels, mean distance:* `vowels` 2.0, `picture` 1.9, `mix` 1.9, `body` 2.2 Bark, af_heart 3.1. `body` is not worse than today, but all are less clear than af_heart.
- *Not a buzz that is stronger than before (M, but no ear):* harmonics to noise 17.1 / 17.2 / 14.4 / 15.6 dB (af_heart 12.8), change of the period 1.1 / 1.1 / 1.2 / 1.3 % (af_heart 2.2). All forms stay more regular than she.

**Wrong or incomplete:**
1. **SH in `body` is much too strong. The record did not say it.** Level against the vowels, 1 to 7.5 kHz, 50 of the texts and more (`scripts/hiss.py`; S 89, SH 20 sounds; slt and clb from their recordings):

| dB | slt | clb | af_heart | `vowels` | `picture` | `mix` | `body` |
|---|---|---|---|---|---|---|---|
| S | -12.4 | -14.2 | -12.3 | -9.7 | -10.0 | **-5.8** | -13.5 |
| SH | -12.0 | -9.1 | -5.6 | -5.6 | -5.9 | -1.4 | **+1.0** |
| SH over S | 0.4 | 5.1 | 6.7 | 4.1 | 4.2 | 4.3 | **14.5** |

   So SH is 7 dB stronger than that of af_heart and 14 dB stronger than S. Listen to "She" at the start of `k5-body`. My forecast (S too strong) was wrong for `body`; it is right for `mix`: all its hisses are 4 to 6 dB too strong. This is a part of the "too bright" of section 7.
   One number at a time: the mix makes SH stronger by 4.5 dB, the length 0.93 by 3 more; the wide larynx makes the *vowels* 6 dB louder, so all hisses are weaker against them. This repairs S by accident, not SH. A narrower larynx is no repair (S -5.7, SH +4.4 at 1.0).
2. **The cause for ljm was wrong** (section 7, point 1, and the skill; both corrected). Look at the start before you give a change the blame.
3. **The likeness of `body` is at the limit, not clearly under it.** With `breath` (the folds of the clips and of the page) and 30 other texts: highest 0.20, **0.34 (slt, TitaNet)**, 0.14; 90 % range in TitaNet 0.32 to 0.36, 14 of 100 choices of the texts are over 0.35. By my rule this is "not sure". In the texts of the tables: 0.28 to 0.31, clearly kept.
   `mix` is also near to slt there (0.44 in TitaNet).
   The colour fault does not help her: with the spectrum made equal to that of af_heart the values change by 0.04 or less. So the colour can be repaired without new nearness (I).
   The measure is hard: af_heart, whom Kokoro made, has 0.48 to ljm. The value 0.35 is a careful choice and not a proof in either direction.
4. **The miss of F2 by 0.2 points has no meaning:** af_heart herself has 9.1, so she misses the limit of 9 too. The miss of the colour (3.0 dB, limit 2.5) stays.

**Repaired by the check:** the wrong sentence about ljm here and in the skill; nothing in the voice, because a new voice needs a new choice and new test texts.

**Next step that I recommend:**
1. The owner hears `k1` and `k5` as `vowels`, `picture`, `body` (6 clips, one minute). `picture` answers: is this way right? `body` answers: may she be this small person? No cost.
2. If yes: repair `body` with no training: one number for the hiss of SH, CH, ZH, JH (about -7 dB), and less of bdl minus rms (trial `r`). Choose on the dev sentences, then 30 new texts (this check used up the 30 others). About 45 minutes of machine work (I).
3. If `picture` sounds like a machine: more work on `body` is useless. Then the mouth must learn from af_heart, which needs the owner's agreement: 25 minutes for the small try (R, `../woman-20261229/README.md`, section 10).

**Not tested:** a person's ear, Safari, an iPhone, a screen reader, readers other than the ten.
