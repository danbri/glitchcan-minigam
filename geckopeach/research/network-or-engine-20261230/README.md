# Network or engine? (started 30 December 2026, 10:30 UTC)

Branch `wip/geckospeach-fit`, from `wip/geckospeach-lost` (606beb9a6). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 6 were written and pushed before any number of this work.

## 1. The question
The man loses most of his naturalness between the picture of the teacher's sound and our sound (`../where-lost-20261230/README.md`, sections 12, 16 and 23). Is the cause the mouth network, which gives the wrong controls, or the engine, which cannot make the sound?
Test: we look for better controls directly, with gradients, for single sentences. If good controls exist for today's engine, the network is the cause. If they exist only with richer pulses, the engine is. This is no text to speech: each fit hears the teacher's sound of the sentence.

## 2. Sentences
Teacher: Kokoro `am_michael` (synthetic, Apache-2.0). Nine new sentences, written for this work before any sound (`scripts/texts.json`). `s0` is only for the settings and counts in no result. `f1` to `f8` are the test. None was in a choice, a test or a training of this project (I check the exact text in the list of the training texts).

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
