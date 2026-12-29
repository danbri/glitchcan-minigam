# Rhythm and melody that use the meaning of the text (started 2026-12-24, 17:06 UTC)

Branch `wip/geckospeach-meaning`. Voice: man 3 (rate 1.3, pitch 0.8). The owner about this voice: "The intonation/rhythm is good but not so natural yet".
Today: `src/prosody.js` with `data/prosody-man.json`. It knows sounds, stress and place, not what the words mean.
No person has listened, if the text does not say so.

**Independent check (21:40 UTC): partly confirmed**, record [`chk/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/meaning/chk/README.md). The ends of the sentences are confirmed in the sound. The gain for the main word is smaller in the sound than in the plan (+4.2 +- 1.4 points, not +6.4), and no sentence of the six clips shows it. The gain from the language model depends on the network: with a better trained one it is about half for the pitch (-1.1 to -1.3 %, not -2.6 %), and nothing for the lengths (BERT vectors, -0.1 to -0.3 +- 0.2 %, not -1.0 %).
Lines with "(check)" were corrected then.

**Answer (19:35 UTC) [measured if not marked]:**
1. **The meaning of the words, read by large language models, helps the prediction only a little:** pitch error -2.7 %, length error -1.7 % (over 10 SE here, but under our limit of 3 %; (check) smaller with a better trained network). With three other readers of the same sentence known, the gain would be 5 and 7 %. So nothing of this goes into the page.
2. **The melody had two faults, and both came from our own code and data, not from missing meaning:** each statement ended 1.4 semitones too deep, and the wrong word was the main one too often. They are repaired: ends -3.9 semitones (men -4.3, before -5.7); main word right in 50.1 % (before 43.6; two men with each other 52). A listener can probably hear both [inferred]. (check) These numbers are from the plan of the pitch, not from the sound. The sound of the ends can probably be heard; the main word changes for the better in only about 4 of 100 sentences, so a few clips cannot show it.
3. The new file is `data/prosody-man3.json`. `ear` and words are not worse (T20 -2.8 +- 1.5, measured before a last small shift of the pitch: section 6; (check) the file as it is: -1.2 +- 1.4). It is in the sound lab as "Sentence melody: new", not on the homepage. **No person has listened.**

## 1. Rules, written before any result (17:08 UTC)

**Data.** The measurements of `../g4women` (CMU ARCTIC `bdl`, `rms`, `slt`, `clb`; sentences a0001 to b0450; first aligner for the lengths, Praat for the pitch). `split` = train, about 833 sentences of each speaker. T20, V, M and the sealed sentences are not used in step 1.
**Folds.** The same 6 folds by sentence as in `../g4women/four.py`: a sentence is out for all speakers at the same time.

### Step 1: the ceiling
Open language models, only to make inputs: GPT-2 small (`openai-community/gpt2`, licence MIT) and BERT base (`google-bert/bert-base-uncased`, licence Apache-2.0). Each sentence is read alone.
- **a. today:** the inputs of `prosody.js`, 96 hidden values, speaker as input (form "four+" of `../g4women`). Also `bdl` alone (48 / 32) and `rms` alone.
- **b. + surprisal:** for the word before, the word itself and the word after: how unexpected it is for GPT-2 (from the words before it), how unexpected for BERT (from all other words), and how open the place was (entropy of GPT-2).
- **c. + vectors:** the BERT vector of the word, reduced to 8, 16 or 32 numbers. The reduction is fitted only on the training sentences of the fold: main directions (PCA), or directions that predict the rest that form a leaves (PLS).
- **d. + both.**

Two trainings for each form. Error: RMS of ln length, and RMS of the pitch in semitones, all sentences out of the fold. Differences are paired by sentence text, the mean of the speakers first, +- 1 standard error (SE).
**Also:** which part of the rest that two speakers share is explained (as `even.py`). **And the real limit:** form a with one more input, the mean rest of the OTHER three speakers in the same place. No text model can be much better than this.
**Decision:** if the best of b, c, d lowers neither the error of the lengths nor that of the pitch by 3 % (relative) and 3 SE, step 2 is not done, and all time goes to step 3.
The best of several forms is a little too good by chance; so with a result between 3 and 4 % the choice is repeated with new trainings.

### Step 3: what a listener can hear in the melody
Reference: `bdl` and `rms` against each other, on the same sentences. Measured for our model (out of the fold) against each of them:
1. **The most prominent word:** the word with the highest pitch over the line of the phrase (a straight fall is removed); and the word with the largest prominence = pitch over the line + length over the usual + level, each divided by its spread. How often is it the same word?
2. **Size of the step** at that word, in semitones, over the mean of the other accented words.
3. **Fall inside a phrase**, semitones for each second and in total.
4. **The end**: pitch and movement of the last syllable.
For each: mean, spread between sentences, and the correlation with the person. A fault = our model is farther from both men than they are from each other, by more than 2 SE.
The largest fault (in units of the spread of the men) is repaired, if possible.

### Acceptance of a new timing file for man 3
Ear on T20, one time, rate 1.3 and pitch 0.8, four renders, paired: not worse than today by more than 2 points or 1 SE, the larger one. Words wrong (two recognisers): not over 1 point more. `prosody-test.mjs`, `net-text-test.mjs`, `song-check.mjs` pass. The old file stays, and an option gives exactly the samples of today.

### Forecast [inferred, before any result]
Surprisal gives 0.5 to 1 % for the lengths and 1 to 2 % for the pitch. Vectors give 1 to 3 % for the lengths and 3 to 5 % for the pitch. The limit from the other three speakers is about 10 % for the lengths and 15 to 20 % for the pitch.
So I expect that step 1 fails for the lengths and just passes for the pitch.
Step 3: the two men agree on the most prominent word in about half of the sentences, our model agrees with each of them in about 40 %. The largest fault is the end (too deep, already known: -6.5 against -3.9 semitones).

## 2. Step 1, the result (18:12 UTC): the ceiling is under the limit, step 2 is not done [measured, about 830 texts, out of the fold, two trainings; `tables/lengths.txt`, `tables/pitch.txt`]

Change of the error against today's inputs, in % (all four speakers; paired by text, +- 1 SE):

| form | lengths | pitch | part of the rest shared by two speakers that is now explained: lengths / pitch |
|---|---|---|---|
| surprisal (GPT-2, BERT, entropy) | -0.24 +- 0.08 | -0.37 +- 0.05 | 4 % / 3 % |
| BERT vector, 8 numbers | -0.54 +- 0.08 | -0.78 +- 0.08 | 4 % / 5 % |
| 16 numbers | -0.94 +- 0.10 | -1.90 +- 0.12 | 9 % / 12 % |
| 32 numbers | -1.03 +- 0.12 | -2.63 +- 0.15 | 12 % / 17 % |
| ridge to the rest | -1.37 +- 0.10 | -2.48 +- 0.15 | 13 % / 21 % |
| surprisal + ridge | **-1.69 +- 0.11** | -2.61 +- 0.15 | 17 % / 21 % |
| surprisal + 32 numbers | -1.12 +- 0.12 | **-2.69 +- 0.15** | 13 % / 18 % |
| **limit: the rest of the other three speakers is known** | **-6.95 +- 0.23** | **-4.98 +- 0.24** | all |
| `bdl` alone, best form (surprisal + ridge) | | -2.62 +- 0.27 | |
| `rms` alone, best form (surprisal + ridge) | | -3.25 +- 0.22 | |

- **The meaning is in the voice: the gain is certain (17 SE), but it is small.** The best form lowers the pitch error by 2.7 % (0.04 semitones) and the length error by 1.7 % (0.006 ln). Both are under the limit of 3 %, so by the rule step 2 is not done. (`rms` alone goes over 3 %; the rule counts the four speakers together, and man 3 uses `bdl`, 2.6 %.)
- A large language model finds about half of what can be found for the pitch and a quarter for the lengths. Cheap inputs (word frequency, word class, said before) would find less than that. So they are not worth 300 kB.
- How unexpected a word is gives almost nothing when the present inputs know stress, word class and place.
- What two persons share is 21 % of the rest of the pitch, 39 % of the lengths. The larger part of what we do not predict is the person and the moment.
- My forecast was right for the kind of result, a little too high for the pitch and the limits.
- Limits: 830 sentences from old novels, each read alone, with no text before it. So "said before" and contrast across sentences cannot be tested here at all. The errors count all syllables; section 3 counts the main word.

## 3. Step 3: today's melody against the men (18:13 UTC) [measured, 824 sentences not seen by the network (six timing files, `folds.py`), four seeds; `tables/hear-today.txt`]

| | `bdl` | `rms` | today | today without the bank of real deviations |
|---|---|---|---|---|
| main word is that of the other man, % (by chance 23) | 52 +- 2 | 52 +- 2 | 46 +- 1 with `bdl`, 40 +- 1 with `rms` | 50, 48 |
| step at the main word, semitones | 2.17 | 2.77 | 2.17 | 1.86 |
| slope of the accents in a phrase, semitones/s | -1.70 | -1.48 | -2.11 | -2.10 |
| last syllable, over the mean of the sentence | -4.3 | -4.3 | **-5.7** | -5.6 |
| movement in it | -4.1 | -3.6 | **-5.1** | -5.2 |

(All SE of the lower rows 0.02 to 0.2. The model is measured only at the places where the pitch of the man is measured. Without this the end looks 2 semitones too deep, with it 1.4: a weak, unmeasured end of a man must not count.)
1. **The end of each statement is 1.4 semitones too deep (12 SE), and the voice falls about 30 % too fast before it.** The cause is in our code: the flat average is stretched by 1.3 to get lively accents, and the usual fall of a sentence, which was not flat, is stretched too.
2. **The main word is right 6 to 12 points less often than between two men.** The bank costs 4 to 8 of these points: it takes the "chance" part of another sentence and so moves the main word.
3. The size of the step is right.

**Can other inputs repair the main word?** (`mainword.py`, `tables/mainword.txt`: usual pitch at the recorded times, same main word as each man, mean of the two; the men with each other 51.9 %. A usual pitch has no part of chance, so it can agree with a man more often than another man does.) Today's network 49.3; the language model with it 51.7 (+2.4 +- 1.1); **the network of all four speakers without a language model, middle of the two men 53.9 (+4.7 +- 1.2)**; the same with the language model 55.8 to 56.3.
So most of the gain needs no new inputs, only more speakers.

## 4. Rule for the repair (18:14 UTC, before any result of it)

Four changes, all without new inputs:
- **N, networks:** lengths and pitch from the networks of all four speakers (96 hidden values), with the speaker input half `bdl`, half `rms`. Man 3 is mostly a mix of these two.
- **B, line:** the stretch works round the usual melody of the PLACE (a linear fit of the usual pitch to the place in the phrase and in the sentence), not round one mean value. So accents are stretched, the fall and the end are not.
- **W, bank:** the real deviation of a syllable has two parts: its mean (it moves the main word) and its shape. Each gets its own size: mean 0, 0.3 or 0.6; shape 0.6 or 1.
- **G, gain:** 1, 1.15, 1.3, 1.45, 1.6.
**Choice** on the same 824 sentences out of the fold, two seeds: only settings with step at the main word 2.0 to 2.9, SD of the syllables 2.2 to 2.65, slope between -1.9 and -1.3, end between -4.8 and -3.8 semitones (the two men with a margin of about 10 %) and speed of the pitch not under that of today. Of these the one with the main word right most often (mean of the two men). If two are within 1 point: the one with the spread of the end between sentences nearer to the men (2.2 and 1.5), because each text with the same end is also a fault.
**Passed** if the main word is right more often than today by more than 2 SE, and the end and the slope are nearer to the men by more than 2 SE. Then ear and words as in section 1.
**Forecast [inferred]:** main word +6 points; end -4.5; `ear` within 1.5 points of today.
**Clips for a listener:** `texts-clips.json`, five everyday sentences and one paragraph of four sentences, written before any sound or score of the new form (18:16 UTC). All six are given, seed 0, no selection.

## 5. The repair (18:40 UTC) [measured, 824 sentences out of the fold; all 33 settings: `tables/grid.txt`; the chosen one: `tables/chosen.txt`]

**Chosen by the rule of section 4:** all four changes, gain 1.6, real deviations: mean 0, shape 1.

| | `bdl`, `rms` | today | new | |
|---|---|---|---|---|
| main word right, % (the men with each other 52) | | 43.6 | **50.1** | +6.4 +- 1.2 |
| last syllable over the mean, semitones | -4.3, -4.3 | -5.7 | **-3.9** | error in a sentence 1.86, now 1.15 (-0.71 +- 0.07) |
| slope of the accents, semitones/s | -1.7, -1.5 | -2.1 | **-1.6** | error 1.13, now 0.95 (-0.18 +- 0.03) |
| step at the main word | 2.2, 2.8 | 2.2 | 2.3 | |
| movement in the last syllable | -4.1, -3.6 | -5.1 | -4.1 | right on the average, but the error in a single sentence is larger: 2.47, now 2.83 (+0.36 +- 0.08) |
| speed inside a syllable, semitones/s | 20.9, 26.7 | 19.2 | 22.8 | |
| SD of the syllables | 2.4, 2.5 | 2.6 | 2.2 | a little too small now |
| SD of the end between sentences | 2.2, 1.5 | 2.0 | 1.7 | |

**The rule is passed.** Which change gave what: the networks +3.3 points for the main word; the line repairs end and slope (end -5.4 to -4.1); the bank without its mean part +4 points; the gain keeps the step and the spread.
- **Tempo:** the middle of the two men speaks 10 % slower than `bdl`. The owner chose rate 1.3 with today's tempo, so all lengths of the new file are made shorter by one factor (0.903). This was decided before any score.
- On V (20 sentences, `tables/direct-v.txt`): the end -4.3 (today -6.5; men -3.9, -4.5). Error of the lengths without the tempo: against `rms` 0.432, now 0.368; against `bdl` 0.380, now 0.395. Error of the pitch: against `rms` 2.29, now 2.00; against `bdl` the same.
- File: `data/prosody-man3.json`, 195 kB with gzip (today 153 kB). It is loaded in place of the old one. Time for a sentence: the same work with networks of 96 in place of 48 and 32 values.

**Scored next (written 18:42 UTC, before any score):** man 3, rate 1.3, pitch 0.8. First V + M (70 texts, two renders) as a warning; then T20 one time, four renders, which decides.

## 6. Ear, words and tests (19:35 UTC) [measured, man 3, rate 1.3, pitch 0.8, page code, network `net-man3.bin`; `tables/ear-words.txt`]

`ear` x 100, reference `none4`, lower is better, paired by text, new minus today:

| | today | new | difference |
|---|---|---|---|
| V + M, 70 texts, 2 renders, first form | 38 | 35 | -3.3 +- 0.9 |
| **T20, one time, 4 renders, first form** | 40 | 37 | **-2.8 +- 1.5** (15 of 20 lower) |
| V + M, 2 renders, the form of the file | 38 | 36 | -2.1 +- 0.9 |

- **Passed: not worse.** The step is far too small to say "better": under 10 points `ear` is only a hint, and it does not hear melody well.
- **One change after T20:** the first form was 0.48 semitones higher than today before the end of the sentence (`height.mjs`). The owner chose the height (pitch 0.8), so the file was moved down by this constant. T20 was not scored again. V + M shows a cost of 1.2 points for it.
- Words wrong: V + M 0.6 % today, 0.5 % new (570 words, two recognisers, two renders); T20 0.2 % today, 0.2 % new (202 words, two renders of the four, the first form). Passed.
- Tests: `prosody-test.mjs` (also with `prosody-man3`), `net-text-test.mjs` (also with `--pros prosody-man3.json`: 1,116 runs, 0 failed), `song-check`, `number-test`, `spoken-test`, `compact-check` (0 faults), `lab-check`, `net-page-check`, `details-check`, `a11y-check` pass.
- With today's file the changed `src/prosody.js` gives exactly the same times, pitch and pulses as before (140 readings, 0 different).
- Cost: 13 ms for a sentence in place of 6 (Node on this machine; a phone is slower). 42 kB more with gzip, if the new file is loaded in place of the old one.
- NOT tested: a real iPhone, Safari, a person.

## 7. To hear

`clips/c1-today.mp3`, `clips/c1-new.mp3` to `c6`: five sentences and one paragraph, each pair with equal loudness. The main word of each: `tables/clips-words.txt`. Differences to listen for: the ends are softer ("Scotland", "winter", "home"). (check) The main word is the same in all nine sentences of the clips, if it is measured as in section 3 (pitch over the line of the sentence, from the sound). `tables/clips-words.txt` shows the highest word without that line; there "Yesterday I asked her to keep it inside" changes from YESTERDAY to KEEP.
In the sound lab the slider "Sentence melody" (group "Rhythm and pitch") gives today or new (letter `v` in the settings code: `G1v1`). "Before" is always the homepage. The homepage and the compact engine are not changed.

## 8. What is left

1. **The meaning across sentences is not solved.** In "My neighbour has a new dog. The dog is very small" nothing knows that "dog" is new and then known. ARCTIC has single sentences only, so it cannot teach this. It needs connected speech with a free licence: one reader, whole chapters, the pitch and times measured, the text before as input.
2. The language model gives 2 to 3 points more for the main word (54 to 56 %) on top of the networks of four speakers. That is a small gain for a large file. Do it only with point 1.
3. The movement inside the last syllable is right on the average but not in the single sentence. The pitch spread between syllables is now 0.2 semitones under the men.
4. **"Another reading" of the sound lab changes little with the new melody.** Between two readings the mean pitch of a syllable moves 0.0 semitones (today 1.24), and the highest word is never another one (today in 30 %). (check) This is true for statements without a comma only. Commas and questions still use chance: of 29 everyday sentences 24 % have more than one main word in 8 readings (today 90 %). Only the shape inside the syllables changes (1.1 semitones). This is the price of the right main word: real variety needs a reason in the text, not chance. A size between 0 and 1 for the fourth value of `choice.spread` gives some variety back and costs main words (`tables/grid.txt`).
5. Commas and questions keep their old melody (LibriTTS); only statements changed.

**My forecast against the result:** surprisal 0.5 to 1 % (0.24, 0.37), vectors for the pitch 3 to 5 % (2.7), limits 10 and 15 to 20 % (7 and 5): all too high. "The end is the largest fault": right. Main word +6 (+6.4): right. `ear` within 1.5 points (-2.1 to -2.8 +- 1): a little more.

## 9. Repeat

Scratch folder `/home/user/wt-diff-dl/meaning`. `lm.py` (words.pkl), `ceil.py run|table`, `folds.py`, `hear.py`, `mainword.py`, `new.py folds`, `grid.py`, `chosen.py`,
`new.py final <prosody-man.json> <out.json> '{"gain":1.6,"spread":[0,1,0,0]}' -0.48`, `height.mjs`, `render.sh`, `../speakers/score4.py --pair`, `../join/words.py`, `clips.py`, `show.mjs`.
Language models: `openai-community/gpt2` (MIT) and `google-bert/bert-base-uncased` (Apache-2.0). Nothing of them is in the page files.
