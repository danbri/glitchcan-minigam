# Rhythm and melody that use the meaning of the text (started 2026-12-24, 17:10 UTC)

Branch `wip/geckospeach-meaning`. Voice: man 3 (rate 1.3, pitch 0.8). The owner about this voice: "The intonation/rhythm is good but not so natural yet".
Today: `src/prosody.js` with `data/prosody-man.json`. It knows sounds, stress and place, not what the words mean.
No person has listened, if the text does not say so.

## 1. Rules, written before any result (17:20 UTC)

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
