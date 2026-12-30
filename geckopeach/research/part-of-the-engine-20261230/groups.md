# In which sounds, bands and moments is the naturalness lost? (started 30 December 2026, 14:44 UTC)

Branch `wip/geckospeach-groups`, from `wip/geckospeach-fit`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 6 were written and pushed before any number of this work.

## 1. The question
With controls fitted to each sentence the man does not come nearer to the teacher in opinion, and the same search finds controls that exist (R, `../network-or-engine-20261230/README.md`, section 18). So the loss is in the engine or in its fixed numbers. Here I look for the place: which sounds, which bands, which moments. And: how near must our sound be before the opinion rises?

## 2. Sounds
- **Teacher:** Kokoro `am_michael` (man) and `af_heart` (woman), Apache-2.0, synthetic. 24 new sentences, written for this work before any sound (`data/texts.json`), so no earlier choice used them.
- **Ours:** `heard` = the mouth network of today with the teacher's true picture, his times, pitch and closings of the folds; and both repairs of the stops: his openings, and the valve after the filter of the microphone (`lastValve`). Page engine, `scripts/say.mjs`.
- **Noise:** ours with four different noises. A comparison always uses the same noise on both sides.

## 3. The exchange (`scripts/exchange.py`)
Both sounds get the band 70 to 7200 Hz, one level and one start and end. Our sound gets the sign of the teacher and is moved by its known delay. Then whole parts are exchanged with cross fades of 8 ms. Each cut moves by at most 10 ms to the place where the two sounds differ least, so to a quiet place or a place with equal phase. No pulse is divided into parts. After the exchange all sounds get one level and one noise floor (`norm.py`), then the scores.

| group | definition |
|---|---|
| vowels strong / vowels weak | vowels with and without the accent of the word or phrase (`strong` of the page's text side) |
| nasals; L R W Y | M N NG; L R W Y and ER |
| voiced hisses | V Z DH ZH, and JH after its opening |
| hisses without voice | S SH F TH HH, and CH after its opening |
| closure; release | of P T K B D G CH JH: from the start of the sound to the opening found in the teacher; from the opening to the end of the sound, 25 ms or more |
| edges | the first and last 60 ms of each voiced part |
| changes; steady | 25 ms on each side of each border between two sounds; all the rest |
| loud / weak voice | voiced time over and under the median of the teacher's level in the sentence |
| low, middle, high band | voiced time only: under 1 kHz, 1 to 3.5 kHz, over 3.5 kHz |

Two directions: **A** = ours with the teacher's sound in the group; the gain is the score less that of ours. **B** = the teacher with our sound in the group; the gain is the score of the teacher less this one (what the group costs).

## 4. Controls, made and read before the groups
1. The same cuts, nothing exchanged: must be equal to the last digit. And the teacher exchanged with himself 0.25 ms late: shows what a small error of time costs.
2. The same cuts with our own sound made with another noise.
3. The same time by lot: the mask of the group, moved round inside the sentence by a random 10 to 90 % of its length. So it has the same number and length of parts. One draw for each noise.
4. For the dose (section 5): halfway between ours and ours with another noise. It shows what the mixing itself costs.
If control 1 or 2 costs over 0.05 in UTMOS22 or over 0.1 in NISQA, the method is too rough and no group counts.

**Rules.**
- A group **counts** in one direction, model and voice if (gain less the gain of control 3, paired by sentence) is over 2 standard errors. There are about 140 such tests, so three or four pass by luck. Therefore I name a group as **a place of the loss** only if it counts in both directions in the same model for the same voice.
- The bands have equal time. A band counts if its gain is over the mean of the other two by 2 standard errors.
- "The loss is everywhere in equal strength" = no group is a place of the loss, and the gain of control 3 grows in a straight line with the time.
- Numbers for each group: share of the time, gain, gain for each second, UTMOS22, NISQA-TTS, near frame of WavLM layer 6 (x 100, less is better), both directions, both voices, 24 sentences each.

## 5. The dose
From ours to the teacher in frames of two periods at the closings (which are equal in both): for each frequency the size (in dB) and the phase (shortest way) go 25, 50, 75, 90 and 100 % of the way. Second way as a check: a plain mix of the two waves (50, 75, 90 %). Question: does the opinion rise in a straight line, or only near the end?
"Only near the end" = at 50 % of the way under 30 % of the loss is back (after the cost of control 4 is taken into account), "straight" = 40 to 60 %, "early" = over 70 %.

## 6. Forecasts (I, before any number)

| | forecast |
|---|---|
| loss, man / woman | UTMOS22 0.17 / 0.10; NISQA 0.6 / 0.3 |
| place of the loss, sounds | none for the woman; strong vowels and changes for the man, each under 1.5 times its share of the time |
| hisses without voice, closures | less than by lot |
| bands | under 1 kHz the largest in NISQA, 1 to 3.5 kHz in the near frame |
| loud against weak voice | weak voice loses more for each second |
| control 2 | under 0.02 |
| control 3 | a straight line with the time |
| dose | NISQA only near the end (20 % back at half the way); UTMOS22 straight |

## 7. Program for speed
The machine is shared. UTMOS22 runs with 8-bit weights and in groups of equal length; a part of the sounds is scored with the full weights too, to see the error of this. The near frame is measured for one noise only.

## 8. Controls: what was seen before the groups (15:05 UTC)
- **A fault, found with the controls (M).** The teacher's sound of the MAN has the opposite sign of ours, that of the WOMAN has the same sign. With one sign for both, all numbers of the woman were wrong (the cuts then went through opposite waves). The program now finds sign and delay for each voice from all its sentences: man 82 samples, opposite sign, likeness of the waves 0.51 (0.20 with the other sign); woman 86 samples, equal sign, 0.58 (0.32). First numbers of the woman thrown away; no group was scored before this.
- **A new control, added now, before any group.** The man showed at once: with the teacher in 54 % of the time by lot only 9 to 24 % of the loss is back, and with ours in 54 % of the time 72 to 77 % of the loss is there. Two explanations: a little of our sound costs nearly as much as much of it, or each change from one sound to the other costs. **Control 5:** one cut only, in the middle of the sentence (teacher first, and ours first). If half the time in one block gives back about half of the loss, the many changes cost, and gains in direction A are too low. Forecast (I): 35 % back.

## 9. First numbers of the man, one noise (15:18 UTC; the final table is in section 10)
Teacher against ours: UTMOS22 0.20 (0.02), NISQA 0.63 (0.06). Controls 1 and 2 pass. Clips of the man: `clips/`, commit in section 11.
