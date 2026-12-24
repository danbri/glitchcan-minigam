# A training goal that hears speech as a whole (started 2026-12-23, 20:18 UTC)

**CORRECTED 2026-12-24, 08:30 UTC, after the independent check** ([sigchk/README.md](../sigchk/README.md)): "all four parts of the ear agree" is true only for clean sound. Behind a phone loudspeaker or in a room the UTMOS22 part turns round, and the gain is lost (-2.6 +- 1.6, -0.3 +- 1.4, both +7.7 +- 1.4). UTMOS22 is not an independent proof for a loss with HuBERT. `h1` is not on the page and not the base of the next training before the owner has listened on a loudspeaker and on headphones.

Branch `wip/geckopeach-signal`. Start: `k8` of `../r3net/`. `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`). V = 20 held-out sentences. +- 1 SE. No person has listened.
Idea: in the training our voice says the same recorded sentence with the same pulse times. So the inner layers of an open speech model can be compared frame by frame: our sound against the recording. The gradient goes through the speech model into the wave, then through the engine into the network.

**Answer (03:00 UTC, 2026-12-24) [measured if not marked; no person has listened].** YES, this goal helps, and it is the largest gain since the valve. The recording and our voice are compared frame by frame in the first layer of HuBERT (after its convolutions), together with the old spectral loss. 3,000 steps from `k8`, two seeds, control with the same steps, seeds and data:

| from text, mean of four renders | control (2 seeds) | **with HuBERT (2 seeds)** | difference, SE with the seeds |
|---|---|---|---|
| V + M, 70 texts, `ear` | 36.4 | **27.1** | **-9.3 +- 0.7**, 67 of 70 lower |
| T20, one time, `ear` | 32.7 | **25.0** | **-7.7 +- 1.3**, 19 of 20 lower |
| the same code as the live page, V + M | 36.8 (live voice) | **28.7** (`h1`) | -8.1 +- 0.7, 65 of 70 |

All four parts of the ear, DNSMOS (another family) and the direct measures agree; words the same or better. The gain is not the added breath (section 8). Weak points: too much breath at 2.5 to 4 kHz (+4 dB against the man), one speaker, one start network. The network is in the page files of this branch, not live.
Listen (27 s, four new sentences, each `k8` and then the new network): `clips/k8-then-new-20261224.mp3`. Sections: 1 independence, 2-3 cheap test, 4 rules, 5 reinforcement learning, 6-7 results, 8 is it a trick, 9 page, 10 limits.

## 1. The speech model and the judges (written 20:21 UTC, before any result)

Model in the loss: **HuBERT base** (`facebook/hubert-base-ls960`, Apache-2.0, 95 million values, 7 convolutions + 12 transformer layers). `hubert.py` = our WavLM code without the relative positions; against the ONNX export: largest difference 0.000006 (rms 0.40) [measured].

| | training speech | task | form | what it shares with HuBERT |
|---|---|---|---|---|
| HuBERT base (loss) | LibriSpeech, 960 h | guess the cluster of hidden parts | 7 conv + 12 layers | |
| WavLM base+ (near6, near9, fault7) | 94,000 h (LibriSpeech is in it) | the same kind, plus mixed speakers and noise | the same + relative positions | **much: the same form, the same kind of task, a part of the speech; its targets come from the HuBERT method** |
| UTMOS22 | wav2vec 2.0 base (LibriSpeech, 960 h), then human scores of synthetic speech | other task (contrast), then opinion | the same 7 conv + 12 layers | form and first speech; not the scores |
| DNSMOS (used here as a more distant judge) | human scores of noisy real speech | opinion | small CNN on spectra | nothing known |
| Whisper, Parakeet (words) | other | recognition | other | nothing or little |

So a gain in near6, near9 and fault7 alone is NOT an independent proof. UTMOS22 is partly independent. DNSMOS, the direct measures (`score2.py`), the words and the plain spectral loss are the independent checks. All are reported apart.

## 2. Cheap test before a training: rule (written 20:21 UTC, before any result)

Material, all on V at the recorded times (`material.py`): the recording; WORLD copy; damage of known size in steps (noise 40/25/15 dB; spectrum smoothed over frequency; spectrum smoothed over time 40/80/160 ms; ring modulator 0.2/0.5/1); steady pitch; our networks n400, s192, x400, y574, w574, k2, k4, k6, k8, k9, k12;
and `fit-src`, `fit-mouth`: `w574` with its source or its mouth fitted to the sentence (`../ctrl/half.py`). The last two are the important ones: on other sentences the spectral loss went DOWN by 1.2 dB and the judge said +17 to +23 (worse).

Distance: each layer is divided by its spread on recordings of the training list; then the mean over the frames of the root mean square over the values. The present spectral loss is computed on the same files.

- **L1 (known order).** Share of the steps of damage that a layer puts in the correct order, by sentence. A layer must have 95 % or more.
- **L2 (our sounds).** All pairs of our own sounds (the eleven networks and the two fits) of the same sentence with a difference in `ear` over 10: share of pairs in the same order as `ear`. The same number for UTMOS22 alone, because `ear` holds WavLM parts.
- **L3 (the trap).** Is `fit-src` and `fit-mouth` farther from the recording than `w574`? The judge says yes, the spectral loss says no.
- **Decision.** GO if one layer or group of layers passes L1 and is better than the present spectral loss in L2 by more than 2 SE over the sentences, for `ear` AND for UTMOS22 alone. If more than one passes, take the best L2 for UTMOS22; between layers that differ by under 1 SE take the cheapest. If nothing passes: this idea stops.

## 3. Result of the cheap test: a little better than the spectral loss, and it falls into the same trap (21:18 UTC) [measured, V, n = 20; the two fits n = 10; `layers.py`, `order.py`, all rows in `order.txt`]

| measure | known order | same order as `ear` | minus spectral loss | same order as UTMOS22 | minus spectral loss | the fits against `w574` (source, mouth) |
|---|---|---|---|---|---|---|
| **spectral loss (present)** | 92 (100) % | 84 +- 3 % | | 77 +- 3 % | | -26 %, -27 % (nearer on 10 of 10) |
| convolutions 1 to 5 | 63 to 100 | 70 to 79 | -5 to -14 | 68 to 77 | +1 to -9 | -3 to -8 % |
| **input and layers 1 to 3** | 92 (100) | **86 to 87 +- 3** | **+2 to +3 +- 1** | **80 to 81 +- 3** | **+3 to +4 +- 1** | -10 to -14 % (10 of 10) |
| layers 4 to 12 | 91 (99) | 74 to 81 | -3 to -10 | 67 to 76 | -1 to -10 | -12 to -27 % |

- **Rule L1 had an error of mine.** I put a ring modulator of depth 1 after depth 0.5. All measures, also the spectral loss, say the opposite, and the judge too (`ear` 68 +- 3 for depth 1, 167 +- 2 for depth 0.5: there the level goes to zero 30 times in a second). So this step is not a known order. Without it (number in brackets) the spectral loss and all layers from convolution 4 up have 99 to 100 %. This is a change of the rule after the result; it helps no measure more than another.
- **Decision by the rule: GO for the input and the layers 1 to 3**, because L2 is better by more than 2 SE for `ear` and for UTMOS22. But the gain is small: 3 of 100 pairs.
- The deep layers (4 to 12), where WavLM is a good judge, are WORSE than the spectral loss when they are compared frame by frame. They hear which phone it is, and our phones are already right.
- **L3 is a clear no.** The two fits have `ear` 81 +- 9 (`w574` on the same sentences: `order.txt`), mostly from UTMOS22, and they are NEARER to the recording in every layer, on 10 of 10 sentences.
  So a distance to the recording frame by frame, in spectra or in a speech model, pays for being near and does not hear the damage that the fit adds.

**What a fault like that needs is a measure of the texture of the sound, not of its place.** Second cheap test, rule written 21:18 UTC, before its result:
- `texture` of a layer: all products of two values of the same frame, mean over the sentence (a Gram matrix: which values go together and how strong). It has no time, so another sample of the correct noise costs nothing; it holds the values TOGETHER, so a wrong combination of correct single bands costs (the fault of `k9`). Distance = size of the difference of the two matrices over the size of the matrix of the recording. The same is made for the four log-mel spectra (`spectra`). `spread`: only the mean and the spread of each value.
- It is used for the training if it is better than the spectral loss in L2 by more than 2 SE for `ear` AND UTMOS22, and in L3 both fits are farther than `w574` in the mean. The best L3 is taken; if two are near (1 SE), the cheaper one. If none passes, the training uses the frame distance of section 2 (input to layer 3).

**Result of the texture test (21:24 UTC): rejected by L3** [measured, fits n = 10; `texture.py`, `order-texture.txt`; stopped after 5 folders, because L3 is already decided]. On the same 10 sentences `w574` has `ear` 62 (UTMOS22 97), the fits 81 and 81 (180 and 135).
In all 20 layers and in the spectra the two fits are NEARER to the recording also in texture (-7 to -40 %). Only convolution 1 and 7 are not clear (4 to 5 of 10).
So the judge does not hear "less near to this recording" in the fits. It hears something that no distance to the recording shows, because the gain in nearness is larger than the damage. Such a fault needs a measure WITHOUT the recording: "is this real speech?".

**Third cheap test, rule written 21:25 UTC, before its result: a detector on HuBERT.** A straight line on the mean and the spread of one layer over the sentence, learned from 120 sentences of the training list: recordings against the same sentences said by our networks `w574` and `k8`. It never sees a fit, V, or another network.
- Test on V as before (L2, L3). It passes with the same limits as the texture: L2 better than the spectral loss by more than 2 SE for `ear` and UTMOS22, and both fits farther than `w574` in the mean. Also reported: `near` (distance to the nearest frame of these recordings; no training).
- If it passes, a critic that looks at the layers of HuBERT is the reason for a training (the two critics of `../ctrl/` looked at log-mel patches). It must learn during the training, because a fixed detector is easy to cheat.
- **Independent of this result the frame distance of section 2 (input to layer 3) is trained, because it passed its rule.**

**Result of the detector (21:36 UTC): rejected** [measured, `detect.py`, `order-detect.txt`]. On sentences that it did not learn it separates recordings from our sounds in 99 to 100 % of the cases, in EVERY layer, and the recordings of V have -6 to -12, our networks +7 to +10. But the order among our own sounds is wrong (20 to 76 % as `ear`; the spectral loss 84), and the fits count as MORE real than `w574` in all layers (18 to 20 of 20 pairs).
- So a critic on HuBERT would have an easy life and a useless direction: it finds what all our sounds have in common (an easy mark of our engine), and not what makes one better than another. This explains the two critics of `../ctrl/` that won at once and gave no gain [inferred].
- `near` (nearest real frame): sees the fits as a little worse in layer 2 (19 of 20 pairs), but orders our networks worse than the spectral loss (77 against 84 %).

**Sum of the cheap tests:** of 20 layers x 6 forms of distance nothing hears what the judge hears in the fits. Only the frame distance in the input and the layers 1 to 3 passes its written rule, with a small advantage. So my forecast for the training is small: **-1 +- 2** [inferred].

## 4. The training: rules, written 21:36 UTC, before any result

- **Layer: the input of the transformer** (after the 7 convolutions and the long convolution for the place). Rule of section 2: input, layer 1, 2 and 3 differ by under 1 SE for UTMOS22 (81, 81, 80, 80), so the cheapest.
- **Weight: the size of the gradient of the new part in the network at `k8` is equal to that of the spectral loss** (median of 12 batches, `train5.py --weigh`). The spectral loss keeps its weight 1. No other weight is tried on V.
- Runs: `h0`, `h1` (with the new part), `a0`, `a1` (control), seeds 0 and 1. Start `k8`, 3,000 steps, the data, rates and order of the speech of `k8`; the pair of one seed has the same crops. The speech model hears 2 of the 4 crops of a step. Result = mean of the last weights, no choice by loss.
- **D1 (main).** V + M, 70 texts, from text by the page's code (8 bit), mean of four renders. `h` minus `a`, mean over the two seeds; SE as in `../seeds/stats.py` (texts and seeds; the seed part is the larger of the two estimates). **GOOD** if the mean is under -2 SE and both seeds are negative, fault7 and UTMOS22 are each not higher by more than 2 SE, and the words wrong (two recognisers, render 0) are not over +1 point. **BAD** if over +2 SE. Else **NOT SHOWN**.
- **D2.** Reported, no rule: near6 and near9 apart (they are relatives of the new loss), DNSMOS, `score2.py`, recorded times, held-out spectral loss and HuBERT distance, the largest raw values of the outputs.
- **D3.** Only if GOOD: the better `h` network must be lower than `k8` by more than 2 paired SE on V + M. Then T20 one time.
- Weight measured (21:37 UTC): size of the gradient 10.1 (spectral) and 1.78 (speech model), so **w = 5.7**. The two directions are not the same: cosine 0.3 in one step, 0.2 for the mean of 12.

### A second opinion on the fits: the judge can be wrong here (21:50 UTC) [measured, V, n = 10, `dnsmos.py`, higher is better]

| | DNSMOS signal | overall | P.808 | `ear` (lower is better) |
|---|---|---|---|---|
| recording | 3.50 +- 0.02 | 3.18 +- 0.04 | 4.01 +- 0.07 | |
| `w574` | 3.28 +- 0.03 | 2.90 +- 0.04 | 3.73 +- 0.05 | 62 |
| `fit-src` | 3.25 +- 0.06 | 2.89 +- 0.09 | 3.84 +- 0.05 | 81 |
| `fit-mouth` | 3.24 +- 0.03 | 2.86 +- 0.05 | 3.73 +- 0.05 | 81 |

DNSMOS sees no difference between the fits and `w574`. So "a fit makes the voice worse" is the opinion of UTMOS22 and WavLM only, and every distance to the recording says "better".
It is not known who is right; only a person can say it. If a person prefers the fits, then the judge `ear` is the limit of this work and not the training goal.

**Listening file (27 s): `clips/judge-or-ear.mp3`.** Four sentences of V, each two times, the same mouth, times and pitch; only the voice source is different. Which of the two is more like a person? The key is at the end of this record.

### Next in the queue: `j0`, chance for each phone with a loss that sees all bands together (rule written 23:05 UTC, before any result of any training here)

`k9` failed (+85) with an energy distance on single bands; its record says that the cause can be the single bands. `j0` is the same idea with one repair: the size of a difference is taken over ALL bands of a patch of 80 ms together (`train5j.py --jed 80 --z 8 --tie 1`: 8 random numbers for each phone, two sounds in each step, the noise outputs tied to `k8`). Start `k8`, 3,000 steps, seed 0.
- Test: V, 20 texts, from text, four renders with other random numbers, against `a0`. One seed can only show a large effect: if `j0` is more than 10 worse, the idea is stopped (BAD). If it is lower than `a0` by more than 2 paired SE, a second seed follows. Else NOT SHOWN and stopped.
- Forecast [inferred]: worse, +10 to +40.

## 5. Would reinforcement learning help here? (for the owner)

**Short answer: not for the main training. Perhaps later, for a few yes-or-no choices, and best with your own choices between two sounds.**
- Reinforcement learning tries small changes and keeps those with a higher reward. It is for a result that has no gradient (a robot hand that touches, a game). Our mouth, our source and the speech models all have a gradient: we can calculate directly in which direction each of the 0.3 million values must move. Trying by chance finds the same direction with much more computing time and more error [inferred, general knowledge; not tested here].
- **It does not repair a wrong goal.** The problem today is WHAT we reward. All distances of this record have a gradient, and still they disagree with the judge. A reward from the same judge would find the errors of that judge faster: our `ear` can be cheated (`docs/geckopeach-ear-20261222.md`).
- It is useful when there really is no gradient:
  1. **Words:** "the recogniser wrote the correct word" is yes or no. But the recogniser also has a loss with a gradient, so try that first. Our words are already 99 % right, so there is little to win.
  2. **Judges without a gradient:** a person, or a program that gives only a number. UTMOS22, DNSMOS and WavLM all have a gradient.
  3. **Choices that are not smooth:** release the last T or not, a pause or not, a weak or a full vowel, which of three melodies.
- **The good use: you.** You hear pairs A and B and say which is more like a person. A few hundred answers can train a small reward (one published study used a few hundred pairs for each round), and that reward then sets a few values, for example the voice constants, the melody style and the choices in 3. One warning from the same study: a reward for words alone made the speech monotone (the plan, section 4, has the source).

## 6. Result of D1: GOOD, and much larger than my forecast (01:17 UTC, 2026-12-24) [measured, V + M, n = 70 texts, from text by the page's code, mean of four renders, `stats.py`, `scores-vm.json`]

| | near6 | near9 | fault7 | utmos | **ear** | words wrong |
|---|---|---|---|---|---|---|
| `a0`, `a1` (control, seeds 0, 1) | 36, 36 | 59, 59 | 21, 19 | 30, 31 | **36.5, 36.4** | 0.8, 0.9 % |
| **`h0`, `h1` (with HuBERT)** | 29, 29 | 55, 56 | 10, 9 | 15, 14 | **27.3, 27.0** | 0.5, 0.9 % |
| `h` minus `a`, SE with the seeds | -6.6 +- 0.5 | -3.6 +- 0.7 | -10.5 +- 1.6 | -16.5 +- 1.9 | **-9.3 +- 0.7** | -0.1 |

- Seed 0: -9.2 +- 0.7 (66 of 70 texts lower); seed 1: -9.4 +- 0.7 (67 of 70). The difference is 13 SE, and it is larger than the 5.5 points that a seed alone can make. The two seeds of each kind agree within 0.3, because all four start from `k8`.
- At recorded times (V, n = 20, one render) the same: 48 and 48 against 59 and 58.
- UTMOS22, that is not a relative of the target of HuBERT, gains most. So the gain is not only that of the WavLM family.
- My forecast (-1 +- 2) was wrong. The cheap test had only fits and networks that were all trained with the spectral loss; it could not show what the new gradient does. Its power to say NO was weak.
- Cost: the held-out spectral loss is a little higher (4.61 against 4.55), the HuBERT distance is lower (0.770 against 0.785).


**Choice (01:38 UTC), rule D3:** `h1` (27.0; `h0` 27.3). Against `k8` on the same 70 texts (36.6): about -9.6, over 2 SE. Now T20, one time, for `h0`, `h1`, `a0`, `a1` and `k8` together; no choice follows from it.

### The independent checks (D2) [measured, V + M, n = 70, render 0, paired]

- **DNSMOS (no speech model in it) agrees:** `h` minus `a`: signal +0.055 +- 0.007 (58 of 70 texts better), overall +0.067 +- 0.009 (60 of 70), P.808 +0.074 +- 0.010 (57 of 70); each seed the same. This is about a fifth of the way from `k8` to the recordings.
- `k8` itself has 36.6 on these texts, the same as the control: 3,000 more steps with the old loss give nothing.
- `score2.py`: PASS for all five; all direct measures are inside the range of people. One of them moved: regular over irregular voice at 2.5 to 7 kHz from +2.4 to -1.8 dB (people +0.8, range -6.8 to 8.4).
- Error of the spectrum, level and spread by phone class: no difference over 0.1 dB in the error. Movement in vowels 0.93 of the man (`a` 0.89). Before a release it is 2 dB more quiet, and the release is a little steeper (P T K 23.3 dB, `a` 21.2, the man 25.8).

**What changed in the sound: more breath in the voice, from 1.5 to 7 kHz, and at 2.5 to 4 kHz MORE THAN THE MAN HAS** [measured, `voicing.py`, V, recorded times, n = 20]:

| | 700-1500 Hz | 1500-2500 | **2500-4000** | 4000-7000 |
|---|---|---|---|---|
| irregular part minus the man, `a1` | -4.8 +- 0.3 | -4.1 | -4.2 +- 0.4 | -3.5 |
| **irregular part minus the man, `h1`** | -3.5 +- 0.3 | -2.2 | **+4.1 +- 0.5** | -0.1 |
| regular part minus the man, `a1` / `h1` | +0.5 / +0.6 | +1.1 / +1.3 | +2.3 / -0.3 | -0.9 / -2.7 |

The old voice had too much buzz (pulses) and too little breath at 2.5 to 4 kHz; the new one has the correct size of the pulses and 4 dB too much breath there. Four judges like this. **A person can hear it as a hoarse or breathy voice; nobody has listened.** So a test follows: is the gain only this breath?

**One note about the conditions of T20 (02:12 UTC):** at 02:05:47 I merged master, which has a new page code (timing `p3`, level input). `h0`, `h1`, `a0`, `a1` were made before it, `k8` not yet. So `k8` is made by a copy of the code before the merge (check: `a1` made again by the copy, 20 of 20 the same bytes).

### For the page: rule, 02:12 UTC, before any sound with the new page code

The page has changed today: it is now `J1` (`k8` trained again with a level input) with new timing (`../join2`). Question: is `h1` in this page code (its level input does not exist, so that input is not used) better than the live voice? V + M, four renders, the same rule as D1: `ear` lower by more than 2 paired SE, fault7 and UTMOS22 not worse, words not more than +1 point. If yes, `h1` goes into `data/net-man2.bin` of THIS branch. If not, no export.

## 7. T20, one time (02:15 UTC) [measured, n = 20, from text, mean of four renders, `scores-t20.json`]

| | near6 | near9 | fault7 | utmos | **ear** | words wrong of 202 (two recognisers) |
|---|---|---|---|---|---|---|
| `k8` | 32 | 45 | 28 | 26 | **32.7** | 0.7 % |
| `a0`, `a1` (control) | 32, 32 | 45, 45 | 28, 27 | 27, 26 | **32.9, 32.5** | 1.0, 0.5 % |
| **`h0`, `h1`** | 28, 28 | 44, 43 | 19, 17 | 12, 9 | **25.7, 24.2** | 0.0, 0.0 % |

- `h` minus `a`: **-7.7 +- 1.3** with the seeds in the SE (5.8 SE; seed 0 -7.2, 19 of 20 lower; seed 1 -8.3, 20 of 20). All four parts are lower.
- **D3: `h1` minus `k8`: -9.4 +- 0.8 on V + M (67 of 70), -8.5 +- 1.0 on T20 (19 of 20).** Rule met.
- The result on T20 agrees with V + M. T20 was scored in earlier work too, so it is not fully fresh; no choice was made on it here.

## 8. Is the gain only more breath? NO (02:24 UTC) [measured, V, n = 20, recorded times, one render, `mixnoise.py`, `voicing.py`]

| sound | near6 | near9 | fault7 | utmos | ear | DNSMOS overall | irregular part 2.5-4 kHz minus the man |
|---|---|---|---|---|---|---|---|
| `a1` | 39 | 56 | 39 | 96 | 58 | 2.86 | -4.2 dB |
| `a1` with the noise outputs of `h1` | 39 | 56 | 39 | 94 | 57 | 2.87 | +0.7 |
| **`h1` with the noise outputs of `a1`** | 34 | 53 | 34 | 74 | **49** | 2.92 | **-4.2** |
| `h1` | 34 | 54 | 25 | 77 | 48 | 2.93 | +4.1 |

- With the breath of the old network the new one keeps its gain (49 against 58). The breath alone gives nothing. So the judges do not reward the added breath, and it is not the trick behind the gain. It helps only fault7 (34 to 25).
- The 4 dB too much breath at 2.5 to 4 kHz is a side effect. It is inside the range of people, but it is a fault against this man. A next training can hold it with a loss on the regular and irregular part; the ear does not lose by this (row 3).
- The outputs of the network do not go to their limits: the 95 % size of the raw outputs is within 12 % of the control for 22 of 29 outputs. It is larger for `Rd` (shape of the pulse, 4.2 to 6.7), `asp` (2.8 to 3.8), `hf` (0.7 to 1.5) and a little for `fr`, `fout`, `db` and the last one (all under 1.8). The largest of all is 8.9 (control 8.5, `k8` 8.4).

## 9. In the code of the page: rule met (02:47 UTC) [measured, V + M, n = 70, mean of four renders, `scores-page.json`]

| | near6 | near9 | fault7 | utmos | **ear** | words wrong of 570 |
|---|---|---|---|---|---|---|
| live voice (`J1`, level input) | 36 | 59 | 16 | 36 | **36.8** | 0.7 % |
| **`h1` in the same page code** | 30 | 57 | 7 | 21 | **28.7** | 0.8 % |
| `h1` minus live, paired | -6.2 +- 0.5 | -2.1 +- 0.8 | -9.3 +- 1.5 | -14.8 +- 1.6 | **-8.1 +- 0.7** (65 of 70 lower) | +0.1 +- 0.3 |

- One network of each kind here, but the size is far over what a seed makes, and `h0` and `h1` agree.
- `h1` has no level input. In `../join2` this input gave `ear` -0.9 +- 0.4 and +0.07 dB of level spread, so little is lost.
- Loudness and peaks: largest peak 0.88 at the gain of the page (live 0.87), median level 0.3 dB lower.
- So `data/net-man2.bin` of **this branch** = `nets/h1.pkl` in 8 bits (335,440 bytes; the sound of 20 texts is the same bytes as with the scored file), and the version of the files in `src/net-player.js` is `?v=20261224b`. **Not live.**

**DNSMOS on the page voices** (V + M, render 0): overall 2.78 +- 0.03 (live) and 2.82 +- 0.03 (`h1`), P.808 3.69 and 3.78. `score2.py`: PASS for both; pitch speed, vowel levels and phone lengths the same (19.2 semitones/s, 3.2 dB, 0.36).

**Page tests with `h1` (02:50 to 02:59 UTC):** `net-text-test` 223 runs, 0 failed; `prosody-test`, `number-test` (20,395 checks), `check.mjs`: passed (one known fault of the girl, no change); `same.mjs` and `same-song.mjs` against master: all present voices the same bytes; `net-page-check`: all passed (first sound 0.1 to 0.45 s after the press, no gap, audio thread 22 % of real time); `stress.mjs`: 0 failed. No phone was tested.

### Where the gain is [measured, V, recorded times, n = 20, `swapg.py`]

Network of `h1` with the voice constants (equaliser, noise spectra, pulse shapes) of `a1`: 75. Network of `a1` with the constants of `h1`: 95. Together: `h1` 48, `a1` 58. So the two changed together; no simple filter gives this gain. The largest part is the brighter band: the regular part at 2.5 to 4 kHz was 2.3 dB too loud and is now correct, at 4 to 7 kHz it is now 2.7 dB too weak.

## 10. Limits, and what was not done

1. **No person has listened.** The judge can be wrong: on fits of one sentence (section 3) it disagreed with every distance.
2. Two seeds, but one start (`k8`), one speaker, one weight (5.7), one layer. A stronger weight, more layers and more steps: not tested. The HuBERT distance on V was lowest at 500 steps and then level, so more steps with the same setting may give little [inferred].
3. The gain does not repair the smooth voice: movement in vowels 0.93 of the man (0.89 before), change from period to period and vowel levels are the same.
4. **`j0` (random numbers for each phone, energy distance over whole patches, section 4) was NOT run.** I stopped it after its start to finish the checks of the network that works. The code is in `train5j.py`; a short run of 120 steps works. The rule in section 4 is still open.
5. The cheap test (section 3) did not forecast the size of the gain. A test with networks that all come from one loss cannot show what a new loss does. The training itself (70 minutes for one run) was the better test.

**Key of `clips/judge-or-ear.mp3`** (network = `w574`; fit = the same mouth with the source fitted to the recording): b0118 network, fit; b0120 fit, network; b0127 network, fit; b0132 fit, network. In the mean of 10 sentences the judge prefers the network (62 against 81).
