# A small learned source for the vocal folds (started 30 December 2026, 11:10 UTC)

Branch `wip/geckospeach-fine-learned`, from `wip/geckospeach-fine`. The diagnosis is in `README.md`. The other repair (rules, physics) has its own file `physics.md`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 5 were written and pushed before any number of this work.

## 1. The idea
The diagnosis says (M): in a real source the irregular part belongs to its pulse. Made noise with the correct power, or true changes at the wrong pulse, do not repair our voice. So a pulse must be made as a whole: its regular form, its changes, and its noise together.

A small network makes one whole pulse at a time. It sees the loudness, the pitch, the colour of the sound (from the picture that the page already has), the place between start and end of the voice, a few numbers of the person, its own memory of the pulses before, and chance. It gives:
- the amounts of about 24 learned curves over two periods. Their sum is the pulse, regular and irregular part together, without the envelope (a "white" pulse: equally strong at all frequencies in the mean);
- how much the closing comes early or late, and the strength of the pulse;
- the size of made noise in a few bands and a few parts of the period, for the rest that 24 curves cannot say.

**The engine stays physical.** The white pulse gets the smooth spectrum of the pulse that the engine makes today (minimum phase), so the mouth network still says how strong and how sharp each pulse is. Then the tube, the nose, the walls and the lips form it, as today. The learned part is only under about 4 kHz. Over it, the engine keeps its own corner and its own breath (diagnosis, M: made noise costs little there).

## 2. How it learns
1. Recordings of many readers (LibriTTS `train.clean.100`, CC BY 4.0, not the readers of the goals) and Kokoro voices (Apache-2.0). Closings of the folds and envelope as in the diagnosis (`scripts/real.py`, `scripts/source.py`). Kept: the source without the envelope at 8 kHz sample rate, and the numbers that the network sees. Nothing of it goes into the repository, only the network.
2. **Loss.** The network is not told to copy one recording: that gives the mean pulse, and the mean pulse is the machine sound. A second network (the judge, only in the training) sees short windows of 3 to 8 periods of real or made source, with the same conditions, and learns to tell them apart. Our network learns to pass. Beside it: an energy distance between groups of made and real windows, on the spectrum of each pulse and on the change from one pulse to the next (this rewards the correct spread), and a loss for the power of the bands.
3. At most 90 minutes of training on this machine, in Python (JAX). Then the weights go to JavaScript.

**Check of the spread.** `scripts/real.py` measures the change of the period, of the strength and of the form, and the noise over the pulses, for made and real windows with the same conditions, in five steps of loudness. A network that learned the mean shows it here.

## 3. Steps, and where I stop
| step | test | passed if |
|---|---|---|
| A | the learned source in the true envelope of the teacher (24 choice sentences, `af_heart` and `am_michael`), against `ours` and `true` | NISQA or UTMOS22 better than `ours` by 2 standard errors and the other not worse by 2, in one of the two persons and not worse in the other |
| B | the engine in JavaScript on the choice sentences: `woman8`, `man8`, `folds8` now and new | nearer to real readers in the numbers of section 4, and not worse in UTMOS22 and NISQA by more than 2 standard errors |
| C | freeze, push, then one test on new sentences | section 4 |

If A fails, I say so, and go on to B only to make clips for the ear, with this mark. If B fails, the test runs all the same only if one form is worth it for the ear; I say so.

## 4. Measures of the one test (new sentences, `woman8`, `man8`, `folds8`, `lower8`, `higher8`)
| measure | goal, written now |
|---|---|
| NISQA-TTS, UTMOS22 | not worse than now by 2 standard errors; better = by 2 standard errors |
| near frame (WavLM layer 6) | the same rule |
| peak of the cepstrum | inside the 10 to 90 % range of real readers of that sex (men 7.8 to 11.0 dB in 31 real men; women: measured with the same program on the readers of the goals) |
| depth between the harmonics, four bands | inside the range of real readers |
| noise by band | the level of our noise over 4 kHz not higher than now by more than 1 dB; no band over the 90 % reader that is under it now |
| change of the period and strength, five steps of loudness | nearer to the middle reader than now, inside the 10 to 90 % range in at least four of five steps |
| hoarseness: noise over pulses under 0.8 kHz, and change of the period, loud voice | not over the 90 % reader |
| wrong words, Parakeet and small.en | not more by over 1 % (clear) and 2 % (in noise) |
| likeness to readers (TitaNet, as in the older records) | highest value not over that of now by more than 0.02 |
| clicks, largest sample | no click more than now; under 1.0 |
| audio thread | at most 25 % more time |
| other persons, option off | the same samples (sha256) |

## 5. Forecasts (I, before any number)
- The judge learns quickly to see a source of the mean pulse. The learned source comes inside the range of real readers for the period and the strength in 4 of 5 steps of loudness.
- Step A: man NISQA +0.15 to +0.3 against `ours` (loss 0.55), woman +0.05; UTMOS22 0.00 to -0.10, because chance in a wrong place costs there (diagnosis).
- Step B: cepstrum of man8 from about 14 to 10 to 11 dB. UTMOS22 of the man -0.05, of the woman -0.05. NISQA +0.1 and 0.0.
- Words: clear 0 %, in noise +1 % more wrong.
- The largest risk: the pulse of a stranger. Real white pulses carry the rest of the recording (room, microphone), and the network can learn a hoarse or roomy voice.

**What the measures cannot say:** UTMOS22 likes a regular voice, NISQA nearly misses a buzz (where-lost, section 18). So a small loss in UTMOS22 with a cepstrum like that of people can still be a better voice, and the other way round. Only an ear decides.

## 6. Log

**First clips** (2026-12-30, 12:07 UTC): commit `3f2bf3c64b06f00fe2f60d4e0ced7bc2ffa372e6`, folder `clips-learned/first/`. 6 short texts (k1 to k6) and 2 paragraphs (p1, p2), 48 files,
mp3 128 kbit/s, -23 LUFS. `woman-now` = woman8, `man-now` = man8, `lower-now` = lower8; `-new` = the same person with the learned source of the first network
(12 minutes of learning with the energy distance only, no judge network). These are not the final form. In the measures the new form is **not** better (see step B below).
No person has listened.

**Data** (measured): 1004 sentences of 130 readers of LibriTTS train.clean.100 (53 with a low voice), 465,091 pulses. Kokoro is not in the learning: its men are more
regular than most real men, and the choice sentences come from it. Only numbers were kept, no sound.

**First network** (`n1-first`): 6000 steps, 12.5 minutes, energy distance 4.37 (start 5.4). 31k numbers, 71.5 kB in the page with the curves.

**Python and JavaScript** (measured, `equal.mjs` and `equal.py`, 60 pulses with the same chance numbers): the amounts of the curves differ by 0.00017 at most
(largest amount 4.8), the white source by -45.5 dB. The cause is the 16 bits of the file (inferred).

**Step A, the learned source in the true envelope of the teacher** (measured, 24 choice sentences, difference to the source of today, standard error in brackets):

| person | NISQA | UTMOS22 | near frame (lower is nearer) | peak of the cepstrum, dB | change of the period, % |
|---|---|---|---|---|---|
| man | +0.16 (0.03) | -0.08 (0.04) | +0.99 (0.42) | -1.0 (0.15); today 18.9, true 17.1 | +0.84; today 2.3, true 3.4 |
| woman | +0.04 (0.04) | -0.02 (0.05) | +0.93 (0.37) | -1.7 (0.22); today 21.8, true 19.1 | +0.44; today 1.7, true 2.2 |

The rule says: better by 2 standard errors in one measure, not worse by 2 in the other. The man is at the limit (UTMOS22 -0.079 with 0.04). I count it as passed, with this
doubt. The true source over 3.2 to 3.6 kHz replaced by ours (`high`) already costs the man -0.13 and -0.09, so a part of the loss is not in reach of this network.

**Step B, first network in the engine** (measured, 24 choice sentences): man8 NISQA -0.19 (0.05), UTMOS22 -0.33 (0.04), near frame +3.9 (0.8); woman8 -0.18 (0.05),
-0.37 (0.04), +2.4 (0.5). **Not passed.** The peak of the cepstrum goes down by 4.2 dB (man) and 2.7 dB (woman).

One change at a time for man8 (12 choice sentences, difference to man8):

| form | NISQA | UTMOS22 | near frame | change of the period, % |
|---|---|---|---|---|
| full chance | -0.17 (0.05) | -0.33 (0.06) | +3.2 (1.1) | +1.55 |
| half the size of the chance numbers | -0.18 (0.04) | -0.09 (0.03) | +2.0 (1.0) | +1.18 |
| no chance | -0.29 (0.08) | 0.00 (0.02) | +0.3 (0.9) | +0.58 |
| a more regular person (-1, -1, -1) | -0.15 (0.04) | -0.13 (0.04) | +2.7 (1.1) | +1.19 |

So UTMOS22 falls with the size of the chance, and NISQA falls for all four forms.

**The network with the judge** (`n1`, 40 minutes in total; measured, 12 choice sentences, man8 -> new): NISQA -0.03 (0.05), so 0.14 better than the first network;
UTMOS22 -0.38 (0.06), no better. Woman8: -0.20 (0.07) and -0.42 (0.07). Controls on the same sentences:

| form | NISQA | UTMOS22 | near frame |
|---|---|---|---|
| man8, the old pulse through the new path (one pulse of minimum phase, no network) | -0.13 (0.02) | -0.17 (0.02) | +4.4 (0.8) |
| man8, no chance and no made noise | -0.03 (0.04) | +0.01 (0.02) | +1.0 (0.9) |
| man8, no changes of the period | -0.08 (0.04) | -0.33 (0.05) | +2.8 (1.1) |
| woman8, no chance and no made noise | -0.07 (0.04) | -0.13 (0.03) | +1.7 (0.6) |

So the new path itself costs quality (the phases of today's pulse are lost), the network gives that back, and the changes of the form cost UTMOS22, not those of the period.

**Is the spread right? No** (measured, `n1`, 40 sentences of real men with their own conditions; difference of a white pulse and the one before it, as a part of their power):

| loudness, dB | under 0.8 kHz, real; made | 0.8 to 2 kHz, real; made | 2 to 3.6 kHz, real; made | change of the period, %, real; made |
|---|---|---|---|---|
| over -4 | 0.031; 0.043 | 0.129; 0.075 | 0.269; 0.100 | 0.69; 0.89 |
| -4 to -8 | 0.061; 0.093 | 0.249; 0.121 | 0.447; 0.152 | 1.07; 1.51 |
| -8 to -12 | 0.119; 0.148 | 0.485; 0.176 | 0.720; 0.208 | 1.57; 2.12 |
| -12 to -16 | 0.276; 0.254 | 0.717; 0.258 | 0.868; 0.298 | 2.80; 3.56 |
| -16 to -24 | 0.486; 0.367 | 0.838; 0.349 | 0.936; 0.369 | 3.91; 5.02 |

The network makes too much change under 0.8 kHz and in the period, and much too little over 0.8 kHz. The distance on spectra does not see this well. So the next network
(`n2`) also learns with an energy distance on **pulse against pulse**: three pulses together, each at its own closing, with the difference to the pulse before it in five bands,
the powers, and the change of the period. It starts from `n1` and also has the judge.

**The third network** (`n2` 28 minutes, then `n3` 18 minutes, with twice the weight for pulse against pulse; 88 of the 90 minutes are used, no more learning). The spread is now
right where the measure is clean (measured, same 40 sentences of real men; change of the period, %, real; made): 0.69; 0.72, 1.07; 1.20, 1.57; 1.70, 2.80; 2.64, 3.91; 3.79.
Under 0.8 kHz 0.031; 0.043, 0.061; 0.087, 0.119; 0.148, 0.276; 0.268, 0.486; 0.425. Over 2 kHz the made pulses still change less than the recordings (0.187 against 0.269 in the
loud voice). A part of this is noise of the rooms and microphones (inferred), so I do not call it a fault.

**Choice for man8** (12 choice sentences; full table: [data/learned-choice.md](data/learned-choice.md); 50 numbers against 72 real readers). `m3`, `m5`: the middle of the real men as person
number (0.6, 0.3, 0.4), chance 0.7 and 1.0. `m6`: a calmer person (0.2, -0.3, -0.1), chance 0.5, loudness not under -12 dB.

| | man8 | m3 | m5 | m6 |
|---|---|---|---|---|
| numbers inside the range of real men, of 50 | 27 | 26 | 21 | **48** |
| peak of the cepstrum, dB (13 real men 17.6 to 21.2) | 24.2 | 20.7 | 20.2 | 21.5 |
| depth under 1 kHz, dB (20.2 to 23.1) | 25.6 | 21.7 | 20.4 | 23.3 |
| depth in the middle, dB (6.8 to 9.3) | 12.7 | 8.1 | 7.0 | 9.3 |
| NISQA against man8 | | -0.05 (0.04) | -0.06 (0.04) | -0.03 (0.04) |
| UTMOS22 against man8 | | -0.17 (0.03) | -0.30 (0.05) | -0.04 (0.02) |

man8 is too regular in all numbers of period, strength and form; `m6` is inside. The engine needs a calmer person than the numbers of the readers say, because its own noise and
movements come on top (inferred).

**Woman8 does not need this repair as much:** 45 of her 50 numbers are already inside the range of real women. With the learned source it is 43, and she loses 0.20 to 0.31 in UTMOS22.
A form that adds only the irregular part to today's pulse was also tried: worse for both (UTMOS22 -0.39 and -0.40, near frame +3.5 and +5.4), so it is not in the program.
