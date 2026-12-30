# The learned correction for the woman (started 30 December 2026, 21:15 UTC)

Branch `wip/geckospeach-correction-woman`, from `wip/geckospeach-correction`. Marks: M measured, R read, I inferred, N not tested.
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
