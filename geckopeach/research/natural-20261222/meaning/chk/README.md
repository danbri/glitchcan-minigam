# Independent check of "Rhythm and melody that use the meaning of the text" (started 2026-12-24, 20:13 UTC)

Checked: branch `wip/geckospeach-meaning`, commit `5938d1e83`, record [`../README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/meaning/README.md). Branch of this check: `wip/geckospeach-meaning-check`.
Voice: man 3, rate 1.3, pitch 0.8. `ear` x 100, reference `none4`, lower is better. SE = standard error over sentences, never over phones. No person has listened.

**Answer (21:40 UTC): PARTLY CONFIRMED** [measured if not marked]
1. **The softer ends are real, in the sound.** On 824 sentences that the timing files did not see, the last syllable of today is 5.5 semitones under the mean, the new one 4.2, the two men 4.3. On 23 new statements the end is 1.1 +- 0.2 semitones higher.
2. **The main word: right more often, but less than reported.** In the sound 42.8 to 47.0 % (+4.2 +- 1.4 points; two men 52), not 43.6 to 50.1 (+6.4). That is a net change for the better in 4 of 100 sentences. In the six clips no sentence has another main word.
3. **The language model helps less than reported.** The table of step 1 compared it with a network that was not trained as well as possible. The decision (no language model) stays right.
4. No leak was found. Today's option gives exactly today's samples. `ear` and words are not worse, also for the file as it is.
5. No person has listened. No test on an iPhone or in Safari.

## 1. Rules (20:16 UTC, before any result of this check; the numbers of the checked record were known)

**A. Leaks.** No sentence of T20 or V in the training; the same folds for all speakers; no text two times; strings of five words that the test texts share with the training texts.

**B. Step 1 again** (`own1.py`, a program of its own: other network code, other fold split, 5 folds from a random order with seed 20261224). Four speakers, one training for each fold and form, two start numbers. Forms: a = today's inputs; a+ = a with 192 hidden values (a larger network); p = a + BERT vector as 32 numbers (main directions fitted on the training sentences); q = the same 32 numbers, but the words of the training and test sentences changed places among all words (same size, no meaning); w = 32 random numbers for each different word (the word is known, its meaning is not).
The claim "the gain is certain" holds if p is better than a, a+ and q by more than 3 SE. If w gives as much as p, then the gain is "which word", not "what it means".

**C. Step 3 again, from the SOUND** (`own3.py`). The checked tables use the pitch of the plan. Here: timing files trained with the 5 folds of B, today's form and the new form; 400 sentences of `bdl` by chance (first 200; changed at 20:23 UTC, before any sound of this part, because the SE would be too large) (seed 20261224), each spoken by the file that did not see it, man 3, rate 1.3, pitch 0.8, seed 0.
Praat measures the pitch in our sound with the same settings as in the recordings of `bdl` and `rms`. Two measures of the main word: (1) the highest syllable over a straight line (theirs); (2) an own one: the largest step up from the mean of the neighbour words, content words only.
The claims hold if the new form is better than today by more than 2 SE: main word (mean of the two men, measure 1), and the distance of the end to the men is smaller.
Addition (21:12 UTC, after the first 400 sentences gave main word +3.9 +- 2.1, just under 2 SE): the other 424 sentences are spoken too, one time. The answer for the main word is the mean over all 824, and because this is a second look the limit is 2.5 SE. No further look.
Also: is the choice from 30 settings too good by chance? The setting is chosen on one half of the 824 sentences and measured on the other half, 50 random halves.

**D. New texts** (`texts.json`, 20 texts, written before any sound). Today and new, seeds 0 to 3.
- Words wrong, two recognisers: not over 1 point more. `ear`: not worse by more than 2 points or 1 SE, the larger one.
- From the sound: end of each statement; ends of the yes/no questions (n11, n12, n20) must rise in both, the other questions must not change by more than 1 semitone; how often is the highest word a function word; mean pitch and time of each text within 0.5 semitones and 3 %.
- Long texts: the end of each sentence inside the text; range of the pitch over the text.
**E. T20 on the file as it is** (the checked record scored T20 only for a form before the last shift): one time, four renders, the acceptance rule of `../README.md`.
**F. Today is today:** the code of `master` and the code of the branch with today's file give the same bytes for the 20 texts, two seeds; the homepage files are the same as on `master`.
**G. Kokoro as a third reader** (only a hint, not a rule): the main word of today and new on V, M and these texts against the main word of the voice Kokoro-82M (`am_michael`, `bm_george`).
**H. The two pairs for the owner, by a rule:** of the six pairs of `../clips/`: (1) the single sentence whose end differs most in the sound; (2) of the others, the text in which the most sentences get another main word in the sound (if equal: the longer text). This says where there is something to hear, not what is better.

**Forecast [inferred]:** A clean. B: p -2 to -2.8 %, q +0.5 %, w about half of p. C: main word +4 to +7 points, end 1.5 semitones nearer. D, E: no difference outside the limits. F: equal.

## 2. Results

**A. Leaks: none found.** 834 training texts, 40 texts of T20 and V, no text in both. No text is there two times. The folds go by text, so all four speakers of a text leave together. No string of five words of T20, V, M or the clips is in the training texts. Two pairs of training texts share a string of five words ("on the spur of the moment"); this is too little to matter.
The main directions of the BERT vectors are fitted without the fold. The SE in the checked tables count sentences, not phones: correct. All six clips are given, and a new render gives the same bytes: no choice of seed or sentence.

**B. Step 1 again** (`tables/step1-pitch.txt`, `tables/step1-lengths.txt`; 834 texts, 5 other folds, two trainings, change of the RMS in %)

| form | pitch | lengths |
|---|---|---|
| a: today's inputs, 96 hidden values (RMS 1.598 semitones, 0.364 ln; checked work 1.616, 0.370) | 0 | 0 |
| a+: today's inputs, 192 hidden values | -0.67 +- 0.11 | -0.75 +- 0.14 |
| p: with BERT, 32 numbers (checked work: -2.63, -1.03) | -1.28 +- 0.20 | -0.26 +- 0.17 |
| p+: the same, 192 hidden values | -1.79 +- 0.22 | -0.82 +- 0.17 |
| q: BERT of other words, 32 numbers | +2.77 +- 0.15 | +3.17 +- 0.16 |
| w: random numbers for each word | +2.09 +- 0.17 | not done |
| **p against a+ (a larger network without the new inputs)** | **-0.62 +- 0.21** | **+0.49 +- 0.19** |
| **p+ against a+ (same hidden size)** | **-1.13 +- 0.22** | **-0.06 +- 0.18** |
| limit: the rest of the other three speakers is known (checked work: -4.98, -6.95) | -4.89 +- 0.22 | not done |

- For the pitch the vectors carry something: BERT of the right word is much better than BERT of another word (-3.95 +- 0.22). By the rule of B (better than a, a+ and q by more than 3 SE) the claim just fails, because p against a+ is 2.95 SE. With equal hidden size it is 5 SE. So: a real gain, about half as large as reported.
- For the lengths the gain of the vectors is not there. The form "ridge to the rest" of the checked work (-1.4 and -1.7 %) was not repeated here.
- Wrong inputs of the same size make both errors 2 to 3 % larger. So a small gain of new inputs is always a mixture of what they tell and what they cost.
- My network with today's inputs alone is 1 to 2 % better than the one of the checked work. The folds differ (5, not 6), so this comparison is not exact. A better training of today's inputs costs nothing in the page and gives about as much as the language model [inferred].

**C. Step 3 again, in the sound** (`tables/sound2.txt`, `tables/plan.txt`; other folds, own trainings, man 3, rate 1.3, pitch 0.8, one seed)

| 824 sentences | `bdl`, `rms` | today | new | new minus today |
|---|---|---|---|---|
| main word right, plan | | 45.1 | 50.7 | +5.6 +- 1.3 |
| **main word right, sound** (the men with each other 51.9) | | 42.8 | 47.0 | **+4.2 +- 1.4** |
| the same, own measure (step over the neighbour words; the men 54.0) | | 44.7 | 49.3 | +4.6 +- 1.4 |
| **last syllable over the mean, semitones** | -4.3, -4.3 | -5.5 | -4.2 | **+1.41 +- 0.05**; error in a sentence -0.43 +- 0.05 |
| movement in the last syllable | -4.1, -3.6 | -4.8 | -3.6 | right on the average, error in a sentence +0.22 +- 0.08 |
| slope of the accents over the sentence, semitones/s | -1.6, -1.4 | -1.7 | -1.4 | +0.22 +- 0.04 |
| SD of the syllables | 2.4, 2.5 | 2.6 | 2.3 | -0.31 +- 0.01 |

- First look, 400 sentences: main word +3.9 +- 2.1. Second look, the other 424: +4.5 +- 1.8. All: 3.0 SE, over the limit of 2.5 SE.
- In 62 % of the sentences today and new have the same main word.
- The slope of today is nearly right by this measure (one line for the whole sentence). The checked record measured inside each phrase and found -2.1. So "the voice falls 30 % too fast" depends on the measure.
- The choice from 30 settings did not make the number too good: +6.3 on the half of the choice, +7.0 on the other half (`tables/half.txt`; without the condition for the speed of the pitch).

**D. Twenty new texts** (`tables/texts.txt`, `tables/ear-own.txt`, `tables/words.txt`; four seeds)
- Words wrong of 254: 0.6 and 0.8 % today, 0.8 and 0.8 % new. All errors are ways to write numbers ("6.45", "3rd May").
- `ear` -2.1 +- 1.6 (12 of 20 lower): not worse.
- Ends of 23 statements: -4.9, new -3.8 (+1.1 +- 0.2). Questions: the same as today; yes/no questions rise in both.
- Long texts: each sentence inside the text also ends softer. The range of the pitch over a text is 0.6 +- 0.3 semitones smaller.
- The highest word is a function word in 18 % (today) and 13 % (new) of the readings.
- **Two small faults against my rule:** the mean pitch of 4 of the 20 texts is 0.5 to 0.9 semitones higher (limit 0.5; mean of all +0.24 +- 0.06; the higher end is a part of this), and two WH questions are 5.9 and 4.5 % slower (limit 3 %; mean +0.2 %).

**E. T20 on the file as it is**, one time, four renders (`tables/ear-t20.txt`): `ear` 40, new 38, -1.2 +- 1.4 (12 of 20 lower). The rule "not worse" is passed. The -2.8 of the checked record was for another form. Words wrong 0.2 % and 0.2 %.

**F. Today is today:** 40 of 40 renders have the same bytes with the code of `master` and with the changed code. The files of the homepage are the same. `lab-check --quick`, `compact-check`, `prosody-test` (both files) and `net-text-test` (new file) pass.

**"Another reading":** the checked record says that the highest word never changes with the new melody. That is true for statements without a comma. With commas or questions it can change: 24 % of 29 sentences have more than one main word in 8 readings (today 90 %; `seeds.mjs`).

**G. Kokoro as a third reader** (`tables/kokoro.txt`; 99 sentences, three voices; a third voice, `am_fenrir`, was added before the result): same main word as Kokoro 37.5 % today, 40.4 % new, +2.9 +- 2.1. The direction is the same, but this is no proof. Two Kokoro voices agree with each other in 38 to 63 %.

## 3. Is it worth the time of the owner?

**Yes, for two pairs (about one minute), for one question: are the ends of the sentences better?** It is not a test of the main word. The ends differ by 1 to 3 semitones in each statement; this can probably be heard [inferred]. Today "Scotland" ends at 45 to 48 Hz, the new one goes from 73 to 51 Hz.
A phone loudspeaker is weak at such low tones, so headphones are better [inferred].

The two pairs by rule H (where there is most to hear, not what is better):
1. **`c5`**, "She never told us why she moved to Scotland." The end differs most: 3.0 semitones (from the pulses, because Praat finds no pitch at the end of today with a floor of 50 Hz; the others 0.7 to 2.2).
   https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/meaning/clips/c5-today.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/meaning/clips/c5-new.mp3
2. **`c6`**, the paragraph of four sentences. No text has another main word in the sound, so the longest text is taken, as the rule says.
   https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/meaning/clips/c6-today.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/meaning/clips/c6-new.mp3

(These addresses work after the merge into `master`.) A fair test hides which clip is new and changes the order.

## 4. Repairs made and what is left

- Corrected in `../README.md` and in the skill: the numbers for the main word, what the clips show, "another reading", the size of the gain from the language model. No code and no data file was changed.
- Left: (1) the owner's ear; (2) a better training with today's inputs, compared with networks of equal size; (3) a comparison of our sound, not of our plan, in all later work on melody; (4) an iPhone and Safari.

**My forecast against the result:** A right. B: p less than I said (-1.3, not -2 to -2.8); q and w much worse than I said. C: +4.2, the lower end of my range; end right. D, E, F right.

## 5. Repeat

Scratch folder `/home/user/wt-diff-dl/meanchk`. `own1.py f0|dur`, `own3.py files`, `speak`, `speak rest`, `table all`, `plan3.py all`, `half.py`, `struct.mjs`, `texts.py`, `seeds.mjs`, `kokoro.py`, `../../speakers/score4.py --pair`, `../../join/words.py`.
