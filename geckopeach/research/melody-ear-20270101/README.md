# Is it the melody? A short blind test of the best case (started 1 January 2027, 01:41 UTC)

Branch `wip/geckospeach-melody-ear` = `wip/geckospeach-probe-check`. Engine: `snapshots/people-live-23/engine/` of master, persons `womanask2` and `manask2`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 7 were written and pushed before any number and any sound of this work.

## Results in short (1 January 2027, 02:15 UTC)
**The page is ready, and it is not published:** `geckopeach/snapshots/melody-ear-1/` (six questions, 18 clips, 1.0 MB). No person has heard it. The answer goes into `node scripts/count.mjs "ME1: ..."`; the rule for each answer is in section 6.

| | woman | man |
|---|---|---|
| `M` less `T`, melody, all 20 sentences (the three of the page) | 2.0 semitones (1.6, 1.8, 1.6) | 1.9 (2.0, 1.7, 2.5) |
| `R` less `M`, starts of the sounds (the three of the page) | 54 ms (39, 41, 103) | 62 ms (48, 70, 61) |
| melody in the sound less what was asked | 0.35 semitones | 0.31 |
| wrong words in noise at 0 dB, 20 sentences: `T`; `M` less `T`; `R` less `T` | 27.0 %; +0.9 (1.3); +0.9 (1.4) | 32.3 %; -0.8 (1.2); -2.0 (1.8) |
| wrong words in clear speech, clips of the page | none | none |
| highest likeness with a reader, all forms (limit 0.35) | 0.318 | 0.284 |
| UTMOS22, `M` and `R` less `T` (record only) | -0.004 (0.011), +0.014 (0.027) | -0.021 (0.011), -0.028 (0.018) |

- **The programs hear no difference between the three forms.** So only the ear can answer. (M)
- **What differs most: the end and the start.** `T` ends 5 semitones under its mean and falls deep in the last syllable; the readers, and now `M` and `R`, end 3 under it. (M)
- **A change of the rule of the job:** "M or R in 4 of 6" happens by guessing in 68 of 100 cases. Section 6 asks for 5 of 6 without any `T`, or a second page.
- Limits: six sentences and one listener can show only a clear gain. The sentences are from old books and are not everyday speech. Not tested: Safari, an iPhone.

## 1. The question
Can a better melody, or a better rhythm, make our voice sound less like a machine AT ALL? If the best melody and rhythm that we can make by hand do not help, no training of a melody is worth the time. This is a test of the best case, not text to speech: the three forms need recordings of ten readers of the same sentence.

## 2. The three forms
Same person, same words, same noises and same chances of the engine, all clips of a sentence with the same loudness.

| form | times of the sounds | melody |
|---|---|---|
| `T` | today, from the text | today, from the text |
| `M` | as in `T` | the mean of the readers |
| `R` | the mean of the readers, total length as in `T` | the mean of the readers (the same points in the syllables as in `M`) |

**Readers:** CMU ARCTIC (free, copyright 2003 Carnegie Mellon University), ten readers, 20 same sentences. The pitch and the times of the sounds were measured before (`../reader-melody-20261231/scripts/arctic.py`: Praat, PocketSphinx). Only means of eight or more readers leave the scratch folder.

**Mean melody.** Each syllable has four points (4, 35, 65, 96 % of vowel + M N NG L R), as in the engine.
1. From each reader: his middle (median of his 20 sentences) away, then divided by his own spread (SD of his 20 sentences). Points more than 12 semitones from his middle are faults of the tool and are not used.
2. Mean over the readers that have a measured pitch at this point (if they are fewer than 5: the straight line between the neighbours in each reader counts too).
3. **The mean is flatter than each reader**, because what one reader does and another does not goes away. So one factor for all 20 sentences brings the SD of the mean curves back to the spread of a usual reader (the median SD of the readers of the same sex, semitones). One factor, not one for each sentence: so a lively sentence stays livelier than a quiet one. A risk (R, `../../skills/geckopeach/SKILL.md`): what is common to all readers, for example the fall at the end, then gets wider than in one reader. I measure it.
4. The middle: the median of `M` over the 20 sentences = the median of `T` over the same 20 sentences, for each person. So a form is not higher or lower as a whole.
The curve takes the place of the list `pitch` in `SentenceTimer.say`, in the units of the engine. After that all is the engine's own way: the level network, the picture network and the pulses get the new melody as they get today's. So the loudness of the vowels can follow the melody a little; this belongs to the form, and I measure it.

**Mean rhythm.** For each sound: its length in each reader, divided by the speed of this reader (sum of his sounds in the sentences against the mean of the readers), then the mean. A pause stands where at least half of the readers make one of 80 ms or more; its length is the mean of those who make it. PocketSphinx puts the borders in another way than our engine. So I ask it about OUR sounds too (form `T`, whose true borders I know): the mean difference for each kind of sound is taken away. Then all is made longer or shorter by one factor, so that the total length is as in `T`.

## 3. The choice of the sentences, a rule written before any sound
1. Out: sentences with the name of a person or of God (Phil, Gregson, Dante, Beatrice, Eileen, Jacques, Joan, Sheldon, Providence); length of `T` under 2.0 s or over 4.0 s in the person who says it.
2. Order of the rest: everyday words first. Fewest words that are not among the 6,000 usual words of `../reader-melody-20261231/` (`words.json`); if equal, the sentence whose rarest word is more usual.
3. The persons go down this list in turn: woman, man, woman ... Three each.
4. The difference must be one that can be measured: `M` less `T` at least 1.25 semitones RMS (voiced places; 1.1 was called too small to hear in an earlier record), `R` less `M` at least 25 ms RMS (starts of the sounds). If not: the next sentence of the list.
5. A fault of the method: a word that two of four recognisers miss in clear speech in `M` or `R` and not in `T`; a click that `T` does not have; a jump at a border. Then the next sentence.
6. If fewer than six are left: sentences with names, in the same order.

## 4. Checks and measures
- The engine without the new numbers gives the same samples as the live one.
- **In the sound:** Praat on the clips against the points that I gave (semitones, RMS); PocketSphinx on the clips of `R` and `M`: do the starts of the sounds move as I asked (correlation, ms)?
- Words in clear speech (four recognisers) and in four noises at 0 dB; clicks; loudness; bands; likeness with each of the ten readers in three speaker models, all 20 sentences of a person and form together and the clips of the page apart (limit 0.35, a form over it is not used); UTMOS22, SCOREQ, DistillMOS for the record only.
- **A control for the method:** the melody of `T` taken out as points and given back in the same way must give the samples of `T`.

## 5. The page
Six questions, three clips each. Each of the six orders of T, M, R is used one time: so each form stands two times at each letter. The lot decides which question gets which order. The key is in `key.json`, that the page does not name.

## 6. What we do after the answer (written before the answer)
The example in the job was "M or R chosen in at least 4 of 6: work on it". **Too easy: by guessing, M or R together are chosen in 4 or more of 6 in 68 of 100 cases**, because they are two of the three clips. So:

| answer | by guessing | what we do |
|---|---|---|
| **Yes:** `M` + `R` in 5 or 6, and `T` never | 9 % | Work on it: the melody and the rhythm come first in the plan |
| **Perhaps:** `M` + `R` in 4 or more, but not "yes" | 59 % | No training. One more page: only `T` against the better one of the two, six new pairs. Work on it only if it wins 5 of 6 |
| **No:** `T` or "no difference" in 4 or more | 10 % | No more work on melody or rhythm. The time goes to the sound itself |
| **Not clear:** 3 and 3 | 22 % | The gain is small, if there is one. No training, no second page |

"By guessing" = a letter by lot in each question, never "no difference".
Which part: `R` 4 or more over `M`: the rhythm first. `M` 4 or more over `R`: the melody only. Else both together. (Changed by the check on 1 January 2027, before any answer; it was "2 or more", which comes by guessing in 69 of 100 cases, 4 or more in 22. See `check.md`.)
What the owner writes in "What sounds wrong?" goes before this table, if it names a fault of a clip.

## 7. Forecasts (I, before any number)
| | forecast |
|---|---|
| factor that brings the mean back to a usual spread | 1.25 |
| `M` less `T`, RMS | 1.7 semitones |
| `R` less `M`, RMS of the starts | 45 ms |
| melody in the sound against the points | 0.4 semitones |
| wrong words in clear speech, `T`, `M`, `R` | 2, 2, 4 % |
| wrong words in noise, `M` less `T`, `R` less `T` | -1, +1 points |
| likeness, highest | woman 0.35 (near the limit as until now), man 0.25 |
| UTMOS22, `M` less `T`, `R` less `T` | -0.02, -0.05 |
| sentences that fall out by a fault of the method | 1 or 2 |
| the owner: yes / perhaps / no / not clear | 10 / 45 / 30 / 15 % |

## 8. Log
- 01:43 UTC, **the numbers of the readers** (M, `scripts/forms.py`; no sound of `M` or `R` yet). All 20 sentences have the same sounds and syllables in our engine and in the table of the readers. The SD of the mean curves is 0.80 of that of one reader, so the simple factor is 1.245 (forecast 1.25).
- 01:43 UTC, **a change of section 2, point 3, before any sound of `M`.** With one factor for everything `M` is right for these readers (SD 2.26 women, 2.47 men) but flatter than `T` (2.95, 3.00): the readers of ARCTIC read plain sentences with less movement than readers of stories (77 readers of LibriTTS: 2.9 and 3.0 inside a statement). Then the owner would compare "flat" with "lively", not two melodies. But to make the whole mean wider also makes its common slide wider, which is the fault of `T`. So I split each curve into two parts: what depends only on the place in the sentence (start, end, line between them; nine numbers, the same for all 20 sentences) and the rest, which belongs to this sentence.

  | SD, semitones | readers of ARCTIC (women, men) | readers of LibriTTS | `T` (woman, man) | `M` now |
  |---|---|---|---|---|
  | common slide | 1.5, 1.6 | 1.4, 1.5 | **2.2, 2.1** | 1.4, 1.5 |
  | the rest: this sentence | 1.9, 1.8 | 2.6 to 3.4 | 2.0, 2.2 | 2.0, 2.2 |

  **The common slide of `M` has the size of a usual reader (a mean does not make it flatter, because all readers do it). The rest is made larger by 1.69 until it is as large as in `T`**, which is a little more than in a usual ARCTIC reader. So `M` is not flatter than a usual reader, and it is not flatter than `T` in the part that the sentence decides. The last syllable: usual reader -2.8 and -3.1 semitones under the mean, `M` -2.8 and -3.1, `T` -5.2 and -5.0.
- `M` less `T` 2.0 semitones RMS in the points (forecast 1.7); `R` less `M` 55 to 62 ms in the starts of the sounds (forecast 45). One pause more or less in some sentences: where half of the readers pause.
- PocketSphinx against the true borders of our own sounds: mean differences of 0 to 9 ms for most kinds of sound, 23 to 29 ms for H, 17 for L R W Y of the woman. They are taken away.
- **The choice by the rule** (`data/choice.txt`): woman a0125, a0185, a0336; man a0199, a0368, a0088. a0031 is out by its length (1.9 s). All six are over the limits of 1.25 semitones and 25 ms.
- 01:53 UTC, **a fault of the method in the first `M`, repaired for all sentences** (seen in a picture of the curves, before any score of words or opinion was used). In unstressed syllables of 30 to 50 ms the curve jumped by 4 to 6 semitones. Two reasons: (1) two readers had points about 11 semitones too low (creak or octave fault of Praat), just inside my limit of 12; (2) after P, T, K the pitch of real readers starts higher for a moment, and the factor 1.69 made this larger. Now: a point more than 2.5 spreads from the middle reader at this point is not used (0.6 % of the points); the height of the syllables and the movement inside them have their own factor, each until it is as large as in `T` (woman 1.77 and 1.42, man 1.75 and 1.51); in syllables whose vowel is shorter than 100 ms the movement is smaller in proportion. Also: no sound in `R` is shorter than 30 ms (before the last factor). The pitch of `M` is now not faster than that of `T` (99 %: 70 and 72 semitones a second, `T` 78 and 80). The choice of the sentences by the rule stays the same.
- 01:56 UTC, **the control:** the numbers of `T` taken out and given back make the same sound (largest error of 40 texts -58 dB under the sound; the numbers had six digits). So the way in is right.
- **Melody and times arrive in the sound** (M, `scripts/arrive.py`, `data/arrive.txt`, all 20 sentences; Praat and PocketSphinx on the finished sound):

  | | `T` | `M` | `R` |
  |---|---|---|---|
  | pitch in the sound less the points, RMS, woman / man, semitones | 0.35 / 0.31 | 0.35 / 0.31 | 0.35 / 0.30 |
  | likeness of the two curves, r | 0.991 / 0.993 | 0.986 / 0.991 | 0.987 / 0.992 |
  | clicks in a clip, woman / man | 0.17 / 0.03 | 0.10 / 0.07 | 0.07 / 0.12 |
  | pitch steps over 2 semitones in 5 ms, 40 clips | 13 | 8 | 9 |

  Starts of the sounds, `R` less `M`: asked 77 and 82 ms RMS, found 78 and 82; difference 15 ms (the steps of PocketSphinx are 10 ms), r 0.98.
- **Level follows the melody a little** (M): the vowels of `M` are 1.2 (woman) and 1.4 dB (man) louder or softer than in `T` (RMS), those of `R` 1.1 to 1.2 dB against `M`. This is the engine's own way.
- **The six sentences** (M, `data/differences.json`; `R` and `T` have the same total length):

  | | `M` less `T`, RMS (largest), semitones | `R` less `M`, starts of the sounds, ms | lengths, ms | seconds |
  |---|---|---|---|---|
  | woman a0125 He was determined now ... | 1.6 (4.3) | 39 | 16 | 3.2 |
  | woman a0185 The questions may have come ... | 1.8 (3.4) | 41 | 19 | 2.5 |
  | woman a0336 So unexpected was my charge ... | 1.6 (5.2) | 103 | 21 | 3.1 |
  | man a0199 Thus had the raw wilderness ... | 2.0 (3.7) | 48 | 23 | 3.0 |
  | man a0368 I just do appreciate it ... | 1.7 (5.1) | 70 | 18 | 3.4 |
  | man a0088 He made sure that ... | 2.5 (6.1) | 61 | 19 | 3.9 |

  No sentence had a fault of the method after the repair, so none was replaced. The largest differences are at the end: `T` falls deep in the last syllable, `M` does not.
- **Words in clear speech:** all four recognisers hear all words of all 18 clips (two noises of the engine). No clicks in the 18 clips, if not in `T` itself (a0199, one).
- **Bands** (`data/bands.txt`): `M` and `R` are within 0.7 dB of `T` in all bands up to 14 kHz on all 20 sentences; on the six sentences within 1.0 dB.
- **Likeness** (M, `data/likeness.txt`; highest of the ten readers, three models; limit 0.35): all 20 sentences of a form together: woman `T` 0.19, 0.316, 0.16; `M` 0.21, 0.315, 0.17; `R` 0.20, 0.318, 0.16; man `T` 0.20, 0.284, 0.17; `M` 0.22, 0.277, 0.19; `R` 0.22, 0.276, 0.18. Three clips of the page: 0.31 or less. **All under 0.35.** The melody and the rhythm of the readers do not bring our voices nearer to one reader.
- **See also `check.md`: an independent check, with small repairs of the page and of the rule.**
- **The page** `snapshots/melody-ear-1/` (M, `data/page-test.txt`): all tests passed in Chromium at 390 pixels, also 320 pixels and text of two times the size, light and dark, keyboard, without storage. 1.0 MB of clips, all -24.3 LUFS, the same length in a question. I looked at both screenshots. WebKit of Playwright is not installed here: **Safari and an iPhone are not tested (N).**
- 02:04 UTC, **opinion programs, for the record only** (M, `data/opinion.txt`, 20 sentences, SE over the sentences): woman `M` less `T`: UTMOS22 -0.004 (0.011), SCOREQ -0.013 (0.019), DistillMOS -0.043 (0.065); `R` less `T`: +0.014 (0.027), +0.003 (0.026), -0.053 (0.085). Man `M` less `T`: -0.021 (0.011), +0.011 (0.021), -0.038 (0.018); `R` less `T`: -0.028 (0.018), -0.008 (0.028), -0.032 (0.032). Only one of the 12 is 2 SE from 0, which is about what chance gives. They liked our melody more than that of a real reader before (`../reader-melody-20261231/`), so this is no vote against `M` or `R`.
- 02:09 UTC, **words, all 20 sentences** (M, `data/words.txt`; 198 words, four recognisers, six noises at 0 dB): the table above. In clear speech 1.3 to 2.8 % in all forms, and most of it is the spelling "worshipped", the name Gregson and "re-entered", that our engine says as "ray entered" in `T` and `M` (a small fault of the word list, N: not repaired here).
- **Forecasts:** factor 1.25: right (then replaced). `M` less `T` 1.7: 2.0. `R` less `M` 45 ms: 54 and 62. Melody in the sound 0.4: 0.33. Words in noise -1 and +1: about right, all inside the error. Likeness woman 0.35: 0.32, man 0.25: 0.28. UTMOS22 -0.02 and -0.05: about right. Sentences with a fault: 1 or 2, found none, but the method itself had one fault that I repaired for all.
- **How to make it again** (scratch folder, tables of `../reader-melody-20261231/`): `engine.py`, `say.mjs numbers`, `say.mjs sounds` for `T`, `forms.py`, `say.mjs sounds` for the other forms, `arrive.py`, `hear.py`, `words.py`, `likeness.py`, `bands.py`, `page.py`, `page-test.mjs`. Recordings and single curves of readers stay in the scratch folder; the repository has only means of 9 or 10 readers inside our own sound.
