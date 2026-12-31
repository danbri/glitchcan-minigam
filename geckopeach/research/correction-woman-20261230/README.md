# The learned correction for the woman (started 30 December 2026, 21:15 UTC)

Branch `wip/geckospeach-correction-woman`, from `wip/geckospeach-correction`. Marks: M measured, R read, I inferred, N not tested.
[An independent check](check.md) of this work and of [the other half of the man](../correction-other-half-20261230/README.md).
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

**The correction is not physics.** The physical engine still makes the sound (folds, tube, nose, hiss). A small network that learned from a synthetic voice changes each pulse and the noise between the pulses.

## 1. Question
Does the same small learned correction that helped the man bring back a clear part of the lost naturalness of the **woman**, for new sentences and from plain text?

The owner wrote: "Ana - pity we dont have a goid female voice yet".

Known for the man (R, [record](../learned-correction-20261230/README.md), section 7): 136,464 numbers of 8 bits, size and phase of each pulse and the noise at four places of each period, 0.75 of what the network says, 20 minutes of learning as the best mean. Share of the loss of opinion that comes back: 0.50 behind the tube, 0.57 in the engine. From text UTMOS22 +0.20, NISQA +0.14.

Known for the woman (R, [groups.md](../part-of-the-engine-20261230/groups.md)): with the plain form, 36 sections of tube, her loss is UTMOS22 **0.051** (0.007) and NISQA **0.325** (0.054). In UTMOS22 this is a quarter of the man's loss.

## 2. The base
Her networks (`new-voice-away`: times, melody, picture, mouth) learned from Kokoro `af_heart` (R; Apache-2.0, a synthetic voice). The page people-live-9 uses them for `woman9`. Three forms:

| form | what |
|---|---|
| `tube36` | the plain form of `groups.md`: no repairs made by hand, tube of 36 sections. The nearest body to af_heart, but it has a likeness of 0.45 to the ARCTIC reader ljm (R, `../woman-mouth-20261229/README.md`, section 8), over the limit of 0.35. **So it can not become a person of the page. For comparison only.** |
| `body` | the plain form in the body of `woman9` (35 sections, throat 0.9; likeness at most 0.30, R) |
| `woman9` | `body` with all repairs made by hand: hisses, irregular pulses, more breath, noise over 7 kHz |

**Choice between `body` and `woman9`:** with af_heart's true picture, times and closings, 23 choice sentences, four noises. The form with the smaller loss is the base (mean of UTMOS22 loss and NISQA loss, each divided by the loss of `woman9`). If the two differ by less than the error, I take `body`: fewer rules made by hand, and the same kind of start as the man.

## 3. Data
- Teacher: Kokoro `af_heart`. No recording of a person.
- **Learning:** 24.5 minutes of af_heart are on the machine (492 sentences, Common Voice, CC0; her mouth learned from them). New: sentences of `texts-learn.json` of the man, until there are about 50 minutes.
- **Choice:** the 24 sentences `v01` to `v24` of the man (`v07` has no plan and is left out). They choose the base, the amount and the form.
- **Test:** the 24 sentences of `groups.md` (`g01` to `g24`), said by af_heart. One test, at the end.
- No text of one group is in another group; a program checks it.
- Each sentence with the true picture, a third of them also with the picture of the text network. The voice part and the noise part alone. One noise for the learning, four for the scores. Less than for the man because of the disk.

## 4. The learning
The frozen form of the man: `pulsemean`, width 96, 160 inside, 20 to 25 minutes, only the best mean. Then the amount: 0.5, 0.75 or 1.

High pitch (about 200 Hz, 110 for the man). What I check, and change only for a reason:
1. **The window of a pulse** goes from the pulse before to the pulse after. It follows the period, so it becomes shorter by itself (I).
2. **The limit of 200 pulses in a piece of 1 s** is too small for her: the pulses after number 200 would get no correction. It must be about 400. This is a fault for her, not a choice.
3. **The 32 sizes and 16 phases** have places nearer to each other than two harmonics of her voice under about 1 kHz. This costs nothing: the network can say equal numbers (I). Kept.
4. **The noise at four places of a period:** 1.25 ms from place to place, windows of 2.5 ms. The network then knows less about narrow bands of the noise. Two places would have the timing of the man and half of the cost. I change it only if the cost is over the limit.
5. **Sign and delay:** af_heart has the same sign as our sound, and a delay of 86 samples (man: opposite, 82) (R).
- **Controls:** `still` (one filter for all, 2 minutes of learning) and `swap` (the correction of another sentence).
- Limit: 60 minutes of learning in sum.

## 5. Measures and rule (I keep it)
Same preparation of all sounds (`ear/scripts/norm.py`) before each score. Loss = teacher minus now. Share = (corrected minus now) / loss, mean of UTMOS22 and NISQA-TTS, mean of four noises.

**First her loss.** If a third of the loss in one model is smaller than the standard error of the paired difference, this model cannot see the rule. Then it counts only as "not worse", and the share is that of the other model. I decide this on the choice sentences, before any learning.

**Good if** on the 24 test sentences with the true picture the share is **1/3 or more** and neither model is worse than now, **and** the chain from text does not lose (neither model lower by more than 2 standard errors; wrong words of Whisper small.en not over 1 point more, clear and in noise at 0 dB).

**Likeness** (the program of the project, three models): no corrected voice comes nearer than **0.35** to one of the ten CMU ARCTIC readers. This is a limit for a page person. Nearness to af_heart is reported.

If yes: her numbers beside the man's in JavaScript (off by default, loaded only for her, equal to Python, all other persons the same samples, finite samples at all speeds, pitches and rates), and a page: woman with and without the correction, `woman9`, and the corrected man; tested in Chromium. If no: I say why. The cost limit is 15 % of the time of the engine.

## 6. Forecasts (I, before any number)

| | forecast |
|---|---|
| base | `body` is nearer than `woman9` |
| loss of `body`, UTMOS22 / NISQA | 0.10 / 0.40 |
| share, true picture, test sentences | 0.35 (UTMOS22 0.3, NISQA 0.4) |
| best amount | 0.75 |
| `still` | 0.05 |
| `swap` | under -1 |
| from text | UTMOS22 +0.05, NISQA +0.10 |
| highest likeness to an ARCTIC reader (limit 0.35) | 0.34, from 0.30: the greatest risk of this work, because af_heart herself has 0.49 to ljm |
| likeness to af_heart, TitaNet | 0.64 -> 0.72 |
| cost | 18 %: two times as many pulses as for the man |

## 7. Log
- 21:31 UTC, **her loss, before any learning** (M, 23 choice sentences, af_heart's true picture, times and closings, four noises; teacher UTMOS22 4.458, NISQA 3.814; in brackets the standard error):

| form | UTMOS22 | loss | NISQA | loss |
|---|---|---|---|---|
| **`body`** | 4.401 | **0.057** (0.005) | 3.636 | **0.177** (0.058) |
| `woman9` | 4.253 | 0.205 (0.035) | 3.604 | 0.210 (0.062) |
| `tube36` (for comparison) | 4.416 | 0.042 | 3.554 | 0.260 |

- **The base is `body`**: it is nearer to her teacher than `woman9` (by the rule: 0.56 against 1). The repairs of `woman9` that people made by hand cost 0.15 in UTMOS22 (they were made for clear words and for the levels of real readers, not for this score).
- **Her loss is small**: a quarter (UTMOS22) and a third (NISQA) of the man's. A third of it is 0.019 and 0.059. The standard error of a paired difference between two forms of her on these sentences is 0.002 to 0.036 (UTMOS22) and 0.023 (NISQA). So a third is just over the error in both models, and by the rule of section 5 both count. But the loss in NISQA itself is known only to a third of its size, so the share in NISQA will have a wide range. The 24 test sentences have a larger loss in NISQA (0.325 with `tube36`, R).
- Checked (M): voice part + noise part = the whole sound (-61 dB). The program for the learning gives the same sound as the real audio thread (-66 dB). Sign of af_heart equal to ours, delay 80 to 92 samples, middle 85: 86 is kept.
- 21:45 UTC, **does the form of the man fit her voice?** (M, choice sentences, before any learning)
  - Window of a pulse: with a correction of zero the sound comes back with an error of -102 to -104 dB. Middle period 79 samples at 16 kHz (202 Hz); man 138. Kept.
  - Places of phase: 16 kept. Her harmonics are 200 Hz apart, so there is a harmonic for nearly each place (I).
  - Pulses in a piece of 1 s for the learning: up to 230, over the limit of 200. **Changed to 320.**
  - **A fault for her, found here:** two inputs tell the network where the voice is ("voice" and how long it has been there, and the level of the pulse). They are made for the level of the man. Her pulses are 1.2 weaker (ln, middle -4.07 against -2.85). By that rule she has **no** pulse with voice (man 34 %), and a quarter of her pulses lies under the end of the level input. **Changed: 4 is added to the level of each pulse** before the inputs are made (`raise` in the data file; 0 for the man, so his numbers stay the same). For the man this rule also finds only a third of the voice: maybe he can gain from it too (N).
- 21:58 UTC: the material is ready (M): 867 sentences, 44.4 minutes of af_heart (24.3 from before, 20.1 new), 1,156 versions (289 also with the picture of the text network). The learning started; the machine is shared with two other jobs, so one step takes two times as long as for the man.
- 22:05 UTC, early look (M, 12 choice sentences, two noises, the network after 4.4 minutes, 750 steps, 0.75): UTMOS22 -0.013 (0.008), NISQA -0.011 (0.037). No gain yet. The man had his gain after 5 minutes, but with about three times as many steps.
- 22:06 UTC, **first clips**: commit `c837a05065cc215fc58a886f9a23f1336ce443db`, folder `clips-first/` (6 sentences and a paragraph from text; teacher, now, the early network). No person has listened.
- 22:12 UTC, **where is her loss from text?** (M, 24 choice texts, the whole chain in JavaScript, no correction, four noises): UTMOS22 4.313, NISQA 3.381. That is 0.145 (0.019) and 0.433 (0.062) under af_heart. The engine gives 0.057 and 0.177 of it; **about 60 % (0.088 and 0.256) come from the text side** (times, melody and pauses of real readers, picture from text). For the man the text side costs little in NISQA (R). A correction of the engine cannot repair the text side.
- 22:24 UTC, `small` after 22 minutes, **only 4,250 steps** (the man had 9,910 steps in 20 minutes; the machine is shared). Distance to the teacher on the choice sentences: 1.697 -> 1.301 (man 1.619 -> 1.186). M, 23 choice sentences, four noises, against `body`:

| amount | UTMOS22 | NISQA | share UTMOS22 | share NISQA | mean share (16 to 84 %) |
|---|---|---|---|---|---|
| 0.5 | +0.012 (0.004) | +0.028 (0.034) | 0.21 | 0.16 | 0.18 (0.07 to 0.27) |
| 0.75 | +0.007 (0.006) | +0.090 (0.044) | 0.13 | 0.51 | 0.32 (0.21 to 0.42) |
| 1 | -0.005 (0.008) | +0.144 (0.046) | -0.09 | 0.81 | 0.36 (0.23 to 0.51) |

- Reason for a second leg: less than half of the man's steps. The same network goes on for 22 minutes (rate 1e-3, falling). Learning until now 24 of 60 minutes.
- 22:32 UTC, choice sentences (M). **From text** (24, whole chain in JavaScript, 0.75): UTMOS22 **+0.040** (0.008), better in 20 of 24; NISQA +0.051 (0.036), better in 15 of 24. In the engine with the true picture: +0.020 (0.006) and +0.040 (0.036), share 0.29.
- 22:33 UTC, **the likeness limit is broken** (M, TitaNet, the highest of the three models). From text without a correction: ljm 0.33, af_heart 0.63. With it: **ljm 0.48**, af_heart **0.85** (true picture: 0.45 and 0.90). So the correction makes her into af_heart, and af_heart herself is near to the reader ljm. **In this form she can not become a person of the page**, also if the opinion rule is passed.
- **New question, before its first number: can the gain stay without the colour of the teacher?** Known (R, the man): a correction that is smoothed over 70 ms gives nothing. So the slow part (colour, formants) may carry the likeness, and the fast part (from pulse to pulse, phases) the gain. I take the network of 22 minutes and take parts away, without learning, on the choice sentences:
  1. `still-off`: the mean correction of each band over the learning sentences taken away.
  2. `fast`: from the 32 sizes of a pulse the mean over the pulses round it (60 ms on each side) taken away; phases and noise whole.
  3. `fast-all`: the same also for the sizes of the noise.
  4. `phase`: only the phases. `phase-noise`: phases and noise.
  5. If none works: the whole correction on another body (a shorter tube).
  Rule: likeness 0.35 or less to all ten readers in all three models, then the largest mean share with no model worse. Forecast (I): `fast` keeps half of the gain and has 0.36 to ljm; `phase` nearly nothing and 0.33. The test sentences stay untouched.
- 22:36 UTC, parts taken away (M, 23 choice sentences, true picture, 0.75, two noises, against `body`; likeness: TitaNet, the highest of the ten readers, and af_heart):

| variant | UTMOS22 | NISQA | mean share | highest reader | af_heart |
|---|---|---|---|---|---|
| `whole` | +0.007 (0.005) | +0.064 (0.049) | 0.25 | 0.45 | 0.90 |
| `still-off` | -0.182 (0.029) | +0.036 (0.058) | -1.5 | 0.27 | 0.79 |
| `fast` | -0.010 (0.006) | -0.011 (0.039) | -0.12 | 0.39 | 0.80 |
| `fast-all` | -0.023 (0.009) | +0.097 (0.036) | 0.09 | 0.34 | 0.76 |
| `phase` | -0.004 (0.005) | +0.040 (0.028) | 0.08 | 0.36 | 0.72 |
| `phase-noise` | -0.028 (0.006) | -0.043 (0.036) | -0.37 | 0.38 | 0.74 |
| sizes and noise, no phases | 0.000 (0.006) | +0.025 (0.045) | 0.07 | 0.39 | 0.81 |

  **No part keeps the gain and the limit together.** The forecast for `fast` was wrong. For her the gain is only there when all parts work together. Also the phases alone bring her nearer to af_heart.
- 22:38 UTC, the last way of the plan: **another body.** The correction gives her the formants of af_heart back (36 sections; `body` has 35). In a body with 34 or 33 sections, with the places of the correction moved by the same part (34/35, 33/35), the result should be af_heart with all formants 3 or 6 % higher, so another person. No new learning. Risk (R): 34 sections had a too strong SH; the correction can repair that. Forecast (I), 34 sections: highest reader 0.36, share against the same body without a correction 0.3; 33 sections: 0.30 and 0.2.
- 22:50 UTC, the second leg of 22 minutes ended (M): 7,771 steps in sum, distance 1.301 -> 1.288. In `body` at 0.75: UTMOS22 +0.011 (0.005), NISQA +0.082 (0.049), share 0.34 (first leg 0.25 on the same two noises). So more time brings little. Learning until now 46 of 60 minutes.
- 22:51 UTC, **other bodies** (M, 23 choice sentences, true picture, two noises, all against `body` with 35 sections; likeness: TitaNet, highest of the ten readers; net of the first leg if not told otherwise):

| body, amount | UTMOS22 | NISQA | mean share | highest reader | af_heart |
|---|---|---|---|---|---|
| 34 sections, none | -0.062 | +0.086 | -0.29 | 0.28 | 0.53 |
| 34, 0.75 | -0.032 (0.006) | +0.178 (0.051) | 0.24 | 0.33 | 0.77 |
| 34, 1 | -0.045 (0.009) | +0.139 (0.060) | 0.02 | 0.37 | 0.83 |
| 33, none | -0.026 | +0.033 | -0.13 | 0.29 | 0.62 |
| **33, 0.75** | -0.010 (0.007) | +0.186 (0.046) | **0.46** | 0.35 | 0.77 |
| 33, 1 | -0.025 (0.008) | +0.240 (0.052) | 0.48 | 0.35 | 0.81 |
| 33, 0.75, second leg | -0.016 (0.014) | +0.188 (0.045) | 0.41 | 0.34 | 0.77 |
| 33, long throat, 0.75 | -0.052 (0.009) | +0.138 (0.055) | -0.05 | 0.31 | 0.67 |
| 33, short throat, 0.75 | -0.031 (0.006) | +0.184 (0.049) | 0.27 | 0.32 | 0.72 |
| 32, 0.75 | -0.046 (0.007) | +0.170 (0.044) | 0.10 | 0.30 | 0.64 |

  These are 15 looks at the same 23 sentences (with the parts above: more than 20), so the best value is too good by chance. Only the test sentences count.
- 22:59 UTC, **33 sections, second leg, 0.75, inside the engine** (M, four noises). The places of the numbers move by 35/33 (`stretch` in `correction.js`; JavaScript equal to Python to -61.5 dB with the same 8-bit numbers; the 8 bits cost -36 dB).

| | UTMOS22 | NISQA |
|---|---|---|
| true picture, against `body` | +0.009 (0.006) | +0.150 (0.052) |
| true picture, against 33 sections without a correction | +0.034 (0.006) | +0.100 (0.049) |
| from text, against `body` | +0.023 (0.011) | +0.157 (0.044) |
| from text, against 33 sections without a correction | +0.053 (0.010) | +0.100 (0.041) |

  Likeness from text: **ljm 0.36** (0.34 to 0.39) in TitaNet, 0.20 or less in the two others; af_heart 0.73. True picture 0.32. **0.36 is over the limit of 0.35, so this form is not permitted.** The limit does not move. Next: amounts 0.5 and 0.6, then 32 sections, from text.
- 23:07 UTC, from text (M, 24 choice texts, four noises, against `body` from text):

| form | UTMOS22 | NISQA | highest reader, TitaNet | af_heart |
|---|---|---|---|---|
| 33 sections, 0.75 | +0.023 (0.011) | +0.157 (0.044) | ljm 0.36, over the limit | 0.73 |
| **33 sections, 0.5** | +0.009 (0.012) | +0.091 (0.037) | ljm 0.33 (0.31 to 0.35) | 0.67 |
| 32 sections, 0.75 | -0.025 (0.012) | +0.196 (0.050) | aew 0.32 | 0.61 |

  True picture, 33 sections at 0.5, in the engine: UTMOS22 +0.003 (0.005), NISQA +0.124 (0.048) against `body`, share 0.37 (0.24 to 0.54); against 33 sections without a correction +0.027 (0.005), +0.074 (0.042), share 0.46. Highest reader 0.31.
- 23:12 UTC, **frozen before the test: 33 sections, second leg, amount 0.5**, inside the engine. It is the only form in which both models are not lower and the limit holds from text. Its share on the choice sentences (0.37) is just over the rule (0.33) and I chose it after more than 20 looks at these sentences, so I expect **less** on the test: share 0.25 (I), and I expect that the rule fails.

  **The one test** (24 sentences g01 to g24, nobody has used them in this work). *Main comparison:* the frozen form against `body` without a correction, true picture, share = mean of the shares of UTMOS22 and NISQA, loss of `body`. This is the base of section 2; a change of the base after the fact would make the share larger. "Not worse" with the true picture: the mean is not under zero by more than 2 standard errors, as for the chain from text. *Beside it, for knowledge only, they cannot make the rule pass:* the same against 33 sections without a correction; the whole correction in `body` at 0.75 (the first form, not permitted because of the likeness); `still` and `swap` in `body`. From text: `body`, 33 sections without, frozen form. Words clear and at 0 dB. Likeness of the frozen form.
- 23:18 UTC, **clips of the frozen form**: commit `45f8714dbb18de1cc7de91a4305a7b72baf32997`, folder `clips/` (6 sentences and a paragraph from text: teacher, now, other body without a correction, with it). No person has listened.
- 23:32 UTC, **the one test: the rule fails, by very little** (M, 24 test sentences, four noises, true picture, all against `body`; loss UTMOS22 0.064 (0.007), NISQA 0.213 (0.064)):

| form | UTMOS22 | NISQA | share UTMOS22 | share NISQA | mean share (16 to 84 %) |
|---|---|---|---|---|---|
| **frozen (33 sections, 0.5)** | +0.008 (0.008) | +0.112 (0.042) | 0.12 | 0.53 | **0.324** (0.24 to 0.43) |
| 33 sections, no correction | -0.035 (0.006) | +0.042 (0.022) | -0.54 | 0.20 | -0.17 |
| first form (35 sections, 0.75; not permitted, likeness) | +0.021 (0.005) | +0.069 (0.051) | 0.32 | 0.33 | 0.32 (0.22 to 0.41) |
| `still` | -0.074 (0.018) | -0.107 (0.038) | -1.15 | -0.50 | -0.83 |
| `swap` | -2.26 (0.08) | -0.93 (0.08) | -35 | -4.4 | -20 |

  The rule asked for 1/3 (0.333); 0.324 is under it. I keep the rule: **not good enough.** The number is not sure: with other sentences the share lies between 0.15 and 0.55 (95 %, sentences drawn again), and the chance that it is 1/3 or more is about one half. With one noise it lies between 0.20 and 0.44. So the test says "about a third", not "a clear part".
  For knowledge only (it can not make the rule pass): against its own body without a correction the share is 0.42 (0.33 to 0.52), UTMOS22 +0.043 (0.006), better in 23 of 24, NISQA +0.070 (0.042).
- From text (M, the same 24 texts, whole chain in JavaScript): frozen against `body` UTMOS22 **+0.016** (0.011), better in 19 of 24; NISQA **+0.127** (0.040), better in 19 of 24. Against 33 sections without a correction +0.056 (0.013), +0.090 (0.035). So the chain does not lose in the opinion models. The words are still to come.
- 23:34 UTC, **likeness of the frozen form** (M, 24 test texts, three models; highest reader, then af_heart in TitaNet): from text aew **0.30** (0.30 to 0.32), af_heart 0.65; true picture slt 0.31, af_heart 0.68. `body` without a correction from text: clb 0.31, af_heart 0.61. No model is over 0.35, no draw of 200 is over 0.35. On the choice texts it was ljm 0.33, and 22 of 200 draws were over 0.35, so the distance to the limit is small.
- 23:35 UTC, the man's branch found a fault over 7.3 kHz in the page (11 dB too loud) and repaired it. I took the repair. **The woman did not have this fault** (M, 48 kHz, 6 texts, part of the whole power): 7.3 to 9 kHz without -23.0, with -25.1 before the repair, -24.7 after it; 9 to 11 kHz -33.2, -34.5, -32.6 dB.
- Colour (M, k1 to k6, 4 to 7 kHz, part of the whole power): teacher -17.3 dB, `body` -14.2, 33 sections -10.7, frozen -15.6. So the woman of now has 3 dB more hiss range than her teacher, the shorter body 7 dB more, and the correction takes most of it away.
- 23:37 UTC, engine (M): JavaScript against Python -65 to -67 dB with the same 8-bit numbers, after the repair. All 28 other persons with and without breath of the folds give the same samples as people-live-13 (sha256); only `mancorrect` is different, and only by the man's own repair (with the file before the repair he is the same too). Finite samples in all 135 tests: 16, 22.05, 44.1, 48 and 96 kHz, speeds 0.7, 1, 1.3, pitches 0.8, 1, 1.3, odd texts. "Shh!" alone gets 4 to 5 dB weaker with the correction. Cost (Node, machine shared): audio thread 0.179 -> 0.219, networks 0.123 -> 0.151 of real time, together **23 % more**: over my limit of 15 % (forecast 18 %). She has about 1.8 times as many pulses as the man.
- 00:23 UTC, 31 December, **wrong words from text** (M, Whisper small.en, 24 test texts, two noises of the engine, two noises for each at 0 dB): clear `body` 8 of 526, frozen 8 of 526. At 0 dB `body` 145 of 1,052 (13.8 %), frozen 149 (14.2 %): 0.4 points more, under the limit of 1 point. **So the chain from text does not lose; only the share fails the rule.** At -5 dB (not in the rule) both are nearly not understood; with the corrected voice Whisper said the same words again and again in two sentences (without these repeats, at most all words of a sentence wrong: 888 against 912 of 1,052). A fault of my test: the likeness program puts a file `vec.npz` into the folders and `measure.py` read it as a sentence; I used clean folders.

## 8. Answer
**No. By the rule of section 5 the correction is not good enough for the woman.** The share is 0.324 and the rule asks for 1/3. There is no page. No person has listened to any of these sounds.

What it gives (M): a small gain. From text UTMOS22 +0.016 and NISQA +0.127. The man got +0.20 and +0.14.

Why less than for the man:
1. **There is less to win in the engine** (M). Her loss with the true picture is 0.064 UTMOS22 and 0.213 NISQA; the man's was about 0.20 and 0.6. `body` is already near to her teacher in UTMOS22.
2. **Most of her loss from text is not in the engine** (M, choice texts): about 60 % comes from the text side, that is times, melody and picture. This program does not touch it.
3. **The likeness limit takes a part** (M). In her own body the correction makes her nearly af_heart, and af_heart is near to one ARCTIC reader. The permitted form needs a shorter tube and a smaller amount.
4. **Less learning** (M): 7,771 steps in 44 minutes, the man 9,910 in 20 minutes, because the machine was shared. But the second leg brought only little, so I do not think that this is the main reason (I).

### Forecasts against results
| | forecast | result |
|---|---|---|
| base | `body` | `body` |
| loss of `body`, UTMOS22 / NISQA | 0.10 / 0.40 | choice 0.057 / 0.177, test 0.064 / 0.213 |
| share, test | 0.35; before the test 0.25 | 0.324 |
| best amount | 0.75 | 0.75 to 1 in her own body; 0.5 in the permitted form |
| `still` | 0.05 | -0.83 |
| `swap` | under -1 | -20 |
| from text | +0.05 / +0.10 | +0.016 / +0.127 |
| highest likeness, ARCTIC | 0.34 | 0.48 in her own body; 0.30 to 0.33 in the permitted form |
| likeness to af_heart | 0.72 | 0.85 in her own body; 0.65 to 0.67 |
| cost | 18 % | 23 % |

### Limits
- Two computer judges, one teacher, 24 short sentences. Her loss is small, so the share has a large error. I looked more than 20 times at the 23 choice sentences.
- The body with 33 sections was not in the first plan. I added it after the first form broke the likeness limit, and before the test sentences were used.
- The scores stop at 7.2 kHz.
- The count of wrong words in noise is weak (24 sentences, two noises of the engine). The check of the man counted more sounds and found 3.4 points more wrong words in noise at 0 dB (standard error 2.1) where the first count of his record had seen no change. For her I saw 0.4 points; a true change of 2 to 4 points is possible (I).
- `page.sh`, `page.py` and `page-check.mjs` are written but **not run** (not tested), because the rule failed.

### What stays in the code
`correction.js` has two new options (`raise`, `stretch`) and `new-voice.js` can load a second correction by name (`correct: 'woman'`). Nothing uses it by default, and all other persons give the same samples. Her numbers are in `data/new-voice-correction-woman.json` and `.bin` (155 kB). The float numbers are in `data/small2.pkl` here.

### Next (I)
1. The text side of the woman: compare times and melody of the text networks with those of af_heart, one at a time, in the same engine. There is two times as much to win there as in the engine.
2. A listener should compare `clips/`: `1-now` and `3-correction`. Only that decides if the small gain is worth 23 % more time.

### How to repeat
`make.mjs` (sounds for the learning) -> `hers.py pack.py` (teacher) -> `hers.py train.py w net pulsemean 22 --width 96 --hidden 160 --lr 1.5e-3 --name small`, then the second leg `--lr 1e-3 --name small2 --start net/small.pkl --seed 1` -> `export.py net/small2.pkl <a .json of make.mjs> 0.5 data 0.942857` -> `say.mjs <page folder> <texts> body33 <out> 1,2,3,4 own woman` -> `score.py` and `measure.py` of the man's record -> `range.py`. Tables: `score.py data/scores-test.json table teacher now`.
