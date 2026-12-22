# Geckopeach: the replacement test (2026-12-21)

Question: which part of the signal costs intelligibility, and which part costs naturalness? Is the naturalness gap
prosody or timbre? Method: put parts of a real recording into the engine render ("fix"), and parts of the engine
render into the recording ("break"), and judge each hybrid. Nothing in `geckopeach/src/` changed.

- Tools: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/swap.py (hybrids and judges),
  https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/swap-render.mjs (two more engine renders),
  https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/swap-table.py (tables)
- Results: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/swap-20261221
  (`table.md` has the conditions with all judges, `README.md` explains the names; `scores.jsonl.gz` has each score and transcript)

## 1. Short answer (measured, 50 CMU ARCTIC bdl sentences, 490 words, man voice at master 92546e23)

1. **The gap is timbre, not prosody.** "Timbre" here is the spectral envelope and its movement in time. With the real
   envelope the engine loses its complete word-error gap, also when it keeps its own excitation: 14.6 % to 1.4 %
   (three-judge mean; the recording has 1.2 %). For naturalness (UTMOS22, all signals through WORLD), the real
   envelope makes 0.64 +- 0.04 of the gap of 0.73, and real timing and f0 make 0.10 +- 0.02 (mean of the two orders
   of replacement): 87 % timbre, 13 % prosody.
2. **Real prosody makes the engine LESS natural (-0.26 +- 0.04) but makes real timbre MORE natural (+0.45 +- 0.02).**
   The interaction is +0.70 +- 0.04, as large as the gap. The same sign change occurs for the loudness contour: the
   real contour lowers the engine by 0.22 +- 0.03, but it raises a real spectral shape by 0.64 (interaction
   +0.87 +- 0.04). This is a measured reason why one-knob steps towards real speech gave worse scores: a real part
   is a gain only when the parts that go with it are also real.
3. **Only the spectrum below 2.5 kHz matters for the words.** The real envelope below 2.5 kHz closes 102 % of the
   word-error gap and 49 % of the UTMOS22 gap. The real envelope above 2.5 kHz closes nothing (-2 % and -5 %).
4. **The phone boundaries matter more than the phone centres.** Real frames within 30 ms of a boundary (65 % of the
   time) close 88 % of the word-error gap; the centres (35 % of the time) close 34 %. In equal time (35 %), the
   frames within 15 ms of a boundary close 67 % and the centres 34 %. The reverse test agrees: engine transitions put
   7.2 points of errors into the recording, engine centres 1.3.
5. **Phone classes, by share of the word-error gap closed:** vowels 59 %, stops and affricates 40 % (the closure alone
   36 %), /l r w y/ 28 %, nasals 15 %, fricatives and /h/ 12 %. Per unit of time, stops and /l r w y/ (about 2.2 %
   of the gap for each 1 % of the time) come before vowels and nasals (about 1.5 %) and fricatives (0.7 %).
6. **No single class makes the engine more natural.** One at a time, vowels give +0.04, /l r w y/ -0.21, nasals -0.10.
   Together (all sonorants) they give +0.54 +- 0.03, which is 54 % of the gap. All obstruents and pauses
   together give -0.17.
7. **The engine's transitions are late and irregular, and this alone costs about a third of the errors.** The engine's
   own frames, moved in time by at most 60 ms to match the recording, gain 3.4 +- 1.3 points (31 %) and +0.10 +- 0.02
   UTMOS22. The release from a consonant into a vowel is 9 to 14 ms late after stops, /l r w y/ and nasals. A second
   human speaker, measured the same way, is 0 to 1 ms late.

## 2. Method

- Sentences: the first 50 bdl sentences with six or more words, all in the lexicon (a0001 to a0060; `ref.json`), phone
  times and f0 from `tools/ceiling-ref.py`. B is the engine at the recorded phone times and f0. Ap is the engine at its
  own (rule) timing and f0, on the same phrased text.
- Analysis and synthesis: WORLD (Harvest and StoneMask f0, CheapTrick envelope, D4C aperiodicity), 16 kHz, 5 ms frames.
  A frame is envelope, aperiodicity and voicing. Class hybrids move whole frames. Band hybrids move the envelope only,
  with 200 Hz ramps. Joins in time are linear ramps of 15 ms in the log envelope. f0 is always the recording's, unless
  the condition says other.
- Level: one gain for each sentence and signal, so that the median energy of the vowel frames is equal. The relative
  level of the other classes stays as the source has it, so a class hybrid also moves the level of that class.
- **WORLD controls:** the recording through WORLD keeps its word errors (1.4 %) but loses 0.58 UTMOS22 (4.37 to 3.78).
  The engine through WORLD goes from 3.27 to 2.80. So the WORLD tables compare only with the WORLD controls.
- **Second method, no vocoder ("filter"):** the raw waveform goes through a zero-phase, time-varying filter with the
  gain (other envelope / own envelope). The excitation stays the original one. The excitation keeps some of the
  original's detail, so this method shows smaller effects in the break direction.
- **Human control ("hum"):** the frames of a second US man (CMU ARCTIC `rms`, same sentences), moved to bdl's phone
  times, go into the bdl recording. This shows the cost of a mixture of two voices, with no engine in it. UTMOS22
  falls also for this mixture (vowels -0.58, transitions -0.72), so a raw "break" number for UTMOS22 is mostly the
  cost of the mixture. Use the difference engine - human (section 4). Word errors do not have this problem: a second
  human's frames cost 0.1 to 1.0 points.
- Judges: Parakeet-TDT, HuBERT large, Moonshine base ("three-judge mean"), clean, on all WORLD hybrids; Whisper small.en
  on 16 conditions; UTMOS22; and the CTC loss of the correct text from HuBERT large (nats for each character).
  SE: paired bootstrap over the 50 sentences.
- The CTC loss was NOT less noisy than the word error rate here. Gap / SE for the engine against the recording through
  WORLD: CTC loss 4.3, HuBERT WER 4.6, Moonshine WER 6.7, three-judge WER 6.6. The recording itself has a loss of 0.50,
  and a few names and long tails make most of the variance. The loss and the WER give the same order of conditions.

## 3. Prosody or timbre?

UTMOS22 and three-judge WER; all through WORLD. In brackets: SE of the difference to the recording through WORLD.

| envelope | timing | f0 | UTMOS22 | WER % |
|---|---|---|---|---|
| real | real | real | 3.78 | 1.4 |
| real | real | rule | 3.69 (0.02) | 1.4 (0.1) |
| real | rule | real | 3.26 (0.03) | 4.6 (0.7) |
| real | rule | rule | 3.34 (0.02) | 4.1 (0.7) |
| engine | real | real | 2.80 (0.03) | 12.4 (1.7) |
| engine | real | rule | 2.94 | 13.5 |
| engine | rule | real | 2.88 | 12.1 |
| engine | rule | rule | 3.05 | 13.6 |
| rms (second human) | real | real | 3.55 (0.03) | 1.8 (0.4) |

- The rule f0 is good: on real timbre it costs 0.09 +- 0.02 UTMOS22 and no words.
- The rule timing costs 0.45 to 0.53 on real timbre. This includes the damage of the stretch of real frames. A uniform
  stretch to the same total length costs only 0.11 +- 0.02 and no words, so the overall slow rate is not the problem;
  the pattern of durations between phones (with the stretch artefact, which we cannot separate) costs 0.34 +- 0.03.
- Raw signals: recording 4.37, engine at its own prosody 3.51, engine at bdl's prosody 3.27.

**The excitation is a second, smaller cause for naturalness, not for words.** With the same real envelope and f0:
real excitation 4.37, WORLD pulses and noise with real aperiodicity 3.78, with engine aperiodicity 3.58, the engine's
own excitation 3.28. So the engine's excitation is 0.30 +- 0.04 under WORLD's simple pulses. Part of this can be the
mismatch between the engine's voicing times and the real envelope; this test does not separate the two.
In the filter method, the engine's envelope on the real excitation gives 2.92 and the second human's envelope 3.61.

## 4. Ranked tables

Fix (engine + real part, WORLD) and break (recording + engine part, WORLD). "Closed" is the share of the gap between the
engine (12.4 %, 2.80) and the recording (1.4 %, 3.78). The last column is break(engine) - break(second human), the
UTMOS22 damage that is the engine's and not the mixture's.

| part made real | share of time | WER gap closed | WER change, points | UTMOS22 change | reverse: errors added to the recording, points | reverse: UTMOS22, engine - human donor |
|---|---|---|---|---|---|---|
| envelope, all | 100 % | 102 % | -11.2 +- 1.6 | +0.78 +- 0.04 | +9.8 +- 1.6 | -0.84 +- 0.04 |
| envelope under 2.5 kHz | 100 % | 102 % | -11.2 +- 1.6 | +0.48 +- 0.03 | +9.5 +- 1.5 | not run |
| spectral shape, engine loudness | 100 % | 99 % | -10.9 +- 1.6 | +0.14 +- 0.03 | +12.0 +- 1.6 | not run |
| within 30 ms of a boundary | 65 % | 88 % | -9.7 +- 1.6 | -0.05 +- 0.04 | +7.2 +- 1.2 | -0.82 +- 0.04 |
| the same, under 2.5 kHz only | 65 % | 85 % | -9.3 +- 1.5 | -0.23 +- 0.04 | +7.0 +- 1.0 | not run |
| all sonorants | 60 % | 80 % | -8.8 +- 1.4 | +0.54 +- 0.03 | +5.2 +- 1.1 | not run |
| more than 15 ms from a boundary | 65 % | 77 % | -8.4 +- 1.6 | -0.37 +- 0.04 | +3.6 +- 1.0 | -0.68 +- 0.04 |
| within 15 ms of a boundary | 35 % | 67 % | -7.4 +- 1.3 | -0.60 +- 0.05 | +2.6 +- 0.7 | -0.62 +- 0.04 |
| vowels | 38 % | 59 % | -6.5 +- 1.4 | +0.04 +- 0.03 | +2.6 +- 0.8 | -0.67 +- 0.04 |
| envelope 1-2.5 kHz | 100 % | 57 % | -6.3 +- 1.6 | -0.07 +- 0.02 | +1.5 +- 0.6 | not run |
| envelope under 1 kHz | 100 % | 56 % | -6.2 +- 1.3 | +0.17 +- 0.03 | +1.4 +- 0.5 | not run |
| all obstruents and pauses | 40 % | 52 % | -5.8 +- 1.3 | -0.17 +- 0.03 | +2.2 +- 0.5 | not run |
| stops and affricates | 18 % | 40 % | -4.4 +- 1.2 | -0.10 +- 0.02 | +1.7 +- 0.5 | -0.08 +- 0.03 |
| the closures of these | 8.5 % | 36 % | -3.9 +- 1.0 | -0.05 +- 0.01 | +0.3 +- 0.3 | not run |
| the releases of these | 9.4 % | 20 % | -2.2 +- 0.9 | -0.06 +- 0.02 | +0.3 +- 0.3 | not run |
| more than 30 ms from a boundary | 35 % | 34 % | -3.7 +- 1.5 | -0.56 +- 0.03 | +1.3 +- 0.6 | -0.21 +- 0.03 |
| local timing only (engine frames) | 100 % | 31 % | -3.4 +- 1.3 | +0.10 +- 0.02 | +0.4 +- 0.5 | not run |
| /l r w y/ | 13 % | 28 % | -3.1 +- 1.1 | -0.21 +- 0.03 | +0.7 +- 0.4 | -0.27 +- 0.03 |
| nasals | 10 % | 15 % | -1.7 +- 0.9 | -0.10 +- 0.02 | +0.2 +- 0.3 | -0.09 +- 0.02 |
| fricatives and /h/ | 18 % | 12 % | -1.4 +- 1.1 | -0.13 +- 0.03 | +0.5 +- 0.3 | -0.12 +- 0.02 |
| pauses and sentence ends | 4 % | 9 % | -1.0 +- 0.9 | 0.00 +- 0.01 | -0.1 +- 0.1 | not run |
| long-term mean spectrum | 100 % | 6 % | -0.7 +- 0.9 | -0.05 +- 0.01 | -0.1 +- 0.1 | not run |
| envelope over 5 kHz | 100 % | 4 % | -0.4 +- 1.2 | +0.01 +- 0.01 | -0.1 +- 0.2 | not run |
| loudness contour only | 100 % | -2 % | +0.3 +- 1.1 | -0.22 +- 0.03 | +0.3 +- 0.3 | not run |
| envelope 2.5-5 kHz | 100 % | -6 % | +0.7 +- 1.0 | -0.11 +- 0.02 | +0.1 +- 0.2 | not run |

The real aperiodicity and voicing on the engine envelope: -1.2 +- 0.8 points, -0.09 +- 0.02 UTMOS22.
The shares do not add up to 100 % because the parts overlap and interact.

Check with all four judges (Whisper small.en added; `table-whisper.md`), WER %, with the share of the gap closed on the mean. The order
of the bands, boundaries and classes stays the same. The judges agree least on stops (Parakeet 68 %, Whisper 18 %).

| condition | four-judge mean | Parakeet | Whisper small.en | Moonshine | HuBERT |
|---|---|---|---|---|---|
| recording through WORLD | 1.3 | 0.6 | 1.0 | 1.4 | 2.0 |
| engine through WORLD | 12.3 | 6.3 | 12.2 | 18.2 | 12.7 |
| real envelope | 1.1 (101 %) | 0.6 | 1.0 | 0.8 | 2.0 |
| real within 30 ms of a boundary | 2.5 (89 %) | 1.2 | 2.0 | 3.5 | 3.3 |
| real vowels | 5.7 (60 %) | 2.4 | 4.9 | 9.0 | 6.3 |
| real 1-2.5 kHz | 5.9 (58 %) | 1.6 | 5.3 | 8.8 | 8.0 |
| real under 1 kHz | 6.4 (54 %) | 2.4 | 6.9 | 10.0 | 6.1 |
| real stops and affricates | 8.6 (34 %) | 2.4 | 10.2 | 13.1 | 8.6 |
| local timing only | 9.0 (30 %) | 4.3 | 9.2 | 13.1 | 9.6 |
| real /l r w y/ | 9.3 (28 %) | 3.9 | 9.4 | 14.5 | 9.4 |
| real nasals | 10.6 (16 %) | 4.7 | 10.2 | 16.7 | 10.6 |
| real fricatives and /h/ | 10.7 (15 %) | 5.3 | 9.6 | 17.6 | 10.2 |
| real 2.5-5 kHz | 12.7 (-3 %) | 6.9 | 11.6 | 20.4 | 11.8 |
| real envelope, rule timing and f0 | 3.8 | 2.0 | 2.7 | 7.1 | 3.3 |

The filter method gives the same order for the words (base: raw engine B, 14.6 %): all 98 % closed, within 30 ms of a
boundary 79 %, under 1 kHz 54 %. For the other classes only Parakeet and HuBERT ran with this method (`table-filter.md`).

## 5. What is different in the engine's envelope? (measured, B against bdl and the second human)

| measure | bdl | rms | engine B |
|---|---|---|---|
| spectral contrast in vowels, 500-1000 Hz (dB RMS around a 625 Hz mean) | 4.8 | 4.5 | 3.7 |
| the same in /l r w y/ | 5.1 | 4.9 | 3.5 |
| the same in nasals, under 500 Hz | 4.5 | 4.4 | 2.6 |
| change for each 5 ms in /l r w y/, under 500 Hz (dB) | 1.8 | 1.5 | 0.9 |
| change for each 5 ms in nasals, under 500 Hz (dB) | 1.2 | 1.2 | 0.5 |
| SD of the vowel level from vowel to vowel (dB) | 4.5 | 4.5 | 2.5 |
| correlation of that level with bdl | 1 | 0.72 | 0.44 |
| level fall from the first phone to the last (dB) | 5.3 | 4.4 | -0.3 |
| mean lag of the engine's edges, nasal to vowel (ms) | 0 | 1 | 14 |
| the same, stop to vowel; /l r w y/ to vowel (ms) | 0 | 1; 1 | 9; 9 |
| SD of the lag over all boundaries (ms) | 0 | 8 | 14 |
| level after the last phone (dB, vowels = 0) | -48 | -39 | -27 |

- The contrast between peaks and valleys at 500-1000 Hz in the engine's vowels (3.7 dB) is the contrast of the recording
  after a 200 Hz blur (3.7 dB). That blur alone costs the recording 0.39 +- 0.02 UTMOS22 and no words. A blur in time
  (30 ms) costs 0.31 +- 0.02; 60 ms costs 1.17. So UTMOS22 hears formant sharpness and fast movement.
- More contrast by itself is not the cure: a scale of the engine's deviations to the real SD in each band changed
  nothing (-0.6 +- 0.7 points, +0.01). The movement must be the right movement.
- bdl has 10 dB more energy than the engine at 2.5-4 kHz in vowels, but so has bdl against rms (11 dB). This is the
  speaker, not a fault. A fit to one speaker's spectrum spends effort there and gains no words.
- Gain rules on the raw engine, at its own prosody: a 5 dB fall over the sentence gives +0.04 +- 0.01 UTMOS22 and
  -0.1 +- 0.5 points; a fade to silence in pauses and at the end gives -0.03 and 0.0. No large effect.

## 6. What this says about the project (inferred from the measurements)

1. The project is on track for words in one sense: the engine's f0 rules, source and upper spectrum are not what
   costs words. All of the word gap is in how the envelope below 2.5 kHz moves, mostly near the boundaries.
2. The one-knob method cannot find the way to a natural voice from here. The large gains are interactions (+0.70,
   +0.87, +0.81 UTMOS22); each part alone is flat or negative. Change groups of knobs together, and accept or refuse
   the group.
3. The best group is the sonorants together: F1 and F2 movement, F1 bandwidth and level, and the release timing from
   consonants into vowels, in vowels, /l r w y/ and nasals at the same time. The ceiling of that group is 80 % of the
   word gap and 54 % of the naturalness gap (WORLD scale).
4. Do not fit all bands and all frames to a speaker. Weight the loss to 0-2.5 kHz and to the frames near boundaries, and
   allow a local time shift, because a late edge gives a large spectral distance that a frame-level fit then
   "repairs" with a wrong articulation. (The time shift as the cause of the bad copy-synthesis results is a
   hypothesis; it was not tested.)
5. Do not spend more on pitch contours, on the spectrum above 2.5 kHz or on the long-term spectrum until this is done.
   After it, prosody becomes worth +0.45, and the source up to about 0.3 or more.

## 7. Limits

- One speaker and one engine voice (man). The engine ran at bdl's timing for the class tests, which is faster than its
  own rate (B is 3 +- 1.9 points worse than Ap raw). Part of the transition cost can be undershoot at this rate. The engine's
  slow-rate gestures compressed onto bdl's times gain 1.4 +- 1.3 points, so that part is not proven.
- 50 sentences: a difference under about 2.5 points of WER is not proven.
- UTMOS22 is one predictor. It is sensitive to mixtures of two voices, so its small negative numbers for single classes
  show inconsistency, not a wrong class. No listening test was made.
- PocketSphinx phone times with no hand check. A boundary error moves some of the "centre" into the "edge".
- WORLD replaces the excitation, so period-to-period detail (jitter, shimmer, LF pulse shape) is not in the WORLD tests.
- "Stop closure" is found from the largest rise in energy over 1 kHz in the recording.
- Not run: the telephone band, a second engine voice (slt against the woman), Whisper on all conditions, wav2vec 2.0 on
  all conditions (13 to 20 sentences only for the first set), and Moonshine on the filter method's single classes.

## 8. How to run again

    python3 -I geckopeach/tools/ceiling-ref.py <bdl.parquet> <dir> --n 50
    python3 -I geckopeach/tools/ceiling-ref.py <rms.parquet> <rmsdir> --n 60      # the human control donor
    for c in A Bt B; do node geckopeach/tools/ceiling.mjs render <dir> $c; done
    node geckopeach/tools/swap-render.mjs <dir>
    python3 -I geckopeach/tools/swap.py prep <dir> --donor <rmsdir>
    python3 -I geckopeach/tools/swap.py score <dir> out.jsonl --donor <rmsdir> --judges ctc,parakeet-tdt,moonshine-base,utmos22 [--conds second]
    python3 -I geckopeach/tools/swap-table.py out.jsonl --out <resultdir>

Cost: analysis 10 s for each sentence; for each clip about 0.4 s (Moonshine), 0.7 s (Parakeet, UTMOS22), 1.6 s (HuBERT)
and 3 to 6 s (Whisper) on one core. `swap.py wav` writes hybrids for listening (do not commit them: they contain
the recordings).
