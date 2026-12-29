# The repairs of the vocal folds in the engine (29 December 2026)

Branch: `wip/geckospeach-folds-engine`. Before this: `../folds-20261229/README.md` (branch `wip/geckospeach-folds`), the trial with class `FoldVoice`, form F.
**Off by default. No person has listened to it.** The machine judges are only a check, they do not decide. All numbers here are measured, if the text does not say otherwise.

## What to hear
The sound lab has a new slider "Vocal folds": today / repair 1 / repairs 1 and 2 (letter `k` in the code). When the branch is on `master`:
https://danbri.github.io/glitchcan-minigam/geckopeach/lab.html?s=G1k1 and https://danbri.github.io/glitchcan-minigam/geckopeach/lab.html?s=G1k2 ("Before" = the homepage).

## What it is
- **Repair 1, the first harmonic.** Five stored curves make the pulse. A polynomial chooses their sizes from the period. At pitch 0.8 the periods are longer than in the training, and the first harmonic went away. Now the polynomial gets the period of his own pitch: period x min(1, pitch). At pitch 1 and more, repair 1 changes nothing.
- **Repair 2, the closing, the breath and the hiss.** The curves end at harmonic 24 (about 2.2 kHz at pitch 0.8). Four changes:
  1. A **corner** in each period, with harmonics 25 to 200, sizes 1 / k^2. It replaces the LF part (1.6 % of the energy of man 3; it never closes).
  2. The breath **beats** with the period, by the curves measured in a man, strongest at the corner.
  3. The breath of a voiced sound gets the level of a man, and its error with the pitch is taken back.
  4. The hiss of a voiced sound goes away when the mouth is open (one half at 0.1 cm2).

**Different from form F of the trial.** F had an LF train through a filter of 257 values, with a strength and a time set by hand for pitch 0.8. The harmonics 12 to 24 of the curves of man 3 already have a corner at 0.059 of the period before the marked closing, at all pitches from 0.6 to 1.4 (0.65 ms at 91 Hz: the time set by hand in F). Its strength x (period / his period)^1.5 gives the strength set by hand at 0.8 (2.0) and at 1 (1.4). So the place and the strength now come from the curves of each voice, and no number is set for one pitch. Left out: the change of Rd in the first and last periods (at most 0.6 dB in the trial) and the random change from pulse to pulse.

## Where
| file | what |
|---|---|
| `src/folds.js` | new: `foldPeriod`, `cornersOf`, `FoldRepair` |
| `src/control-voice.js`, `src/net-voice.js`, `src/net-player.js` | `score(text, { repair })` or `NetVoice.repair` |
| `geckospeach.js`, `geckospeach-core.js` | the same in the compact engine (class `Closing`): `create({ repair })` or `score(text, { repair })` |
| `lab.html`, `src/lab-settings.js` | the slider |

## Checks (results/)
- **Off = today:** `scripts/same.mjs` against `origin/master`, both engines, man 3, woman 2, man 2: 51 cases, 8,203,520 samples, **0 different**.
- **Two engines equal:** `tools/compact-check.mjs`, also with the repairs: 128 cases, 0 faults, largest difference -136 dB.
- **Many settings:** `scripts/stress.mjs`: 72 random cases (rate 0.6 to 1.6, pitch 0.6 to 1.4, physics). All values finite. Peaks: man 3 0.38 (today 0.36), woman 2 1.30 (today 1.28; the limiter of the player is after this), man 2 0.75 (0.61).
- **Whispers, S SH F TH P T K HH, starts, ends, sample rates:** `scripts/edges.mjs`: unvoiced sounds within 0.7 dB of today; start and end move by less than 5 ms; no new click; 24, 44.1, 48 and 96 kHz agree within 0.5 dB.
- **Singing** uses the older engine (`src/geckopeach.js`), which has no repair. `tools/song-check.mjs` passes. The network voices do not sing.
- The npm package builds and its tests pass; it stays without the repairs.

## Processor time
| | today | repair 1 | repairs 1 and 2 |
|---|---|---|---|
| audio thread of Chromium, compact engine, part of real time | 0.190 | 0.187 | 0.208 (+9 %) |
| Node, ms for 1 s of sound, best of 7: compact / src | 163 / 181 | 160 / 175 | 171 / 189 |
| Chromium, the same loop, median of 7: compact / src | 242 / 236 | 232 / 235 | 255 / 255 |

The machine was busy with other work, so an absolute number is uncertain by about 15 %; the three were measured in turn. A phone is not tested.

## Balance at each pitch
Man 3, vowels, dB against the voice under 1 kHz (`scripts/balance.py`, `results/balance.json`):

| pitch | voice 2.5-4.5 kHz today -> 1+2 | noise 1-2.5 kHz | noise 2.5-4.5 kHz | noise 4.5-7.5 kHz |
|---|---|---|---|---|
| 0.6 | -31.8 -> -18.5 | -25.1 -> -29.8 | -20.1 -> -24.3 | -32.2 -> -38.6 |
| 0.8 | -27.6 -> -19.1 | -29.5 -> -30.4 | -23.9 -> -24.2 | -34.0 -> -39.1 |
| 1.0 | -24.6 -> -19.6 | -33.3 -> -31.6 | -26.8 -> -24.5 | -34.6 -> -39.2 |
| 1.2 | -21.8 -> -20.5 | -36.0 -> -32.2 | -28.0 -> -24.6 | -35.0 -> -39.3 |
| 1.4 | -19.9 -> -19.3 | -37.2 -> -32.2 | -28.4 -> -24.1 | -34.8 -> -39.1 |

Today the voice at the top falls by 12 dB and the noise rises by 8 to 12 dB when the pitch goes from 1.4 to 0.6. With repair 2 both stay within 2.4 dB. Reason of the noise: the network makes more breath (`hf`, `n3`) for longer periods; `hf` x pitch^1.7 and `n3` x pitch^0.9 take it back. In sounds without voice the network does not do this much (`hf` +0.7 dB at 0.8, `n3` 0), so there nothing is changed.

## Machine judges (24 texts f1 to f24, rate 1.3, pitch 0.8; `results/judge-repair-*.txt`)
| | today | repair 1 | repairs 1 and 2 |
|---|---|---|---|
| `ear` x 100 (lower = nearer to people, +-3) | 39 | 33 | 26 |
| UTMOS22 fault (0 = best, +-0.05) | 0.63 | 0.48 | 0.23 |
| regular over irregular voice 2.5-7 kHz, dB (people -1.6) | -3.6 | -3.8 | -1.6 |
| words wrong of 779 (79 texts), Whisper small.en / Parakeet | 3 / 4 | 7 / 4 | 6 / 6 |

More words are wrong with the repairs (+0.3 % +-0.2 and +-0.3): not a sure difference. Most of the new ones are "there's" for "there is"; one is a real error: "Did you" for "Could you" (k2, repair 2). Transcripts: `results/words.txt`.

Form F had `ear` 26 and UTMOS 0.21. These judges gave good marks before to sounds that the owner called a robot.

## The default of the homepage: prepared, not applied
`patches/default-repair-1.patch` and `patches/default-repair-2.patch`: four files, five lines. After the owner listened and chose: `git am geckopeach/research/folds-engine-20261229/patches/default-repair-2.patch` (or `-1`), then `tools/compact-check.mjs`, `tools/lab-check.mjs`, `tools/home-check.mjs`.
Tested in a copy with each patch: `lab-check` passes with both; `home-check` passes with patch 2 (with patch 1 not run by the author; it passes, see the independent check).
An older code of the lab without the letter `k` then means the new voice; `k0` gives the voice of before. The npm package is not changed by the patch.

## Training form (for a later arm)
`patches/training.patch` for `wip/geckospeach-ci` at 67d03f4d8 (**not pushed there**; `git apply --check` passes): `r3net/net3.py` gets `corner()`, `beats()`, `withcorner()`; `ci/sound/train.py` gets the arms `folds` (control + the new pulse) and `foldsp` (the same + the goal of `period`); `export-net.py` writes the three learned constants (place, period, power); `ci/sound/folds-test.py` is the test.
- Without the new constants the engine is as before (the new code runs only with `g['co']`; the arms of today do not have it).
- JAX against the browser: corner -83 dB, breath -137 dB (error against signal).
- Loss of 3 fixed crops of bdl in 30 steps: today 4.358 -> 3.040, new pulse **4.413 -> 3.060**. It falls, all gradients are finite. The spectral loss alone does **not** prefer the new pulse. So the arm needs `period`, which looks inside the period, or a listener: that is why `foldsp` is there (not tested: if it helps).
- `train.py ... foldsp 0 --steps 8` with the real data (ten persons, HuBERT): runs, nothing is not finite, 7.0 GB, state and `net-man3.bin` written. 1.0 s for a step of 3 crops against 0.9.
- `patches/page-trained.patch` lets the page read the three constants. Tested with the 8-step network. To hear such a network, `ci/clips.mjs` must speak with `repair: 2`, and this branch must be in `wip/geckospeach-ci` first.

## Independent check (another agent, 29 December 2026)
All measured, on this branch against `origin/master` c1a5ac9aa.
- **Off = today**, wider: 67 texts, both engines, man 3, woman 2, man 2, random rate 0.6 to 1.6 and pitch 0.6 to 1.4, sample rates 24, 44.1 and 48 kHz, both readings, one third with the physics: 268 cases, 37,770,880 samples, **0 different**. Ten songs (5 voices of the older engine): the same bytes.
- **On:** 66 texts x 3 voices x repair 1 and 2: all values finite. Clicks (1 ms pieces against the 25 ms round them; a step of 0.02 put into a vowel is found): man 3 and woman 2 none, man 2 with repair 2 has 4 (one more reason not to use it for him).
- **Loudness** (K-weighted, man 3, 2 texts): at pitch 0.8 repair 1 is +0.3 to +0.4 dB and repairs 1 and 2 are +0.4 to +0.6 dB louder than today; at 0.6 up to +1.2 dB; at 1 and more 0.1 dB or less. Small, but a listener can like the louder one more. Woman 2 gets up to 3.3 dB louder (repair 1, low pitch, one text; not in the lab).
- `lab-check`, `home-check`, `details-check`, `compact-check`, `edges.mjs` and the test of the npm package pass; `home-check` passes also with `default-repair-1.patch`.
- Repaired: `stress.mjs` printed the clicks but did not fail on them, and its limit for the peak (1.3) was just over the measured 1.30. Now both limits are against today. A comment in `geckospeach-core.js` said that `flow` is 0 to 1; with repair 2 it goes to 2.5.

## Open
- The owner has not listened. An iPhone and Safari are not tested.
- **Man 2:** his LF part has real energy, and repair 2 removes it: 1 to 2.5 kHz changes by about 3 dB. Repair 2 is made for man 3 and woman 2; do not use it for man 2.
- Voice over 4.5 kHz falls from -37 dB (pitch 0.6 to 1) to -41 dB at pitch 1.4; the harmonics stop at 200, and the filter of the microphone is dark there.
- The curves of the breath over the period come from one man; they are used for woman 2 too.
- The weak part of man 3 is still the way from text to the sound (`ci/sound/HEAR.md`). This repair changes the source only.
