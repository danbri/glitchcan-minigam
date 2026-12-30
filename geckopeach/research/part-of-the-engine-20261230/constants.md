# Wrong constants or a model that is too poor? (started 30 December 2026, 14:44 UTC)

Branch `wip/geckospeach-constants`, from `wip/geckospeach-fit`. Marks: M measured, R read, I inferred, N not tested.
**Added by the independent check (30 December 2026, [check.md](check.md)).** The test that section 15 misses was made: the common search finds constants that exist (94 % of the way on a sentence that it did not hear, 41 % with the constants of today). So the answer of section 13 holds. Of the constants themselves only the length and the loss that grows with the root of the frequency may be read as physics; the search cannot find the lips, the mass of the walls, the nose and the gap between the folds.

**No person has judged this. A computer score never proves a good voice.** Sections 1 to 7 were written and pushed before any number of this work.

## 1. The question
`../network-or-engine-20261230/README.md` (sections 17 and 18): with controls fitted to each single sentence, the man of today's engine does not come nearer to his teacher in the opinion models. The same search finds controls that exist. So the limit is in the engine: in its fixed constants, or in the model itself. In all arms of that work the constants stood still. Here they move.
This is no text to speech. Each fit hears the teacher's sound of the sentence.

## 2. The arms
Teacher, sentences, start, losses, weights, rates and steps (400) are those of arm (a) of the older record. Everything runs in the training copy of the engine (Python, 16 kHz).

| name | what may move |
|---|---|
| `now` | nothing |
| `a` | the 29 controls of each sentence, and each closing by at most 0.6 ms |
| `d` | as `a`, and the constants of the voice. One set for f1, f2, f3 and f4 together: in each step all four sentences vote |
| `d` on f5, f6, f7 | the constants of the line above stand still; only the controls and closings move, from the same start as `a` |
| `e` (only if there is time) | as `d`, and one change of the model, chosen by the map of section 5 |

f5 to f7 decide. f1 to f4 are only told, because their constants heard them.

## 3. The constants that move, and their limits
All start at the values of today, so step 0 is the sound of today (checked before the fit). After each step a value outside its limits goes back to the limit. "Usual" values are from the books (Fant; Flanagan; Stevens; Dang and Honda), from my memory (I), not looked up again.

| part | constant | today | limits | reason for the limits |
|---|---|---|---|---|
| Folds | usual pulse: 5 curves over the period, harmonics 1 to 24, and how their amounts follow softness, level and period (9 x 4 numbers) | learned | each number at most 1.5 from today | form of the flow; free in form, smooth in its cause |
| | new: harmonics 25 to 60 of the 5 curves (to 7 kHz) | 0 | each at most 1 | as above |
| | echo at the folds; mass of the air in the gap | 0.9; 0 | 0.6 to 0.98; 0 to 3 (part at 1 kHz) | closed folds to folds that leak |
| Tube | length | 17.5 cm | 15.75 to 19.25 cm | adult men |
| | width at 8 places, folds to lips | 0.5 cm at the folds, 1.7 cm in the mouth | today -0.25 to +0.4 cm in the throat over the folds, +-0.5 cm in the mouth | anatomy of men |
| | length of the hump of the tongue body and of the tip | 0.11; 0.06 of the tube | 0.07 to 0.18; 0.035 to 0.10 | tongue of 2 to 6 cm; tip of 1 to 3.5 cm |
| | two pockets beside the voice box: area, length | 0.6 cm2; 2.2 cm | 0.2 to 1.6 cm2; 1.5 to 3 cm | Dang and Honda |
| Losses | equal at all frequencies | 0.0027 for each cm | 0 to 0.011 | hard tube to 4 times today |
| | at the wall, equal at all frequencies (goes with 1 / radius) | 0.003 for each cm | 0 to 0.012 | as above |
| | **new: at the wall, grows with the root of the frequency** | 0 | 0 to 0.005 at 1 kHz | friction and heat of a hard smooth wall give 0.00094 |
| | walls that move: size, mass, resistance | 0.7; 1.5 g/cm2; 1000 | 0.2 to 2; 0.5 to 3; 400 to 4000 | soft tissue |
| Mouth to air | mass; resistance of the air in front of the lips | 1; 1 | 0.6 to 1.6; 0.5 to 2 | piston in a wall or in the open |
| Nose | length; area; loss; echo at the nostrils; loudness | 1; 1; 1; -0.9; 1 | 0.85 to 1.15; 0.5 to 1.8; 1 to 6; -0.95 to -0.5; 0.3 to 3 | anatomy |
| | new: two hollow spaces beside the nose: size; frequency | 0; 550 and 1700 Hz | 0 to 0.8; 300 to 900 and 1000 to 2600 Hz | Dang and Honda |
| Breath | spectrum (24 numbers) | learned | each at most 1.5 from today; the sum as today | |
| | new: its size over the period, in 2 bands and 12 parts, times today's | 1 | 1/4 to 4 | |
| Hiss | spectrum (24 numbers); how strongly it beats with the voice | learned; 0.25 | at most 1.5 from today; 0 to 1 | |
| Microphone | size (24 numbers) | learned | at most 1.5 from today; the sum within +-26 dB as today | |
| | new: phase (8 slow sines on the scale of the ear) | 0 | each at most 1 radian | a real microphone turns phases slowly |
| Other | hum through the closed mouth, noise floor (level, 24 numbers), extra size at a stop's opening (2) | learned | at most 1.5 from today | |

The page's engine works sample by sample. It has no loss that grows with the root of the frequency in each slice and no phase filter. So a gain in the copy is not yet a gain on the page.

## 4. Measures
As section 4 of the older record, on equally prepared sounds: UTMOS22, NISQA-TTS, near frame of WavLM layer 6 (x 100, less is better). **Each score is the mean of four noises** (99, 1, 2, 3). Pairs of the same sentence, standard errors over sentences.
**The way of the spectrum loss** = (`now` - arm) / (`now` - lowest). Lowest: the loss of our own sound against itself with another noise. The older record has 16 % for (a), 31 % for (b).

## 5. The map of the error that remains
For `now`, `a` and `d`, all by kind of sound (vowels; nasals; L R W Y; voiced stops and hisses; hisses without voice; stops without voice and H; silence):
1. **Size** in 8 bands: mean distance and mean signed distance in dB.
2. **Place in the period**: energy of the regular and of the irregular part, in 5 bands and 5 parts of the period (`cells()` of `net3.py`), only for even voiced periods.
3. **Phase** of the harmonics in 5 bands.
4. **Time**: error in the first and last 20 ms of each sound against its middle.
From each number I take away the same number for our own sound with another noise. What remains is the error that the engine could still lose. The map also gets the share of each kind and band in the whole spectrum loss.

## 6. Decision (written before the numbers)
Loss = teacher minus `now`. Share = (arm minus `now`) / loss from the means over f5, f6, f7; the score is the mean of the shares of UTMOS22 and NISQA-TTS.

| result on f5 to f7 | what follows |
|---|---|
| `d` has a share of 1/3 or more, both opinion models are not worse than `now`, and the near frame is not worse by 2 standard errors | the constants were wrong: a trial person (a data file, off by default), test on 24 other sentences with today's network, also words in noise |
| `d` gets better in the losses, but the share is under 1/3 | the constants are not the reason; the map decides which change of the model comes next |
| `d` is good on f1 to f4 and not on f5 to f7 | the constants learned four sentences by heart |

Three sentences are few. If the error of the share reaches over 1/3 on both sides, I say "not decided" and add f8 if there is time.

## 7. Forecasts (I, before any number)

| | f1 to f4 | f5 to f7 |
|---|---|---|
| way of the spectrum loss, `a` | 16 % (known) | 16 % |
| way of the spectrum loss, `d` | 35 % | 28 % |
| share of UTMOS22, `d` | 0.2 | 0.1 |
| share of NISQA, `d` | 0.3 | 0.2 |
| near frame, `d` against `now` | -3 | -2 |

I expect that the constants help the losses clearly and the opinion only a little, so that `d` does not pass. Of the constants I expect the largest movement in the phase filter, the microphone and the breath over the period, and little in the length. In the map I expect the largest rest in the vowels over 2 kHz, in the irregular part, in the open half of the period.

## 8. Log
- 14:52 UTC (M): the new copy of the engine with free constants gives the sound of the old copy at the start (error -120 dB), and its gradients agree with small steps by hand for all 38 groups of constants (corrected 17:20 UTC, I wrote 41 first) but `ws` (0.012 against -0.004; the amounts by softness, level and period, very bent there; it has one weak direction). 801 numbers move.
- 15:39 UTC (M): the common fit of f1 to f4 is ready (400 steps, 46 minutes on the shared machine). Spectrum loss, mean of four: `now` 2.485, `a` 2.328, **`d` 2.270**, arm (b) of the older record 2.157. HuBERT 0.592, 0.517, 0.450; size 2.70, 2.47, 2.33 dB; phase 0.811, 0.666, 0.599; noise 6.0, 0.9, 0.9 dB. So the constants take the spectrum loss only a little farther than the controls alone. The held-out sentences run now.
- 15:43 UTC (M): the first map (f1 to f4) is ready, section 9. Section 10 is written after it and before the numbers of the held-out sentences.

## 9. The map of the error that remains (M, f1 to f4, four noises)
All tables: [data/map-f1-f4.md](data/map-f1-f4.md). Here arm `d`, the best constants and the best controls. The noise is taken away.

**Where in the spectrum loss (share in %):**

| kind of sound | under 0.3 kHz | 0.3-0.6 | 0.6-1 | 1-1.7 | 1.7-2.7 | 2.7-3.8 | 3.8-5.5 | 5.5-8 | all |
|---|---|---|---|---|---|---|---|---|---|
| vowels | 6.9 | 7.5 | 7.3 | 8.0 | 6.9 | 4.8 | 4.4 | 5.3 | **51.1** |
| L R W Y | 1.9 | 2.2 | 2.4 | 2.5 | 1.1 | 1.3 | 0.9 | 1.5 | 13.8 |
| M N NG | 1.6 | 1.7 | 1.4 | 1.4 | 1.3 | 0.4 | 0.3 | 0.4 | 8.6 |
| B D G V DH Z ZH JH | 2.1 | 2.9 | 1.9 | 1.2 | 0.8 | 0.7 | 0.6 | 0.7 | 10.8 |
| S SH F TH CH | 1.6 | 1.7 | 1.1 | 0.2 | 0.2 | 0.6 | 0.6 | 0.7 | 6.8 |
| P T K HH | 1.7 | 1.6 | 1.1 | 1.1 | 0.4 | 0.4 | 0.3 | 0.3 | 7.1 |
| all | 16.5 | 18.0 | 15.4 | 14.7 | 10.8 | 8.3 | 7.2 | 9.0 | 100 |

**How fast and how wide is the error?** Power in dB x dB (5 ms steps, 32 ms windows). Wide = over the scale of the ear.

| speed | one level for all bands | tilt and halves | 3 to 7 waves | 8 to 19 waves (as wide as a resonance) | 20 and more (single harmonics) | all |
|---|---|---|---|---|---|---|
| constant in the sentence | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 | 0.2 |
| under 2 Hz | 0.0 | 0.0 | 0.1 | 0.4 | 0.3 | 0.9 |
| 2 to 6 Hz | 0.0 | 0.1 | 0.3 | 0.6 | 0.5 | 1.5 |
| 6 to 15 Hz | 0.1 | 0.1 | 0.2 | 0.5 | 0.5 | 1.4 |
| 15 to 40 Hz | 0.1 | 0.1 | 0.2 | 0.3 | 0.5 | 1.2 |
| over 40 Hz | 0.0 | 0.0 | 0.0 | 0.1 | 0.2 | 0.4 |
| all (`now` 7.1, `a` 5.8) | 0.2 | 0.4 | 0.9 | **2.1** | **2.0** | 5.6 |

**Place in the period** (even voiced periods; distance in dB, in brackets with its sign, + = we are too loud):

| regular part, kHz | 0 to 0.1 of the period after the closing | 0.1-0.3 | 0.3-0.6 | 0.6-0.9 | 0.9-1 |
|---|---|---|---|---|---|
| 0.07-0.35 | 3.5 (+2.7) | 1.6 (+0.8) | 1.5 (+0.4) | 1.6 (0.0) | 4.3 (-3.2) |
| 0.35-1 | 2.1 (+1.3) | 1.3 (+0.1) | 1.9 (-0.8) | 2.4 (-0.2) | 3.0 (+2.0) |
| 1-2.5 | 2.2 (+0.7) | 2.0 (-0.4) | 2.0 (-1.2) | 2.1 (-0.4) | 2.9 (+2.1) |
| 2.5-4.5 | 2.1 (-0.7) | 2.3 (-1.6) | 1.6 (-1.2) | 1.4 (0.0) | 2.0 (+0.5) |
| 4.5-7.5 | 1.6 (-2.4) | 1.2 (-1.4) | 0.4 (+0.6) | 0.9 (+0.5) | 1.4 (-2.5) |

The irregular part has the right mean size now (in `now` it is 7 to 12 dB too weak under 1 kHz), but stays 1.7 to 3.6 dB away under 2.5 kHz in each period.

**What I read from it:**
1. **Nothing constant is left** (0.2 of 5.6). A filter or a curve that stands still cannot repair more. That is the direct answer to "are the constants wrong": they were a little wrong, and this is used up.
2. **Half of the loss is under 1 kHz and half is in vowels.** My forecast (over 2 kHz) was wrong. Edges of sounds are only a little worse than their middles (1.49 against 1.43 in vowels).
3. The error moves with the speech (2 to 15 Hz) and is as wide as a resonance or a harmonic. Harmonics 1 to 12 in vowels, mean distance by their strength in the teacher (40 ms windows): less than 6 dB under the strongest 1.7 dB, 6 to 12 dB under it 2.1, 12 to 20 dB 2.6, 20 to 30 dB 3.3, weaker 4.0 (`now` 2.0, 2.6, 3.2, 4.2, 5.0). So the strong harmonics are nearly right and the weak ones between the resonances are not.
4. The gain of `d` over `a` in the spectrum loss is a smaller chance part, not a nearer mean: over the noise both are 0.87 (`now` 1.04).
5. **The search used the usual physics of the tube.** The new loss that grows with the root of the frequency went from 0 to 0.00085 for each cm at 1 kHz; a hard smooth wall has 0.00094. The equal losses fell by a third. The echo at the folds went from 0.90 to 0.80. The length did not move (0.991).
6. **The amounts of the free pulses of arm (b) cannot be known from the controls** (`scripts/predict.py`, five sentences, each left out once): at best 5 % of their power, 10 % with the pulse before, 12 % of their mean over 7 pulses (all from the controls of the same moment). So a pulse form that follows softness, level, period and all other controls in a smooth way can bring back little of what (b) found. I planned this as the first change of the model; the numbers say no.

**Correction (17:20 UTC, M).** Points 1 and 4 need a limit. (1) "Nothing constant is left" is true for the spectrum as a mean over time, not for the place in the period: there the signs repeat in both sets of sentences. I checked if this is only a shift of the marks (`scripts/shift.py`, `d`, f5 to f7). At marks 0.2 ms earlier, which is also the shift that the fits found (0.14 to 0.25 ms), the +2.8 dB under 0.35 kHz in the first tenth goes to 0.0 and the +2.4 dB at 0.35 to 1 kHz in the last tenth to +0.3. So **do not read these two numbers as errors of the voice.** Two signs stay: under 0.35 kHz we are 3 dB too weak in the last tenth, and at 4.5 to 7.5 kHz the regular part is 3 dB too weak in the tenths before and after the closing. The mean distance hardly changes (2.71 to 2.63 dB). (4) On f5 to f7 `d` is a little worse than `a` over the noise (0.94 against 0.89).

## 10. Arm (e), changed plan (15:47 UTC, before its numbers and before the scores of `d`)
One new model with four sentences takes 50 minutes and tells about one idea. The map leaves three places open: the resonances (tube), single harmonics that change from pulse to pulse (folds), and speed. So I first ask **which freedom the engine lacks**, with upper limits: the fit of f5, f6 and f7 goes on from `d` for 150 steps with ONE more thing free for each sentence (`scripts/freedom.py`): `none` (the control: only more steps), `tube` (12 widths in time, a second narrow place is one of these forms), `pulse` (16 amounts for each pulse), `filter` (24 numbers of a filter each 10 ms; not physical), and `filter+pulse` if there is time.
A freedom **counts** if both opinion models gain against `none`, one of them by 2 standard errors, and the mean share grows by 1/3 of the loss or more. If `filter` does not count, no change of the tube, the losses, the walls or the nose can count, because each of these is a filter that moves in time (I; only the change inside one period is not in it).
Forecast (I): `tube` spectrum -0.05, opinion nothing; `pulse` -0.12, share +0.2; `filter` -0.25, share +0.2; `filter+pulse` share +0.5.

## 11. Result of arm (d) on the held-out sentences (M, 16:19 UTC, mean of four noises, training copy)

| f5, f6, f7 | UTMOS22 | NISQA-TTS | near frame | depth between the harmonics under 1 kHz / 1 to 2 kHz, dB |
|---|---|---|---|---|
| teacher | 4.26 | 4.08 | 266.7 | 19.3 / 5.4 |
| `now` - teacher | -0.19 (0.00) | -0.83 (0.18) | +7.2 (2.1) | +5.4 / +3.0 |
| **`d` - `now`** | **0.00 (0.04)** | **+0.17 (0.10)** | -2.8 (0.6) | -4.8 / -3.1 |
| share of the loss | 0.03 | 0.21 | 39 % | |

**Mean share 0.12 (16 to 84 %: -0.03 to 0.26). By the rule of section 6: under 1/3, so the constants are not the reason. No trial person is made.** Each sentence, UTMOS22 / NISQA: f5 -0.08 / 0.00, f6 +0.01 / +0.33, f7 +0.08 / +0.19. My forecast (0.1 and 0.2) was right.

Way of the spectrum loss from `now` to the lowest value:

| | f1 to f4 (the constants heard them) | f5 | f6 | f7 |
|---|---|---|---|---|
| `a` | 16 % | 15 % | 20 % | 17 % |
| **`d`** | **21 %** | 17 % | 20 % | 16 % |
| arm (b) of the older record (free pulses) | 33 % | 31 % | - | - |

First clips (16:20 UTC, commit 114297766): `clips/constants/<f5 f6 f7>-man-<teacher | now | d>.mp3`, from the training copy, 70 Hz to 7.2 kHz, -23 LUFS, mp3 128 kbit/s.

## 12. Which freedom does the engine lack? First numbers (M, 16:49 UTC, f5 to f7, four noises)
All forms go on from `d` for 150 steps. Change against `now`:

| more is free | spectrum loss (`d` 2.36) | way | UTMOS22 | NISQA-TTS | near frame | mean share (16 to 84 %) |
|---|---|---|---|---|---|---|
| `none`, only more steps | 2.35 | 19 % | -0.01 (0.05) | +0.17 (0.09) | -2.8 (0.3) | 0.07 (-0.08 to 0.21) |
| `tube`, 12 widths in time | 2.35 | 19 % | -0.03 (0.07) | +0.21 (0.08) | -2.0 (0.3) | **0.05** (-0.16 to 0.26) |
| `pulse`, 16 amounts for each pulse | 2.22 | 31 % | +0.07 (0.02) | +0.29 (0.09) | -3.4 (2.0) | **0.36** (0.30 to 0.42) |
| `filter`, 24 numbers each 10 ms | 2.01 | 50 % | +0.08 (0.02) | +0.45 (0.11) | -6.1 (1.5) | **0.48** (0.40 to 0.56) |

- **A freer tube brings nothing, not even in the spectrum loss.** So a second narrow place, other widths or side walls that move the width of the tube are not what is missing (12 widths, each at most 0.6 cm, as fast as the mouth).
- **A filter that is free in time brings back half of the loss.** It is no part of a throat. In voiced sounds it moves by 4 dB (standard deviation) at all frequencies, half of its power is faster than 15 Hz, and nearly nothing stands still (1 to 2 %).
- `fit.py`'s arm (b) had the same free pulses with the constants of today: share 0.10 to 0.13. On the new constants the same freedom gives 0.36 (other sentences, so only a hint).

**Next question, written before its numbers (16:52 UTC).** What must be able to move, and how fast?
- `slow`: the same free filter, but through the mean over 70 ms as the mouth. If it keeps two thirds of the gain of `filter`, the error moves with the speech and a network could give it from the picture. If it keeps under a third, the gain is in the changes from pulse to pulse.
- `branch`: the physical candidates for a filter that the tube cannot make. These parts stand still in the engine and now move as slowly as the mouth: area and length of the two pockets beside the voice box, the hollow spaces beside the nose, the gap between the folds with the windpipe under it, the echo at the folds, the length of the tube.
- `filter+pulse`: both upper limits together. Forecast of section 10: 0.5.
Forecast (I): `slow` keeps 45 % of the gain in the share; `branch` spectrum loss -0.03, opinion nothing.

## 13. End result (M, 17:18 UTC, f5 to f7, four noises, training copy)
Map of these sentences: [data/map-f5-f7.md](data/map-f5-f7.md). All scores: [data/score-constants.json](data/score-constants.json).

| arm | spectrum loss | way | loss over the noise | UTMOS22 - `now` | NISQA - `now` | near frame - `now` | mean share (16 to 84 %) | share more than `none` |
|---|---|---|---|---|---|---|---|---|
| `now` | 2.547 | 0 | 1.08 | - | - | - | 0 | |
| `a`, controls, constants of today | 2.365 | 17 % | 0.89 | -0.12 (0.05) | +0.01 (0.03) | -2.3 (2.0) | -0.32 (-0.44 to -0.19) | |
| **`d`, controls, new constants** | 2.357 | **18 %** | 0.94 | 0.00 (0.04) | +0.17 (0.10) | -2.8 (0.6) | **0.12** (-0.03 to 0.26) | |
| `none`, `d` and 150 steps | 2.349 | 19 % | - | -0.01 (0.05) | +0.17 (0.09) | -2.8 (0.3) | 0.07 (-0.08 to 0.21) | 0 |
| `tube` | 2.348 | 19 % | 0.93 | -0.03 (0.07) | +0.21 (0.08) | -2.0 (0.3) | 0.05 (-0.16 to 0.26) | -0.02 |
| `branch` | 2.315 | 22 % | - | +0.02 (0.05) | +0.23 (0.05) | -3.2 (0.7) | 0.21 (0.09 to 0.32) | 0.14 |
| `slow` | 2.201 | 33 % | - | 0.00 (0.07) | +0.41 (0.14) | -3.3 (0.9) | 0.24 (0.04 to 0.48) | 0.17 |
| `pulse` | 2.218 | 31 % | 0.83 | +0.07 (0.02) | +0.29 (0.09) | -3.4 (2.0) | 0.36 (0.30 to 0.42) | 0.30 |
| `filter` | 2.013 | 50 % | 0.61 | +0.08 (0.02) | +0.45 (0.11) | -6.1 (1.5) | 0.48 (0.40 to 0.56) | **0.41** |
| `filter+pulse` | 2.022 | 49 % | 0.63 | +0.01 (0.12) | +0.54 (0.07) | -4.7 (0.6) | 0.34 (0.09 to 0.61) | 0.28 |

In brackets standard errors over three sentences, except for the shares.

**Answer to the question.**
1. **The constants are not the reason (M).** New constants bring the held-out sentences no nearer in the spectrum (18 % of the way against 17 % with today's) and 0.12 of the opinion loss, under the rule of 1/3. No trial person was made, and the test on 24 sentences and in noise was not done, as the rule says.
2. The new constants did repair one thing: with today's constants the fit lowers the opinion (-0.32), with the new ones it does not. `d` against `a`: UTMOS22 +0.13 (0.02), NISQA +0.16 (0.10).
3. **By the rule of section 10 only the free `filter` counts.** `pulse` misses the limit narrowly (0.30 against 0.33). `tube` and `branch` do not count.
4. So the evidence says that the **model** is too poor, in the spectrum that changes in time (I). It does not say which physical part is missing: the physical candidates that I tried (12 free widths, pockets, nose spaces, gap of the folds with the windpipe, echo, length) bring little.
5. **How fast?** `slow` keeps 42 % of the gain of `filter` in the share and 44 % in the spectrum loss. My limits were two thirds and one third, so this is not decided: both the speed of the mouth and faster changes take part.

**What the free filter is and is not.** It gets 24 numbers each 10 ms, fitted to the teacher's own sound. It copies a part of the answer. It is an upper limit for what a filter that moves can give, not a model and not a voice that the page can speak.

## 14. Forecasts against results

| forecast | result |
|---|---|
| way of `d` 35 % on f1 to f4, 28 % on f5 to f7 | 21 %, 18 %: too high |
| share of `d` 0.1 in UTMOS22, 0.2 in NISQA | 0.03, 0.21: right |
| near frame of `d` -2 | -2.8 (0.6): right |
| largest movement in phase filter, microphone, breath | wrong; the losses of the tube moved most, the breath next |
| length moves little | right (0.991) |
| largest rest in vowels over 2 kHz | half wrong: vowels yes, but most of it is under 1.7 kHz |
| `tube` -0.05 in the spectrum loss, opinion nothing | 0.00, nothing: right in opinion |
| `pulse` -0.12, share +0.2 | -0.13, +0.30 |
| `filter` -0.25, share +0.2 | -0.34, +0.41: too low |
| `filter+pulse` share +0.5 | +0.28: too high, but see the limits |
| `slow` keeps 45 % | 42 %: right |
| `branch` -0.03, opinion nothing | -0.03, +0.14 of the loss (UTMOS22 +0.04, NISQA +0.06) |

## 15. Limits
- Three held-out sentences, one teacher, one man, computer scores. No person listened. I compared eight forms on the same three sentences, so the best of them looks a little too good.
- **I did not test if the common search can find constants that are known.** For controls this test exists (90 % came back), for constants it does not. A wrong constant that the search cannot reach would look like a poor model. Against this speaks only that the error has no constant part in the mean spectrum.
- No new model was trained with one set of constants for all sentences. The forms of section 12 are free for each sentence. `scripts/model2.py` (three model changes) is written and was **never run**.
- `filter+pulse` ended in f6 at a higher loss (2.218) than `filter` alone (2.041), so its search failed there. Its score is no upper limit.
- The free forms had 150 steps and `d` had 400. More steps alone (`none`) gave nothing.
- All sounds come from the training copy at 16 kHz. The engine of the page has no loss that grows with the root of the frequency and no phase filter.
- One gradient (`ws`, amounts by softness, level and period) did not agree with small steps by hand, and I did not find out why. That group could move less well than it should.

## 16. What I would do next
1. **Ear first.** The owner compares teacher, `now`, `d` and `filter` of f5 to f7. If `filter` does not sound nearer to the teacher than `now`, this whole way ends, because it is the best case.
2. If it does: ask if a network can know the movements of the filter from the text or from the controls (leave one sentence out, as in `scripts/predict.py`, with about 40 sentences). The free pulses failed this test.
3. Only then choose: a small learned filter after the tube (quick in the browser, but no physics), or a search for the physical cause.
4. Test the search for constants on a target with known constants (about 45 minutes, inferred from the time of the common fit).

Clips (17:20 UTC): `clips/constants/<f5 f6 f7>-man-<teacher | now | a | d | tube | branch | slow | pulse | filter>.mp3`, 27 files.
