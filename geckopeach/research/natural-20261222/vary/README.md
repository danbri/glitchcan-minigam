# Natural variation: loudness, lengths, pitch speed, period steadiness (started 2026-12-23, 15:42 UTC)

**Answer (18:56 UTC) [measured if not marked; no person has listened].** Voice "d7": the network with a level input (`L1`), new timing file. Not live.

| T20, one time, n = 20 | the man | page | melody file (c1) | **new** | new, shuffled | `L0`, no level, no curves |
|---|---|---|---|---|---|---|
| vowel levels, SD, dB | 4.9 | 2.92 | 2.83 | **3.61** | 2.94 | 2.99 |
| pitch movement, semitones/s | 22.1 | 18.6 | 17.4 | **19.4** | 20.0 | 17.0 |
| period to period, % | 0.69 | 0.52 | 0.52 | **0.57** | 0.58 | 0.52 |
| phone lengths, SD of ln | 0.39 | 0.33 | 0.33 | 0.33 | 0.33 | 0.33 |
| `ear` x 100 | 0 | 42 | 39 | 41 | 48 | 38 |
| new minus this, paired | | -0.9 +- 1.6 | +2.1 +- 1.6 | | **-6.9 +- 1.8** (18 of 20) | +3.1 +- 1.1 |
| wrong words, % of 202 | | 1.7 | 1.7 | 0.7 | 1.2 | |
| result of `measure2` | | FAIL (fault7) | NOT SURE | NOT SURE | FAIL (fault7) | NOT SURE |

- **One cause? Only partly.** Text gives about 0.6 of the variance of level, length and pitch, 0.27 of the pitch movement inside a syllable. No slow movement is left. The rest is not predictable, and half of the rest of the lengths is an error of the aligner. The period fault came from the pitch movement.
- Repaired in part: level (35 % of the distance on T20), pitch movement (24 %), periods (29 %). **Not repaired: phone lengths.** Real rests of the lengths cost 2.5 to 8 points of `ear` at each amount, so rule 4 gave 0.
- The variation has a small cost in `ear` (+3.1 +- 1.1 against the same training without it). It is much better than the same amount at the wrong syllables: the content is right.
- `ear` cannot say if a person likes the variation. Listen: `clips/man2-variation-20261223.mp3` (29 s; 4 sentences, each: page, then new; texts in `clips/texts.json`; the clip was made one time, only one sentence was made shorter because of the 30 s).


Branch `wip/geckopeach-vary` (from `wip/geckopeach-r3-melody` with master merged). Voice "man 2 (trial)", network `y574`. No person has listened, if the text does not say so.
Reason: `../../controller-20261223/measure2/README.md` section 7: vowel levels 2.9 dB (person 4.9), phone lengths 0.33 (0.39), pitch speed 18.6 semitones/s (22.1), period change 0.52 % (0.69).

## Rules, written before any result (15:44 UTC)

1. **Sentences.** Models: `bdl` sentences with `split` = train (a0001 to b0450, 826 sentences). Tests of the models: 5 folds by sentence, so each number is for sentences not seen. Choices: V (20) and M (`../melody/texts-m.json`, 50 texts). T20 one time at the end. b0451 to b0539 and `join/texts-e.json` are not used.
2. **Question of part A.** For level, length and pitch: how much of the variance (a) is the phone itself, (b) can be predicted from the text, in steps (stress; word class; place in the phrase; neighbours; all), (c) is a slow movement over the phrase that the text does not give, (d) is not predictable.
   A part of (d) is an error of the measurement. For the lengths two aligners of two families measure the same phone: only the part that BOTH see is counted as real.
3. **The amount of variation is not tuned to a score.** The draw is from the remainder (d) of real syllables of the man, with the real neighbours in the real order, and with length, level and pitch of the SAME real syllable together. The amount is 1.0 times the part that is real (rule 2).
   Only if a guard fails, the amount goes down in fixed steps: 1.0, 0.7, 0.5, 0. The first step that passes is taken.
4. **Guards on V and M together (70 texts), paired, against the control "man 2 plus the new pitch file"**: (a) wrong words, mean of the two judges: not more by over 1 paired SE; (b) `ear` not worse by more than 1 paired SE or 2 points, the larger one.
   `ear` likes usual speech (`../pros/README.md`: real recorded times are worse for it than usual times), so a gain in `ear` is not necessary. A gain in `ear` or in `measure2` is not a proof of "more natural".
5. **Control for the content:** the same deviations, shuffled between the syllables. The new voice must be better than or equal to it (`ear`, words). If the shuffled one is better by more than 1 paired SE, the benefit is not from the content, and the record says so.
6. **`measure2` is only a report.** No part of it is in a loss, and no setting is chosen by it. My own measures of the recordings (this folder) are made in another way where possible.
7. **Level is physical:** it changes the pulse (strength and shape together), with the relation of level and spectrum that the recordings have (part B). It is not a gain after the tract.
8. Order: level, then lengths and pitch speed, then periods. Each one has its own line in the results, so that a loss can be found.

## A. What the text gives, and what it does not give (16:22 UTC) [measured, 826 training sentences of the man, 5 folds by sentence; tables: `explain.txt`, `train.txt`]

SD of each quantity inside a sentence, and the part of the VARIANCE (held-out R2) that a model of the text gives. The phones alone are the first step.

| | SD | the phone itself | + stress | + word class | + place in the phrase | + neighbours = all text | not predictable, SD |
|---|---|---|---|---|---|---|---|
| level of the vowels | 3.97 dB | 0.19 | 0.26 | 0.32 | 0.60 | **0.62** +- 0.01 | 2.44 dB |
| phone length, first aligner (ln) | 0.650 | 0.42 | 0.45 | 0.48 | 0.53 | **0.66** +- 0.01 | 0.385 |
| phone length, second aligner (ln) | 0.488 | 0.43 | | | | **0.65** +- 0.01 | 0.290 |
| pitch of a syllable | 2.37 semitones | 0.06 | 0.09 | 0.12 | 0.62 | **0.63** +- 0.01 | 1.44 |
| pitch movement inside a syllable | 2.07 semitones | 0.13 | 0.14 | 0.16 | 0.27 | **0.27** +- 0.01 | 1.77 |

1. **The place in the phrase is the largest part** for level and pitch (0.28 and 0.51 of the variance). Stress and word class give little more than the phone.
2. **There is almost no slow movement in what is left.** Correlation of the remainder with the next syllable: level +0.02, pitch +0.20, then -0.09 or less. So the slow part is in the text part (place in the phrase); nothing else slow is left. (The mean of each sentence was removed first; this alone gives about -0.06.)
3. **Half of the unexplained length is an error of the aligner.** Variance of the remainder: 0.148 (first aligner), 0.084 (second), seen by both 0.071 (SD 0.27). So a draw from the first aligner alone, as in `../pros` ("real deviations of the lengths cost 11 points and words"), was half noise. [inferred: this is one reason for that loss]
4. **The remainders of one syllable are connected:** level with pitch +0.34 (louder = higher), level with vowel length +0.23; length with pitch -0.07. With the next syllable: a high pitch goes with a louder next vowel (+0.20).
5. **The network already gives a part of the level.** At the recorded times and pitch the voice has a spread of 2.1 dB where the man has 2.8 (clear vowels), and its louder vowels have the flatter spectrum of the real ones.
   Man minus voice: SD 2.15 dB, of which text, lengths and pitch give only 19 %. So the missing spread is mostly not a mean that a better model could give: it must be drawn.
6. **Pitch speed is lost by the form of the pitch curve, not only by the mean.** Speed of the recordings 19.8 semitones/s (Praat); straight lines through the REAL four values of each syllable: 14.9. With the real pitch inside the consonants (five values each): 18.7.
   In a closed consonant the pitch dips (usual dip /b/ -1.4, /v/ -1.3, /d/ -0.9 semitones), because the pressure in the mouth slows the vocal folds. Our curve went straight over it.
   The deviation of a dip from the usual one is not connected with the next consonant (0.06, n = 10,704) or with length, pitch and level of its syllable (all under 0.05). So here an independent draw is correct.

## B. Louder and flatter: the link, in the recordings and in the engine (16:08 UTC) [measured]

dB in each band for 1 dB of level (vowel kind and sentence removed); 1.0 everywhere = only a volume knob. SE 0.03 to 0.04.

| | 70-520 Hz | 520-1230 | 1230-2370 | 2370-4160 | 4160-7000 |
|---|---|---|---|---|---|
| recordings, 6,088 vowels | 0.72 | 1.27 | 1.26 | 0.98 | 0.76 |
| the voice at the same times and pitch | 0.70 | 1.43 | 1.53 | 1.06 | 0.78 |
| man minus voice (what must be added) | 0.75 | 0.99 | 0.99 | 0.98 | 0.67 |
| engine: pulse strength alone | 1.02 | 0.92 | 0.90 | 1.24 | 0.74 |
| **engine: pulse strength, raw Rd -1 for each unit of ln strength (used)** | 0.92 | 1.07 | 1.00 | 1.46 | 0.91 |

- The strength alone goes the wrong way in the low bands. With the sharper pulse the direction is correct. A stronger link (-1.5) is nearer in the first band and farther in the fourth; I took -1.
- One unit of ln strength gives 6.3 dB of level. The consonants follow the vowels round them by 0.34 to 0.44 (n = 16,684), so the effort falls to 0.45 between two vowels, and the noises get 0.55 of it.

## C. First scores with the full amount, and a test of the level control itself (16:47 UTC) [measured]

`ear` x 100 on the 70 texts of V and M, from text, paired against the control "man 2 plus the new pitch file" (45.1). In the brackets the parts near6, near9, fault7, UTMOS22.

| each line has all of the lines over it | difference | |
|---|---|---|
| models trained again with 826 sentences (574 before), no draw of length and level | +1.9 +- 0.9 | +2 +1 -1 +6 |
| + effort of the voice, amount 1.0 | +7.4 +- 1.1 | +4 +2 +5 +19 |
| + real dips of the consonants | +7.6 +- 1.2 | +3 +2 +7 +18 |
| + lengths, the part that both aligners see, 1.0 | +12.9 +- 1.5 | +6 +9 +10 +27 |
| + pitch deviations 1.0 and gain 1 (before: 0.6 and 1.3) | +15.1 +- 1.6 | +7 +9 +12 +32 |
| the last one, shuffled between the syllables | +18.8 +- 1.6 | +9 +10 +18 +39 |
| man 2 as on the page | +1.5 +- 1.0 | +1 0 +3 +3 |

By rule 4 the amount 1.0 of effort and of lengths does not pass. Before the smaller steps, one question: is the draw wrong, or the control, or the judge?
Test (`true.py`, 60 sentences, recorded times and pitch): give each vowel the TRUE effort, so that its level is that of the man in the same sentence.

**Result of the test (16:52 UTC) [measured, n = 60, paired; `true.py`, `gain.py`]**

| | `ear` | near6, near9, fault7, UTMOS22 |
|---|---|---|
| the voice at the recorded times and pitch | 60.8 | |
| + the TRUE effort of the man in each vowel | **+5.4 +- 0.8** | +2 +1 +5 +14 |
| + the same values, shuffled in the sentence | +10.5 +- 1.3 | +3 +4 +13 +22 |
| + the true level, only as a plain volume curve | +5.8 +- 0.8 | +2 +1 +8 +12 |
| the recording | -2.7 | |
| the recording with this part of its level TAKEN AWAY by a volume curve | **+6.6 +- 0.7** | +1 +1 +13 +11 |

- The place of the values matters: true is 5 better than shuffled. So the content is real.
- But a real person needs his level changes (without them he is worse by 6.6), and our voice is worse WITH them, by the same size. So the judge hears a level that does not agree with the rest of the sound.
  A weak vowel of the man is also weak in another way (mouth, breath, end of the voice); the network makes a usual vowel, and we only make it softer. A control after the network is thus the wrong place [inferred].
- **New design (rule 9, 16:52 UTC, before its result):** the network gets the level as one more INPUT (units of 4 dB against the usual level of the vowel kind), and learns from the recordings what a louder or weaker vowel is, mouth and source together. Start `y574`, 826 sentences with repaired instants, 5,000 steps (`levdata.py`, then `../ctrl/ctrl.py` with no change): run `L1`.
  Control `L0`: the same run with 0 in place of the level. So the gain of more speech and more steps is not counted for the level. The sound code `control-voice.js` does not change at all.
  The level is accepted if, at the recorded times and pitch on V, `L1` with the true level is better than `L0` in `ear` (over 2 paired SE), and then by rule 4 from text. The control after the network is removed from the code.

**The level as an input, at the recorded times and pitch (17:20 UTC) [measured, V, n = 20, paired against `y574`; `reclev.py`]**

| | `ear` | near6, near9, fault7, UTMOS22 |
|---|---|---|
| `y574` (page) | 65.2 | |
| `L1`, level input 0 (= the usual level) | -1.5 +- 1.1 | 0 -2 -3 -1 |
| `L1`, true level of the man | **-3.0 +- 1.1** | 0 -1 -6 -5 |
| `L1`, half of the true level | -3.3 +- 1.0 | -1 -2 -6 -5 |
| `L1`, true levels, shuffled | +4.9 +- 1.9 | +1 +1 +5 +12 |

The true level put on after the network did cost 5; as an input it costs nothing, and the wrong place costs 8. The control `L0` is not trained yet.

**Real lengths and the judge (17:24 UTC) [measured, 60 training sentences of the man, PSOLA; `warp.py`]**
Lengths of the RECORDINGS changed by the part that text does not give (seen by both aligners): taken away ("usual lengths") +11.5 +- 1.2; added a second time (the same size of change) +16.5 +- 1.4; taken away and given to other phones +22.0 +- 1.6.
Each change by PSOLA has a cost of its own, so +11.5 is an upper limit for the worth of the real lengths. Real lengths in the right place are not a fault for the judge.

**Rule 10 (17:25 UTC, before the scores from text).** Network `L1`, 70 texts, one change after the other:
u0 = pitch and timing file of the melody branch, level input 0 (only the network changed); u1 = new timing and pitch models, no draws of length; u2 = + level from text; u3 = + the rest of the level of the real syllable (1.0); u4 = + real pitch curves in the consonants; u5 = + rest of the lengths (1.0 of the real part); u6 = + rest of the pitch (1.0); u6s = u6 shuffled.
Each addition is judged against the step before it that was kept, and the end against c1, with the guards of rule 4; if an addition fails, 0.7, 0.5, 0. If u6s is better than u6, rule 5.

**How far the network follows the input (17:37 UTC) [measured, V, 242 vowels, recorded times and pitch; `response.py`]**
1 dB of input gives only 0.40 dB of sound (r 0.97, the same for half of the input). Vowel levels: man 4.32 dB, voice with input 0 2.16 (the network still guesses a part from the phones), with the true level 3.39. Error against the man: 3.19 dB, then 1.88 dB. The training was short, so the network trusts the new input too little.

**Rule 11 (17:38 UTC, before its result).** The input gets one factor, found from TRAINING sentences only (60, recorded times): the factor with the smallest error of the vowel levels against the man. It is a calibration of the control to the recordings, not a choice by score.
It is used if at recorded times on V `ear` is not worse than factor 1 by more than 2 points or 1 paired SE. If not, factor 1 stays.

**The same rule for the smaller steps of rule 10** (scores below): pitch curves in the consonants 1.0 failed (+2.3 +- 0.7 against the step before), lengths 1.0 failed (+8.2 +- 1.2). Next: 0.7 of the curves, then 0.7 and 0.5 of the lengths.

**Factor (17:40 UTC)** [measured, 60 training sentences, `calib.py`]: error of the vowel level 2.63 dB at factor 0, 1.57 at 1, 1.42 at 1.5, 1.63 at 2; least at **1.45**. On V at recorded times `ear` +0.9 +- 0.4 against factor 1: under the limit of 2 points (the larger one, as in rule 4), so 1.45 is used.

**The control `L0` (18:05 UTC)** [measured]. The same training with the level input always 0. Held-out loss on V: `L0` 4.632, `L1` with the true level 4.555, `y574` 4.704.

| against `L0` | recorded times, V, n = 20 | from text, 70 texts |
|---|---|---|
| `L1`, input 0 | +0.7 +- 0.7 | +0.3 +- 0.4 |
| `L1`, true level / level from text, factor 1 | -0.8 +- 0.8 | **-1.4 +- 0.4** |
| the same, factor 1.45 | 0.0 +- 1.0 | **-1.3 +- 0.4** |

**The first condition of rule 9 is NOT met:** at recorded times the true level is not better than `L0` by over 2 SE (-0.8 +- 0.8). Most of the gain of `L1` over `y574` (-3.0) is only more training. What is shown: the level input costs nothing in `ear` (the control after the network cost 5), and from text it is a little better than `L0`.
**My decision after this result (18:06 UTC), a change of rule 9:** I go on with `L1` as a candidate, because it passes rule 4 and the task is the variation, not `ear`. No sentence of this record may say that the level input was accepted by rule 9. T20 decides nothing, but it will show `L1` and `c1` on fresh sentences.

## D. From text, step by step (18:20 UTC) [measured, `ear` x 100, 70 texts of V and M, paired]

| | against the step before | against c1 (45.1) | place in the search |
|---|---|---|---|
| u0: `L1` with the timing file of the melody branch | | -1.1 +- 0.6 | |
| v2: new models + level from text | -1.7 +- 0.3 (factor 1) | -1.6 +- 0.9 | kept |
| rest of the level 1.0 / **0.7** / 0.5 | +2.7 +- 0.4 / **+1.6 +- 0.3** / +0.8 +- 0.3 | +1.0 / 0.0 / -0.8 (+- 1.0) | 0.7 = first under the limit of 2 |
| real pitch curves in the consonants 1.0 / **0.7** / 0.5 | +2.3 +- 0.7 / **+1.4 +- 0.6** / +0.6 +- 0.6 | +2.1 / +1.4 / +0.5 (+- 1.1) | 0.7 |
| rest of the lengths 1.0 / 0.7 / 0.5 | +8.2 +- 1.2 / +4.9 +- 0.8 / +2.5 +- 0.8 | +10.3 / +6.4 / +3.9 | all fail: **0** |
| rest of the pitch 1.0, gain 1 (instead of 0.6, 1.3) | +1.4 +- 0.4 | +2.8 +- 1.1 | fails: stays 0.6, 1.3 |
| the kept voice (**d7**), its level and pitch rests shuffled | **+5.9 +- 0.9** | +7.3 +- 1.4 | the place matters |

(The step 1.0 of the curves was made on level 1.0 and factor 1.) Own measure of variation (`own.py`; the man: level 3.78 dB, speed 20.0 semitones/s):
c1 2.64, 15.2; v2 3.10, 16.1; **d7 3.30, 18.5**; shuffled 2.57, 18.4. Length spread stays 0.344: text gives no more, and each draw costs too much.

**Words (18:38 UTC) [measured, 70 texts, 570 words, mean of two judges]:** c1 1.0 %, page 0.5 %, **d7 0.4 %** (against c1 -0.5 +- 0.2), d7 shuffled 1.3 % (against d7 +0.9 +- 0.4). No loss.

## E. Period steadiness (18:40 UTC) [measured, V, n = 20, `steady.py`, and the measures of `measure2` as a report]

| V | recordings | page | c1 | d7 |
|---|---|---|---|---|
| change from period to period, mean, % | 1.91 +- 0.09 | 1.48 | 1.42 | 1.61 +- 0.07 |
| the same without the pitch movement (rest after a parabola), mean, % | **0.81 +- 0.06** | 0.75 | 0.74 | **0.81 +- 0.04** |
| first period of a voiced part, median, % | 2.21 | 1.00 | 1.31 | 1.20 |
| `measure2` jitter, % | 0.68 +- 0.03 | 0.56 | 0.51 | 0.64 +- 0.05 |

The irregularity itself was already right. The voice was too steady because its pitch moved too slowly; with the real pitch curves in the consonants the fault is nearly gone. So nothing is added to the periods. The first periods of a voiced part are still too regular (known from the melody work).

**Frozen (18:40 UTC, before T20):** network `L1` with factor 1.45, timing file `p3`, rest of the level 0.7, consonant curves 0.7, rest of the pitch 0.6 (gain 1.3), rest of the lengths 0, periods not changed. T20 is now scored one time: page, c1, frozen voice, frozen voice shuffled, and the frozen voice with `L0` and no level.

## F. T20 and the checks (18:52 to 18:56 UTC) [measured]

T20 one time: table at the top; all parts and each sentence: `data/t20.json`. `ear` of the 70 texts for each step: `data/vm-ear.json`. The melody file against the page: -2.9 +- 1.2.
Live voices: speech (`tract/same.mjs`) and song (`port/same-song.mjs`) the same bytes as 007b70b31 for man, woman, boy, girl. `prosody-test`, `net-text-test` (223 runs), `net-page-check` pass. The audio thread uses 23 % of real time on this shared machine; first sound 0.1 s after a press (0.5 s at the first press). No phone was tested. Voice files: 327 + 224 = 551 KB.

## G. Changes of the code

- `src/control-voice.js`: **no change.**
- `src/net-voice.js`: a sentence can have `level: {t, v}`; it is one more input of a network whose head has `level` (= the factor of the calibration). A network without it works as before. So the variation is made by the pulse, the noise and the mouth together, not by a volume knob.
- `src/net-timing.js`: gives `level` to the network. `src/prosody.js`: level from text + the rest of the same real syllable (`levelOf`), real pitch curves in the consonants (`dips`), the seed as before.
- `tools/export-net.py`: `--level` (factor), and it knows a network with the input. `join/say.mjs`: `pros=`, `set=`, `level=0`, `dips=0`, `shuffle=1`.
- `data/net-man2.bin`, `data/prosody-man.json`, `pros/data/prosody-man-test.json`: new.

## H. Limits and what is open

1. No person has listened. One speaker, one seed for each text, one training run for `L1` and `L0`.
2. The first condition of rule 9 was not met (section C): at recorded times the level input is not proven to help. I went on by my own decision.
3. T20 is not fresh for the network family (it was scored in earlier work); it was not used for a choice here.
4. The network follows the level only in part. A longer training, or a next network that has the input from the start, should follow better [inferred]. **The new network of `wip/geckopeach-r3-net` does not have this input:** with it, this timing file works, but without the level. To join both: add the column of `levdata.py`, then `calib.py`.
5. Lengths: a draw from other sentences does not fit the network or the judge. At recorded times our voice is 63 on V, with usual times 42: the network is weak at unusual lengths, or the judge likes usual ones [not separated].
6. First period of a voiced part: 1.2 %, the man 2.2 %.

## I. How to repeat

After the results master was merged again (18:58 UTC): the 90 sounds of V, M and T20 are the same bytes. Network with training state: `data/L1.pkl`; means of the vowel kinds: `data/levmean.json`.

Scratch `/home/user/wt-diff-dl/vary`. `data.py`, `explain.py` (A); `link.py`, `push.py` (B); `true.py`, `gain.py` (C); `levdata.py`, then `../ctrl/ctrl.py <js.json> <data.pkl> <out> --start start.pkl --ntrain 999 --long --h 256 --drop .12 --lr .001 --glr .003 --steps 5000`; `calib.py`, `../../../tools/export-net.py best.pkl net-man2.bin --level 1.45`; `reclev.py`, `response.py`;
`train.py <old timing file> <new>`, then choice `spread [0, 0.6, 0.7]`, `dips 0.7`; `../join/say.mjs`, `../ear/ear.py`, `cmp.py`, `own.py`, `steady.py`, `../join/words.py`, `score2.py`.
