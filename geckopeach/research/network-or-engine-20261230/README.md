# Network or engine? (started 30 December 2026, 10:30 UTC)

Branch `wip/geckospeach-fit`, from `wip/geckospeach-lost` (606beb9a6). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Checked by a second assistant: sections 16 to 18; the answer after the check is section 18. Sections 1 to 6 were written and pushed before any number of this work.

## 1. The question
The man loses most of his naturalness between the picture of the teacher's sound and our sound (`../where-lost-20261230/README.md`, sections 12, 16 and 23). Is the cause the mouth network, which gives the wrong controls, or the engine, which cannot make the sound?
Test: we look for better controls directly, with gradients, for single sentences. If good controls exist for today's engine, the network is the cause. If they exist only with richer pulses, the engine is. This is no text to speech: each fit hears the teacher's sound of the sentence.

## 2. Sentences
Teacher: Kokoro `am_michael` (synthetic, Apache-2.0). Nine new sentences, written for this work before any sound (`scripts/texts.json`). `s0` is only for the settings and counts in no result. `f1` to `f8` are the test. None was in a choice, a test or a training of this project (M: no text is in the list of the 14-hour training texts of Kokoro, `texts.json`).

## 3. The arms
Start of each: the 29 controls that today's mouth network (`../text-20261229/nets/hear2-48min.pkl`) gives for the true picture, the closings found in the teacher's sound, today's constants of the voice. The constants (pulse curves, filters) do not move in any arm, so (c) and (a) need no change of the page.

| name | what may move | losses |
|---|---|---|
| `now` | nothing | |
| `c` | the 29 controls | those of the training of the network: spectrum (4 sizes of windows), HuBERT layer 7, cost of fast movement |
| `a` | the 29 controls, and each closing by at most 0.6 ms | the same, and new: size and phase of each harmonic to 7 kHz in frames of two periods, and the level of the noise between the harmonics |
| `b` | as `a`, and for each pulse 16 free amounts, and breath in 4 bands x 4 parts of the period | as `a` |

- **The 16 curves of (b):** 8 bands of harmonics from 100 Hz to 7 kHz, equally wide for the ear; for each band one curve with cosines and one with sines from the closing. So the two amounts of a band are its size and its phase. An amount goes in a straight line from pulse to pulse. All start at 0, so the start is today's voice.
- **The breath of (b):** a second noise at the folds, 100 Hz to 1, 2.5, 4.5 and 7.5 kHz, with a level for each quarter of the period. It is added to today's breath, starts at nearly nothing, and its levels move only each 40 ms.
- **Noise is new in each step of the fit.** So no arm can copy the teacher's noise with our noise. (b) can copy a part of it with the amounts of the pulses.

**Limit of the speed.** A correction of the controls goes through the same means as the output of the network (70 ms for the mouth, 30 ms for breath, hiss and pulses), so the network could make each of these movements. Beside this, the cost of fast movement of the training (limits of `VMAX` in `diff/scripts/synth.py`: the fastest movement of the articulators). I report for each arm the mean speed of the tongue, lips and tube against `now`, and the part of the time over the limit. For the amounts of (b): their change from pulse to pulse against their size.

## 4. Measures
Prepared as in section 23 of the older record: all sounds 70 to 7200 Hz, silence cut, one level, one noise floor (`../natural-20261222/ear/scripts/norm.py`). UTMOS22, NISQA-TTS, near frame of WavLM layer 6 (x 100, less is better), depth between the harmonics in four bands. Paired differences, 8 sentences, standard errors. Two engines: the training copy (Python) and the engine of the page (JavaScript, 48 kHz).

## 5. Decision (written before the numbers)
Loss = teacher minus `now`. Share of an arm = (arm minus `now`) / loss, from the means of the 8 sentences, for UTMOS22 and for NISQA-TTS; the score of an arm is the mean of its two shares. The training copy answers the question "network or engine"; the page says what a listener can get today.
"Gives back half": the mean share is 0.5 or more in the training copy, the arm is better than `now` in both opinion models, over 2 standard errors in one or more of them, and the near frame does not get worse by 2 standard errors.

| result | what follows |
|---|---|
| (a) gives back half | train the mouth network with these losses; the engine stays |
| (a) does not, (b) does | change the pulses of the engine |
| neither | start no training |
| (c) gives back half too, and (a) is not better than (c) by 2 standard errors | the new losses are not the reason: a longer training or a larger network with today's losses is the first candidate |
| the page loses over 0.05 in UTMOS22 against the training copy in an arm | find the reason; no training before it is known |

Eight sentences are few. A share with an error that reaches over 0.5 on both sides is reported as "not decided".

## 6. Forecasts (I, before any number)

| | UTMOS22 | NISQA-TTS |
|---|---|---|
| `now` against the teacher | -0.25 | -0.6 |
| share of (c) | 0.3 | 0.4 |
| share of (a) | 0.45 | 0.6 |
| share of (b) | 0.65 | 0.8 |
| page against training copy | -0.08 | -0.1 |

I expect that (a) stays a little under half and that (b) passes.

## 7. The settings, found with `s0` only (10:57 UTC)
- **Polarity (M).** The teacher's sound has the opposite sign of ours: with the sign turned, the phases of the harmonics 1 to 5 agree with a mean cosine of 0.31 to 0.42 (3 sentences), without it 0.15 to 0.18. The fit turns the sign of the teacher. Nobody can hear this, but a loss on phases needs it.
- **The page has the controls of the training copy (M).** The page's own network gives the same 29 controls as the copy: mean difference 0.000 to 0.028, where the controls move with a deviation of 0.2 to 3.
- **Two ways to sound (M).** With equal controls the page's sound comes 5.5 ms later; after this the spectrum differs by 1 dB, which is the size of a different noise. No band is over 0.3 dB away.
- **Time (M).** A step takes 0.6 s (b: 0.8 s), with HuBERT in each second step (its weight is then doubled). Inside a condition of the compiled program HuBERT was over ten times slower, so there are two compiled steps.
- **Chosen:** 400 steps, rate 0.04 with a fall to 5 %; weights: size 0.5, phase 4, noise 0.3, HuBERT 8.6, movement 0.15. For the trap "short fits decide nothing" I also fit `f1` with 1200 steps in (a) and (b).
- **What `s0` showed in the losses after 300 steps** (spectrum, HuBERT, size dB, phase, noise dB): start 2.56, 0.58, 2.81, 0.79, 6.1; (c) 2.35, 0.50, 2.59, 0.78, 4.4; (a) 2.39, 0.55, 2.59, 0.65, 0.9; (b) 2.20, 0.45, 2.17, 0.59, 0.4.
- **A limit of (b), seen here:** the free amounts change from pulse to pulse as much as their own size (0.62 against 0.52). So (b) also copies the irregular part of each period. It is an upper bound for a pulse with more freedom, not a thing that a network can give from a picture.
- `s0` counts in no result: its loss is small (UTMOS22 0.12), and one sentence decides nothing.

## 8. Early clips: `f1` and `f2` (11:45 UTC)
`clips/<sentence>-man-<teacher|now|c|a|b>.mp3`, played by the engine of the page, all 70 Hz to 7.2 kHz, -23 LUFS. The same fits from the training copy: `clips/copy/`. Two sentences decide nothing; the numbers so far are in `data/score.json`.
Commit of these clips: `ef05f756ec`.
Other work uses the machine too, so a step takes 1.0 to 1.5 s, not 0.6 s. If this stays, six sentences are ready in time, not eight (order: f1 to f6, then f7, f8).

## 9. Why the page loses against the training copy: two faults, both found (M, 12:11 UTC)
With the first two sentences the page lost up to 0.55 of UTMOS22 against the training copy, but only in `f1`, not in `f2`. I put the page's sound into the copy's sound for one short part at a time: all of the loss is in 0.24 s, at the B and the T of "but I". The pulses of the folds are the same in both (error -81 dB), and the other noise changes UTMOS22 by only 0.04.

1. **When a stop opens.** The training copy opens the mouth when the TEACHER's stop opens (measured in his sound). The page opens it by a rule from the phone, up to 13 ms away in these two sentences. The B opened 9 ms before the first pulse of the folds: a click, then nothing, then the voice.
2. **Where the mouth shuts.** The training shuts the mouth after the filter of the microphone, the page before it. The step at the opening then goes through a filter that lifts the high sounds: 12 to 18 dB more over 4 kHz for 10 ms. Repair in `geckospeach-core.js`: option `lastValve` of a person (off by default, so no voice changes yet).

Test on 24 sentences of the `test` list, the page's own network with the teacher's picture (`heard`), equal preparation, paired:

| | UTMOS22 | NISQA-TTS | near frame |
|---|---|---|---|
| `heard` against the teacher | -0.24 (0.03) | -0.64 (0.07) | +8.7 |
| repair 2 alone | +0.02 (0.01) | 0.00 | +0.1 |
| the teacher's openings alone | +0.04 (0.01) | +0.01 (0.01) | -0.6 |
| **both** | **+0.07 (0.01)** | +0.01 (0.01) | -0.6 |

So 28 % of the UTMOS22 loss of the man at the step `heard` is in the stops, and nothing of the NISQA loss. This is neither the mouth network nor the pulses. Repair 2 costs nothing and can be used at once. For repair 1 a text needs a better rule or a small network for the opening; with the true openings we know only the upper limit. (`where-lost-20261230` counted both as "engine or network".)

From here on the page plays the fits with the teacher's openings and with `lastValve`, as the training copy does. The clips of section 8 were made before this.

## 10. Result, five sentences (M, 13:36 UTC)
The machine was shared with other work, so a step took 1.2 to 2.6 s and not 0.6 s. Eight sentences would have taken over 5 hours. So **five** (f1 to f5); f6 to f8 were not fitted. Table with all errors: `data/table.txt`; each sentence: `data/score.json`.

Change against `now`, in brackets standard errors. `now` against the teacher: training copy UTMOS22 -0.19 (0.05), NISQA -0.56 (0.23), near frame +8.0 (1.9).

| arm | copy UTMOS22 | copy NISQA | copy near frame (less is better) | copy share, mean of the two models | page UTMOS22 | page NISQA | page share |
|---|---|---|---|---|---|---|---|
| (c) today's losses | -0.05 (0.08) | -0.02 (0.05) | -4.9 (1.0) | -0.16 | -0.07 (0.01) | +0.12 (0.04) | -0.09 |
| (a) new losses, 29 controls, closings | -0.12 (0.07) | +0.05 (0.05) | -3.7 (1.7) | **-0.28** (16 to 84 %: -0.60 to -0.09) | -0.18 (0.01) | +0.09 (0.05) | -0.43 |
| (b) and 16 free amounts, breath | +0.02 (0.07) | +0.05 (0.05) | -5.0 (1.8) | **+0.10** (-0.12 to 0.24) | -0.03 (0.06) | +0.15 (0.06) | +0.02 |

**By the rule of section 5: neither (a) nor (b) gives back half. No training starts.** Both are far from 0.5, so more sentences would hardly change this (I). My forecast was wrong: I expected 0.45 to 0.6 for (a) and 0.65 to 0.8 for (b).

What the losses did (mean of five; the same noise for all):

| | spectrum | HuBERT | size of harmonics, dB | phase (0 = equal, 1 = chance) | noise between harmonics, dB | depth under 1 kHz against the teacher, dB |
|---|---|---|---|---|---|---|
| `now` | 2.52 | 0.59 | 2.68 | 0.81 | 5.8 | +6.0 |
| (c) | 2.30 | 0.48 | 2.46 | 0.81 | 4.1 | +4.5 |
| (a) | 2.34 | 0.51 | 2.46 | 0.66 | 0.9 | +0.5 |
| (b) | 2.17 | 0.47 | 2.11 | 0.59 | 0.4 | +0.3 |

(`now` is the mean of eight sentences.)

- **The depth between the harmonics is repaired and the opinion models hear nothing better.** (a) and (b) bring it from +6 dB to under +0.5 dB. Moving only the closings by 0.14 ms (mean) does nearly all of it (24.8 -> 20.0 dB, teacher 18.6, four sentences, `data/score-mix.json`), and UTMOS22 goes from 3.99 to 3.94. So a goal "less regular" is not a goal for naturalness on its own.
- **Sizes and phases come only a little nearer.** With all its freedom (b) takes 0.6 of 2.7 dB of the size error and a quarter of the phase error. Section 16 of `where-lost` gave back the loss only with the teacher's sizes AND phases, nearly his own wave. So we do not know that a sound of this engine with a half of that error would be natural; a small gain in these losses gives no gain for the models.
- **(Corrected in section 17: this was one noise, the true gain is about half as large.)** **The near frame gets better in all arms, most of its loss with today's losses alone** ((c) 62 %, (b) 63 %, (a) 46 %). The three measures do not agree, so no single one may be the goal of a training.
- **Free amounts of the pulses:** size 0.56, change from pulse to pulse 0.65. So they are nearly chance from pulse to pulse, a copy of details of this one recording.

**Speed of the tongue, lips and tube** (mean, as a part of the limit; part of the time over the limit): `now` 0.115, 0.1 %; (c) 0.179, 0.4 %; (a) 0.174, 0.4 %; (b) 0.169, 0.3 %. So a fitted mouth moves 1.5 times faster than the network's, but nearly always inside the limit. The fits do not win with movements that a mouth cannot make.

**The way from the copy to the page** (teacher's openings, `lastValve`): `now` 0.00 (0.02), (c) -0.01 (0.07), (a) -0.06 (0.06), (b) -0.05 (0.03) in UTMOS22; NISQA -0.08 to +0.06. With today's page it is -0.11, -0.16, -0.19, -0.24: the older loss of 0.15 comes back, and the stops explain nearly all of it. NISQA did not have the older loss of 0.24 here.

## 11. Answer
(Before the check. Section 18 is clearer: the search finds controls where they exist, so the loss is in the engine.)

**Network or engine? This test does not put the loss into the 29 controls: with controls found for each single sentence, today's engine sounds no better to the opinion models. Free amounts for each pulse and free breath do not bring it back either.** Three parts are now apart:

1. **The stops (M):** time of the opening and place of the valve, 0.07 of 0.24 in UTMOS22, 0 in NISQA. A fault of the page, not of the network.
2. **Not in the measures that we can fit (M):** depth between the harmonics, level of the noise between them, size and phase in part. These get better and the opinion does not.
3. **The rest (I):** probably in the exact form of each period, which only the teacher's own sizes and phases gave back. Which part of it a person hears is open.

It corrects one more thing: section 23, point 3 of `where-lost` compared a fit in the training copy with `heard` in the page (+0.18 in UTMOS22) and gave the gain to better controls. The way to the page is worth 0.11 to 0.24 by itself. So that gain was probably the stops and not the controls (I; other teacher, other network).

**Limits.** Five sentences, one teacher, one start and one setting of the weights. 400 steps with a falling rate; section 13 shows one longer fit. A fit that fails shows only that THIS search found nothing; it does not prove that no better controls exist. The constants of the voice (pulse curves, filters) did not move. UTMOS22 moves by 0.04 with other noise, and in `f1` by 0.3 from one badly timed stop. No person has listened.

## 12. Plan of what follows (nothing started)
**No training of the mouth network with the new losses.** If somebody wants it nevertheless: from `hear2`, 7,000 steps = 0.8 hours of training and 0.35 hours of preparation on a runner (R, `hear2`); the new losses add under 0.03 s to a step of 0.4 s (M here, I for the runner). Two arms with two seeds: **4.6 runner hours**. Expected gain (I): UTMOS22 0.0 (-0.1 to +0.05), NISQA +0.05 (0 to +0.15). A network cannot do better than the fit of one sentence that it copies.

In this order:

| step | what | cost | expected gain at `heard`, man | stop if |
|---|---|---|---|---|
| 1 | `lastValve` on for all persons; hear the clips `clips/stops/*-today` against `clips/*-now` (these have step 2 at its upper limit too) | no runner; one hour for the checks | UTMOS22 +0.02 (0.01), M | a person hears no better or a worse stop |
| 2 | the opening and the depth of each stop from the picture and the phones, a small network of its own. The rule of today misses the teacher's opening by 6.8 ms (median; 90 %: 19 ms) and the depth by 5 dB, and makes 157 stops where he has 142 (24 sentences, M) | 0.5 runner hours for an hour of Kokoro, some minutes of training here | UTMOS22 +0.02 (I); +0.04 (0.01) is the upper limit, M | median error over 4 ms on sentences that it never saw |
| 3 | before any larger training: put the teacher's periods into our sound for one group at a time (kinds of sounds, bands, strong or weak voice), as for the stops in section 9, and score NISQA and UTMOS22. Only a group that gives back a third or more of the NISQA loss gets a new model | no runner; 2 hours here | none; it says where to look | no group gives a third: then the loss is everywhere, and the next step is another kind of pulse model |

Honest sum: steps 1 and 2 give 0.04 to 0.07 of the 0.24 in UTMOS22 and nothing in NISQA. Nothing in this plan is known to repair the larger NISQA loss (0.6).

## 13. The test for a fit that is too short (M, 13:58 UTC)
Arm (b) on `f3` with 800 steps, not 400 (started again from `now`): spectrum 2.25 -> 2.16, HuBERT 0.486 -> 0.457, size 2.22 -> 2.08 dB, phase 0.61 -> 0.55, noise 0.49 -> 0.36. The opinion in the training copy hardly moves: UTMOS22 3.73 -> 3.76, NISQA 3.37 -> 3.37 (`now` 3.96 and 3.17, teacher 4.03 and 4.38). One sentence, `data/long-f3.json`. The amounts grow (0.83, change 0.94), so the longer fit mostly copies more detail. A longer fit of (a) is not tested.

## 14. Final clips
Commit `2961737c1`, folder `clips/`: `<f1 to f5>-man-<teacher|now|c|a|b>.mp3`, engine of the page with the teacher's openings and `lastValve`, 70 Hz to 7.2 kHz, -23 LUFS, mp3 128 kbit/s (the early clips of section 8 are replaced). `clips/stops/<f1 to f5>-man-today.mp3`: `now` with the stops of today's page; compare with `clips/<f1 to f5>-man-now.mp3`. `clips/copy/`: the same fits from the training copy.
Worth hearing first (I): `f1` (today / now: the B and the T of "but I"), then `f3` (teacher, now, b).

## 15. To repeat
`say.py scripts/texts.json say.pkl`; `inputs.py say.pkl in` (`../where-lost-20261230/scripts`); compile `diff/scripts/tract.c` and set `TRACT_SO`; `fit.py in/person.pkl fits <now|c|a|b> f1,... --steps 400 --lr .04`; `export.py`; `VALVE=last node page.mjs`; `score.py run`, `score.py table`; `clips.py`. Each program says its arguments at the top.

## 16. Independent check: what I measure and what I expect (30 December 2026, 14:05 UTC, before any number of the check)
By a second assistant, not the one that wrote sections 1 to 15. Seen before this text: `data/score.json`, `data/score-mix.json`, `data/valve24.json` (from the last one I had also the median and the number of better sentences, so test 4 has no true forecast).

| test | how | what makes the answer wrong or weak |
|---|---|---|
| 1. scores again | f1 to f5, copy: sound again from the fitted controls with the committed code, noise 99 and three other noises (1, 2, 3), four arms; page: from the committed code, compared with the mp3 clips | noise 99 does not give the same sound and scores (0.01); the mean of four noises gives a share of 0.5 or more to (a) or (b) |
| 2. smooth controls | all controls once more through the last step of the network (70 and 30 ms), for `now` too; the amounts of (b) through a mean of 5 pulses; noises 1, 2, 3 | an arm loses over half of its gain in the near frame, or its UTMOS22 falls by 0.1 more than `now` falls: then it lives from movements that no network gives |
| 3. can this search find controls at all? | the target is our OWN sound (`now`, noise 7), so good controls exist by construction. The start is worse: the controls of the same network that gets no picture. If that costs less than 0.15 in UTMOS22 on `s0`: `now` with a slow random error added. Arm (a) with the same settings, 400 steps, three sentences | the search brings back less than half of the loss in UTMOS22 and NISQA: then the failure of (a) and (b) in section 10 says nothing about the network |
| 4. the stops | the 24 sentences: how many get better, median, without the best two; six sentences again from the committed code | the gain is in one or two sentences |
| 5. `lastValve` | off: same samples as before the change, for all persons; on: processor time | another sample |

Forecasts (I): 1: same sound, shares stay under 0.3. 2: small, under 0.03 for `now`, (c), (a); (b) loses 0.05. 3: the search brings back 0.6 to 0.8 of the UTMOS22 loss. 4: median under the mean. 5: equal; under 10 % more time.

**Test 6, added at 14:20 UTC after tests 1 and 2 and before its own first number.** Test 2 showed that one more smoothing costs `now` 0.03 in UTMOS22 and 0.10 in NISQA. So the means of 70 and 30 ms at the end of the network may cost something too, and all fits had to go through them. Test: turn the smoothing back in part: controls + k (controls - their smoothed copy), k = 0.5 and 1, for `now`, eight sentences (f1 to f8), noises 1, 2, 3. "The smoothing costs something" only if NISQA or UTMOS22 rises by 2 standard errors and the other does not fall by 2. Forecast (I): NISQA +0.05, UTMOS22 0.0.

**Setting of test 3, from `s0` only, 14:32 UTC, before any fit of the test.** The network without a picture gives no speech (UTMOS22 1.27): too hard, not used. A slow random error of 0.6 of the usual movement of each control starts at a spectrum loss of 2.51, the same as `now` against the teacher (2.52), and costs 0.54 in UTMOS22 and 0.17 in NISQA on `s0`. So this is the start; f1, f3, f5; arm (a); 400 steps; the limit stays: half of the loss. With the true controls the losses are 1.47 (spectrum), 0.32 (HuBERT), 1.06 dB (size), 0.21 (phase), 0.39 dB (noise): the lowest values that this engine can reach with new noise. The fits to the teacher ended at 2.17 to 2.34, 0.47 to 0.51, 2.1 to 2.5 dB, 0.59 to 0.66 (section 10).

## 17. Result of the check
**Test 1, scores again (M, `data/check-noise.json`).** The committed code and the fitted controls give the same sounds and scores (largest difference 0.007 in UTMOS22, 0.008 in NISQA). The page gives the same files, byte for byte (25 sounds), and all 50 clips are these sounds. The preparation is the same for all. With the mean of four noises, five sentences:

| arm against `now`, training copy | UTMOS22 | NISQA | near frame | share, mean of the two models | with noise 99 only (section 10) |
|---|---|---|---|---|---|
| (c) | -0.04 (0.08) | +0.01 (0.05) | -2.8 (1.2) | -0.08 | -0.16 |
| (a) | -0.12 (0.06) | +0.06 (0.05) | -1.8 (1.8) | -0.25 | -0.28 |
| (b) | +0.03 (0.08) | +0.06 (0.07) | -3.6 (1.5) | +0.13 | +0.10 |

- "Neither gives back half" stays. The arms go in different directions in single sentences: `f1` gets better in all arms (up to +0.25 in UTMOS22), `f3` worse in all (-0.2 to -0.3).
- **Wrong in section 10: "the near frame gets better in all arms, most of its loss".** This was one noise: with noise 99 `now` is unusually far away (+8.0), with the other three +5.7 to +6.2. With noises 1 to 3 the gain is 36 % (c), 20 % (a) and 52 % (b) of the loss, not 62, 46 and 63 %, and for (a) it is not different from 0.

**Test 2, smooth controls (M).** The fits do not live from fast movements: after one more smoothing the arms stand against `now` nearly as before (UTMOS22 (c) -0.01, (a) -0.06, (b) +0.02; near frame -1.6, -1.2, -2.6). No arm loses over half of its gain.

**Test 6, less smoothing (M, eight sentences, `data/check-sharp.json`).** k = 0.5: UTMOS22 -0.020 (0.005), NISQA +0.029 (0.008). k = 1: -0.071 (0.012) and +0.035 (0.019). By the rule: the smoothing at the end of the network is not the loss.

**Test 5, `lastValve` (M).** Off: the same samples as before the change, four persons of `PEOPLE`, folds `none` and `full`. On: no wrong numbers for any of them; the audio thread needs up to 10 % more time (0.18 -> 0.20 s for a second of sound, Node; a second run showed no difference).

**Third versions in the data that the text did not name.** `data/score-mix.json`, four sentences, UTMOS22 and NISQA (`now` 3.99 and 3.33): `actrl` = the controls of (a) with the closings of `now` 3.92 and 3.37; `bnoam` = (b) without the amounts 3.97 and 3.32; `bnobr` = (b) without the breath 4.00 and 3.35. None has the opposite answer. The longer fit that section 7 promised (`f1`, 1200 steps, (a) and (b)) was not made; section 13 is another one.

**Test 3, can the search find controls that exist? Yes (M, f1, f3, f5, `data/check-search.json`).** The target is our own sound, the start has a random slow error in all 29 controls. Arm (a), the settings of section 10, 400 steps. Limit: half. Result: 90 % of the UTMOS22 loss comes back (98, 88, 85 %; 3.43 -> 3.92, true controls 3.97), 90 % of the (small, 0.10) NISQA loss, all of the near frame.

How much of the way from the start to the lowest value that this engine can reach (mean of the same three sentences):

| target | arm | spectrum | HuBERT | size | phase | noise between harmonics |
|---|---|---|---|---|---|---|
| our own sound | (a) | 100 % | all | all | all | all |
| the teacher | (c) | 19 % | 43 % | 15 % | 1 % | 32 % |
| the teacher | (a) | 16 % | 33 % | 15 % | 27 % | 92 % |
| the teacher | (b) | 31 % | 47 % | 37 % | 39 % | all |

Both tasks start at the same spectrum loss (2.5 to 2.6). So the search is not too weak or too short: where the engine can make the sound, 400 steps are enough. For the teacher it stops after a fifth of the way. **This is the evidence that was missing in section 11. It makes the answer clearer (I, strong): with its fixed parts the engine cannot make this teacher's sound, and better controls would change little.**
- Limit: the error at the start was random and slow; real controls of the teacher could be farther away than a search with gradients can go.
- New (M): the sound comes back, the controls do not. Their mean error GROWS from 0.16 to 0.77 of their usual movement. Many sets of controls give the same sound. So never train a network on fitted controls as numbers; compare sounds.

**Test 4, the stops (M).** Seven of the 24 sentences made again: equal scores. Both repairs: better in 23 of 24 sentences, mean +0.066 (0.015), but **median +0.048**, and without the two best sentences +0.049; one sentence has +0.35. `lastValve` alone: mean +0.019 (0.007), 21 of 24 better, **median +0.006**. NISQA: nothing. So the fault is real, a usual sentence gets 0.05 and not 0.07 (a fifth of the loss, not 28 %), and `lastValve` alone does nearly nothing in most sentences and more in a few.

**Forecasts:** 1 and 5 right; 2 nearly ((b) lost 0.05 as expected, `now` 0.034 and not under 0.03); 3 too low (0.9, not 0.6 to 0.8); 6 half right (NISQA +0.03, UTMOS22 -0.02).

## 18. Answer after the check
**Engine, not network** (for the man of this teacher; quite sure about the sound losses, less sure about the opinion of people). Three facts together (M): the same search finds controls when they exist; for the teacher it closes only a fifth of the way; and the opinion models do not rise. The two arms of section 5 do not name the part of the engine, because (b), more freedom for each pulse, does not repair it either.
What was never free in any arm (I, the open places): the constants of the voice (form of the usual pulse, tube, microphone filter, curves of hiss and breath), and everything finer than 8 bands or faster than one pulse.
"No training of the mouth network" stays.

**Smallest next steps, in this order. No runner.**
1. A person hears `clips/stops/f1-man-today.mp3` against `clips/f1-man-now.mp3`. Two minutes. If better: `lastValve` on, and the small network for the openings (section 12, step 2).
2. A new arm (d): (a), and the constants of the voice free, one set for f1 to f4 together; scored on f1 to f4 and, with these constants and new controls, on f5. About 2 hours on this machine (I). If the share is a third or more: the voice of the man needs new constants, a new data file and no new program. If not: section 12, step 3 (exchange the teacher's periods for one group of sounds at a time, 2 hours), before anybody builds a new pulse model.

Faults repaired by the check: the near frame of section 10 (one noise); the fitted controls are now in `data/controls.npz` (`<arm>/<sentence>/<raw|gci|am|br|...>`) and the stops of the 24 sentences in `data/stops24.json`, both were only in a temporary folder; versions without a name in the text (above). No limit was changed after a number (M, history of this file); five sentences instead of eight and the new stops of the page are said in the text.
Not tested by the check: the woman, other persons with `lastValve` by ear, other weights, the arms with f6 to f8. No person has listened.
