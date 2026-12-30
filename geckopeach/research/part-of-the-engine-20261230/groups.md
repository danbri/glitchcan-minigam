# In which sounds, bands and moments is the naturalness lost? (started 30 December 2026, 14:44 UTC)

Branch `wip/geckospeach-groups`, from `wip/geckospeach-fit`. Marks: M measured, R read, I inferred, N not tested.
**Correction by the independent check (30 December 2026, [check.md](check.md), sections D, F and G).** (1) The dose curve of section 11 ("only near the end") is made by the method: halfway between two good natural voices the scores fall by the same amount. So the curve does not say when the opinion rises, and the rule "stop under half of the way" (section 13, point 3) is withdrawn. (2) No place of section 10 passes a correction for all 96 places; read them as hints. (3) What stays: no single sort of sound carries the loss.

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

## 9. Result: controls (M, 16:30 UTC)
Numbers: `data/table.txt` (all, with errors and gains for each second), `data/scores.json` (each sound). In brackets standard errors.

| | man, UTMOS22 | man, NISQA | man, near frame | woman, UTMOS22 | woman, NISQA | woman, near frame |
|---|---|---|---|---|---|---|
| teacher | 4.263 | 3.871 | 264.8 | 4.472 | 3.714 | 266.8 |
| **loss of ours** | **0.210 (0.022)** | **0.621 (0.060)** | **8.3 (1.3)** | **0.051 (0.007)** | **0.325 (0.054)** | **4.2 (0.9)** |
| control 1: the same sound | 0 | 0 | 0 | 0 | 0 | 0 |
| control 1: the teacher with himself, 0.25 ms late | -0.012 | -0.034 | -0.2 | -0.007 | **-0.124 (0.028)** | -0.1 |
| control 2: ours with ours of another noise | 0.00 | +0.01 | -0.2 | 0.00 | 0.00 | +0.1 |
| control 4: halfway between two noises of ours | -0.006 | -0.016 | 0.0 | -0.005 | -0.033 | -0.2 |

- The cuts themselves cost nothing (control 2). **By the rule of section 4 the woman's NISQA does not count for groups:** a jump of 0.25 ms at the cuts already costs 0.12 there. Her loss in UTMOS22 is so small (0.05) that her groups say little.
- **Control 3, the time by lot, is no straight line.** For the man in NISQA: half of the time the teacher gives back 26 % of the loss; half of the time ours costs 58 to 74 %. In UTMOS22 21 % and 49 to 86 %. Only the near frame is a straight line (52 %; 29 to 43 %).
- **Control 5, one cut in the middle:** half the time back gives 49 % (man) and 53 % (woman) in UTMOS22, against 21 % and 14 % with many changes. So going back and forth between the two voices costs in UTMOS22, and direction A shows too little. In the man's NISQA one cut gives 34 %, many give 26 %: there the few bad places decide, not the changes.
- So a gain is only fair beside control 3, which has the same number of changes.

## 10. Result: the groups (M)
Gain as a part of the whole loss, in %. A = the teacher put into ours; B = what ours in this group costs the teacher. `*` = over the time by lot (bands: over the mean of the other two) by 2 standard errors; `-` = under it by 2. **Bold** = in both directions: a place of the loss. 24 sentences (near frame 12). Opinion: two noises for each sentence, four for nasals, weak vowels, teacher and ours.

**man**: loss UTMOS22 0.210, NISQA 0.621, near frame 8.3

| group | time | UTMOS22 A; B | NISQA A; B | near frame A; B |
|---|---|---|---|---|
| vowels strong | 24 % | 11; 23 | **21 *; 59 *** | 25; 12 - |
| vowels weak | 12 % | **23 *; 30 *** | 12; 26 | 24; 9 |
| nasals | 9 % | 16; 19 * | 3; 22 | 25 *; 10 |
| L R W Y | 16 % | 0 -; 12 - | 9; 32 | 22; 12 |
| voiced hisses | 9 % | 9 *; 8 | -1 -; 7 - | 5; 6 |
| hisses without voice | 10 % | 3; 1 - | 3; 10 - | 11; 3 - |
| stops, closure | 11 % | 17 *; 8 - | 1; 4 - | 16; 5 |
| stops, release | 6 % | 21 *; 9 | 4; 5 - | 14; 5 |
| first and last 60 ms of voice | 15 % | 14; 21 | 15 *; 30 | 14; 2 |
| changes, 50 ms | 53 % | 45 *; 97 | 33; 84 * | 79 *; 49 |
| steady parts | 47 % | 4; 56 - | 16 -; 67 | 51; 21 - |
| loud voice | 42 % | 40 *; 38 - | **47 *; 75 *** | 57; 43 |
| weak voice | 42 % | 55 *; 51 | 18; 41 - | 49; 28 |
| under 1 kHz (voiced) | 83 % | -12 -; 19 - | **24 *; 63 *** | 49 *; 20 |
| 1 to 3.5 kHz | 83 % | **29 *; 57 *** | 8; 38 - | **65 *; 37 *** |
| over 3.5 kHz | 83 % | 35 *; 37 | 4 -; 44 | 5 -; -3 - |

**woman**: loss UTMOS22 0.051, NISQA 0.325, near frame 4.2

| group | time | UTMOS22 A; B | NISQA A; B | near frame A; B |
|---|---|---|---|---|
| vowels strong | 23 % | -11; 12 - | -3; 81 | 18; 8 - |
| vowels weak | 12 % | 2; 25 | -9; 39 | 19; 20 |
| nasals | 9 % | **21 *; 20 *** | -7; 48 | 22; 18 |
| L R W Y | 16 % | -10; 13 | -13 -; 67 * | 18; 20 |
| voiced hisses | 9 % | 4; 6 - | 15 *; 28 | 5; 1 |
| hisses without voice | 11 % | 3; 4 - | 8; 7 - | 6; 6 |
| stops, closure | 11 % | 21 *; 18 | -2; 15 - | 18; 10 |
| stops, release | 7 % | 34 *; 26 | 16 *; 19 | 18; 9 |
| first and last 60 ms of voice | 12 % | 11; 15 | 12 *; 28 - | 15; 11 |
| changes, 50 ms | 57 % | 17; 148 | -14; 138 | 86; 78 |
| steady parts | 43 % | -48; 84 | -35; 116 | 22; 14 |
| loud voice | 43 % | 34; 42 | 24 *; 62 - | 57 *; 57 |
| weak voice | 43 % | 25; 40 | 41 *; 84 | 39; 34 |
| under 1 kHz (voiced) | 85 % | -26; 62 * | 41 *; 58 | 34; 30 |
| 1 to 3.5 kHz | 85 % | -37 -; 63 * | 5 -; 25 | 49; 43 * |
| over 3.5 kHz | 85 % | 10 *; 25 - | 25; 50 | 24; 5 - |

**Gain for each second of the group** (A; B; points of the model, near frame x 100):

| group | man, UTMOS22 | man, NISQA | man, near | woman, UTMOS22 | woman, NISQA | woman, near |
|---|---|---|---|---|---|---|
| vowels strong | 0.030; 0.066 | 0.18; 0.50 | 2.8; 1.3 | -0.009; 0.010 | -0.02; 0.41 | 1.2; 0.5 |
| vowels weak | 0.131; 0.173 | 0.21; 0.45 | 5.5; 2.0 | 0.004; 0.038 | -0.09; 0.38 | 2.4; 2.5 |
| nasals | 0.121; 0.144 | 0.06; 0.50 | 7.6; 3.1 | 0.041; 0.039 | -0.08; 0.60 | 3.5; 2.9 |
| L R W Y | 0.001; 0.049 | 0.11; 0.40 | 3.7; 2.0 | -0.012; 0.015 | -0.09; 0.47 | 1.7; 1.8 |
| voiced hisses | 0.068; 0.059 | -0.03; 0.15 | 1.4; 1.7 | 0.008; 0.011 | 0.20; 0.36 | 0.8; 0.2 |
| hisses without voice | 0.019; 0.005 | 0.07; 0.19 | 2.9; 0.7 | 0.005; 0.007 | 0.08; 0.07 | 0.9; 0.9 |
| stops, closure | 0.102; 0.049 | 0.01; 0.08 | 3.8; 1.1 | 0.035; 0.031 | -0.02; 0.16 | 2.5; 1.4 |
| stops, release | 0.240; 0.106 | 0.13; 0.16 | 6.4; 2.0 | 0.089; 0.067 | 0.26; 0.31 | 3.8; 1.9 |
| first and last 60 ms | 0.061; 0.091 | 0.20; 0.39 | 2.5; 0.4 | 0.017; 0.023 | 0.12; 0.27 | 1.9; 1.3 |
| changes | 0.057; 0.123 | 0.12; 0.32 | 4.0; 2.5 | 0.006; 0.048 | -0.03; 0.28 | 2.3; 2.1 |
| steady parts | 0.005; 0.080 | 0.07; 0.29 | 2.9; 1.2 | -0.020; 0.035 | -0.09; 0.31 | 0.7; 0.5 |
| loud voice | 0.065; 0.062 | 0.22; 0.35 | 3.7; 2.8 | 0.014; 0.018 | 0.06; 0.17 | 2.0; 2.0 |
| weak voice | 0.090; 0.082 | 0.09; 0.20 | 3.1; 1.8 | 0.011; 0.017 | 0.11; 0.23 | 1.4; 1.2 |

**What it says**
1. **The loss is in all sounds with voice; no single sort carries it.** What a second of ours costs the man in NISQA (B): strong vowels 0.50, nasals 0.50, weak vowels 0.45, L R W Y 0.40, so nearly equal; hisses without voice 0.19, release 0.16, voiced hisses 0.15, closure 0.08. UTMOS22 is less even: a second of weak vowels, nasals or releases costs 1.5 times or more of a second of strong vowels or L R W Y (B, man and woman); hisses without voice cost nearly nothing.
2. **Places by the rule, all small against the loss.** Man: strong vowels and loud voice in NISQA (in B they cost 1.6 and 1.1 times what the same time by lot costs), weak vowels in UTMOS22 (23 to 30 % of the loss in 12 % of the time). Woman: nasals in UTMOS22 (21 and 20 % in 9 % of the time, but this is only 0.01). The man's nasals have the same size (16 and 19 %) and miss the rule by very little in direction A. With about 140 tests a few passes in one direction are luck; the ones in both directions are less likely to be.
3. **Bands (voiced time).** The models do not agree. NISQA: under 1 kHz is the first place (man 24 and 63 %; woman 41 and 58 %, not counted). UTMOS22: 1 to 3.5 kHz for the man (29 and 57 %). Near frame: 1 to 3.5 kHz. Over 3.5 kHz is never first in both directions.
4. **Changes against steady parts:** half of the time each. The changes take a little more than their time (UTMOS22, NISQA and near frame each in one direction only). First and last 60 ms: as by lot.
5. **Loud against weak voice:** NISQA puts the man's loss into the loud voice, UTMOS22 a little more into the weak voice. No common answer.
6. **The parts do not add up.** The eight sorts of sounds together, man, NISQA: A gives back 52 % of the loss, B costs 165 %. So repairing one sort gives back little (best: strong vowels, 21 %), and one sort of ours alone in a natural voice costs much.
7. The level of each group in seven bands is right within 1 to 3 dB everywhere (`data/levels.txt`), and the places above do not stand out there. So the level does not name the fault.

**Is the loss everywhere in equal strength?** By the words of the rule no, because places exist. In practice nearly yes for NISQA: equal in all vowels, nasals and L R W Y, under a half of that in hisses, releases and closures. For UTMOS22 less so: short weak sounds (weak vowels, nasals, releases) cost more for each second. No place is large enough that its repair alone could give back a third of the loss.

## 11. Result: the dose (M)
What part of the loss is back, %, when ours goes a part of the way to the teacher in the size and phase of each period (in brackets the error):

| part of the way | 25 % | 50 % | 75 % | 90 % |
|---|---|---|---|---|
| error of the wave that stays (one sentence, man; ours -1.5 dB) | -3.6 dB | -6.9 dB | -13 dB | -21 dB |
| man, NISQA | 8 (2) | 16 (4) | 47 (7) | 79 (9) |
| man, UTMOS22 | 23 (7) | 24 (11) | 91 (9) | 103 (10) |
| man, near frame | 55 (4) | 94 (10) | 105 (13) | 103 (15) |
| woman, NISQA | -7 (4) | 9 (9) | 49 (14) | 83 (16) |
| woman, UTMOS22 | 18 (7) | -55 (32) | 82 (13) | 100 (13) |
| woman, near frame | 43 (8) | 77 (13) | 90 (17) | 95 (19) |

A plain mix of the two waves gives the same picture (man, NISQA 16, 54, 85 % at 50, 75, 90 %). Mixing two sounds of ours costs nearly nothing (control 4), but this does not prove that halfway between two DIFFERENT voices costs nothing (I).

- **By the rule: "only near the end", for both opinion models and both voices.** NISQA rises slowly to the end; UTMOS22 jumps between 50 and 75 %. At half the way our sound can even be worse.
- **The near frame is the opposite, "early":** at half the way it says that nearly all is repaired. So a better near frame does not foretell a better opinion.
- **This explains older failures (I).** The richest fit to single sentences took away a fifth of the size error and a quarter of the phase error (R, `../network-or-engine-20261230/README.md`, section 10). At a quarter of the way this curve gives 8 % in NISQA and 23 % in UTMOS22. Measured there (section 17, four noises): 11 % and about 15 %. So that repair was too small to be seen, not necessarily wrong.
- **Can these models ever see a small repair?** A repair of the pulses that takes away less than half of the difference: hardly. It needs about three quarters. A fault of another kind (a click at a stop, an equaliser) can still show.

**Limit of this answer.** The way goes to ONE recording. A voice can be natural and be far from this wave: another person is. So "three quarters of the way" is a rule for copies of the teacher (fits, trainings on his sound), not a law for each natural voice.

## 12. Forecasts against results
| forecast | result |
|---|---|
| loss 0.17 / 0.10; 0.6 / 0.3 | 0.21 / 0.05; 0.62 / 0.33: nearly right, the woman too dark in UTMOS22 |
| no place for the woman; strong vowels and changes for the man, under 1.5 times the time | nasals for the woman (tiny); strong vowels yes, changes no, weak vowels too |
| hisses without voice and closures less than by lot | right |
| under 1 kHz first in NISQA, 1 to 3.5 kHz in the near frame | right |
| weak voice loses more for each second | only in UTMOS22; NISQA says the loud voice |
| control 2 under 0.02 | right |
| control 3 a straight line | wrong for both opinion models |
| one cut gives back 35 % | NISQA 34 %, UTMOS22 49 % |
| dose: NISQA 20 % at half the way; UTMOS22 straight | 16 %: right; UTMOS22 wrong, it jumps |

## 13. What follows
1. **The owner's ear first (3 minutes):** `clips/g07-man-1-ours`, `-9-half-way`, `-9-three-quarters`, `-9-nine-tenths`, `-0-teacher`. If the ear hears a gain at half the way, these models are too coarse to guide small repairs, and the project must not wait for them. If the ear agrees with them, small repairs of single sounds are not worth work.
2. **No repair of single sounds or bands for naturalness.** None gives back a third of the loss for its own time. The next model must work on all voiced sounds at the same time, first under 3.5 kHz.
3. **A new test for each candidate before any training:** at which part of the way is it? Fit it to the teacher (the five sentences of `fit.py`) and measure the error of size and phase that stays. Under half of the way: stop, whatever the near frame says.
4. Do not use the near frame of WavLM alone as a goal or as a proof.

## 14. Limits
- No person has listened. Two synthetic voices of one system. 24 short sentences; the errors are over sentences.
- Opinion of the groups with two noises, not four; near frame with one noise and 12 of the 24 sentences. The task asked for four. The error from the noise is small (SD 0.035 in UTMOS22 for one sentence), the difference between sentences is the larger part.
- UTMOS22 with 8-bit weights. Against the full weights (284 sounds of 2 sentences): likeness of the differences 0.993, SD of the error 0.008, all differences 4 % too small.
- 37 of about 330 stops and affricates have no opening in the teacher's sound (taps, for example); their whole time counts as closure.
- "Changes" are 53 to 57 % of the time, so the group is not narrow. Borders of the sounds come from Kokoro (steps of 12.5 ms).
- Not made: an exchange of two or more sorts at the same time.

## 15. Clips
`clips/LIST.md`: four sentences, man and woman, the controls, the groups with the largest gain (changes, loud voice, weak voice, under 1 kHz) and nasals, weak vowels, releases, the dose. First commit fa04ea48e (man), 0c0668ffe (woman), all: 725d1842d.

## 16. To repeat
`text-20261229/scripts/say.py data/texts.json <W>/say/<voice>.pkl --voice <voice>`; `where-lost-20261230/scripts/inputs.py`; `scripts/stops.py <W>/in-<man|woman>`; `scripts/say.mjs` (page with engine/data of people-live-8); `scripts/run.py <W> controls|groups <turn> opinion|near`; `scripts/table.py`, `scripts/short.py`, `scripts/levels.py`, `scripts/clips.py`.
