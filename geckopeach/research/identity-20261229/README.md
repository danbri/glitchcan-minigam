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
**First clips: commit 8316984dd** (branch `wip/geckospeach-identity`). First choice of the numbers; the final clips can differ, section 8 says so.
