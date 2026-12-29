# Other persons with the new voice (started 29 December 2026, 14:00 UTC)

Branch `wip/geckospeach-identity`, from `wip/geckospeach-live3` (94c3f13b4). M measured, R read, I inferred, N not tested. **No person has judged these voices. Computer scores do not prove a good voice.**

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
The networks of the new voice learned from Kokoro's synthetic voice am_michael, and the voice sounds near him. Can the physical engine alone make another person from the same networks, with no new training?
Wanted: two men (one a little lower, one a little higher) and one woman of about 33.

## 2. Measures
| measure | how |
|---|---|
| **likeness** | three speaker-recognition models of three families, on the processor, with sherpa-onnx: ResNet34 of WeSpeaker, TitaNet small of NVIDIA NeMo, ERes2Net of 3D-Speaker; all trained on recordings of celebrities (VoxCeleb). They are only a measuring tool; nothing of them goes into the page. Script of the older record: `../natural-20261222/speakers/likeness.py`. One vector for each clip (equal level, 70 to 7200 Hz), the mean of the vectors = the voice, likeness = cosine of two means, 1 = equal |
| formants | F1 to F3 in the middle of each long enough vowel (Praat, Burg), median for each vowel; the same method for the engine and for the recordings of slt and clb (CMU ARCTIC, with known times of the sounds) |
| pitch | median, and spread in semitones |
| colour | level in 14 bands, 250 to 7000 Hz, against the voice's own mean level; first harmonic against the harmonic nearest F3 is not measured well at high pitch, so I use the bands |
| words | Whisper small.en and Parakeet TDT 0.6b v2, the 30 texts of `../newlive-20261229/texts.json` (430 words) |
| faults | clicks (rule of the live record), values that are not finite, loudness (LUFS) |

**References for the likeness** (all of them are in the project already):
the same person in other sentences (each ARCTIC speaker, 10 sentences against 10 others) / two different men (5 ARCTIC men, 10 pairs) / two different women (10 pairs) / a man and a woman (25 pairs) /
Kokoro am_michael himself, the same texts, and one half against the other / present voice against am_michael / man 3 against am_michael.
Known limit of the method (R, older record): all voices of our engine have a common sound, so two engine voices always look more alike than two recordings. There the engine copies of two DIFFERENT real men, bdl and rms, had 0.58 / 0.54 / 0.55.

**Texts:** the numbers are chosen on the 20 dev sentences (`../text-20261229/scripts/dev.json`). The final table uses the 30 texts of the live record. The nine listening texts choose nothing.

## 3. What "another person" means here (fixed now)
A new voice is another person if, in **all three** models:
1. its likeness to am_michael (Kokoro) is not over the HIGHEST likeness of two different ARCTIC men (older record: 0.42 / 0.49 / 0.38; measured again here). "Clearly": not over the MEDIAN (0.24 / 0.31 / 0.25);
2. its likeness to the present voice, to man 3 and to the other new voices is not over that of the engine copies of bdl and rms, 0.58 / 0.54 / 0.55. These are the only two engine voices of which we know that they are two persons;
3. the woman is nearer to the five ARCTIC women than to the five men (mean likeness).
No voice is steered towards a real person: a new voice must also stay not over the highest likeness of two different speakers of its sex for each of the ten ARCTIC speakers.

## 4. Plan, forecasts and limits
**Sources for the woman.** According to PubMed: the membranous folds of a man are 1.6 times as long, and that sets the pitch; the larynx is 1.2 times as large (Titze 1989, [doi](https://doi.org/10.1121/1.397959)). After puberty the man's tract is longer, and more so in the pharynx than in the mouth
(Fitch and Giedd 1999, [doi](https://doi.org/10.1121/1.427148); Vorperian 2011, [doi](https://doi.org/10.1044/1092-4388(2010/10-0097))). The first harmonic against F3 is 9.6 dB higher in women: a softer closing and a steeper fall (Hanson and Chuang 1999, [doi](https://doi.org/10.1121/1.427116)).
Women have more breath noise in the mean, with large differences between persons (Klatt and Klatt 1990, [doi](https://doi.org/10.1121/1.398894)). One woman of 27 was measured by MRI (Story 1998, [doi](https://doi.org/10.1121/1.423298)). These are read in the abstracts only.
Sizes (from the older record of the project, there taken from summaries of Fant 1966 and Nordstrom 1977, N in the originals): pharynx 9.1 and mouth 8.25 cm in a man, 7.0 and 7.0 cm in a woman; so 0.77 and 0.85, whole tract 0.81.
Pitch: adult women about 199 Hz, SD 28, in conversation (reference sheet of the Sydney Voice Lab, R in a search summary); S and SH are higher in women (Jongman 2000, [doi](https://doi.org/10.1121/1.1288413), R in a search summary, without a number).

**The numbers of a person, at most six.** I test nine candidates one at a time: length of the tract, throat against mouth, width of the tube, larynx tube, nose, pitch, range of the melody, closing of the folds, breath. Each gets a step of the size found between persons.
The six that move the likeness or the colour most stay. The networks always see the melody and the pitch that they learned; only the tube and the folds change. The default gives the present samples exactly (sha256).

| | forecast (I) | good enough | stop |
|---|---|---|---|
| present voice against am_michael | 0.6 to 0.7 | | under the limit already: then the wish is met, say so |
| length alone, 8 % | likeness falls by 0.15 | | all numbers together do not reach limit 1: then physics is not sufficient, say what training is necessary |
| two men: likeness | limit 1 kept, "clearly" missed in one of three models | limits 1 and 2 in all three | one model over the limit by 0.1 |
| men: words wrong of 430 | 1 more than the present voice | 4 more for each recogniser | 13 more (3 %) |
| woman: median pitch | 195 Hz | 180 to 215 Hz | |
| woman: F1, F2, F3 against the mean of slt and clb, mean size of the error over the vowels | 10 % | not over 8 %, or not over the distance of slt to clb plus 3 points | over 15 % |
| woman: nearer to women | yes in two of three models | in all three | in none |
| woman: words wrong of 430 | 8 more | 9 more | 22 more (5 %) |
| clicks; not finite | 0; 0 | 0; 0 | any |
| loudness of the clips | -23 LUFS | within 0.3 | |

My forecast for the ear (I): the men are good, the woman is a man's speech in a small throat: the rhythm, the melody and the movements are his. If she misses a limit or sounds poor, I say so and name the training; I do not polish her numbers.

## 5. First clips
`clips/<text>-<person>-<folds>.mp3`; text = k1 to k6, t1, t6, p1; person = `present` (Present voice), `lower` (Man, lower), `higher` (Man, higher), `woman` (Woman); folds = `breath` or `soft`. -23 LUFS before the mp3 coder, as the clips of the pulse folder.
**First clips: commit 8316984dd** (branch `wip/geckospeach-identity`).
The clips now in `clips/` come from the same six numbers. Only the level before the limiter is new (`gain`), so the files are not the same bytes. All 72: -23.5 to -23.4 LUFS with the mp3 coder's change (-23.0 before it), highest peak -2.0 dBFS (M).

## 6. The numbers of a person (`PEOPLE` in `new-voice.js`; the score carries them as `person`)
`new NewSpeaker(...).score(text, rate, pitch, folds, person)`; in the page `NewVoice.create({ person })` or `voice.score(text, { person })`. `person` is a name or an object. Empty = the present voice.

| number | what it does | present | lower | higher | woman | from where |
|---|---|---|---|---|---|---|
| `length` | length of the tube, 1 = 17.5 cm (48 parts at 48 kHz). S and SH move with it | 1 | 1.167 (20.4 cm) | 0.854 (14.9 cm) | 0.8125 (14.2 cm) | woman: Fant and Nordstrom (section 4), 0.81. Men: trials |
| `throat` | length of the throat against the mouth | 1 | 1.2 | 1.15 | 0.906 | woman: 0.77 / 0.85. Men: trials |
| `larynx` | width of the narrow tube over the folds | 1 | 0.85 | 0.88 | 1.3 | trials (woman: against the colour of slt and clb) |
| `reach` | how far the tongue moves from its rest | 1 | 1.1 | 1.15 | 0.85 | trials |
| `pitch` | pitch of the folds; the pulses keep their own form, so a high voice is not a tense low one | 1 | 0.85 | 1.17 | 1.7 | woman: about 199 Hz in the mean of adult women. Men: a step of 2.7 semitones |
| `soft` | the folds close more softly: dB less at 3 kHz and higher, half of it at 1 kHz; 0.4 dB more breath for each dB | 0 | 0 | -3 | 3 | woman: Hanson and Chuang; Klatt and Klatt. The size is a choice, not their 9.6 dB |

`gain` (dB) is not a seventh number of the person: it only makes all persons equally loud.
The tube of `lower` is longer than a normal man's (I). That is the price of the distance to am_michael, and it is a reason to listen for a "giant".

**One number at a time** (20 dev sentences; likeness to am_michael in ResNet34 / TitaNet / ERes2Net; the present voice has 0.61 / 0.70 / 0.63). M:

| step | likeness to am_michael | change of the colour, dB |
|---|---|---|
| length 0.917 / 1.083 | 0.46 0.65 0.52 / 0.41 0.59 0.48 | 0.6 / 1.0 |
| throat 0.8 / 1.25 | 0.62 0.67 0.62 / 0.57 0.65 0.58 | 0.7 / 0.4 |
| larynx 0.75 / 1.35 | 0.56 0.67 0.56 / 0.65 0.68 0.66 | 2.0 / 2.0 |
| pitch 0.88 / 1.2 | 0.59 0.66 0.60 / 0.55 0.63 0.59 | 0.9 / 1.2 |
| reach 0.8 / 1.2 | 0.60 0.68 0.62 / 0.58 0.68 0.58 | 0.4 / 0.2 |
| soft -6 / 6; more or less breath; width of the whole tube; range of the melody; nose; rest place of the tongue; opening of the lips; speed; no filter of the microphone | changes of 0.05 or less | 0.0 to 1.4; without the filter 3.3 |

The length does most of the work. The nose, the width of the whole tube, the range of the melody and the rest did little and are not in the engine now.
`soft` stays because it changes the colour, and `reach` because it moves the first two formants. Files: `data/dev-*.json`.

**Default unchanged (M):** see section 8.

## 7. Results on the 30 texts (folds `soft`), M
**References measured again:** the same person, halves: lowest 0.96 / 0.97 / 0.95. am_michael, halves: 0.98 in all three. Two men: median 0.24 / 0.31 / 0.25, highest 0.42 / 0.49 / 0.38. Two women: median 0.26 / 0.33 / 0.24, highest 0.53 / 0.52 / 0.45. Man and woman: median 0.06 / 0.23 / 0.06, highest 0.17 / 0.42 / 0.16.

| voice | to am_michael | to the present voice | to man 3 | mean, 5 men | mean, 5 women |
|---|---|---|---|---|---|
| present | 0.60 0.68 0.61 | | 0.48 0.29 0.52 | 0.09 0.20 0.09 | 0.04 0.15 0.04 |
| man 3 | 0.11 -0.01 0.08 | 0.48 0.29 0.52 | | 0.25 0.31 0.24 | 0.09 0.20 0.07 |
| lower | 0.28 0.43 0.36 | 0.51 **0.68 0.57** | 0.20 0.19 0.26 | 0.02 0.08 0.06 | -0.02 0.10 0.02 |
| higher | 0.17 0.43 0.20 | 0.53 **0.72** 0.44 | 0.31 0.24 0.28 | 0.10 0.23 0.11 | 0.03 0.16 0.00 |
| woman | 0.12 0.29 0.13 | 0.29 0.51 0.27 | 0.22 0.28 0.15 | 0.02 0.18 0.00 | 0.08 0.20 0.02 |

lower to higher 0.38 0.46 0.32; lower to woman 0.25 0.29 0.17; higher to woman 0.51 **0.55** 0.51 (0.549 against the limit of 0.54). Bold = over the limit.

- **Limit 1 (another person than am_michael): kept by all three voices in all three models.** (Check, section 10: the tube alone does this also to a recording of am_michael himself, so read it as "another body".) "Clearly" (not over the median of two men): the woman in all three; the higher man in two (TitaNet 0.43 against 0.31); **the lower man in none**.
- **Limit 2 (another person than the present voice): missed by both men.** (Check, section 10: with the files on the disk today the reference is 0.48 / 0.57 / 0.49, not 0.58 / 0.54 / 0.55. Then the misses are larger.) TitaNet gives 0.68 and 0.72 against 0.54; ERes2Net gives the lower man 0.57 against 0.55. Against man 3 all keep it.
  All voices say each text with the same times, melody and movements, and TitaNet seems to hear that (I; the speed and the range alone changed nothing).
- **Limit 3 (nearer to women): kept, but by very little.** 0.08 / 0.20 / 0.02 to the women; a real woman has a median of 0.26 / 0.33 / 0.24 to another one. The models do not hear a normal woman here.
- No voice is near one of the ten ARCTIC speakers: highest 0.24 / 0.34 / 0.27 for a man, 0.19 / 0.28 / 0.17 for the woman.

| voice | median pitch, Hz | F1, F2, F3 against the mean of slt and clb: mean size of the error, % | ratio |
|---|---|---|---|
| slt, clb (recordings) | 174, 181 | 8.8 4.0 2.0 (each against the mean of both) | |
| present | 115 | 25.1 24.7 14.4 | 0.75 0.75 0.86 |
| lower | 98 | 31.0 24.7 21.9 | 0.69 0.75 0.78 |
| higher | 135 | 13.9 16.7 8.4 | 0.89 0.85 0.92 |
| woman | 196 | 8.5 **14.6** 5.7, mean 9.6 | 1.02 0.89 1.06 |

The woman misses the limit of 8 % in the mean of F1 to F3. She keeps the second form of the limit (distance of slt to clb, 9.9 %, plus 3 points), but that form was too loose: it hides F2. F2 is too low in the back vowels:
OW 979 Hz against 1386, UW 1266 against 1652, AO 960 against 1224, AH 1433 against 1858. am_michael has the same habit against bdl and rms (F2 ratio 0.92), so the networks learned it from him, and no tube can remove it.

| | present | lower | higher | woman |
|---|---|---|---|---|
| wrong words of 430, Whisper small.en | 18 | 18 | 18 | 20 |
| wrong words of 430, Parakeet | 16 | 17 | 16 | 16 |
| clicks in 30 texts; samples that are not finite | 0; 0 | 0; 0 | 0; 0 | 0; 0 |
| loudness, LUFS (mean, spread) | -23.6, 0.8 | -23.6, 0.9 | -23.7, 0.9 | -23.7, 1.3 |

About 16 of the wrong words are numbers and names that the recognisers write in another way (I; the same texts fail for all voices). The recognisers know many voices of women and men; good words do not mean a good voice.

**Forecast against result:** present against am_michael 0.60 to 0.68: as forecast. Length alone, 8 %: 0.15 to 0.2 in ResNet34, about 0.1 in TitaNet. Men: limit 1 kept as forecast; the miss of limit 2 was not forecast. Woman: F1 to F3 9.6 % (forecast 10), nearer to women in three models (forecast two), 2 more wrong words (forecast 8 more).
Clips: 0.4 to 0.5 LUFS under -23 after the mp3 coder, over my limit of 0.3 by the letter. The clips of the pulse folder have the same value, so they can be compared.

## 8. Checks (M)
- **Default unchanged:** 30 texts, new voice with four values of `folds` and two other settings of speed and pitch, voice of today with two settings: 240 sha256 sums equal between 94c3f13b4 and this branch.
- `compact-check.mjs` 128 cases, 0 faults; `home-check.mjs`, `lab-check.mjs`, `new-voice-page-check.mjs` for the live page: all passed. `new-voice-check.mjs` (Python against the browser): N, it needs a reference file of PyTorch; the 240 equal sums replace it.
- New page in Chromium at phone size (`new-voice-page-check.mjs <folder> 1 new-voice-people`): all passed. First sound 138 ms after the first press, 63 to 77 ms with the text there for a second, 174 to 256 ms at once after a new text. No stop of the voice with `lower` and `woman`. A change of the person while the voice speaks waits for the next press.
- 4 times slower processor: no stop of the voice, but 0.6 to 1.7 s to the first sound at once after a new text (limit of the check 1.0 s: fail). The live page of the present voice fails there today too (up to 1.4 s). Known limit, not from the persons.
- `a11y-check.mjs`: axe 0 faults, no side scroll at 320 px, text of 200 % complete. It reports two points for the live page and for this one: it measures the 24 px circle and not the label of 48 px that also takes the press, and it counts each radio button as a stop of the Tab key, but a group has only one.
- Not tested: a real iPhone, a real screen reader, the ear of a person.

**Licences of the three recogniser models:** they are only a tool of measurement; no part is in the repository or the page. WeSpeaker ResNet34: code Apache 2.0, the model on Hugging Face CC BY 4.0 (R). 3D-Speaker ERes2Net: code Apache 2.0 (R); its model page N. TitaNet small of NVIDIA NeMo: the large model is CC BY 4.0 on Hugging Face (R); I did not find the page of the small one.

## 9. The woman: honest state, and the training that she needs
**She is not good enough for Ana (I, from numbers; nobody has listened).** F1 and F3 are within about 6 to 9 % of slt and clb, the pitch is right, the words are clear. But:
1. F2 of the back and central vowels is 10 to 29 % too low (OW 29, UW, AH and AO 22 to 23): it is the habit of am_michael in the movements.
2. The melody is a man's: its spread is 3.0 semitones, slt and clb have 1.9. The times are his too.
3. The colour is not right: 5 dB too much from 0.65 to 1.0 kHz and 4 to 5 dB too little from 1.3 to 2.1 kHz. That fits the low F2. The mean difference from slt and clb is 3.2 dB; the present voice has 3.5.
4. The speaker models put her only 0.02 to 0.06 nearer to women than to men.
More turns at the six numbers do not repair 1, 2 and 4: 14 trials of women on the dev sentences had an F2 error between 11 and 17 %.

**Necessary training (no paid compute, but some nights of a CPU or runner time; not started):** the same path as for this voice, with a synthetic woman of Kokoro as the teacher (Apache 2.0; not a real person): (a) speech of the teacher for the same texts; (b) the times and pitch network again: it is small and gives her own melody first; (c) the picture network again;
(d) the mouth network again, from the present one, with the tube at `length` 0.81 and `throat` 0.906 and the pitch of the woman, so that it learns the movements for a small throat. Then the numbers of section 6 make her different from that teacher, as they do here for the men (likeness from 0.68 to 0.43).
The best small first step is (b) alone with the woman of today: it repairs point 2 and shows if the rest is worth it.
For the men the same is true for limit 2: a second melody (other times and pitch) is the next thing to try, not more length.


## 10. Independent check (started 29 December 2026, 14:50 UTC)
Another agent, other scripts. This plan was pushed before the first number of the check.

| question | measure | limit or forecast (I) |
|---|---|---|
| Does the default stay the same? Do the clips come from this code? | sha256 of the samples against 94c3f13b4; the 72 clips made again, file against file | all equal |
| Does the likeness measure a person? | the recordings of am_michael and of the five ARCTIC men, changed by WORLD: only pitch (+15 %, -15 %), only speed, only colour (a slope of 3 dB for each octave), only loudness, WORLD without a change; likeness to the same recordings without the change | if one of these changes alone goes under the highest likeness of two men, a low likeness does not show another person. Forecast: 0.7 or more |
| Is a longer or shorter tube alone "another person" for the measure? | the same recordings, formants times 0.857 and times 1.17 | forecast: about 0.4. Then limit 1 says only "a changed body", and I say so |
| Second measure | two more recognisers of other families, CAM++ and SpeakerNet (if they can be loaded); same limits, made new from the same reference speakers. Also clip against clip, with the threshold that separates the ten ARCTIC speakers best | limit 1 and man 3: both models agree |
| `breath` in place of `soft` | the same table with `breath`, which is the start value of the page | same result |
| Body in the range of persons | F1 to F4 of each voice against the ten ARCTIC speakers; the length that F3 and F4 show; the formants of the tube itself | the men inside the range of the five men. Forecast: `lower` outside |
| The woman, not only a scaled man | ratio woman / present for each vowel and formant, against slt and clb / bdl and rms | forecast: one factor explains most of it |
| Faults | 4 persons, 4 values of `folds`, ends of both sliders, 6 texts: values not finite, clicks, whistles (a narrow tone that is no harmonic), loudness against the present voice, loudness between words, hoarseness (cepstral peak); words by two recognisers | 0, 0, 0; loudness within 2 dB; not more than 4 more wrong words than the present voice at the same setting |
| Page | Chromium at 320 and 390 px, keyboard, names, load, 4 times slower | no fault that the live page does not have |

### Results of the check (M if not marked)
**Same code.** 510 renderings equal by sha256 between 94c3f13b4 and this branch (new voice and voice of today, 48 and 44.1 kHz, other speeds, pitches and piece sizes). The 72 clips and `loudness.json` made again: all files equal, byte for byte.
**Limits.** Sections 1 to 4 did not change after 150788193 (git).

**What the likeness measures.** Order everywhere: ResNet34, TitaNet, ERes2Net, CAM++, SpeakerNet. Recordings of am_michael and five men, changed in one thing, against themselves:

| change | am_michael | lowest of the five men |
|---|---|---|
| WORLD, no change | 0.93 0.95 0.94 0.96 0.99 | 0.93 0.94 0.93 0.95 0.98 |
| pitch -13 % / +15 % | 0.85 0.89 0.87 0.90 0.96 / 0.91 0.91 0.91 0.94 0.98 | 0.85 or more |
| speed, colour (3 dB for each octave), loudness | 0.90 or more | 0.89 or more |
| **formants times 0.857** | **0.35 0.51 0.36 0.30 0.25** | 0.29 0.54 0.27 0.26 0.45 |
| **formants times 1.17** | **0.31 0.47 0.26 0.42 0.19** | 0.26 0.49 0.24 0.32 0.30 |

So small changes do not deceive the measure. But the recording of am_michael with other formants falls about as far as our men do. **Limit 1 shows another body. It does not show that a listener hears another man and not am_michael with a changed throat.**

| 30 texts, `soft` | to am_michael | to man 3 | to the present voice |
|---|---|---|---|
| highest of two men | 0.42 0.49 0.38 0.47 0.56 | | |
| engine copies of bdl and rms | | 0.48 0.57 0.49 0.49 0.56 | the same |
| present | 0.60 0.69 0.61 0.71 0.73 | 0.47 0.28 0.51 0.53 0.37 | |
| lower | 0.28 0.44 0.36 0.20 0.29 | 0.21 0.19 0.26 0.15 0.17 | **0.51 0.68 0.57** 0.41 0.53 |
| higher | 0.17 0.44 0.20 0.27 0.23 | 0.31 0.24 0.27 0.31 0.26 | **0.53 0.72** 0.44 **0.50** 0.44 |
| woman | 0.12 0.30 0.13 0.18 0.09 | 0.22 0.28 0.15 0.17 0.20 | 0.29 0.51 0.26 0.32 0.24 |

- The two new models agree: nobody is am_michael and nobody is man 3. Clip against clip, with the threshold that separates the ten ARCTIC speakers best (errors 0 to 1.7 %), less than 0.5 % of the pairs of a new voice with am_michael or man 3 pass as the same person.
- **The reference of limit 2 is not well supported.** `copies.py` of this folder gives 0.48 / 0.57 / 0.49 for bdl and rms; the limit came from an older table (0.58 / 0.54 / 0.55). The record did not say this. With the measured reference `lower` misses in three of the first three models, not two, and `higher` in two, not one.
- Clip against clip, TitaNet takes 70 % of the pairs lower - present and 91 % of the pairs higher - present for the same person; ERes2Net 50 % and 0 %; the other three 7 % or less.
- `higher` to `woman`: 0.50 0.55 0.51 0.38 0.53, over the measured reference in two of five models.
- With `breath` (the start value of the page) all values are the same within 0.07, and limit 1 and man 3 hold: lower to am_michael 0.27 0.42 0.36 0.19 0.29, higher 0.17 0.40 0.20 0.29 0.23, woman 0.15 0.27 0.14 0.21 0.08. `higher` to `woman` is a little nearer: 0.53 0.58 0.52 0.41 0.53, over the reference in three of five.
**The body.** Long-term F3 (median over the voiced frames, ceiling 4600 Hz): five men 2381 to 2634 Hz, five women 2485 to 2710. Present 2458, **lower 2225, higher 2699, woman 2967**.
- `lower` is outside the five men. His tube of 20.4 cm: an MRI study of 15 men found 17.0 cm, SD 0.8, 15.3 to 19.3 cm (R, only in a search summary: https://www.konan-u.ac.jp/hp/kitlab/pub/is2012.pdf). Trials M2 and L2 with 19.7 cm keep limit 1 on the dev sentences too, so a smaller step is possible. In the range of men (I, up to about 19 cm) no trial kept it: TitaNet 0.49 to 0.60, ERes2Net 0.41 to 0.48.
- `higher` (14.9 cm) is a little under that range too, and his F3 lies over the five men and among the women. He is between a man and a woman.
- The larynx tubes, the steps of the pitch and `soft` are normal sizes (I).

**The woman is a scaled man.** Her body was also made to speak at a man's pitch (98 Hz), where the formants can be measured better: error against slt and clb 9.8, 12.9, 6.0 %; at her own pitch 8.5, 14.6, 5.7 %. So the low F2 is real, not an error of the measure.
Her vowels against those of the present voice follow almost one factor (1.37, 1.18, 1.23 for F1, F2, F3). One factor (1.28) on the present voice gives 9.2, 12.6, 9.8 %: mean 10.5 % against her 9.6 %. The vowel by vowel pattern of real women against real men does not appear (correlation -0.06, 0.06, -0.17). Her F3 is over all five women, her F2 under all of them at the ceiling for women.

**Faults.** 4 persons, 4 `folds`, 5 settings (both slider ends in all four corners), 6 texts, 480 files: not finite 0, clicks 0. Marks of the whistle rule: 0 to 4 in 6 texts, also in the present voice; those that I looked at are gliding harmonics, most of them 50 dB down in the end of the voice. Not a whistle.
Loudness against the present voice at the same setting: within 1.2 dB. All persons are 1.6 to 4 dB louder at pitch 1.30, the present voice too. Steps between 50 ms: the same as the present voice.
Voice quality (soft): harmonics to noise 2.2 dB for `lower`, 4.0 present, 7.9 `higher`, 15.1 `woman`; cepstral peak 10.7, 12.1, 12.9, 12.7 dB. `lower` is a little rougher than the present voice; the woman is not hoarse. These values depend on the pitch, so they do not rank the persons.
Wrong words of 68 at each setting (`breath`, `full`; both recognisers): 0 to 2. The woman at speed 1.30 and pitch 1.30 has 4 with Whisper, the present voice 1. The other values of `folds` were not given to the recognisers.
**Page.** Quiet machine: all tests passed, first sound 229 ms, then 66 to 75 ms, at once after a new text 176 to 227 ms. 4 times slower: 0.67 to 0.75 s at once after a new text. 320 px: no scroll to the side, keyboard and focus work, no message in the console. It loads 4.7 MB before compression, as the live page.
When three other programs worked on this machine, the first sound came after 0.7 s; no voice stopped.
axe: 0 faults in light and dark. The two points that `a11y-check` reports are the two of section 8; I agree that they come from the test (label of 48 px, one Tab stop for a group).
**Repaired in the check:** (1) page: the result for the two men and the length of the lower man's tube are now said; (2) page: at 320 px two labels of two lines touched each other; (3) record: the notes in sections 7 and 9. No number of a person and no clip changed.
**Verdict of the check.** `lower` and `higher`: safe to show as test voices, as "another body, not proved another person". `woman`: safe to show only as a first test, not as a finished woman and not for Ana.
Not tested: the ear of a person, a real iPhone, a screen reader, folds `none` and `soft` with recognisers at the slider ends.

Branch: `wip/geckospeach-identity` (still exists).
