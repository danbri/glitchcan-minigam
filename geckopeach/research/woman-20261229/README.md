# A melody and rhythm of her own for the woman (started 29 December 2026, 15:10 UTC)

Branch `wip/geckospeach-woman`, from `wip/geckospeach-identity` (bfc053aa0). M measured, R read, I inferred, N not tested. **No person has judged these voices. Computer scores do not prove a good voice.** No training in this work.

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
The woman of `../identity-20261229/README.md` has the body of a woman, but the times, the melody and the movements of the synthetic man am_michael. Does she become better with times and melody that a small network learned from Kokoro's synthetic woman af_heart (Kokoro-82M, Apache 2.0)?
The network exists: `../training-20261228/net/rhythm-g96heart-1-leg3.json` (50,562 sentences, 31.6 hours, no text of a listening test).

## 2. What the other networks must see (plan)
The picture network and the mouth network learned from am_michael only: his times, and his pitch round 98 Hz. So:
- the folds get her melody, at her pitch;
- the networks see the **same melody, moved to his middle pitch**. If her range is larger than his, it is also made smaller, to his range. His and her ranges come from the labels of the training (af_heart and am_michael, other sentences than the tests);
- the times, pauses and the loudness of the vowels are hers. The usual loudness of each kind of vowel stays his, because the networks know only his;
- the other three persons do not change.

I test the other ways on the 20 dev sentences: the networks see her real pitch; her melody only moved; moved and made smaller; his own melody at her times (then the folds alone have her melody). Measure for the choice: loudness against the present woman, F1 to F3, and how far the pictures are from those with an input that he could have said.

## 3. Forms (three at most)
| form | what |
|---|---|
| `today` | the woman of the identity record |
| `melody` | the same body, times and melody from af_heart |
| `vowels` | `melody`, and a rule for the back and central vowels: the tongue farther to the front, or the lips more open, only as much as F2 of slt and clb (mean of both) asks for. If a wrong colour stays after that, a gentle fixed filter (at most 3 dB). Built only if the cause can be measured |

The numbers of the rule are chosen on the 20 dev sentences (`../text-20261229/scripts/dev.json`). The tables use the 30 texts of the live record. The nine listening texts choose nothing.

## 4. Measures, forecasts and limits (before any number)
Methods: `../identity-20261229/scripts/` (formants, pitch, colour, likeness, words). New: times and melody against af_heart, who says the same texts (Kokoro on this machine, only as a reference).

| | forecast (I) | good enough | stop |
|---|---|---|---|
| present, lower, higher: samples against bfc053aa0 | all sha256 equal | all equal | one is different |
| median pitch | 190 Hz | 180 to 215 Hz | |
| spread of the melody, semitones | 2.6. af_heart is probably livelier than slt and clb (1.9) | within 0.4 of af_heart herself on the same texts | over 3.5 |
| fall at the end of a statement (last 0.2 s with voice against the middle of the sentence) | within 1 semitone of af_heart | within 1.5 | she rises where af_heart falls in more than 4 of 30 texts |
| times: error of ln length of each sound against af_heart, one common factor taken away | 0.17, today's woman 0.24 | smaller than today's woman | not smaller |
| length of all speech against af_heart | 1.00 | 0.95 to 1.05 | |
| F2 against the mean of slt and clb, mean size over the vowels (today 14.6 %) | `melody` 14, `vowels` 8 | `vowels` 9 % or less, F1 and F3 not worse by more than 1 point | `vowels` over 12 %: the form is dropped |
| likeness: mean to the women less mean to the men (today 0.06, 0.02, 0.02) | +0.02 more | higher than today in all three models | lower in all three |
| likeness to am_michael (today 0.12, 0.29, 0.13) | 0.05 lower | not higher | |
| likeness to af_heart | 0.2 | not over the highest value of two different ARCTIC women (0.53, 0.52, 0.45): she is another person than her teacher | over it in two models |
| likeness to each of the ten ARCTIC speakers | under 0.35 | the same limit | |
| wrong words of 430, each recogniser (today 20 and 16) | 2 more | 4 more | 13 more |
| clicks; values not finite | 0; 0 | 0; 0 | any |
| clips | -23 LUFS | within 0.5 after the mp3 coder | |
| more data for the page, gzip | 300 kB | under 400 kB, and only when the woman speaks | |
| first sound: next presses, text there for a second / at once | 80 / 250 ms | as the other persons, under 300 ms | |
| page checks | all pass | all pass | |

My forecast for the ear (I): the sentences sound more like a woman, because the melody and the pauses fit. The vowels O and U and the smooth voice still say "machine". She will not yet be good enough for Ana.

## 5. Clips
`clips/<text>-<form>.mp3`; text = k1 to k6, t1, t6, p1; form = section 3; folds = `breath` for all. -23 LUFS before the mp3 coder.
**First clips: commit 077b9313e** (`today` and `melody`; branch `wip/geckospeach-woman`).
Then the third form `vowels` (commit a2817698d), and `melody` again with another `gain`: the same sound at another level before the limiter.

## 6. What the networks must see (M)
**Ranges** (`scripts/ranges.py`, 6,000 sentences of each, labels of the training):

| | middle | spread inside a sentence | 1 % to 99 % |
|---|---|---|---|
| am_michael | 109.3 Hz | 3.40 semitones | -7.0 to +7.7 round the middle |
| af_heart | 194.7 Hz | 3.32 semitones | -8.4 to +7.4 |

So her melody is 10.0 semitones higher and **has the same range as his**. It is enough to move it; to make it smaller is not necessary. The file of g96heart holds the melody already moved near the pitch of the page's man; the last 1.0 semitone is a constant (`tools/make-new-voice-data.py`).
The networks see this; `pitch` 1.78 of the person puts the folds at 195 Hz. No new code was necessary for this, because the live voice already hides the pitch of a person from the networks.

20 dev sentences, the four ways:

| the networks see | loudness against `today` | F1, F2, F3: error against slt and clb, % |
|---|---|---|
| (`today`) | | 12.0 13.5 5.5 |
| **her melody, moved (chosen)** | -0.6 dB | 9.3 12.6 4.4 |
| her real pitch | -1.0 dB | 12.4 12.3 6.8 |
| his melody at her times, folds with hers | -0.3 dB | 10.4 12.4 4.4 |

The real pitch is wrong for the networks (F1 and F3 become worse, the pitch at the end of a sentence too). His melody at her times is no better than hers moved, and it needs both files; so the simple way stays.

## 7. The rule for the vowels (M on the dev sentences; the cause is I)
F2 of `melody` was 971 Hz in AO (slt 1303, clb 1145, af_heart 1169), 974 in OW (1491, 1282, 1119), 1272 in ER (1621, 1527, 1621), 1584 in AH (1841, 1875, 1770).
I changed one number of the mouth at a time in the vowels AA AO AH OW UH UW ER:

| change | F2 of AO, OW, UW, ER, Hz |
|---|---|
| none | 971 974 1352 1272 |
| **body of the tongue 0.6 / 0.3 as near** | 1092 1168 1477 1350 / **1157 1208 1536 1388** |
| lips 1.5 times as open | 999 979 1376 1340 |
| place of the tongue 0.04 farther to the front / back | 949 973 1314 1260 / 944 902 1379 1306 |
| lip part of the tube half as long | 1005 984 1427 1393 |
| bends of the tongue 0.7 | 1023 979 1329 1350 |

**Cause (I; the check in section 11 shows that it is wrong: her tube is not the cause, the same habit is in the present voice):** the networks learned how near this man brings the body of the tongue to the soft palate and the throat (0.4 to 0.75 of the width). In her shorter tube the same narrow place holds F2 too low. My first ideas, lips and place, were wrong: they do little.
The rule is one number, `back` 0.3: in these seven vowels the body of the tongue comes only 0.3 as near. It starts and ends in 40 ms; beside K, G and NG only inside the vowel, because they need the tongue.
More rules (lips, bends) gave 4.1 % in place of 7.1 %, but F1 became worse and ER lost its R (F3 2327 Hz in place of 1980). I did not take them.
**Colour:** the rule moved F2, but the wrong colour stayed (2.7 to 6 dB too much at 0.7 to 0.9 kHz, 5 dB too little at 1.5 to 2.4 kHz against slt, clb and af_heart). So its cause is not F2; I do not know it. Fixed filter: -3 dB at 780 Hz, +3 dB at 1900 Hz (`colour`). It repairs about half.

## 8. Results on the 30 texts (folds `soft`, as in the identity record), M

| | `today` | `melody` | `vowels` | reference | limit of section 4 (for `melody` and `vowels`) |
|---|---|---|---|---|---|
| median pitch, Hz | 195.8 | 194.6 | 194.3 | af_heart 192.8; slt 174, clb 181 | kept |
| spread of the melody, semitones | 3.02 | 3.06 | 3.09 | af_heart 3.29; slt 1.95, clb 1.91 | kept (0.2 from af_heart). **Not nearer to slt and clb** |
| distance to the melody of af_heart, semitones | 2.31 | 1.82 | 1.82 | | |
| last 0.2 s against the middle of the text, semitones | -4.42 | -3.14 | -3.25 | af_heart -2.62 | |
| mean size of the error of this fall | 2.30 | 1.83 | 1.83 | | **missed (1.5)** |
| texts that rise where af_heart falls | 0 | 0 | 0 | | kept |
| times: error of ln length of a sound | 0.157 | 0.133 | 0.133 | | kept (smaller) |
| length of all speech against af_heart | 1.099 | 0.998 | 0.998 | 1 | kept |
| pauses in 30 texts | 42 | 46 | 46 | af_heart 41 | |
| F1, F2, F3: error against the mean of slt and clb, % | 8.5 14.6 5.7 | 7.2 14.6 5.0 | **6.2 8.2 2.1** | af_heart 14.4 9.1 2.8; slt and clb each 8.8 4.0 2.0 | kept |
| colour, 14 bands: mean difference from slt and clb, dB | 2.7 | 2.7 | 1.8 | af_heart 1.8 | |
| wrong words of 430: Whisper small.en / Parakeet | 20 / 16 | 20 / 16 | 23 / 15 | | kept |
| clicks; values not finite | 0; 0 | 0; 0 | 0; 0 | | kept |
| loudness, LUFS (mean, spread) | -23.7, 1.3 | -23.8, 1.2 | -23.7, 1.0 | present voice -23.6 | |

F2 of the back and central vowels, Hz:

| | AA | AO | AH | OW | UH | UW | ER |
|---|---|---|---|---|---|---|---|
| slt / clb | 1497 / 1344 | 1303 / 1145 | 1841 / 1875 | 1491 / 1282 | 1524 / 1281 | 1839 / 1465 | 1621 / 1527 |
| af_heart | 1340 | 1105 | 1994 | 1236 | 1714 | 1382 | 1685 |
| `today` | 1275 | 960 | 1433 | 979 | 1233 | 1266 | 1341 |
| `vowels` | 1332 | 1186 | 1575 | 1275 | 1510 | 1448 | 1470 |

AH and ER are still 7 to 15 % low.

**Likeness** (ResNet34 / TitaNet / ERes2Net):

| | to am_michael | to af_heart | mean, 5 women | mean, 5 men | women less men | highest of the ten ARCTIC speakers |
|---|---|---|---|---|---|---|
| `today` | 0.12 0.29 0.13 | 0.03 0.16 -0.04 | 0.08 0.20 0.02 | 0.02 0.18 0.00 | 0.06 0.01 0.02 | 0.19 0.28 0.17 |
| `melody` | 0.13 0.31 0.13 | 0.05 0.17 -0.01 | 0.08 0.20 0.03 | 0.02 0.18 -0.01 | 0.06 0.02 0.04 | 0.21 0.27 0.19 |
| `vowels` | 0.11 0.32 0.12 | 0.03 0.17 -0.02 | 0.06 0.19 0.03 | 0.02 0.19 0.00 | 0.04 0.01 0.03 | 0.20 0.25 0.19 |
| af_heart | -0.01 0.12 -0.01 | | 0.21 0.30 0.14 | 0.07 0.20 0.09 | 0.14 0.10 0.05 | 0.29 0.49 0.26 |

- **The speaker models hear no difference:** the three forms have 0.97 to 0.99 to each other. Limit "nearer to women in all three models": kept by `melody` by almost nothing (0.003 to 0.014), **missed by `vowels`** (lower in two). Limit "not higher to am_michael": missed by 0.01 to 0.03 in some models; that is inside the noise (I).
- She is not af_heart (0.03 / 0.17 / -0.02) and no ARCTIC speaker.

**Forecast against result:** spread 3.1 (forecast 2.6: af_heart is livelier than I thought). F2: 14.6 and 8.2 (forecast 14 and 8). Likeness: forecast +0.02, result 0. Wrong words: forecast 2 more, result 0, and 3 more / 1 fewer.

**The three known faults, honest state:**
1. F2 of the back and central vowels: 10 to 29 % too low before; now 3 to 15 % too low, and UH 8 % too high. Improved by a rule, not learned.
2. The melody: now a (synthetic) woman's. But its spread did not become smaller. The 1.9 semitones of slt and clb come from people who read single sentences flatly for a database (I); af_heart has 3.3. A wide melody was not the fault.
3. The colour: half repaired.

What did not change: how the mouth moves and how loud each part is. This is his. The speaker models still find her almost as near to men as to women.

## 9. The page (M)
`snapshots/new-voice-people`, Person: Woman = the form `vowels` (`PEOPLE.woman`). In my order of the forms (I, from numbers, no ear): `vowels`, `melody`, `today`. If the owner prefers `melody`: take away `back` and `colour`, and set `gain` -6.9.
- **More data:** `data/new-voice-woman.json` and `.bin`, 308 kB, 249 kB with gzip. The page loads them only when the woman is chosen, one time. A slow network shows "Loading."; a fault shows a message, and the next press tries again.
- Program: `NewVoice.learn(person)`; `create()` and `prepare()` do it themselves, before `score()` with another person it must be awaited.
- **First sound of the woman:** 60 to 74 ms with the text there for 1.5 s, 173 to 274 ms at once after a new text. The present voice: 62 to 78 and 228 to 275 ms. Other programs used the machine; in one of two runs one press of the present voice took 313 ms (limit 300).
- The other persons: 180 sha256 sums equal against bfc053aa0 (present, lower, higher, and the woman of the identity record as an object; `scripts/same.mjs`).
- Work for 1 s of sound: audio thread 223 ms (present 243, before this work 252; the differences are noise of the machine), networks 142 ms.

**Checks (M, headless Chromium):** all passed: `new-voice-page-check` for `new-voice-people` (now also: her file, a slow network, a 404) and `new-voice-live`, `home-check`, `lab-check`, `compact-check`.
`a11y-check` of `snapshots/new-voice-people/`: axe and 15 checks pass, **2 fail**. The same 2 fail on the page before this work: the round buttons are 24 px (their labels, which also take the press, are 48 px high), and the check does not know that Tab stops one time in a group of round buttons. I did not change this.
Not tested: Safari, an iPhone, a screen reader, a person's ear.

**Branch:** all of this is on `wip/geckospeach-woman`, not on `master`.

## 10. Plan: the full training of the woman (nothing started; the owner must first hear `melody` and `vowels`)
**Teacher.** Kokoro-82M, weights Apache 2.0. Grades of its author (VOICES.md, R):

| voice | grade | training speech | labels that we have (times, pitch; 53,116 sentences, 44 h with pauses) |
|---|---|---|---|
| **af_heart** | **A** (highest) | not given | yes |
| af_bella | A- | 10 to 100 h | yes |
| af_nicole (whispers, I) | B- | 10 to 100 h | no |
| bf_emma (British) | B- | 10 to 100 h | yes |

Choice: af_heart, because her rhythm network exists. The model card does not say who she is.

**Networks**
| | what | start |
|---|---|---|
| 1 | times and melody | done (g96heart) |
| 2 | picture of the sound (T) | T of am_michael, `nets/tmove-14h.npz` |
| 3 | mouth ("hear"), with pulse curves, breath and microphone colour | ~~`nets/hear2-48min.pkl`~~ `sound/hear-0/leg-2/net/hear.npz` of the branch `ml/geckospeach-results`, as `clb`, 39 sections (= `length` 0.8125). Changed by the check, section 11 |

**Time.** From measured runs of am_michael; for her it is I.
| | small try on this machine | free runners |
|---|---|---|
| speech of the teacher | 24 min of speech: 15 min | 14 h: 6 runners, 31 min each |
| T | 15 min | 1 runner, 35 min |
| mouth | 25 min | 2 seeds, 70 min each |
| measures, clips | 20 min | 20 min |
| together | **about 75 min** (2 h if the machine is busy) | **about 6.5 runner hours, 2.5 h on the clock** |

**Before the first step (added by the check): listen to `clips-heard/`, which needed no training (section 11).**
**First step: the small try, mouth only** (her own sound as the picture, 24 min of speech). It shows if a woman's tube can make her voice, before anybody makes 14 h of speech.

**Measures and limits** (distance to af_heart in dB, 15 listening texts; his values in brackets)
| | go on | stop |
|---|---|---|
| small try, picture of her own sound (his 1.28) | 1.6 or less, all values finite | over 2.2 |
| full, from text, pulses by rule (his 2.14) | 2.4 or less | over 3.0 |
| F2 against slt and clb, without `back` | 9 % or less | over 13 % |
| likeness, women less men (af_heart 0.14, 0.10, 0.05) | 0.08, 0.06, 0.03 | not over today's |
| wrong words of 430 | today's + 4 | today's + 13 |
| the owner's ear | better than `vowels` | |

**What can fail**
- *Values not finite:* the first try with a woman's tube (slt) failed so, with an old program of the tube. Test 20 steps first.
- *The training tube has no `throat` and no `larynx`.* Add them there, or train with `length` only.
- *Few harmonics:* at 195 Hz they are far apart, so the picture shows the pitch and not the formants.
- *Pulse times* come from the sound; an error of 0.25 ms is two times as large in her period.
- *She becomes af_heart.* Then change her body a little. The owner must agree to a voice near af_heart.
- *The page:* her networks are 2 MB more (1.7 MB with gzip). Load them only for her.
- *A good number and a bad voice.* The owner listens after the small try.

## 11. Independent check (started 29 December 2026, 15:57 UTC)
Another agent, own scripts. This plan was pushed before the first number of the check. No training.

| question | measure | limit, or forecast (I) |
|---|---|---|
| Do the other persons stay the same? | sha256 against bfc053aa0, 14 other texts (long, short, odd), four values of `folds`, ends of both sliders | all equal |
| Do the clips and the data come from this code? | the 27 clips and the two data files made again, file against file | all equal |
| Were limits changed after numbers? | sections 1 to 4 against 65cffd45e | equal |
| Is her tube the cause of the low F2 (section 7)? | (a) F2 ratio woman / present voice for each vowel, the same times and melody; a tube 1/0.8125 as long gives 1.23. (b) `back` 0.3 for the present voice too | if the cause is her tube: ratio in the back vowels clearly lower than in the front vowels, and `back` moves the man's F2 less (in %). Forecast: the ratio is nearly equal and `back` moves his F2 as much. Then the cause is a habit of the networks, not her tube |
| What does each of the two rules do? | F1 to F3 and colour with `back` only and `colour` only | forecast: `colour` moves the measured F2 by 2 to 4 % without any movement of the mouth |
| Can the melody and times be heard as faults? | pitch from the times of the folds: steps of more than 4 semitones in 30 ms inside a word, against `today` and the plan of af_heart; sounds under 25 ms and over 300 ms; rise at the end of yes/no questions against af_heart | not more than af_heart plus 5; rise in the same questions |
| Weak or rough voice, clicks | level of each vowel against the loudest of its text; jumps in the sound; harmonics to noise; `breath` (the start value of the page) and `full`; sliders 0.7, 1.3 / 0.8, 1.3 | 0 clicks, all finite, loudness within 2 dB of the present voice |
| Wrong words | 30 other texts of my own, `breath`, two recognisers, three forms, and af_heart | `vowels` not more than 4 over `today` |
| Page | Chromium at 320 and 390 px, 4 times slower, slow network, 404, press Stop or change the person during the load | no fault that the page of before does not have |
| Plan of section 10 | each number against its source; run times on this machine; is a smaller first step possible? | |
| Added 16:34 UTC, before its number: is there a smaller first step than the small try, with no training? As step 0a for the man (`../text-20261229/README.md`, section 4) | the network `hear2` hears af_heart's own sound of the 15 listening texts, tube of 39 sections (48 x 0.8125); the same with 48 | forecast: values finite; 3.5 dB with 39 (the man before training: 2.5), 4.5 with 48 |

### Results of the check (M if not marked)
**Kept:**
- *Other persons:* 336 sha256 sums equal against bfc053aa0 (14 other texts, four values of `folds`, both ends of the sliders; present, lower, higher, the old woman).
- *Clips and data:* all 27 mp3 files and the four data files made again, equal byte for byte. The 90 sounds of the tables too, and `times.json`.
- *Limits:* sections 1 to 4 are as in 65cffd45e; only the start time in the title was put right.
- *Labels:* 53,116 sentences, 44.3 h, middle 194.7 Hz, counted again from all 54 files.
- *Melody:* no step of more than 5 semitones in 30 ms; steps over 3 semitones: 39 in 60 texts (present voice 51). Longest sound 0.29 s, shortest 18 ms (weak "a"; present 21 ms). The highest and lowest pitch is 319 and 75 Hz.
- *Fall at the end:* with the plan of both voices (no Praat) the mean error is 1.10 semitones, not 1.83. A part of the miss of section 8 is the measure: there Praat reads our voice, and the plan is read for af_heart. By the limit as written it stays missed.
- *Words, 30 other texts, 255 words, Whisper / Parakeet:* present 1 / 1, `today` 3 / 3, `melody` 3 / 3, `vowels` 2 / 5, af_heart 0 / 0.
- *Clicks 0, all finite*, four values of `folds`, sliders 0.7 and 1.3 / 0.8 and 1.3. Three alarms of my measure were normal closings of the folds. Level of the vowels against af_heart: error 3.5 / 3.0 / 2.7 dB (today / melody / vowels).

**Wrong or incomplete:**
1. **The cause in section 7 is wrong.** With the same times and melody, a tube 0.8125 as long moves F2 of the present voice by 1.12 to 1.28 in the back vowels and by 1.18 to 1.23 in the front ones (1.23 is expected). So her tube does not hold F2 down. `back` 0.3 moves the *man's* F2 as much as hers: OW 1.31 (hers 1.28), UW 1.19 (1.16), UH 1.22 (1.10), AO 1.09 (1.16). The present voice has F2 23 % too low in UH and UW and 14 % in OW against am_michael himself. So it is a fault of our networks in all persons. `back` can perhaps make the men better too (N).
2. **`back` has a price that the record did not say:** the back vowels come nearer to each other. Mean distance of two of them 2.68 Bark in `melody`, 2.29 in `vowels` (af_heart 3.22). In 40 words such as *look, luck, lock* Whisper has 13 errors in `melody`, 12 in `vowels`, 3 for af_heart. So no more words are lost, but the vowels can sound more alike (I).
   F2 comes from `back` alone; the filter `colour` moves the measured F2 by 0 to 3 %, and F1 by up to 8 % down.
3. **All our voices, also the present one, say a voiced end in place of T:** *hut* as "hud", *coat* as "code", *bat* as "bad". af_heart does not. This is old, and now it is written down.
4. **The questions do not rise at the end.** af_heart does not rise either (five yes/no questions and one "was it?" fall in both). A listener can miss it (I).
5. **Pitch slider at 1.30:** `vowels` is 2.5 dB louder than the present voice there (my limit 2; `today` 0.9). Not repaired.
6. **A fault of the page, repaired:** when her file came damaged, or another page came in its place (a sign-in page of a hotel), the woman stayed dead until the page was loaded again, although the message said "Press Say to try again". Now the next press loads the file again; `new-voice-page-check.mjs` tests it. **The copy `snapshots/people-live-2/` on master still has this fault.**

**Page:** `new-voice-page-check` passed. First sound of the woman 50 to 73 ms with the text there, 159 to 201 ms at once; 4 times slower processor 0.3 s and 1.0 s (present voice 0.3 and 2.0 s, one press each). 320 and 390 px: nothing is cut. Stop during the load: silent, also later. Another person during the load: he speaks after 0.25 s. No file: the other persons speak.

### The plan of section 10: a smaller first step, with no training
The costs are realistic: 6 x 31 min + 35 min + 2 x 70 min + 20 min = 6.4 runner hours; 24 min of her speech take 14 min here (measured: 1.0 min in 34 s). The first step alone (mouth, no T) is 60 min, not 75. Not in the plan: `say.py` and `speech.py` can only say am_michael; they need an option for the voice.

**The start of the plan was the wrong one.** The networks hear af_heart's own sound of the 15 listening texts. **This is not text to speech.** No training, 1 minute of work each:

| network, person, sections | level, dB | wrong words of 202, Whisper / Parakeet | F2 against af_heart, % |
|---|---|---|---|
| `hear2` (start of the plan), 39 | 4.93 | 20 / 31 | 12.7 |
| `hear2`, 48 | 4.79 | - | 17.5 |
| `hear-90` as clb, 39 | 3.52 | 1 / 1 | 7.5 |
| `hear-90` as slt / rms, 39 | 3.99 / 4.83 | - | 7.2 / 6.1 |
| **`hear-0`, part 2, as clb, 39** | **2.79** | **1 / 2** | **5.5** (back vowels 5.0) |
| for comparison: the man before his training | 2.51 | | |

Only the rows `hear2` had a forecast (3.5 and 4.5 dB; both were too good). I chose the last network after I saw the others, on the listening texts, so 2.79 is a little too good (I).
- **All values are finite** with a tube of 39 sections in the present program. The gradients: N (no training).
- **No rule `back` and no training was necessary for good back vowels**, when the picture is that of a woman. So the picture is the next thing that she needs, and it is a part of the training that the first step of the plan leaves out (I).
- **The speaker models hear a woman here:** women less men 0.23 0.18 0.17 (`vowels` 0.04 0.01 0.03, af_heart 0.14 0.10 0.05).
- **But she is too near to a real reader:** likeness to clb 0.52 0.67 0.48 (limit of section 4: 0.35; highest of two different women 0.53 0.52 0.45). Use these clips only to decide. Before such a voice goes to a page, she must move away from clb: measure it after each training.
- Clips: `clips-heard/<text>-heard.mp3`, text = k1, k2, k5, t6, p1.

**Order that I recommend:** (0) the owner hears `clips` and `clips-heard`; nothing to train. (1) If he likes `clips-heard`: the picture network T on 24 min of her speech (15 + 15 min) with `hear-0` as clb. This gives text to speech with her own picture at the lowest price (I, N). (2) Then the mouth on her speech, from `hear-0` as clb. If he hears a machine in `clips-heard`, the tube is the limit, and no training of the plan helps.
How to make the table: `say.py` with af_heart, `person.py`, then `clips.py <listen.pkl> <out> kokoro=kokoro x=<net>:clb:39` of `../text-20261229/scripts/`. Numbers: `data/check.json`.
**Not tested:** Safari, an iPhone, a screen reader, a person's ear.
