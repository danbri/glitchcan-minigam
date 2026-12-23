# One voice of the man with both repairs: closed stops and natural variation (started 2026-12-23, 19:00 UTC)

Branch `wip/geckopeach-join` = master + `wip/geckopeach-r3-net` (A: network `k8`, valve at the stops) + `wip/geckopeach-vary` (B: level input, pitch curves in the consonants, timing file `p3`; the work of `wip/geckopeach-r3-melody` is in B).
No person has listened, if the text does not say so. `ear` x 100: 0 = real speech, lower is better; it does not hear a monotone voice.

## 1. The merge (19:02 UTC) [measured]
Conflicts in `join/say.mjs`, `src/net-timing.js`, `src/net-voice.js`, `tools/export-net.py`: both functions are kept. Order of the inputs of a step: 23 old ones, 3 of the releases (if the network has them), level (if it has it), 22 of the planner.
Each branch's own files, 20 texts of V, seed 1, code of the branch against the merged code: A **20 of 20 sounds the same bytes**, B **20 of 20**. (A has the timing file of the page; the new `src/prosody.js` cannot read this file, so this test used the `prosody.js` of A.)

## 2. Rules, written 19:05 UTC, before any score of this work

**Names.** P = page (`y574`, timing of the page). K = `k8` with the timing of the page. Km = `k8` with the timing file of the melody branch. Kv = `k8` with `p3`, no level input (cheap test). J1 = `k8` trained again with the level as an input, J0 = the same training, level always 0.

**Texts.** V + M (70 texts), four seeds each, mean of the four; paired by text. T20 one time at the end. `texts-e.json` and the sentences after b0148 are not used (the training data is that of `k8`: 574 sentences).

**Training (J1 and J0 the same).** `train3.py --valve`, data `data-rel2.pkl`, start `k8`, the weights of the new input are 0 at the start. 6,000 steps, seed 0. Both get one more part of the loss: the distance of the level (dB, 50 ms) in the vowels, weight 0.5. Reason: in `vary` the network followed only 0.40 dB for each dB, and the spectral loss hardly sees a level error, because the other errors of each band are larger.
If J1 follows less than 0.7 dB for each dB on V (recorded times), both get 6,000 more steps. Then the factor from 60 TRAINING sentences (least error of the vowel level).

**Forms, in a fixed order; the first one that passes is taken.**
F1: J1, level from text + rest of the level 0.7, consonant curves 0.7 (the settings of `vary`). F2: the same without the rest of the level. F3: as F2, curves 0.5. F4: no level (the better of Kv and J0 with `p3`), curves 0.7.

**(i) Variation.** Against K, all three nearer to the person: spread of the vowel levels, speed of the pitch (both `vary/own.py`, V + M, and the gain over 2 SE, bootstrap over the texts), change from period to period (`vary/steady.py`, V). F4 has no level, so its level is only reported.

**(ii) No loss.** `ear` on V + M not more than 2 points over the best voice without variation = the lowest of K, Km, J0 with the page's timing, J0 with the melody file. Wrong words (two judges, seed 0) not more than 1 point over the same voice.

**(iii) The place.** The same voice with its rests and levels shuffled between the syllables is worse in `ear` by more than 2 paired SE. If not, the place of the variation has no value, and the form does not pass.

If no form passes: the best voice without variation is the result. `measure2` is a report, not a rule. T20 decides nothing.

## 3. Cheap test: `k8` with the new timing, no training (19:21 UTC) [measured, V + M, 70 texts, four seeds, paired]

| | `ear` | minus K | vowel levels, dB | speed of the pitch, semitones/s | period to period (V), % |
|---|---|---|---|---|---|
| the man | | | 3.78 | 20.0 | 1.91 +- 0.09 |
| K: `k8`, timing of the page | 38.0 | | 2.74 | 17.2 | 1.41 |
| Km: `k8`, melody file | 38.0 | 0.0 +- 0.6 | 2.72 | 15.4 (-1.8 +- 0.3) | 1.42 |
| **Kv: `k8`, timing file of `vary`, no level** | 39.5 | **+1.5 +- 0.8** (utmos +7) | 2.77 | 17.6 (+0.4 +- 0.4) | 1.57 |

- The new timing file works with `k8` with no training. It costs 1.5 points and gives a third of the missing period change. The level does not change.
- **Against the timing of the page the pitch is only a little faster (+0.4 +- 0.4).** The large gain in `vary` (15.2 to 18.5) was against the melody file, which is slower than the page. (The page has a larger gain on its pitch, 1.42.)

**Two more forms, written 19:26 UTC, before any score of J1 or J0 and before any sound with these settings.** The limits of section 2 do not change. But Kv shows that the pitch speed of F1 to F4 will probably not be over K by 2 SE, because curves of 0.7 are too small for that. So two forms with the real curves (1.0) come first:
F0: as F1, curves 1.0. F0b: as F2 (no rest of the level), curves 1.0. Order: F0, F0b, F1, F2, F3, F4.

## 4. Training (19:22 UTC -)
J1, 6,000 steps, 33 minutes: held-out loss on V 4.559 (`k8`) -> 4.469. It follows 0.47 dB for each dB (r 0.97; `vary` 0.40); error of the vowel levels against the man 3.10 dB (input 0) -> 1.49 dB (true level; `vary`: 1.88) [measured, V, 242 vowels, recorded times, `response2.py`]. Under 0.7: so both networks get 6,000 more steps (rule of section 2).
J0, 6,000 steps: held-out loss 4.545 (J1 4.469). The first try of the second half for J1 (start at the full rate 0.001 again, another seed) made the loss WORSE for 1,500 steps (4.469 -> 4.562, too much noise at 2.5 to 4 kHz).
Stopped at 20:46 UTC. Both second halves now have the rate 0.0004 (constants 0.002). This decision comes from the held-out loss; no score was read.
**Which state is used, written 21:21 UTC, before the second half of J1 is ready and before any `ear` of J1 or J0:** the state of J1 (6,000 or 12,000 steps) with the lower held-out loss on V; J0 gets the same number of steps. If it is the first state, the second half of J0 is not run.
J1 after the second half: loss 4.481 (first state 4.469), 0.49 dB for each dB, error 1.47 dB. No gain, so **the first state (6,000 steps) is used**, and J0 has the same.
The limit of 0.7 was a bad idea: the network makes a part of the level from the phones alone, so also a perfect follower has less than 1 here. The better number is the error of the level: 60 training sentences, 2.03 dB with input 0, **0.85 dB** with factor 1 (the network of `vary`: 2.63 and 1.57).
Factor of the calibration (training sentences only): least error at **1.14** (`vary`: 1.45) (21:31 UTC).
**The page's code and Python agree for J1 with the level input** (21:39 UTC) [measured, V, 20 sentences, 4,945 steps; `port/dump.py`, `port/same-tracks.mjs`]: largest difference 1.2e-6 of the range with 32-bit weights, 0.04 (ln level of one pulse) with 8 bits: the same as for `k8`.

## 5. From text (22:18 UTC -) [measured, V + M, 70 texts, four seeds, paired; words: seed 0, 570 words, mean of two judges]

| voice | `ear` | minus J0p | words wrong, % | vowel levels, dB | speed, semitones/s | period to period (V), % |
|---|---|---|---|---|---|---|
| the man | | | | 3.78 | 20.0 | 1.91 |
| K: `k8`, timing of the page | 38.0 | +1.4 +- 0.4 | 0.9 | 2.74 | 17.2 | 1.41 |
| **J0p: control network, timing of the page** | **36.6** | **best without variation** | 0.7 | 2.90 | 17.3 | 1.43 |
| J0m: control network, melody file | 36.9 | +0.2 +- 0.6 | 0.8 | 2.88 | 15.6 | 1.43 |
| F0: level from text + rest 0.7, curves 1.0 | 39.3 | **+2.7 +- 0.9** | 0.6 | 3.15 | 18.6 | see below |

F0 is over the limit of 2 points: **not taken.** Next: F0b, then F1.
| **F0b: level from text, no rest, curves 1.0** | 38.4 | **+1.8 +- 0.8** | 0.7 | 2.99 | 18.6 | 1.64 |
| F0b shuffled | 44.0 | +7.4 (**+5.6 +- 0.6 against F0b**, 63 of 70 higher) | | | | |
| J0v: control network with the timing of F0b, no level | 39.3 | +2.7 +- 0.8 | 0.6 | 2.93 | 18.7 | 1.64 |

(F0: period change 1.65.) **F0b meets all rules, so it is taken (22:38 UTC):** (i) level +0.25 +- 0.06 dB and speed +1.4 +- 0.4 over K, period change nearer; (ii) `ear` +1.8, words +0.0; (iii) the shuffled form is worse by 9 SE. F1 to F3 were not scored, because the first form that passes is taken.
Two weak points, said now: the `ear` is only just inside the limit (+1.8 +- 0.8, limit 2), and most of the level gain over K (+0.16 of +0.25) comes from the training itself (J0p has it too).

**Frozen before T20:** network J1 (factor 1.14), timing file of `vary` with `choice` spread [0, 0.6, 0] and dips 1. T20 one time, four seeds: P (page), K, **X** (F0b), Xs (shuffled), and J0p (the best voice without variation). `score2.py`: seed 0 of each voice, all four seeds of X. No choice follows.

**What the level input itself gives from text (F0b against J0v, the fair control)** [measured, 22:55 UTC]: `ear` -0.9 +- 0.4, level spread only +0.07 +- 0.04 dB. The network already makes most of the level that text can give. So the faster pitch and the less even periods come from the consonant curves, not from the level.
The larger spread (3.15 dB in F0) needs the drawn rest of the level, and this costs 0.9 of `ear` more; with it the voice is over the limit.

## 7. For the network of four speakers: how to add the level input (`../speakers`, branch `wip/geckopeach-r3-speakers`)

Ready:
- `levspk.py` makes `/home/user/wt-diff-dl/join2/lev-spk.pkl` in 12 s: {id: level input at 100 Hz}, for all sentences of training and V of bdl, rms, slt, clb up to b0148 (2,396 sentences; no T20, no sealed sentence). `python3 levspk.py b0450` for more sentences. It reads only `r3spk/data/<speaker>.pkl`.
  Check: for bdl it is equal to the input of J1 (correlation 0.999, 594 sentences).
- `levmean-spk.json`: the usual level of each vowel kind of each speaker (the zero of the input) and the SD of his vowel levels: bdl 3.46, rms 3.69, slt 2.92, clb 3.34 dB.
- `../r3net/net3.py`: `withlevel(SH)` (new input with zero weights) and `levloss(y, x, idx, ok)` (weight 0.5).

To do in the other branch:
1. `speakers/mdata.py`, `mdata()`: put the level after the three release features: `flt = np.concatenate([f, release(R[i], len(f)), LV[i][:, None]], 1)` (27 values; T20 has no level: use 0 there or leave T20 out).
2. `speakers/mtrain.py`: `Q['net'] = withlevel(Q)['net']` for a start network with 26 values (before or after `start()`: the speaker vectors do not touch this matrix), and `+ .5 * levloss(y[0], b['x'], b['idx'], b['ok'])` in the loss. A control with level 0 is necessary.
3. `speakers/mrender.py`, `mdump.py`: give the 27th value (true level, or 0).
4. `tools/export-net.py`: both branches changed it. From here keep `NI`, `NF` and `level=` in the header, from there `--voices`. `src/net-voice.js`: keep both; the level comes after the releases in `input()`.
5. Calibration for each speaker, training sentences only (`response2.py ... train 0 1 1.25 1.5 2`), then the factor in the part of each voice in the header (`head.level` can be one of the values of `voices`).
6. **The level FROM TEXT is that of bdl** (`level` in `data/prosody-man.json`, `vary/train.py`). For another speaker the first step is: the same level model x (SD of the speaker / SD of bdl): rms 1.07, slt 0.84, clb 0.97. The better way is `vary/data.py` + `vary/train.py` with his sentences; it needs `<speaker>/wav`, `<speaker>/al.json` and `split.json` of `r3spk/` (they are there) and `pros/front.mjs`, `feats.mjs`. Not tested.
7. The consonant curves (`dips`) are also those of bdl, in semitones; not tested for women.
