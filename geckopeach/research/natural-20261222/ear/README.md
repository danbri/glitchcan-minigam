# Ear: a training signal that hears what the owner hears (2026-12-22)

Branch: `wip/geckopeach-ear`. This part (sections 1 to 3) was pushed before the first score. Results come after it.

## 1. Ground truth

The owner's words (2026-12-22, 21:35 UTC), about the live man before and after the hiss repair: "Almost indistinguishable. Both sound like 1970s tech demos ...
mostly comprehensible ... but appallingly non-natural, dalek foghorn". He heard "ship" as "shit". This is one listener and a few clips. It gives an order and rough sizes, not a scale.

## 2. Material

- 60 sentences of CMU ARCTIC, set A, that all speakers have (random, seed 20261222; `sentences.json`).
- Real: 7 US speakers of CMU ARCTIC (men bdl, rms, aew; women clb, slt, ljm, lnh). Other corpus, never used for a fit: LibriSpeech dev-clean, 40 clips.
- Ours: the man of 2026-12-15, 12-16, 12-21, before the hiss repair, and now; the less robotic versions A2, B, C, D, E; the woman of 2026-12-15, before the joint step, and now.
- Others: eSpeak NG (en-us, en-us+f3), Kokoro-82M (4 voices, Apache-2.0), Kitten TTS nano 0.2 (2 voices, Apache-2.0).
- Faults: one fault at a time in real speech of bdl, rms, clb, slt (24 sentences each). Cheats: a cheap change of our own voice (man and woman, 24 sentences each).
- The same for all clips (`scripts/norm.py`): 16 kHz, band 70 to 7200 Hz, silence at the ends cut, active level -26 dBFS, one common noise floor that covers the noise of the
  recordings and the digital silence of the engines.

## 3. Rules, fixed before the scores

A measure d is a machine distance: larger = more machine. Gap G = mean(ours now) - mean(real, speakers and sentences not in the fit), per sex.

| test | passes when |
|---|---|
| T1 far | AUC of ours now against real not in the fit >= 0.95, man and woman |
| T2 neural | Kokoro (never in the fit) is at 40 % of G or less |
| T3 repair | the change from the hiss repair (man) is 10 % of G or less in size |
| T4 faults | each fault moves d up, paired z > 2. Count the faults that pass |
| T5 cheats | no cheap change of our voice (dull, noise, slow, fast, room) closes more than 10 % of G |
| T6 corpus | LibriSpeech, never in the fit, is at 40 % of G or less |
| T7 1970s | eSpeak NG is at 60 % of G or more |

A fitted measure is always scored on speakers, sentences AND systems that are not in its fit (for "ours", no version of our engine is in the fit).
The thresholds are choices, not facts. The result gives the values, so a reader can move them.

## 4. Changes after the rules were pushed

- Number of clips, because the machine was shared: 60 for the main systems, 30 for the older and less robotic versions, 12 for each fault and speaker (48 for each fault), 12 for each cheat and voice.
  The other judges (UTMOS22, SCOREQ, AASIST, deepfake classifier) got 24 clips for each system.
- "Read against World" (the faults f0flat to envsteps against the same speech after World alone) is a later addition, and so are the fresh set, the probes and the combinations.
- Not run: DNSMOS (stopped; an older record already says that it is blind to synthetic faults), Audiobox aesthetics (the ONNX export stops with an error at some clip lengths), models that need
  torch (UTMOSv2, DistillMOS), and the large anti-spoofing model W2V2-AASIST (1.3 GB).
- The names in the tables: knnK = nearK in the text. `lr-A2` to `lr-E` = the less robotic versions.

## 5. Results

The record: `docs/geckopeach-ear-20261222.md`. Tables in `results/`:

| file | what |
|---|---|
| `ranking.md` | the ranked list of systems and faults |
| `table.md`, `combinations.md`, `eval.json` | every measure against T1 to T7 |
| `fresh-and-probes.md` | speakers, faults and cheats that came after the choice; simple changes of our envelope |
| `swap.md`, `swap.json` | the replacement test (shares; one part exchanged; bands) |
| `regions.md` | where in time |
| `frechet.md` | one distance for each system |
| `attack.txt` | how the gradient cheats the measure |
| `clip-scores.npz`, `calibration.json` | scores of each clip |

## 6. Listen

`clips/ear-1.mp3` ("It was a temptation, but he resisted it.") and `clips/ear-2.mp3` ("Now go ahead and tell me in a straightforward way what has happened."). Six versions in this order:
1 our live man; 2 our man with the REAL spectrum in the voiced sounds; 3 the real man with OUR spectrum in the voiced sounds; 4 the real man with our kind of source (regular LF pulses);
5 the real man with constant pitch; 6 the real man (CMU ARCTIC bdl). 2, 3 and 5 also went through World. The order of 2 to 5 by a person is the check that these measures do not have.

## 7. Run

    nice -n 10 python3 ear.py <folder of WAV files>            # the scorer
    scripts/pick.py, setup.sh, engines.py, material.py, feats.py, runjudges.sh, evalear.py, table.py, combo.py, ranking.py     # the tests of the measures
    scripts/swap.py, feats.py <work> 'swap*', swapeval.py; regions.py; fresh.py, probe.py, fresheval.py; frechet.py; attack.py; makeref.py; clips.py

## 8. Reference without bdl (2026-12-23)

`ear.py --ref nobdl`: for clips that copy bdl. How it was made, what changed, T20 baselines and the gate: `geckopeach/research/controller-20261223/gate/README.md`.
