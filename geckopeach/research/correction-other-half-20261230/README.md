# The other half of the man's loss of opinion (started 30 December 2026, 21:16 UTC)

Branch `wip/geckospeach-correction-half`, from `wip/geckospeach-correction`. Marks: M measured, R read, I inferred, N not tested. **No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

As in [the first correction](../learned-correction-20261230/README.md): a correction that a network learned is **not physics**. The physical engine makes the sound; a small network changes the size and the phase of each pulse, and the size of the noise.

## 1. Question
The correction for each pulse gives back about half of the man's loss of opinion (loss: Kokoro `am_michael` minus our engine). Why does the other half stay? What gets a clear part of it for NEW sentences, in real time?

Known (M, first correction): 0.52 on 23 choice sentences, 0.50 on 24 test sentences, 0.57 inside the engine. A control that also sees the teacher's fine spectrum: 0.59 and 0.57. The best amount is 0.75 of what the network says: at 1 NISQA still goes up and UTMOS22 goes down.

Possible reasons:
- **F, the form.** 32 sizes and 16 phases for each pulse, 24 noise sizes at 4 places of each period cannot make the teacher's sound.
- **D, the distance.** The distance of the learning (sizes and complex values of spectra) has its lowest value at a sound that is not natural.
- **K, the knowledge.** The controls do not tell the network what the pulse of this moment is. Then the best mean is smooth, and only chance or a judge can give life.
- **L, too little learning.** The control `fine` learned only 12 minutes.

## 2. First: the reason, without a new network
12 choice sentences (`v01` to `v06`, `v08` to `v13`), true picture, four noises, the common preparation, UTMOS22 and NISQA-TTS.

1. **Direct fit.** The numbers of the form itself move for each sentence (no network), with the distance of the first work. It hears the answer: it is a limit, not a voice.
   - `fit`: the form of today (48 + 96 numbers for each pulse).
   - `fitfine`: 80 sizes, 40 phases, noise 40 sizes at 8 places.
   - `fitproper`: the form of today, but with a distance that also rewards a true size of the noise: distance(ours 1, his) + distance(ours 2, his) - distance(ours 1, ours 2), with two noises and no chance numbers.
   Compared with `small` at 0.75 and at 1, `finemean` at 0.75, and the free filter of `constants.md` (0.48; 0.40 to 0.56 there, on other sentences).
2. **What is smooth?** Measured in the same way for the teacher, a second good Kokoro voice (`am_fenrir`, or `am_puck`), `now`, `small` at 0.75 and 1, and `fit`:
   - change of the size from pulse to pulse in 8 bands (spread of the difference of two pulses, dB);
   - level of the irregular part (the part that is not equal in two neighbour periods) at 2.5 to 7 kHz and at 0.7 to 2.5 kHz against the whole, dB;
   - depth between the harmonics under 1 kHz and at 1 to 2.5 kHz, dB;
   - speed of the changes: power of the size of each band at 4 to 16, 16 to 50 Hz, dB.
   Also: how many of the numbers of `fit` does `small` know (share of the power, for each kind of number)?
3. No exchange of parts between two voices: the check showed that the exchange itself makes damage.

**How the reason is chosen**
| what I see | reason | arm |
|---|---|---|
| `fit` under 0.7 and `fitfine` at least 0.15 over it | F | a finer form |
| `fitproper` at least 0.1 over `fit`, or the noise of `small` too weak by 1.5 dB or more | D | the proper distance, no chance numbers |
| `fit` 0.7 or more, and `small` knows under a third of the power of its numbers | K | a judge network from the learned pulse form; chance numbers |
| `finemean` far under `fit` | L | longer learning |

More than one can be true. At most three arms, at most 100 minutes of learning in sum. No arm learns on UTMOS22 or NISQA-TTS.

## 3. Arms that I have in mind (the choice comes after section 2, each with a forecast before its number)
- `proper`: today's form and network, started from `small`, with the proper distance.
- `judge`: started from the best form, with small judge networks on spectra of several lengths and on the wave folded by several periods, and a distance of their inner layers. Short runs test the weight and the rate. I look at UTMOS22 and NISQA apart.
- `chance`: chance numbers for each pulse, slow and fast, that the judge can reward.
- `finer`: more bands.

Data for the learning: those of the first correction (889 sentences, 55.6 minutes of `am_michael`, 1,314 versions).

## 4. Measures and test
- Choices: only the 23 choice sentences `v01` to `v24` (without `v07`).
- **Test, one time:** 24 new sentences, `data/texts-test.json` (`h01` to `h24`), written by me before any number, found in no other file of `geckopeach/` or `docs/` (M). Teacher's sound is made now, but no program of the arms reads it before the test.
- Folders: teacher, `now`, `small` 0.75 (today's correction), best arm, best arm with the correction of another sentence. Then the chain from text: `now`, today's correction, best arm, through the JavaScript engine if there is a JavaScript form, else through Python.
- UTMOS22 and NISQA-TTS (four noises); guards that no arm and no choice uses: DNSMOS, wrong words of Whisper small.en clear and in noise, clicks.

**Rule.** An arm is good if on the 24 new sentences its mean share is at least 0.15 more than that of today's correction, neither UTMOS22 nor NISQA is lower than with today's correction (by more than one standard error of the paired difference), the chain from text does not lose, and the cost of the correction is under 25 % of the engine. If yes: JavaScript as an option, equal to Python, and a page. If no: the limit in plain words.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| `fit`, share | 0.75 |
| `fitfine` | 0.85 |
| `fitproper` | 0.80 |
| the noise of `small` at 2.5 to 7 kHz against the teacher | 2 dB too weak |
| change from pulse to pulse, `small` against the teacher | 0.5 of his |
| part of the power of the `fit` numbers that `small` knows | 0.25 |
| `proper`, share on the choice sentences | 0.58 |
| `judge` | 0.65 |
| chance that an arm passes the rule | 30 % |

## 6. Limits
One voice, one teacher, two opinion models that can be deceived, sentences of 2 to 5 seconds. The machine is shared, 2 threads. `am_michael` is itself a made voice: his score is not the highest that a voice can have.

## 7. Log
- 21:18 UTC, two changes before any score. `h19` was already in an older list of sentences, so I wrote a new one. The first direct fit of one sentence learned the noise by heart (UTMOS22 4.13 with the two noises that it heard, 4.01 with two others), so now each step of the fit hears another mixture of four noises.
- 21:29 UTC, **what is smooth** (M, 23 choice sentences, `scripts/life.py`, `data/life.json`; bands in Hz):

| | teacher | `am_fenrir` | now | `small` 0.75 | `small` 1 | `fine` 0.75 |
|---|---|---|---|---|---|---|
| change of the size from one period to the next, dB, 100 to 500 / 1000 to 1700 / 3500 to 4500 / 5700 to 7000 | 1.65 / 4.3 / 4.7 / 4.9 | 1.4 / 3.5 / 4.3 / 4.4 | 1.45 / 3.5 / 4.4 / 3.7 | 1.55 / 3.7 / 4.7 / 4.5 | 1.6 / 3.9 / 4.9 / 4.8 | 1.5 / 4.0 / 4.8 / 4.8 |
| part that is not equal in two periods, dB, under 700 / 700 to 2500 / 2500 to 4500 | -14.2 / -2.7 / -0.9 | -16.4 / -5.9 / -3.4 | -17.1 / -5.7 / -0.7 | -15.8 / -4.9 / -1.0 | -15.0 / -4.2 / -0.9 | -15.7 / -4.4 / -0.9 |
| depth between the harmonics, dB, under 1000 / 1000 to 2500 | 17.1 / 2.6 | 22.1 / 7.0 | 24.7 / 9.2 | 20.9 / 7.1 | 19.2 / 5.4 | 20.1 / 6.2 |
| movement of the bands, dB, 4 to 16 / 16 to 30 / 30 to 50 Hz | 7.3 / 2.2 / 1.6 | 8.5 / 2.4 / 1.6 | 7.6 / 2.1 / 1.2 | 7.5 / 2.2 / 1.45 | 7.5 / 2.3 / 1.5 | 7.4 / 2.2 / 1.5 |
| level against 0.1 to 1 kHz, dB, 1.7 to 2.5 / 2.5 to 3.5 / 3.5 to 4.5 / 5.7 to 7 kHz | -19.9 / -19.4 / -18.8 / -22.0 | -14 / -17 / -24 / -29 | -20.4 / -19.7 / -18.2 / -24.2 | **-21.7 / -21.9 / -22.0 / -25.5** | -21.4 / -21.6 / -22.4 / -25.0 | -21.8 / -22.1 / -22.0 / -25.3 |

  So the corrected voice is **not** much smoother than the teacher in these numbers: 0.9 to 1.0 of his changes from pulse to pulse (my forecast, 0.5, was wrong), and the other good voice is more regular than ours. But **the noise over 2.5 kHz is 2.5 to 3.5 dB too weak**, and it was right before the correction. Reason (I): the distance counts complex values; noise can never agree with the teacher's noise, so less noise is cheaper. That is reason D of section 2.
- What small programs with a judge network need (R, [FARGAN](https://arxiv.org/html/2405.21069), 820,000 numbers): first the distance of spectra alone (470,000 steps), then six judges on spectra of 64 to 2048 samples with 380,000 steps of 160 pieces and a rate of only 0.000002. We have about 5,000 steps of 8 pieces. So here a judge can only improve a voice that is already good.
- 21:46 UTC, **direct fit** (M, true picture, `scripts/fit.py`): the numbers of today's form, fitted to each sentence with the distance of the first work, take the distance from 1.26 to 0.51 (the network reaches about 1.2 on this scale of whole sentences, not measured again). But the share of opinion is only **0.56** (12 sentences; UTMOS22 +0.058, NISQA +0.452), against 0.51 for `small` at 0.75 and 0.62 for `fine`, on the same 12. So better knowledge of today's numbers can give nearly nothing more. This answers the main question: **the limit is not the network.** On the first 6 sentences the fit with the proper distance has the teacher's noise level and all his other numbers of `life.py`, and only 0.36 (`fit` 0.55, `small` 0.41 there): the proper distance is not the way.
- 21:50 UTC, **what it costs when a part of the teacher's OWN sound becomes noise** with his own size in time and frequency (24 bands, 4 places of each period, as our noise; M, 6 choice sentences, four noises, `scripts/chance.py`). One voice only, so this is no exchange between two voices; the way through the filters alone changes nothing (loss 0.00):

| his sound becomes noise | loses this part of our whole loss |
|---|---|
| over 4.5 kHz | 0.04 |
| over 2.5 kHz | **0.31** |
| over 2.5 kHz, 8 places in each period | 0.38 |
| over 2.5 kHz, the noise repeats from period to period (0.3, 0.6, 0.9) | 0.33, 0.34, 0.29 |
| over 1 kHz | **1.18** |

  So the ear models hear if the sound between 1 and 4.5 kHz is made by the pulses or by chance, also when its size is right at each moment. That it repeats is not the point; that it is a pulse is (I).
- **Our engine has no pulses there** (M, `scripts/parts.py`, voiced periods of 4 sentences). Its pulses against the teacher's whole sound: 1.7 to 2.5 kHz -1.7 dB, **2.5 to 3.5 kHz -12 dB, 3.5 to 4.5 kHz -29 dB**. All the rest there is noise (noise over pulses: +11 and +30 dB). The correction can make this noise louder or softer, but it cannot make a pulse out of it. The teacher's sound at 2.5 to 4.5 kHz is 2.4 times its mean at the closing of the folds and half of it later, so he has pulses there.
- Cause in the engine (R): the learned curves of a pulse end at harmonic 24 (2.6 kHz for this man), and the folds of the model close softly. The engine already has a repair for that, the sharp closing (`corners`, class `Closing`, harmonics 25 to 200), but the plain man of all these works does not use it. Next test, before any learning: the same direct fit with this sharp closing in the pulse part. **Forecast (I, before its number): 0.75 with the old distance.**
- 22:08 UTC, **the proof of the reason** (M, 6 choice sentences, four noises, `scripts/chance.py` with `PULSES`). Over the border, the teacher's sound is replaced by pulses of OUR folds and OUR tube, with the sharp closing on, each with one smooth curve of his size for each period (32 numbers) and our own phases; the rest of the power is our noise. Share of the loss that is still there to have (1 = the teacher, 0 = our engine today):

| over the border | only noise | 30 % pulses | 60 % | 90 or 100 % |
|---|---|---|---|---|
| 2.5 kHz | 0.69 | 0.73 | 0.78 | **0.99** (UTMOS22 +0.13, NISQA +0.65; teacher +0.22, +0.47) |
| 1 kHz | -0.18 | -0.05 | 0.24 | **0.65** (90 %) |

  So the ear models want pulses over 1 kHz, and our own pulses are good enough for them, if they are there. UTMOS22 is best between 60 and 100 %, NISQA at 100 %: only pulses can become a buzz, so I shall choose the part on both.
- More direct fits (M, first 6, `corner` 5 sentences): the finer form 0.65; the sharp closing with the old distance gives 0.64 where `fit` has 0.49 (5 sentences, errors 0.1); with the proper distance 0.44 against 0.36. So it helps a little by itself, but this distance does not see if a sound over 1 kHz comes from the pulses or from the noise, and the fit keeps the noise that is already there (I). **So the learning needs a distance that says it**: over 1 kHz a part of the teacher's power in each voiced period must come from the pulses and the rest from the noise (`scripts/split.py`), and the complex value counts only under 1.5 kHz. This is no judge and no opinion model.
- 22:29 UTC, direct fit with the new distance and the sharp closing (`split`, M, first 6): share **0.60** (UTMOS22 +0.125, NISQA +0.288), `fit` 0.55, `small` 0.41. Less than my forecast of 0.75.
- Same time, **only pulses, no noise in voiced sounds** (M, 6 sentences, `PURE` of `chance.py`; the teacher's sound over the border is replaced by our pulses with one size curve for each period; before, share of the loss that is there):

| over | sizes | phase | UTMOS22 | NISQA | share |
|---|---|---|---|---|---|
| 1 kHz | 32 | ours | +0.096 | +0.648 | 0.91 |
| 1 kHz | 80 | ours | +0.081 | +0.499 | 0.72 |
| 1 kHz | 32 | his, 80 bands | +0.159 | +0.554 | 0.96 |
| 300 Hz | 32 | ours | +0.091 | +0.483 | 0.73 |
| 300 Hz | 80 | his, 80 bands | +0.180 | +0.466 | 0.91 |

  Read with care: NISQA goes **over** the teacher (+0.47 is the loss) when there is no noise. It is known that NISQA does not hear a buzz. UTMOS22 hears it: over 2.5 kHz it does not care if there are pulses or noise (+0.13 to +0.15 for all mixtures), but at 1 to 2.5 kHz it wants pulses (noise -0.16, 60 % pulses -0.02, 90 % +0.09), and then the right phase (+0.16). So the safe part of the finding is **1 to 2.5 kHz**; over 2.5 kHz pulses are a gain in one model only.
- Arm 1, `split`: today's network goes on from `small` for 14 minutes with the sharp closing in the pulses and the new distance (pulses 90 % at 1.3 to 2.3 kHz, 75 % over 3 kHz). **Forecast (I): 0.62 on the choice sentences** (`small` 0.52).
- 23:14 UTC, **arm 1 `split`, 14 minutes** (M, 23 choice sentences, two noises, against `now` on the same two noises; `today` = `small` at 0.75; error of the difference about 0.04). The options change the correction after the learning, so they cost no minutes of learning:

| form | UTMOS22 | NISQA | share |
|---|---|---|---|
| `today` | +0.136 | +0.247 | 0.54 |
| only the sharp closing, **no learned correction** | +0.082 | +0.044 | **0.24** |
| `split`, amount 1 | +0.073 | +0.356 | 0.48 |
| amount 0.75 | +0.127 | +0.216 | 0.49 |
| no phases | +0.094 | +0.309 | 0.49 |
| no sizes under 1 kHz | +0.038 | +0.214 | 0.28 |
| numbers smoothed over 3 pulses / 7 pulses | +0.065 / +0.028 | +0.210 / +0.109 | 0.34 / 0.16 |
| pulses over 1 kHz 4 dB weaker | +0.043 | +0.305 | 0.37 |
| noise in voiced sounds over 1 kHz 3 dB weaker | +0.079 | +0.384 | 0.52 |
| noise 6 dB weaker, pulses 2 dB stronger | +0.095 | +0.455 | 0.62 |
| noise 12 dB weaker, pulses 2 dB stronger | +0.100 | +0.501 | 0.67 |
| **amount 0.75, noise 9 dB weaker, pulses 2 dB stronger** | **+0.148** | **+0.337** | **0.65** |

  (1) A plain physical repair, the sharp closing of the folds, gives a quarter of the loss back without any network. (2) The changes from pulse to pulse that the network knows are needed: smoothing takes most of the gain away. (3) As the table of the teacher said: more pulses and less noise over 1 kHz help. The forecast (0.62) is met only with less noise than I had planned (75 to 90 % pulses).
- Arm 2 is running: 12 minutes more with 97 % and 90 % pulses (`split2`), then judge networks from there (20 minutes). **Forecast (I): `split2` 0.66, `judge` 0.70.**
- 23:29 UTC, `split2` (12 more minutes, more pulses in the goal; M, two noises): amount 1 share 0.52, amount 0.75 with 3 dB less noise and 2 dB more pulses 0.62. Not better than `split` with the same balance of pulses and noise. My forecast (0.66) was too high; more minutes of this learning give nothing.
- 23:35 UTC, the balance of `split`, chosen on the 23 choice sentences (M). **Amount 0.8, pulses over 1 kHz 3 dB stronger, noise in voiced sounds over 1 kHz 12 dB weaker, no phases: UTMOS22 +0.156 (0.014), NISQA +0.389 (0.061), share 0.73 (0.69 to 0.78), 0.21 (0.16 to 0.26) more than today's correction** (four noises). `life.py` for this form: levels as the teacher inside 1 dB but 1.5 dB more at 1 to 1.7 kHz; depth between the harmonics at 2.5 to 5 kHz 5.9 dB (teacher 1.3, `am_fenrir` 4.0). So it has more pulses there than both natural voices: the danger is a buzz. Only an ear can say.
- 23:41 UTC, **the whole chain from text, inside the JavaScript engine** (M, 24 choice texts, two noises; `data/scores-choice-text.json`), UTMOS22 / NISQA: now 3.909 / 3.228, today's correction 4.072 / 3.434, the new one without phases 4.071 / 3.546, **with phases 4.104 / 3.671** (noise 9 dB weaker: 4.105 / 3.644). Before the tube the phases help, so the candidate has them. Candidate: `split`, 0.8, +3 dB, -12 dB, with phases (`new-voice-correction-sharp`).
- What the engine got: person option `sharp` (class `Closing` alone, two times as strong), only together with the correction `correct: 'sharp'`. JavaScript equals Python (-41 dB without phases, -36 dB with them; the 8 bits cost that).
- 23:52 UTC, arm 3 `judge`: judge networks from `split2`, 20 minutes, 1,139 steps, weight 0.3, inner layers 0.5 (M, 23 choice sentences, two noises, all with amount 0.8, pulses +3 dB, noise -12 dB, with phases): `split` 0.69, `split2` 0.72, `judge` 0.72. **The judges gave nothing** (forecast 0.70 against 0.66: wrong). The two models did not go apart. One published small program needs about 380,000 steps with judges (R, FARGAN); we have 1,139, so this is no proof against judges, only against judges in this time on this machine. Sum of the learning: 46 of 100 minutes. I stop here: longer learning (26 against 14 minutes) and judges gave 0.03 or less, and that is inside the noise.
- With phases, the depth between the harmonics is 5.0 dB in the middle band of `life.py` and 3.1 dB at 2.5 to 5 kHz (teacher 2.6 and 1.3, `am_fenrir` 7.0 and 4.0) (M, `data/life.json`). So this form stays between the two natural voices. Without phases it is outside (5.9). One more reason to keep the phases.
- 23:59 UTC, inside the engine with the teacher's times (M, choice, two noises): today's correction 0.55, `split` 0.74, `split2` 0.74, `judge` 0.72. From text, UTMOS22 / NISQA: `split` 4.104 / 3.671, **`split2` 4.109 / 3.717**, `judge` 4.103 / 3.691, today 4.072 / 3.434.
- **Decision before the test: `split2`, amount 0.8, pulses +3 dB, noise in voiced sounds over 1 kHz -12 dB, with phases.** It is now `data/new-voice-correction-sharp`.
- **The one test, fixed before the number** (24 new sentences h01 to h24, four noises): teacher, now, today's correction, best arm, all **inside the JavaScript engine** (that is what a person hears), and the control with the numbers of a wrong sentence behind the tube, with the same arm behind the tube beside it. The rule reads the values inside the engine. Then from text (own times and melody), DNSMOS, words clear and in noise, clicks, cost. **Forecast (I): 0.70 inside the engine, 0.17 more than today's correction, nearly all of it in NISQA; control under 0.**
- 23:59 UTC, control on the choice sentences (M, two noises): **today's network with only the new balance** (amount 0.8). Noise 12 dB weaker, no closing: 0.51. With the closing: 0.54 (UTMOS22 +0.044, NISQA +0.500). Closing, pulses +3 dB, noise -12 dB: 0.64 (+0.053, +0.592). So the balance without new learning moves only NISQA and costs UTMOS22 two thirds of its gain. The two models go apart there: that is the sign of a form that deceives one model. The learned form keeps both (+0.143, +0.435).
- 00:13 UTC on 31 December, the page script `page2.sh`: old persons give the same samples as before (8 of 8), the new person works at rates 0.7 and 1.5, pitches 0.7 and 1.5, sample rates 44.1 and 96 kHz (M). First sound 0.2 to 0.4 s while the machine was full (load 9); goal 0.3 s; to be measured again.
- 00:21 UTC, cost (M, processor time, four runs in turn, median): engine and networks without correction 0.312 of real time, today's correction 0.365 (+17 %), the new one 0.362 (+16 %). The sharp closing costs nothing that I can measure.
- 00:53 UTC, **the test on 24 new sentences** (M, four noises; `data/scores-test.json`). Loss of the plain man against the teacher: UTMOS22 0.190 (0.019), NISQA 0.500 (0.062). DNSMOS took no part in any choice.

| arm | UTMOS22 | NISQA | DNSMOS P.808 | DNSMOS overall | share | more than today |
|---|---|---|---|---|---|---|
| today, inside the engine | +0.135 (0.015) | +0.233 (0.037) | +0.107 (0.020) | -0.011 (0.017) | 0.59 (0.55 to 0.63) | |
| **`sharp`, inside the engine** | **+0.147 (0.015)** | **+0.451 (0.063)** | **+0.158 (0.024)** | -0.001 (0.018) | **0.84 (0.79 to 0.89)** | **+0.25 (0.21 to 0.29)** |
| today, behind the tube | +0.112 | +0.186 | +0.068 | -0.008 | 0.48 | |
| `sharp`, behind the tube | +0.128 | +0.395 | +0.127 | +0.002 | 0.73 | +0.25 against today behind the tube |
| `sharp`, numbers of a wrong sentence, behind the tube | -1.576 | -0.120 | -0.261 | -0.433 | under 0 | |

  The forecast was 0.70 and 0.17 more: both are better than the forecast. As forecast, nearly all of the gain is in NISQA (+0.22 more); UTMOS22 gives only +0.012 more, that is inside the error. The third model, DNSMOS P.808, gives +0.05 more. NISQA alone would not be enough, because it likes a buzz.
- 00:58 UTC, the independent check of the first correction (`check.md` of the older record) came: the first correction holds (0.51, engine 0.59, from text 0.41), one fault over 7.3 kHz (11 dB too loud), one warning: from text 3.4 points more wrong words in noise. I took the repair into this branch (merge). Now today's correction is equal to that branch, sample for sample (M, 2 texts). The test sounds inside the engine come from before the repair; they are scored under 7.2 kHz, so the repair cannot move them much (I). The clips and the page have the repair. Levels at 48 kHz from text, dB against the whole, no correction / today / `sharp` (M, 7 texts): 5 to 7.3 kHz -16.8 / -16.2 / -15.6; 7.3 to 10 kHz -22.3 / -22.3 / -22.1; 10 to 14 kHz -29.4 / -28.6 / -28.9. No tones. Clicks for each second 0.11 / 0.08 / 0.04.
- 01:03 UTC, two more judges that no choice used, on the test (M, noise 1; `data/scores-two-other-judges.json`), SCOREQ / DistillMOS: teacher 4.368 / 4.190, no correction 4.164 / 4.006, today 4.368 / 4.181, **`sharp` 4.438 / 4.232**; from text: no correction 3.984 / 3.636, today 4.219 / 4.026, **`sharp` 4.278 / 4.126**. Both prefer `sharp`. But both put it **over the teacher**, and today's correction equal to him. So they cannot order voices so near to him, and this is weak support only.
- 01:27 UTC, **the test from text, whole chain inside the engine** (M, same 24 sentences, four noises). Error of the difference to today in brackets.

| | UTMOS22 | NISQA | DNSMOS P.808 | DNSMOS overall | share |
|---|---|---|---|---|---|
| no correction | 3.915 | 3.258 | 3.620 | 3.154 | 0 |
| today | 4.096 | 3.397 | 3.772 | 3.205 | 0.39 |
| **`sharp`** | **4.105** | **3.622** | **3.831** | 3.216 | **0.63** |
| `sharp` more than today | +0.009 (0.008) | +0.225 (0.046) | +0.059 (0.013) | +0.011 (0.008) | +0.24 |

  Sentences where `sharp` is better than today: UTMOS22 18 of 24, NISQA 20, DNSMOS P.808 20 (inside the engine with the teacher's times: 13, 20, 20).
- Wrong words, clear and in noise: in the queue for the lock.

## 8. Answer
**The other half stayed because the engine made no pulses over about 2.6 kHz. All voiced sound over that was noise, and a filter for each pulse cannot make a pulse from noise.** Sharp closings of the vocal folds (a physical part that was already in the engine as an option), a learning that says how much must be pulses, and less noise between the pulses give back 0.84 of the man's loss of opinion on 24 new sentences, against 0.59 with today's correction (M). From plain text it is 0.63 against 0.39 (M).

| rule | result (M) |
|---|---|
| at least 0.15 of the loss more than today | **yes**, +0.25 (0.21 to 0.29) |
| neither model worse | **yes**, but UTMOS22 is only equal (+0.012); the gain is in NISQA (+0.22) |
| from text not worse | **yes**, UTMOS22 +0.009, NISQA +0.225 |
| words in noise (0 dB, from text), a guard that no choice saw | **better**: 26 % wrong, today 37 %, no correction 35 % |
| cost under 25 % of the engine | **yes**, +16 % (today's correction: +17 %) |

**How sure:** the reason is measured in three ways (what the teacher's sound may lose, what our pulses give, the closing alone gives 0.24 without a network). The gain is the same direction in all five opinion models. But UTMOS22 sees nearly nothing of the step from today to `sharp`, NISQA is known to miss a buzz, and the two late judges put `sharp` over the teacher. So the scores do not show that a person hears this step. Only an ear can.

**What stays (0.16 with true pictures, 0.37 from text).** From text most of the rest is before the sound: `sharp` is 0.17 (UTMOS22) and 0.13 (NISQA) under the teacher from text, but only 0.04 and 0.05 with the teacher's picture, times and melody in the same engine. A different model of the sound is not needed for the next step (I).

What did not help: judge networks in 20 minutes, 12 more minutes of learning, more bands and more phases from the teacher.

## 9. Limits
- No person listened. One man, one synthetic teacher, one learning, one seed.
- The balance (amount, pulses, noise) was chosen on 23 sentences with UTMOS22 and NISQA. DNSMOS, SCOREQ and DistillMOS were not used for a choice.
- The learning did not see UTMOS22 or NISQA. The direct fits (about 40 minutes for single sentences) are not in the 46 minutes of learning.
- Speeds and pitches other than normal: the page works, no score was made. A phone is not tested.
- The first sound of a corrected man came after 0.16 to 0.29 s in the last check (goal 0.3 s) and after 0.41 s one time on a machine with too much work. The man without a correction needs 0.07 s.

## 10. The page
`bash scripts/page2.sh <empty folder>`, check with `node scripts/page-check2.mjs <folder>` and `node scripts/same2.mjs <folder of people-live-9> <folder>`. Three choices: "Man, sharper pulses", "Man, first correction", "Man, no correction". It is not published.
- 01:58 UTC, wrong words of Whisper small.en on the test (M, noise 1 of the voice, two noises with the spectrum of speech, 239 words):

| | clear | 0 dB | -5 dB |
|---|---|---|---|
| from text, no correction | 8 | 166 of 478 | 482 |
| from text, today | 7 | 177 | 452 |
| **from text, `sharp`** | 6 | **123** | 387 |
| teacher's times, today | 5 | 119 | 636 |
| teacher's times, `sharp` | 5 | 101 | 458 |

  From text at 0 dB `sharp` has 11.3 points (SE 3.2) fewer wrong words than today's correction, and 9.0 (SE 3.0) fewer than no correction. So the warning of the check (today's correction is less clear in noise) does not hold for `sharp`. At -5 dB Whisper repeats words that nobody said, so that column is weak. I stopped the count before the plain man with the teacher's times.
