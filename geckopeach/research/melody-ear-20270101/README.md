# Is it the melody? A short blind test of the best case (started 1 January 2027, 01:45 UTC)

Branch `wip/geckospeach-melody-ear` = `wip/geckospeach-probe-check`. Engine: `snapshots/people-live-23/engine/` of master, persons `womanask2` and `manask2`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 7 were written and pushed before any number and any sound of this work.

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
Which part: `R` at least two times more often than `M` (difference 2 or more): the rhythm first. `M` 2 or more over `R`: the melody only. Else both together.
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
