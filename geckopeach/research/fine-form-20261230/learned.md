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
