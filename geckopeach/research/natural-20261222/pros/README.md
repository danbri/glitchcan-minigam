# Timing and pitch from text for the man (started 2026-12-23, 09:24 UTC)

Branch `wip/geckopeach-prosody4`. The network voice `n400` (../ctrl/README.md) took the phone times and the closure instants (pitch) from the recording. Here both come from the text.
One man (CMU ARCTIC `bdl`). `ear` x 100: 0 = real speech, 100 = our live voices, lower is better.

## Rules, written before any result (09:27 UTC)

1. **Sentences.** Test: T20 (`../../controller-20261223/t20.txt`). Choice of all settings: V (the 20 held-out sentences of the controller record). Training of the timing and pitch model: the other aligned sentences to b0148, all lengths. No sentence after b0148 is used, heard or scored. T20 is scored one time for the baseline and one time for the final model.
2. **Baseline** ("present rules"): phone times of `plan()` for the man from the text, and the closure instants that the live engine really makes (its pitch contour, wander and jitter, seed 7). All goes into `n400`, the same renderer, the same noise key.
3. **Same renderer for all conditions.** `n400` at the recorded times is rendered again with it, so that a difference comes only from times and pitch.
4. **Adoption.** On T20, paired by sentence, the new times and pitch must be better than the baseline in `ear` by more than 2 SE, and the word errors (Whisper base.en and small.en, mean of the two) must not be higher than those of the baseline.
   In addition: the pitch movement (SD and p5-p95 range in semitones of the voiced pitch, mean of the T20 sentences) must be inside the range of the recordings: between the 10th and the 90th percentile of the means of random groups of 20 training sentences is the strict form; between the 10th and 90th percentile of single sentences is the weak form. Both are given. The strict form decides.
5. **Spread of the durations**: SD of log duration for each phone class, and the SD of what the text does not explain, against the recordings. A report, not a gate.
6. **Voice periods**: perturbation of the periods (jitter, slower flutter) is measured in the recordings with a method that has a resolution better than one sample, and the model must give the same statistics by the same measurement.

## Results

### 1. Baseline (09:52 UTC) [measured, T20, n = 20]

| `n400` voice with | `ear` | near6 | near9 | fault7 | utmos | words wrong (base / small) |
|---|---|---|---|---|---|---|
| **times and pitch of our rules, from the text** | **90 +- 4** | 65 | 90 | 90 | 118 | 5.0 % / 3.0 % |
| times and pitch of the recording | 81 +- 4 | 53 | 67 | 66 | 138 | 6.4 % / 4.0 % |
| live man | 105 +- 4 | 106 | 125 | 84 | 104 | 8.9 % / 5.9 % |
| recording | -1 +- 2 | 27 | 44 | -44 | -33 | 3.0 % / 3.0 % |

- Loss when the times and the pitch of the recording are away: **9.4 +- 3.4** (paired). The network voice from the text alone is already 14.5 +- 3.9 better than the live man.
- Our rules speak much more slowly: 80.0 s of speech for the 20 sentences, the man needs 49.9 s. Their pitch moves less: SD 1.9 semitones (man 3.0), range 5.8 (man 9.3).
- UTMOS22 likes the rules more than the recorded times (-21 +- 6). The other three parts like the recorded times more.

**Note to rule 4 (10:06 UTC, before any score of the new model on T20).** The pitch movement is measured in the SOUND (YIN of `epochs.py`), the same for recordings and for our voice (`pitchsd.py`).
The closure instants of `epochs.py` are not a fair measure: in the recordings 16 % of the steps from one period to the next are over 10 % because of picking errors (section 3), and this makes the SD too large.
