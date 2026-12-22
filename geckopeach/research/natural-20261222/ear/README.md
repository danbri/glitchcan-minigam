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
