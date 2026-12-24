# Independent check of "Rhythm and melody that use the meaning of the text" (started 2026-12-24, 20:35 UTC)

Checked: branch `wip/geckospeach-meaning`, commit `5938d1e83`, record [`../README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/meaning/README.md). Branch of this check: `wip/geckospeach-meaning-check`.
Voice: man 3, rate 1.3, pitch 0.8. `ear` x 100, reference `none4`, lower is better. SE = standard error over sentences, never over phones. No person has listened.

## 1. Rules (20:40 UTC, before any result of this check; the numbers of the checked record were known)

**A. Leaks.** No sentence of T20 or V in the training; the same folds for all speakers; no text two times; strings of five words that the test texts share with the training texts.

**B. Step 1 again** (`own1.py`, a program of its own: other network code, other fold split, 5 folds from a random order with seed 20261224). Four speakers, one training for each fold and form, two start numbers. Forms: a = today's inputs; a+ = a with 192 hidden values (a larger network); p = a + BERT vector as 32 numbers (main directions fitted on the training sentences); q = the same 32 numbers, but the words of the training and test sentences changed places among all words (same size, no meaning); w = 32 random numbers for each different word (the word is known, its meaning is not).
The claim "the gain is certain" holds if p is better than a, a+ and q by more than 3 SE. If w gives as much as p, then the gain is "which word", not "what it means".

**C. Step 3 again, from the SOUND** (`own3.py`). The checked tables use the pitch of the plan. Here: timing files trained with the 5 folds of B, today's form and the new form; 400 sentences of `bdl` by chance (first 200; changed at 20:50 UTC, before any sound, because the SE would be too large) (seed 20261224), each spoken by the file that did not see it, man 3, rate 1.3, pitch 0.8, seed 0.
Praat measures the pitch in our sound with the same settings as in the recordings of `bdl` and `rms`. Two measures of the main word: (1) the highest syllable over a straight line (theirs); (2) an own one: the largest step up from the mean of the neighbour words, content words only.
The claims hold if the new form is better than today by more than 2 SE: main word (mean of the two men, measure 1), and the distance of the end to the men is smaller.
Addition (21:20 UTC, after the first 400 sentences gave main word +3.9 +- 2.1, just under 2 SE): the other 424 sentences are spoken too, one time. The answer for the main word is the mean over all 824, and because this is a second look the limit is 2.5 SE. No further look.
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
