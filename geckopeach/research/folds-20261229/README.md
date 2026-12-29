# The model of the folds of man 3 (29 December 2026)

Question: does the source of man 3 (the pulse of the vocal folds and the breath) explain "Robot, Robot"? What is the smallest physical repair?
Branch: https://github.com/danbri/glitchcan-minigam/tree/wip/geckospeach-folds/geckopeach/research/folds-20261229
Marks: **[m]** measured here, **[r]** read (in a source or in an older record), **[i]** inferred, **[nt]** not tested. **No person has listened to anything here.** "The man" is always `bdl` of CMU ARCTIC, one real person. Man 3 is a mix of several ARCTIC speakers (details page: "no copy of one person"), so a small difference to bdl is not a fault; the large differences below are. The page and the engine files are not changed.

## 1. Short result

1. **The record is right.** The LF formula gives 1.6 % of the energy of the pulse of man 3, five stored curves give 96.5 % (the rest is the product of the two). The return phase is at its lower limit, 0.200. The LF pulse closes after the end of its period in 100 % of the voiced periods; for 92.9 % the engine finds no solution and uses a limit value (this is the "92 %" of the record). [m]
2. **A new fault, and it is large: the page speaks at pitch 0.8, and there the first harmonic of the pulse falls away.** In vowels of 80 to 90 Hz the level of harmonic 1 minus harmonic 2 (H1-H2) is -11.6 dB in man 3. The real man has -6.1 dB at this pitch, and -1.2 dB at his usual pitch. The cause is one term of one formula: the size of the stored curves is a polynomial of the length of the period, and at pitch 0.8 this length is at or over the edge of the recordings (90 % of the periods of bdl are between 100 and 163 Hz; man 3 speaks at 91 Hz in the median). When only this one number is changed, the fault goes away. [m] I did not check the pitch range of the other speakers in the mix. [nt]
3. **Over 2.5 kHz man 3 has no closure of the folds.** The curves have 24 harmonics; at 88 Hz they stop at 2.1 kHz. At the moment of closure the regular sound at 2.5 to 4.5 kHz is 16.6 dB too weak, and the breath is flat over the period; in the man both are strongest at the closure and then fall by 14 to 19 dB (regular) and 7 dB (breath). [m]
4. **The pulse is not constant.** From text, the change of the pulse from period to period is as large as in the man under 2.5 kHz. "A constant pulse" is not the fault of man 3. [m]
5. **Trial** (same tube, times, pitch; only the pulse, the breath and the hiss change; no training): the faults 2 and 3 become much smaller, and the words do not get worse. See section 5. **Whether it sounds better: only the owner can say.**

## 2. What the listener gets for one pulse

![Pulses](pulses.png)

The picture shows the same periods of the same sentences in the recording of the man (CMU ARCTIC `bdl`), in the engine fitted to this recording, and in man 3 at the times of the recording. "From the sound" = inverse filtering with known closures (quasi-closed phase method). I looked at it.

How the pulse of man 3 is made:

- `lfShape(Rd, returnPhase 0.2)` calculates an LF pulse. The network gives Rd 1.8 to 2.6 (median 2.19). For these values the closure Te is at 1.26 of the period (median). That is not possible in a real larynx: the pulse is not finished when the next one starts.
- The engine cuts the pulse at the end of the period. So the LF part (orange) never closes. It is a small wave that stops at a constant value and then **jumps** to the start of the next pulse. The largest step is at 0.36 of the period *after* the closure, in 100 % of the periods. This is a small click at the wrong time. [m]
- All the rest is a sum of five stored curves, each with 24 harmonics. They give a good pulse with a sharp closure, but only up to 24 x the pitch: 2.8 kHz at 115 Hz, 2.1 kHz at 88 Hz.

| voiced periods | man 3 from text | man 3 at the times of the man | engine fitted to the man | new net of the CI (leg 21) |
|---|---|---|---|---|
| number | 8,161 | 1,329 | 1,345 | 1,270 |
| return phase (limit 0.2) | 0.200 | 0.200 | 0.202 | 0.200 |
| Rd, 5 / 50 / 95 % | 1.83 / 2.19 / 2.62 | 1.80 / 2.21 / 2.63 | 0.42 / 2.02 / 2.68 | 2.10 / 2.35 / 2.66 |
| closure Te, part of the period, median | 1.256 | 1.259 | 1.221 | 1.282 |
| closes after the end of the period | 100 % | 100 % | 66 % | 100 % |
| no solution, limit value used | 92.9 % | 92.1 % | 54.9 % | 99.0 % |
| energy: LF / curves / product | 1.6 / 96.5 / 1.9 % | 1.2 / 97.3 / 1.6 % | 1.5 / 94.2 / 4.3 % | 0.1 / 99.6 / 0.3 % |

[m], `results/verify.json`. The training copy of the engine and the browser engine give the same LF pulse for the same values (difference -67 dB). So this is not a fault of the copy: the training moved the LF part out of the way. In the new CI net the LF part is 0.1 %.

**From the sound** the pulse of man 3 at the pitch of the recording is near to that of the man under 2.5 kHz. Over 2.5 kHz (last row of the picture) the man has a burst at each closure; man 3 has almost even noise.

Check of the method: inverse filtering of the sound of man 3 finds his known pulse with a correlation of 0.92; for the fitted engine 0.56 to 0.62. So one period of the inverse filter is not exact; the medians are better. [m]

## 3. Is the pulse constant?

Change from one pulse to the next, medians. "Shape": energy of the part that is new, dB (higher = more change).

| | man, 60 sentences | man 3 from text (page values) |
|---|---|---|
| shape, start / middle / end of a voiced part, dB | -12.4 / -17.1 / -15.0 | -13.0 / -16.7 / -15.6 |
| period, start / middle / end, % | 1.9 / 0.8 / 1.3 | 1.9 / 1.5 / 1.7 |
| level, start / middle / end, dB | 0.96 / 0.37 / 0.57 | 1.55 / 0.50 / 0.79 |
| H1-H2, start / middle / end, dB | 0.8 / 0.2 / 0.4 | **2.8 / 1.1 / 1.5** |
| sound 1 to 2.5 kHz, dB | -4.5 | -3.3 |
| sound 2.5 to 4.5 kHz, dB (0 = nothing in common) | -3.6 | **0.0** |

[m], `results/text.json`, 38 texts.

- At the *times of the man* man 3 changes a little less than the man (shape -18.5 against -15.5 dB, 8 sentences, `results/measure.json`). From text this difference is gone.
- H1-H2 changes four times too much. This is again the polynomial: at the edge of its range each small change of the period changes the first harmonic.
- Over 2.5 kHz two neighbour periods of man 3 have nothing in common: it is noise, not voice.
- The pulse of man 3 is a fixed function of three numbers (Rd, level, period). At the times of the man, level and pitch explain 74 % of NAQ (the form of the pulse); in the man they explain 37 %. So the voice quality has no life of its own: no word is more pressed or more breathy than its level and pitch say. [m] Only training can add this. [i]

**Sources.** A too regular source as a cause of unnatural sound:
- According to PubMed, Klatt and Klatt 1990 ([DOI](https://doi.org/10.1121/1.398894)): breathiness changes much inside a sentence, more at unstressed syllables, at the end and beside voiceless consonants; "deviations from perfect periodicity may be important aspects of naturalness in synthesis". The level of the first harmonic goes up with the open part of the period; breath noise is the most important cue of a breathy voice. [r, abstract]
- Hermes 1991, "Synthesis of breathy vowels" (https://research.tue.nl/en/publications/synthesis-of-breathy-vowels-some-research-methods/): noise in time with the pulses becomes one sound with the voice; even noise is heard as a second source. [r, abstract]. **This is exactly the state of man 3 over 2.5 kHz.** [i]
- Drugman, Wilfart, Dutoit (https://arxiv.org/abs/2001.00842): pulse train under a limit frequency, over it noise with an envelope in time with the pulse. [r, abstract]
- Skoglund and Kleijn 2000 ([DOI](https://doi.org/10.1109/89.848218)): how well one hears noise in voiced speech depends on its place in the period and on the pitch. [r, only a part of the abstract]
- Raitio and others 2011 (https://research.aalto.fi/en/publications/utilizing-glottal-source-pulse-library-for-generating-improved-ex/): many real pulses in place of one. [r, only a summary]
- Older records of this project agree: `../natural-20261222/device/README.md`, sections 6 to 8. [r]

## 4. The largest differences to a person, in order

| | man | man 3 today (page values) | difference |
|---|---|---|---|
| regular sound 2.5 to 4.5 kHz at the closure, dB | -11.3 | -27.9 | **-16.6** |
| regular sound 4.5 to 7.5 kHz at the closure, dB | -31.1 | -41.4 | **-10.3** |
| harmonic 1 of the pulse, vowels of 80 to 100 Hz, dB | -7.2 | -13.2 | **-6.0** |
| H1-H2 at 80 to 90 Hz, dB (the man at his own middle pitch: -1.2) | -6.1 | -11.6 | **-5.5** |
| breath 2.5 to 4.5 kHz: closure minus middle of the period, dB | +6.9 | -0.7 | **-7.6** |
| shape change from pulse to pulse, dB | -17.1 | -16.7 | +0.4 |

[m] Which one the ear hears most: **not tested**. My order for a listening test: (a) the first harmonic, because it is a fault of the whole voice at the value that the page uses, and it needs no training; (b) the closure and the breath over 2.5 kHz. [i]

A man with a naturally lower voice does not have a weaker first harmonic only because he is lower. bdl at 85 Hz is at the bottom of his range (creaky ends of sentences). The page wants the first, not the second. [i]

Low pitch in the net, inside the engine (no inverse filter), H1-H2:

| pitch of the page | 1.2 | 1.0 | 0.9 | 0.8 | 0.7 |
|---|---|---|---|---|---|
| man 3 today, dB | +1.2 | -3.4 | -7.1 | **-9.9** | -9.1 |
| man 3, curves of the natural period | -4.2 | -3.4 | -2.9 | -2.4 | -2.1 |
| CI net leg 21 today | +3.3 | -2.0 | -6.7 | **-6.8** | -4.4 |
| CI net, curves of the natural period | -3.3 | -2.0 | -1.7 | -1.1 | -0.7 |

[m] `results/pitch.txt`. The new CI net has the same fault, a little smaller. With the change the quality of the voice stays nearly the same when the reader moves the pitch down. For a pitch factor over 1 the period is inside the recordings, so there I propose no change: use min(1, pitch factor). [i]

## 5. The repair and the first trial

`scripts/folds.mjs` (class `FoldVoice`, 4 small changes over `ControlVoice`):

1. **Natural period** (`natural=0.8`): the polynomial of the stored curves gets period x pitch factor of the page, thus the period that the man himself would have. The pulses stay at the same times. Lower voice = longer folds with the same movement, not the same folds at the bottom of their range.
2. **A legal LF closure over the curves** (`form=curves hf=2 lead=0.65`): an LF pulse that always closes inside its period (return phase 1; closure + 3 time constants <= 1). A linear-phase high-pass at 24.5 x the median pitch keeps only the part that the curves do not have. Its closing speed Ee is the closing speed of the curves in the same period. Rd follows rules of the man: median 0.93 (= NAQ / 0.11, Fant), -2.8 % for each dB, +6 % for each semitone, +7.5 % at the start and +8 % at the end of a voiced part. The old LF part with its jump goes away.
3. **Breath in time** (`breath=1.6 high=4`): the two noise bands and the breath follow a curve over the period, measured in the man: strongest at the closure.
4. **Hiss only at a narrow place** (`air=0.1`): in a voiced sound with an open mouth the air is slow and makes no hiss. Man 3 has much even hiss in vowels.

Tried and not kept: change from pulse to pulse (`wander`, form CBW): not necessary, and H1-H2 changes too much. One legal LF pulse for the whole band with a fixed filter (form L): it closes and has a correct H1-H2, but at the times of the man it is worse at 2.5 to 4.5 kHz (error 4.7 dB, today 3.6) and it loses the learned shape of the pulse; it needs training.

CPU of the sound in Node on this busy machine: today 17 to 18 % of one core, repair 22.1 %. It runs in real time. [m]

![Before and after](after.png)

### Table, 38 texts at the values of the page (rate 1.3, pitch 0.8)

`today`; `N` = change 1 only; `CB` = changes 2 to 4 (hf 1.4, lead 0.45); **`F` = all four (hf 2, lead 0.65 ms, for the page pitch)**; `L` = one LF pulse for all.

| | man | today | N | CB | **F** | L |
|---|---|---|---|---|---|---|
| H1-H2, vowels of 80 to 90 Hz, dB | -6.1 (usual pitch -1.2) | -11.6 | -4.4 | -13.6 | -4.6 | -4.8 |
| H1-H2, all vowels, median, dB | -1.3 | -9.2 | -2.9 | -11.3 | -3.1 | -4.4 |
| H1-H2 step from pulse to pulse, dB | 0.24 | 1.09 | 0.68 | 1.46 | 0.76 | 0.36 |
| NAQ median | 0.099 | 0.091 | 0.107 | 0.090 | 0.104 | 0.134 |
| regular 2.5-4.5 kHz at the closure, dB | -11.3 | -27.9 | -28.4 | -17.6 | -13.2 | -16.3 |
| regular 4.5-7.5 kHz at the closure, dB | -31.1 | -41.4 | -41.3 | -37.4 | -33.9 | -37.1 |
| breath 2.5-4.5 kHz, first tenth minus 0.5-0.6 of the period, dB | +6.9 | -0.7 | -0.6 | +2.8 | +3.1 | +3.8 |
| breath 4.5-7.5 kHz, the same, dB | +11.1 | -0.6 | -0.6 | +3.1 | +3.9 | +3.4 |
| what two neighbour periods share, 2.5-4.5 kHz, dB (0 = nothing) | -3.6 | 0.0 | 0.0 | -0.5 | -1.3 | -0.6 |
| shape change, middle, dB | -17.1 | -16.7 | -18.1 | -16.9 | -18.7 | -18.9 |
| words wrong of 779: Whisper small.en / Parakeet | . | 4 / 1 | 3 / 1 | 0 / 0 | **2 / 0** | 6 / 3 |
| UTMOS22 fault (0 = the best; texts f1 to f24, +-0.06) | . | 0.52 | 0.33 | 0.38 | **0.21** | 0.47 |

[m] `results/text.json`, `results/text2.json`, `results/text3.json`, `results/lowpitch.txt`, `results/words-all.txt`. `hf` and `lead` of F were chosen on t1 to t4 and k1 to k4, which are 8 of these 38 texts.

**What gets worse or stays wrong:** form L gets more words wrong and a worse `ear`. In N and F the change of the shape from pulse to pulse becomes about 1.6 dB smaller than in the man. The breath at the very closure is still 2.5 dB too weak and its top comes 0.1 of a period late. The regular burst at 2.5 to 4.5 kHz falls too fast: 7 dB too weak at 0.2 to 0.4 of the period (the damping of the tube there is too large, or the closure of the curves comes before the LF closure [i]). Breath at 1 to 2.5 kHz is 5 dB too strong at 0.2 to 0.4 of the period, in all forms.

At the times of the man, four sentences not used for the choice of the values (`results/heldout.txt`), mean error over the period in the bands 1-2.5 / 2.5-4.5 / 4.5-7.5 kHz, dB: today regular 1.8 / 3.6 / 4.4, breath 1.7 / 3.9 / 3.4; changes 2 to 4: regular 1.9 / 2.1 / 1.4, breath 1.6 / 3.0 / 2.1; the engine fitted to each sentence: 1.2 / 2.4 / 2.5 and 0.8 / 1.8 / 2.5.

Peaks 0.42 to 0.53, no value that is not finite, no larger clicks than today, closures identical in all forms. [m]

**Machine judges** (`results/score2.txt`, `../controller-20261223/measure2/score2.py`; 24 texts f1 to f24, not used to choose a value): `ear` x 100 (lower = nearer to people) today 34, N 27, CB 31, **F 26**, L 42 (all +- 2 to 3). Nearly all of the gain is in UTMOS22, paired with today: N -0.18 +- 0.01 (better in 24 of 24); F -0.30 +- 0.03 (better in 24 of 24); CB -0.14 +- 0.02 (better in 22 of 24); L -0.05 +- 0.04 (better in 11 of 24). The two WavLM distances do not change. All forms get PASS, **today too, and the owner heard today's voice as a robot**. So these judges do not decide. [m]

Two other values are at the edge of people in every form and do not come from the pulse: slow level changes at 15 to 80 Hz (z about +3) and too little spread of the phone lengths (z about -2.6). They can also be a part of "robot". [m, i]

### Clips

MP3, 64 kbit/s, all at -20 LUFS: `clips/today`, `clips/N`, `clips/CB`, `clips/F`, `clips/L`; sentences t1 to t4, k1 to k4, p1, f1. WAV (48 kHz): `clips/wav/`, t1 and k1 for today, N, F. The other WAV files: `bash scripts/texts.sh <folder>` makes them again (about 8 minutes; it needs `match-text.json` only for L and makes it itself).

Listen first to today, N, F of k1:
- https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-folds/geckopeach/research/folds-20261229/clips/today/k1.mp3
- https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-folds/geckopeach/research/folds-20261229/clips/N/k1.mp3
- https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-folds/geckopeach/research/folds-20261229/clips/F/k1.mp3

## 6. How to put it into the engine and the training

1. **Now, no training:** give `shapeWeights` (`src/net-voice.js`, call in `NetScore.next`) the period x min(1, pitch factor of the reader). This is one argument. The value 1 leaves the sound as it is. The network itself still gets the low pitch as input (level, tube, Rd); I did not change that. **The exact change is in `natural-period.patch`** (`geckospeach.js` of the page and `src/`; from the repository root: `git apply`). I put it in for a test and took it out again: the weights of the page change at pitch 0.8 and are the same as before at 1.0 and 1.2; in `src/` the same calculation agrees with `folds.mjs` to 3e-7. `tools/compact-check.mjs` then reports a fault at a pitch under 1, because it makes its `NetScore` without the new last argument: give it `Math.min(1, pitch)` there. The changed line in `src/net-player.js` was not run, and no other check of the page was run. [m]
2. **In the training copy** (`r3net/net3.py engine3`): `scripts/trainpulse.py` has the legal pulse in JAX. Against the browser class: error -48 dB, correlation 0.99999 (2 sentences). Values and gradients are finite for all Rd 0.3 to 2.7 and return times x 0.2 to 2; latest closure 0.968 of the period. Replace the old LF term by `foldpulse(...)`. Start from the values of the man (`START`): five constants for one voice.
3. Then let the network give Rd (the output exists). Target from the recordings: NAQ / 0.11, only in periods with a good inverse filter. Limits 0.4 to 2.4.
4. Loss: energy of the regular and irregular part in 5 bands and 10 parts of the period (`cellloss` in net3.py). [r] Without this loss the training has no reason to use the closure: this is probably how the LF part went to 2 %. [i]
5. Learn the two curves of the breath over the period (`gates`) with the same loss, and the area limit of the hiss.
6. **Pitch in the training:** the polynomial must not run outside its data. Either change 1, or limit the period to the 2 to 98 % range of the recordings.
7. A two-mass or body-cover model (tension, pressure, area of the glottis, reaction of the tube) is the later step. It can give changes of quality at onsets and ends without a rule, but it needs a search for values for each voice and small time steps. Not built, not tested. The faults above do not need it. [i]

## 7. Faults and not tested

- The renders use the tables of times `prosody-man3.json`; the page may use another table, so its melody can be a little different.
- No person has listened. No loudspeaker or room.
- One man (bdl). A second man as a range: not done.
- H1-H2 and NAQ come from inverse filtering (order 18, 50 Hz high-pass); at low pitch this is less exact. The fall of the first harmonic is also in the pulse inside the engine, with no inverse filter (section 4).
- `hf`, `lead`, `breath`, `high`, `air` were chosen by hand on 4 sentences at the times of the man, `hf` and `lead` of F on 8 sentences at the pitch of the page.
- The sound of the CI net with the changes, and other pitch factors than 0.8 in the full form F: not rendered, only the pulse was measured.
- The man for 80 to 100 Hz: few periods, mostly at the ends of sentences.
- Words wrong are so few (0 to 6 of 779) that the differences between the forms are not significant.

## 8. Files

`scripts/`: `dump.mjs` (pulse of the engine, parts apart), `verify.py`, `src.py` (inverse filter), `measure.py`, `measuretext.py`, `lowpitch.py`, `pitch.py`, `picture.py`, `picture2.py`, `folds.mjs` (the trial), `tune.py`, `match.py`, `texts.sh`, `trainpulse.py`, `eqdump.mjs`. The recordings and the fits are in a folder outside the repository (`/home/user/wt-diff-dl`); `verify`, `measure`, `tune` and `picture` need it.
