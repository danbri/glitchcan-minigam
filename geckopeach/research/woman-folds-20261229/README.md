# The folds of the trained woman (started 29 December 2026, 20:44 UTC)

Branch `wip/geckospeach-womanfolds`, from `wip/geckospeach-womanmouth` (1fb224642). M measured, R read, I inferred, N not tested. **No person has judged the new forms. Computer scores do not prove a good voice.** No training in this work.

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
"Woman, trained" (form `away`, live in `snapshots/people-live-4`) is too regular (R, `../woman-mouth-20261229/README.md`): harmonics to noise 16.3 to 16.5 dB, her teacher af_heart 13.9; change of the period 1.3 %, af_heart 2.2 %; 5 dB too little irregular voice from 100 Hz to 1 kHz. Her stops P T K B D G are 2 to 5 dB too weak over 600 Hz, and SH is 3 dB too strong.
**What form has the irregular part of a woman's voice, and can small rules give it to her?** More white noise alone sounds hoarse, more random periods alone sound rough. So the form must fit, not only the amount.

## 2. Plan
1. **Measure** af_heart (the 20 dev sentences and 60 others of her 492) and two real women of CMU ARCTIC, slt and clb, with one method. An earlier record found that Kokoro is less regular under 1 kHz than real persons; so the three women together give the range. The irregular part against: the loudness of the voice, its pitch, the place in the voiced part and in the sentence, the band (100 Hz to 8 kHz), the time in the period, and the distance in periods (1, 3, 10: fast change or slow drift). Creak at the end of sentences.
2. **Repair** with rules for her only, in `new-voice.js` (page side) or in the folds of the core, with numbers in her data or in `PEOPLE`. Choice on the 20 dev sentences.
3. **Stops and SH:** the number `hiss` of a person, taken as it is from `wip/geckospeach-woman3`, or numbers for the release.
4. **Test one time** on 30 new texts, `scripts/new-texts.json`, written before any sound. Then clips.

## 3. Forms
`away`: as live, folds `breath`. `air`: the repair. `creak`: a second form, only if the measurement shows a second good way (for example rough voice at the end of a sentence). At most these two.

## 4. Measures, forecasts and limits (before any number)
One method for all voices (`scripts/irregular.py`, from `../pulse-20261229/scripts/regular.py`, with limits for the pitch of a woman; tested first on made vowels with known values).

| on the 30 new texts, folds of the page | `away` (R) | forecast (I) | good enough | stop |
|---|---|---|---|---|
| harmonics to noise (Praat), dB | 16.5 | 14.5 | 13 to 15.5 | under 12.5: hoarse |
| change of the period (Praat), % | 1.3 | 1.9 | 1.6 to 2.4 | over 2.6: rough |
| irregular over regular part, five bands x four steps of loudness: mean size of the difference to af_heart, dB | about 4 | 2 | 2.5 or less, and better than `away` | not better than `away` |
| the same, one cell: more irregular than each of the three women | | none by more than 1 dB | none by more than 2 dB | one by more than 4 dB |
| change of the period at equal loudness | | inside the three women | not over 1.2 times the largest woman | over 1.5 times |
| slow drift: change over 10 periods | | inside | 0.7 of the smallest to 1.3 of the largest woman | |
| `beat`: how the noise over 1 kHz follows the pulses | | inside | not under 0.8 of the smallest | |
| P T K B D G, 0.6 to 7.5 kHz, against the vowels: difference to af_heart | -2 to -5 | -1 to +1 | mean within 1.5 dB, each within 3 | one worse than before by 2 |
| SH; S; Z; CH, JH | +3 (SH) | within 1.5 | each within 3, SH within 2 | over 6 |
| colour, 14 bands, from af_heart, dB | 1.1 | 1.1 | 1.4 or less | 2.0 |
| wrong words, small.en and Parakeet | | the same | not more than 4 over `away` in each | 8 more |
| likeness to each of ten ARCTIC readers, three models, with a range | 0.24 0.30 0.12 | the same | 0.35 or less, also the upper end of the range | value over 0.35 |
| clicks; values not finite | 0; 0 | 0; 0 | 0; 0 | any |
| loudness of the clips, LUFS | -23 | | within 0.5 | |
| other persons and `away` | | the same samples | sha256 equal | one different |
| page: all persons, first sound, Stop | | under 200 ms | under 300 ms, no errors | |

**Forecasts for the form (I):** the irregular part grows when the voice is weak (as in the men); it is not flat noise: under 1 kHz it comes mostly from the changes of the pulses, over 2 kHz from breath that beats; af_heart creaks in the last 0.1 to 0.2 s of a sentence. If the irregular part under 1 kHz does not grow with the number of the harmonic, it is not the period: then it is breath or a change of the strength.
**For the ear (I):** nobody can say from these numbers if it is better. An earlier test with the man gave a machine judge a small dislike of uneven pulses.

## 5. Clips
`clips/<text>-<form>.mp3`; text = k1 to k6, t1, t6, p1; folds = `breath`; -23.5 to -23.4 LUFS; mp3, 96 kbit/s. Text to speech.
- `away`: as live (byte for byte the clip of the record before).
- `air`: less regular pulses and more breath where the voice is weak, starts or ends; repaired stops and SH.
- `creak`: the same, and slow single pulses at the end of some sentences. In k1 and k5 no creak starts, so these two are the same as `air`.

First clips: commit ae92b1b72 (stops and SH not yet repaired). Second clips: 882d08859. **Final clips: commit 5cc4854a5** (after the independent check, section 10: `air` and `creak` made again; `away` is the same). All have the same names, so older copies must be replaced.

## 6. The irregular part of a woman's voice (M; `scripts/irregular.py`, `data/people.json`)
**The method** (made vowels with known values, `data/method-test.json`): period changes of 1 and 2 % read 0.85 and 1.63 %; strength changes of 1 dB read 1.02 dB; noise at -10 dB reads -9.5 to -14.5 dB in the bands. Noise at -10 dB alone also reads as a period change of 0.9 %. So the two are not independent. In the band over 2 kHz a moving vowel without noise already reads -16 to -12 dB.

af_heart: 60 sentences; slt and clb: 60 sentences each; `away`: 20 dev sentences. Irregular over regular part, dB (larger = less regular), by loudness against the loud part of the sentence:

| loudness, dB | voice | 0.1-0.5 | 0.5-1 | 1-2 | 2-4 | 4-7.5 kHz | period change from pulse to pulse, % |
|---|---|---|---|---|---|---|---|
| over -4 | af_heart / slt / clb | -22 / -27 / -30 | -13 / -19 / -19 | -7 / -11 / -12 | -2 / -3 / -6 | 2 / 2 / -1 | 0.45 / 0.34 / 0.26 |
| | `away` | -23 | -15 | -10 | -5 | 3 | 0.26 |
| -4 to -8 | af_heart / slt / clb | -19 / -24 / -27 | -11 / -16 / -16 | -5 / -8 / -9 | -1 / -1 / -3 | 3 / 3 / 2 | 0.66 / 0.54 / 0.43 |
| | `away` | -21 | -14 | -9 | **-5** | 4 | **0.32** |
| -8 to -12 | af_heart / slt / clb | -14 / -18 / -21 | -5 / -10 / -10 | 1 / 0 / -2 | 2 / 3 / 2 | 4 / 4 / 4 | 1.8 / 1.0 / 1.0 |
| | `away` | -16 | -10 | **-6** | **-1** | 5 | **0.6** |
| -12 to -18 | af_heart / slt / clb | -12 / -15 / -15 | 1 / -2 / -1 | 4 / 4 / 3 | 5 / 5 / 5 | 5 / 5 / 5 | 3.8 / 2.2 / 1.9 |
| | `away` | -12 | **-5** | **-1** | **3** | 5 | **1.2** |

1. **In the loud middle of a vowel she is not too regular.** `away` lies between af_heart and the two real women. "Too regular by 2.6 dB" (harmonics to noise) compares with af_heart alone: slt has 18.5 and clb 23.0 dB, `away` 16.4, af_heart 13.4 (M, Praat, the same method). So more noise everywhere would be wrong.
2. **She is too regular where a voice is weak, starts or ends** (first and last 40 ms of a voiced part: 4 to 6 dB from 0.5 to 4 kHz). There all three women lose the clear pulse, and she does not.
3. **It is not only the period.** Under 0.5 kHz she is right already. A period change alone grows with the square of the frequency; the lack is largest from 0.5 to 4 kHz. So a part is breath of folds that do not close well (I).
4. **Pitch** makes almost no difference (1 to 2 dB between low and high).
5. **Slow drift:** over 3 pulses `away` has 0.6 % in loud and 1.6 % in weak voice; the women 0.5 to 0.9 and 3.3 to 4.3 %. Over 10 pulses the melody hides it.
6. **In the period:** the noise of all women beats with the pulses (0.4 to 0.7). `away` too, but in weak voice her noise over 4 kHz is flat (0.23; women 0.39 to 0.53).
7. **Creak:** af_heart has no clear pitch in the last 0.2 s of the voice in 7 of 10 frames; slt and clb almost always have one (0 to 13 %). In a picture of the waves these are single pulses with silence between them. In 411 sentences with a full stop, 55 % have more than 50 ms of it (middle length of all 74 ms; a quarter over 144 ms). The time from pulse to pulse goes from about 11 to 18 ms and changes by 28 % (standard deviation); a pulse is 13 to 17 dB under the loudest one. It comes where the melody is low; at a comma only 12 %. `away` has a weak hash there.

## 7. The repair (JavaScript, `new-voice.js`; the audio thread is unchanged)
All numbers stand in the person (`pulses`, `leak`, `creak`, `hiss`), so nobody else changes.
- **Pulses** (class `Uneven`, which the man has as a choice): 0.2 % in loud voice, ten times as much for 18 dB less, at most 3 %, and a slow change that grows in the same way. Beside a sound without voice the pulses change as if the voice was 6 dB weaker.
- **`leak`**: weak folds do not close, so more air goes through: up to 12, 15, 11 and 2 dB more breath in the bands round 0.8, 1.8, 3 and over 5 kHz. Nothing in loud voice. The same in 45 ms beside a sound without voice, where the folds go apart. The breath still beats with the pulses (`full`: also in weak voice).
- **`creak`**: at the end of a sentence some pulses of the plan sound louder and the ones between them are silent. The length comes by chance from the measured lengths, and only a low melody lets it start. These pulses are tight (Rd lower), because the folds stay closed for most of the period. The same text always gives the same sound.
- **`hiss`** (from `wip/geckospeach-woman3`, new: `'T-'` = a T with no vowel, L, R, W or Y after it, and since the check only with one before it: "hat", not "lift").

**How the numbers were chosen:** on the 20 dev sentences and 30 sentences of af_heart's training text (`scripts/numbers.json`). Tried and not taken: more change of the period (0.3 %; more irregular than all women in weak voice); breath as flat as in `away` in weak voice (`full` 57: the noise over 4 kHz does not beat).

## 8. Test on 30 new texts (M)
**The numbers of this section are from before the repair of section 10.** There is the new table.

344 words. No text is in the 53,116 texts of all labels, in 3,528 sentences of ARCTIC, or in 512 older test texts. Three have five common words in a row with a label ("at the end of the"), some with older tests.

**One change after the first look:** the picture of the waves showed that the last pulses of `creak` were 9 dB too strong under 500 Hz. I found the same on 8 of the dev sentences, repaired it there (tight pulses, `dB` -9 to -11, `falls` 8 to 20) and measured `creak` again on the same 30 texts. So for `creak` the test is not fully new. `air` was measured one time.

| | `away` | `air` | `creak` | af_heart | limit | |
|---|---|---|---|---|---|---|
| harmonics to noise, dB | 15.9 | 14.1 | 14.1 | 13.0 | 13 to 15.5 | kept |
| change of the period (Praat), % | 1.38 | 1.92 | 1.86 | 2.32 | 1.6 to 2.4 | kept |
| irregular part, 20 cells: mean size of the difference to af_heart, dB | 2.91 | 1.15 | 1.17 | 0 | 2.5 | kept |
| the same: distance outside the three women, dB | 1.04 | 0.30 | 0.31 | 0 | | |
| one cell over all women, dB | 1.1 | 1.1 | 1.1 | | 2 | kept |
| change of the period at equal loudness, largest against the largest woman | 0.6 | **1.26** | **1.25** | 1 | 1.2 | **missed** (0.87 % at -4 to -8 dB; women 0.43 to 0.69) |
| drift over 10 periods against the smallest woman | 0.77 | 0.90 | 0.94 | | 0.7 | kept |
| beat of the noise, smallest against the smallest woman | **0.56** | 0.83 | 0.83 | | 0.8 | kept |
| no clear pitch in the last 50 ms / 50 to 100 ms, part of the frames | 0.21 / 0.05 | 0.40 / 0.16 | 0.60 / 0.55 | 0.70 / 0.73 | | |
| stops 0.6 to 7.5 kHz: mean, worst, dB | -1.3, -3.1 | 0.1, 2.4 (B) | 0.1, 2.4 (B) | 0 | 1.5, 3 | kept |
| SH; CH; S; Z, dB | 5.0; 2.5; -0.1; -1.2 | 1.8; -0.5; -0.1; -0.6 | 1.7; -0.5; -0.1; -0.6 | 0 | 2; 3; 3; 3 | kept |
| JH, dB (3 sounds) | -0.7 | -1.3 | -1.3 | 0 | 3 | kept |
| colour, 14 bands, dB | 1.39 | 1.11 | 1.11 | 0 | 1.4 | kept |
| wrong words of 344, small.en / Parakeet | 3 / 2 | 2 / 3 | 2 / 3 | 3 / 4 | away + 4 | kept |
| likeness, three models | 0.23 0.32 0.09 | 0.25 0.34 0.09 | 0.25 0.34 0.10 | | 0.35 | kept |
| upper end of the range, second model | 0.332 | 0.350 | **0.357** | | 0.35 | `air` at the limit, `creak` **missed** |
| clicks; not finite | 0; 0 | 0; 0 | 0; 0 | | 0 | kept |

- **Likeness.** The nearest reader is ljm (a woman). af_heart herself has 0.49 with ljm. The new folds take our voice a little nearer to af_heart (0.66 to 0.70), and so also to ljm (I). With the 20 dev sentences added (50 texts, `data/likeness-50.json`): `away` 0.317 (0.313 to 0.326), `air` 0.340 (0.328 to 0.351), `creak` 0.342 (0.329 to 0.352). So the value is under 0.35, but there is no reserve.
- **Single stops, final sounds.** T with no vowel after it is still 5.7 dB too weak (before 9.9), P 4.5 (before 6.8), K 0.9 (before 8.4), D right (before -1.9). On the choice sentences T was -2; the 30 new texts are harder. The largest part of the lack is under 3.5 kHz.
- **DH is 4.4 dB too strong** in all forms, also in `away`. Not in this task; not repaired.
- **Creak is less than hers** in the last 100 to 200 ms (0.28 against 0.74), and its pulses are 9 to 11 dB too weak from 1.5 to 4 kHz at the end (6 texts that end in a vowel). `away` is also too dull there.
- Not better: the start of a voice is still 2 to 3 dB too regular from 0.5 to 2 kHz.
- **Other persons and `away`: the same samples** (M): sha256 of 180 sounds (5 persons, 4 choices of the folds, 9 texts), old and new engine (`scripts/same.mjs`, `data/same.txt`).
- The sound is the same for pieces of 1, 7, 10 and 50 steps (`scripts/pieces.mjs`); finite at rates 0.6 and 1.6 and pitches 0.7 and 1.5.
- **Nobody has judged the new forms by ear.** The amounts are nearer to af_heart. That does not prove a better voice.
- Teacher and goal are one synthetic woman. slt and clb, real women, are more regular in the mean (18.5 and 23.0 dB) and hardly creak. So `creak` copies a habit of af_heart, not of all women.

## 9. What a live page needs
Start: `snapshots/people-live-4` on master. No new data file: both forms use `engine/data/new-voice-away.json` and `.bin`. `node scripts/page.mjs <people-live-4> <new folder> [first person]` makes the folder; by hand it is:
1. `engine/new-voice.js`: the file of this branch, plus three entries at the end of `PEOPLE`: `away` as on master, `air` and `creak` = `away` with the numbers of `scripts/numbers.json`.
2. `engine/new-voice-core.js`: the only change is its tag `?v=20261229womanfolds`. `engine/geckospeach.js` and `engine/geckospeach-core.js` do not change.
3. `index.html`: the tag `?v=20261229woman2` to `?v=20261229womanfolds`; two radio buttons after "Woman, trained" (`value="air"`, `value="creak"`); the number of persons in the title, the heading and the description; one paragraph about the two forms.

Choice A of the folds ("Even") has no less regular pulses and no creak; only the stops and hisses are other. C and D have 1.4 and 2 times the change of the period (not measured for the new forms).

**Tested in a copy outside the repository** (M, Chromium at phone size, `scripts/page-check.mjs`): all seven persons with all four choices of the folds speak to the end; first sound after 62 to 76 ms when the text was there for a second, 164 to 247 ms when Say is pressed at once after a new text (limit 300; in a run under more load the largest was 291); Stop, then silence; the files of the trained woman load one time; no errors. `tools/new-voice-page-check.mjs` passes on the page `new-voice-people` of this branch. `compact-check.mjs`: the words are equal; the rest did not end in its time (its engine files did not change). Not tested: a real phone, Safari, `new-voice-check.mjs` (it needs a file of the Python reference).

If only one new form goes live, take `air`. (Before the repair of section 10 `creak` missed the limit of the likeness by 0.007; now both keep it.)

## 10. Independent check (started 29 December 2026, 21:45 UTC)
Another agent. I had read sections 1 to 9 and the code before. No training. **This plan was pushed before the first number of the check.** Own scripts: `scripts/check/`, results: `data/check/`.

**Texts:** 40 new ones, `scripts/check/texts.json`, with many weak vowels, vowels at the start of words, H, and final stops. Folds `breath`, one time. Voices: `away`, `air`, `creak`, af_heart in the same texts; slt and clb from their recordings.

| question | measure | limit, or forecast (I) |
|---|---|---|
| Test text in a training? | own program: labels of the training, ARCTIC, against the 30 texts of section 8 and my 40 | no equal text; five common words are named |
| Limits changed after numbers? | section 4 against its first commit; times of the first files | equal |
| Clips from the committed code? | all 27 clips made again | equal byte for byte |
| Is the FORM of the irregular voice right, not only the amount? (1) spread | share of the voiced frames that are very irregular (over the 95 % value of the most irregular woman) at the same loudness | not over 10 % |
| (2) hoarse or whispering | peak of the pitch in the cepstrum at the same loudness, and share of the vowels without pitch for 50 ms or more in the middle of a sentence | peak not under the lowest woman by 1 dB; share not over 1.3 times the highest woman; forecast: kept |
| (3) trembling | fast part of the melody and of the loudness (5 to 20 Hz), in semitones and dB, inside long voiced parts, at the same loudness | not over 1.2 times the largest woman; forecast: kept |
| (4) rough | how one period depends on the one before (correlation of the changes at a distance of 1 to 5 periods), and strength of the part at half the pitch | inside the three women by 0.15; forecast: too smooth a drift |
| (5) where the noise is in the period | beat at 1 to 7.5 kHz in weak voice, and pictures of waves and spectra | not under 0.8 of the smallest |
| Folds C and D (`soft`, `full`) with `air` and `creak`: nobody measured them, and the page offers them | (1) to (3), change of the period, harmonics to noise | the same limits; forecast: D misses |
| Stops that click or pop | per sound, not the middle value: loudest 2 ms and level under 200 Hz of each release against the same sound of af_heart; 95 % value. Noise inside the closure of a final stop | 95 % value not over +9 dB; closure not more than 6 dB over hers |
| S SH Z CH JH F TH DH | own measure of the check of the woman before (loudness with the K filter), sound by sound | each within 3 dB of af_heart; forecast: DH and F miss |
| Wrong words | small.en and Parakeet, my texts | not more than 4 over `away` in each |
| Second opinion on nature (no ear) | UTMOS22 with standard error | `air` not under `away` by 0.1 |
| Likeness | three models, ten readers, range over texts; 40 texts, and 40 + 30 together | upper end 0.35 or less; forecast: both not sure |
| Other persons and `away` | sha256, against the engine of `snapshots/people-live-4`, also at other rates and pitches | equal |
| Real time on a slow processor | time of the page's work for one second of speech; Chromium with a 4 times and 6 times slower processor: first sound, gaps | `air` not over 1.15 times `away`; no gap at 4 times |
| The creak | intervals of the pulses, level, silence between them, against the ends of af_heart; does it cut a word? | words kept; intervals inside her 5 to 95 % |

### What the check found first, and a repair (22:00 UTC)
Found on my 40 texts, and found again on the 50 sentences of section 7 (M, against the same sounds of af_heart). Two faults are new in `air` and `creak`; `away` does not have them:
1. **The last T of "lift", "August" is a loud spit.** `'T-'` (+12 dB) also worked after S, F, N, K, where T was right. At the end of a sentence after a hiss: `away` -4.0, `air` **+7.0 dB**, one T 17 dB louder than hers.
2. **A burst of breath at the start of a vowel after H, P, T, K** ("how", "hot", "pears"): the leak of the folds came on top of the breath that the networks already give there. 1 to 6 kHz in the first 45 ms, against af_heart: `away` +0.1, `air` **+3.6 dB**, one of twenty over 11.8 dB.
3. In `creak`, single pulses that are 5 to 12 dB louder than the voice just before them, so one can stand alone as a click. In af_heart they are not louder than the voice before.

**Repair (numbers from the 50 sentences, not from my texts):** the numbers with `-` only work after a vowel, L, R, W or Y; no leak in the first 30 ms after a sound without voice, all of it after 60 ms; the pulses of a creak at most 3 dB (`top`) over the pulse of the voice where the creak starts.

**Test of the repair:** my 40 texts (they found the faults) and 24 more, `scripts/check/texts-2.json`, with many H, P, T, K before vowels and T after S, F, L. One time. Limits, written before any sound of these 24:
| | limit |
|---|---|
| last T after a hiss, N or K: loudest 2 ms against hers | 95 % value not over +9 dB, mean within 4 dB |
| start of a vowel after a sound without voice, 1 to 6 kHz against hers | mean within 1.5 dB; 95 % value not over `away` by more than 2 dB |
| pulses of a creak against the voice before them | middle value not over 0 dB |
| irregular part, mean size of the difference to af_heart | 2.5 dB or less and better than `away` (forecast 1.4) |
| harmonics to noise; words; clicks; likeness | as in section 4 |
| `away` and the other persons | the same samples |

### Results of the check (M if not marked)
**Kept:**
- *Test texts:* no equal text, and no five words in a row with the speech of the picture network (512) or the mouth network (492), or with ARCTIC (3,528). In 236,943 texts of all labels that I found: three common phrases ("at the end of the"), the same three that section 8 names.
- *Limits:* section 4 is equal to its first commit, but for the time in the title. The push was at 20:46:00, the first file with numbers is from 20:48:22. The numbers of `air` did not change after its test.
- *Clips:* all 27 made again from 97233df07: equal byte for byte. The data file is that of the live page (only its text `about` is other).
- *Other persons and `away`:* 240 sounds (5 persons, 4 choices of the folds, 3 pairs of rate and pitch, 4 texts) equal between the engine of `people-live-4` and the repaired engine. Pieces of 1, 7, 10, 50 steps: equal. All values finite.
- *Page* (repaired engine, a copy of `people-live-4`): seven persons, four choices of the folds, Stop, no errors; first sound after 59 to 226 ms. *Slow processor:* the page's work takes 104 ms for one second of speech (`away` 101), the audio thread 162 (160). A text of 14 s has no wait with a main thread 4 times slower; from 6 to 10 times slower all three persons can wait, `away` too.

**The form of the irregular voice is good** (64 texts; `scripts/check/form.py`, `data/check/form-repaired.json`), so not only the amount:

| | `away` | `air` | af_heart | slt | clb | limit |
|---|---|---|---|---|---|---|
| very irregular frames, loud to weak, % | 2 2 3 2 | 3 2 3 2 | 5 5 5 5 | 3 4 5 5 | 1 3 4 5 | 10: kept, not rough in single places |
| peak of the pitch in the cepstrum, loud to weak, dB | 27 26 24 20 | 26 24 20 17 | 24 23 18 13 | 26 25 20 14 | 27 26 24 15 | not hoarse: kept |
| no pitch for 50 ms in a voiced sound, for 100 sounds | 0 | 0 | 5.5 | 2.4 | 4.7 | not whispering: kept; she never loses the voice, women do |
| melody from 5 to 20 Hz, semitones | 0.27 | 0.30 | 0.50 | 0.43 | 0.36 | not trembling: kept |
| loudness from 5 to 20 Hz, dB | 3.4 | 3.2 | 2.9 | 2.3 | 2.2 | 1.2 times the largest: kept |
| change of one period against the one before, loud / weak | 0.19 / -0.07 | 0.19 / 0.01 | 0.23 / 0.01 | 0.31 / 0.22 | 0.36 / 0.16 | within 0.15 of the women: kept |

My forecast "too smooth a drift" was wrong. The pulses of `creak` look like hers in the pictures of the waves.

**Wrong or incomplete:**
1. **Two new faults in `air` and `creak`, repaired** (above): the spit of the last T, and the burst of breath after H, P, T, K. Section 8 could not see them: it used the middle value of each kind of sound, and one loud sound does not move a middle value.
2. A part of "stops 0.1 dB" of section 8 was that burst. Without it the stops are 1.1 dB too weak (worst -2.8): still inside the limit.
3. **Folds D (`full`) with `air`:** at -4 to -8 dB the period changes 1.7 times as much as in the largest woman; section 4 says stop at 1.5. C has 1.35 (limit 1.2). But `away`, which is live, has 2.4 and 1.8 there, so the new forms are better in C and D than the live one. "C and D change the period 1.4 and 2 times as much" (section 9) is too much: with the breath it is 1.15 and 1.45 times.
4. UTMOS22 (a program, no ear) gives `away` 4.24, `air` and `creak` 4.16 (error 0.02), af_heart 4.48. The limit (0.1) is kept, but no measure here says that `air` sounds better. Her number is only nearer.

**The repaired forms.** Three sets of texts: the 30 of section 8, my 40, and the 24 new ones; (n) = how many texts.

| | `away` | `air` | `creak` | limit | |
|---|---|---|---|---|---|
| last T after a hiss, loudness against hers, dB: mean, 95 % (24) | 0.4, 4.2 | 0.1, 3.9 | 0.1, 3.9 | mean 4 | kept (before: 7.0 on the 40) |
| last T or T before a consonant, loudest 2 ms, 95 % (64) | 2.8 | 4.3 | 4.3 | 9 | kept (before: 10.6 on the 40) |
| start of a vowel after H / P T K CH / S F SH TH, 1 to 6 kHz, mean (24) | 1.3 / -0.9 / 0.1 | 1.3 / -1.2 / -0.1 | the same | 1.5 | kept |
| the same, 95 % | 6.8 / 4.3 / 3.6 | 6.4 / 3.9 / 3.4 | the same | `away` + 2 | kept |
| pulses of a creak against the voice before, middle, dB (24; 64) | | | 0.2; -1.0 | 0 | **missed by 0.2** on the 24, kept on the 64; af_heart -0.1; -1.2 |
| irregular part: mean difference to af_heart, dB (30; 64) | 2.91; 2.89 | 1.34; 1.42 | 1.37; 1.43 | 2.5 | kept; the repair costs 0.2 dB, all of it at the start of vowels |
| harmonics to noise, dB (30; 64) | 15.9; 16.0 | 14.6; 14.6 | 14.6; 14.7 | 13 to 15.5 | kept |
| change of the period, % (30; 64) | 1.38; 1.36 | 1.91; 1.82 | 1.85; 1.79 | 1.6 to 2.4 | kept |
| the same at -4 to -8 dB against the largest woman (64) | 0.49 | 1.13 | 1.13 | 1.2 | **now kept** (0.8 % as before; the largest woman moves with the texts: 0.68 to 0.72 %, so this is not a gain of the repair) |
| stops: mean, worst, dB; SH (30) | -1.3, -3.1; 5.0 | -1.1, -2.8; 1.8 | the same | 1.5, 3; 2 | kept |
| likeness, second model: value, upper end (30) | 0.32, 0.33 | 0.33, **0.34** | 0.33, **0.34** | 0.35 | **now kept by both** (before 0.350 and 0.357) |
| the same (94 texts together) | 0.32, 0.32 | 0.32, 0.33 | 0.32, 0.33 | 0.35 | kept |
| wrong words of 642, small.en / Parakeet (64) | 8 / 7 | 9 / 7 | 8 / 7 | `away` + 4 | kept; af_heart 9 / 6 |
| clicks; not finite (64) | 0; 0 | 0; 0 | 0; 0 | 0 | kept |

**The first fault that a listener hears (I, from the numbers): T and P at the end of a word are almost not there** ("hat", "cup", "put the"). It is in `away`, `air` and `creak`. Loudness against the vowels, middle value of 94 texts (women: 98 sentences each; `scripts/check/levels.py`), dB:

| | slt | clb | af_heart | `away` | `air` |
|---|---|---|---|---|---|
| T with no vowel after it | -14.9 | -14.5 | -12.3 | **-23.0** | **-20.4** |
| P with no vowel after it | -14.9 | -15.4 | -12.0 | **-25.9** | **-21.4** |
| K with no vowel after it | -14.2 | -14.4 | -13.6 | -19.3 | -16.5 |
| D with no vowel after it | -9.3 | -8.9 | -6.8 | -11.9 | -11.9 |
| P before a vowel | -12.7 | -12.5 | -10.2 | -15.8 | -16.1 |
| DH | -9.9 | -7.8 | -14.6 | -6.9 | -6.7 |
| F | -17.9 | -18.5 | -11.6 | -17.6 | -17.0 |

So a last T is 5 dB weaker than in the weakest of three women. DH and F, which the records name as faults against af_heart, are near to the real women (DH 1 dB over clb), so they are not clear faults. After that the listener hears that all is dull over 7.5 kHz (known, section 13 of the record of the mouth).

**The smallest next step:** a single T, P or K gets a level, not more dB. More dB make a good one a spit and leave a missing one weak: ours are spread by 8 dB round hers. So: raise the release of each single T, P, K to 13 dB under the vowels when it is weaker, never over it; choose on the 50 sentences; test on new texts. About one hour, no training. Before it: the owner hears k1 and k5 as `away` and `air`; if he hears no difference, the folds are done.

**Not tested:** a person's ear; a real phone; Safari; the folds C and D of the repaired forms (measured before the repair, which does not touch the pulses).

