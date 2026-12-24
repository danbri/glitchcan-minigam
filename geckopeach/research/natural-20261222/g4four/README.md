# The new training goal for the network of several speakers (started 2026-12-24, 03:03 UTC)

Branch `wip/geckopeach-g4-four`. Before: `../speakers/NET.md` (network `m3`, voices man 3 and woman 2) and `../signal/README.md` (HuBERT in the loss, one speaker, -9.3 points).
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better. All scores here use the reference without the four training speakers (`none4`), so they are not comparable with those of `../signal`. No person has listened.

## 1. What is trained (written 03:06 UTC, 2026-12-24, before any result)

- Start `m3`, 3,000 steps, seeds 0 and 1: `h0`, `h1` with HuBERT (input of the transformer, frame by frame, as in `../signal`), `a0`, `a1` without it. The pair of one seed has the same persons, crops and random numbers. Result = mean of the last weights, no choice by loss. Program: `train.py`.
- One step: 4 of the 10 persons (four speakers, six scaled persons), one crop of 1.2 s of each. Rates as in `../signal` (network 0.001, constants 0.005) and `mtrain.py` (speaker vectors 0.003).
- Weight of HuBERT: one number for each person, so that at `m3` the two gradients in the shared network have the same size (median of 12 crops). No other weight is tried.

## 2. Are the scaled persons good targets for HuBERT? Rule (written 03:06 UTC, 2026-12-24, before any result)

A scaled person is a recording played slower or faster. HuBERT learned from normal recordings. `target.py` and `train.py --weigh` measure at `m3`:
- **T1.** Mean distance of a frame to the nearest frame of real recordings of the OTHER three speakers. Each scaled person must have at most the distance of the worst of the four real speakers, plus 2 SE.
- **T2.** The mean HuBERT gradient in the shared network (12 crops). Mean cosine of a scaled person with the real speakers that are not his source must be at least half of the mean cosine between two real speakers.
- The persons that pass both hear HuBERT, the others keep the old loss only. If the statistics of the values (spread) of a speaker differ from the file of `../signal` (made from bdl) by over 25 % in the median, each speaker gets his own file.

**Result (03:15 UTC)** [measured; T1: 25 sentences of each, `target.json`; T2: 12 crops of each at `m3`]

| | bdl | rms | slt | clb | b50 | r51 | r44 | s33 | s39 | c35 |
|---|---|---|---|---|---|---|---|---|---|---|
| T1: distance to the nearest frame of other real speakers (+- 0.003) | 0.878 | **0.905** | 0.814 | 0.805 | 0.875 | **0.927** | 0.887 | 0.867 | 0.819 | 0.826 |
| T2: mean cosine with the real speakers that are not his source | 0.23 | 0.40 | 0.29 | 0.33 | 0.28 | 0.37 | 0.40 | 0.26 | 0.35 | 0.24 |
| weight (spectral gradient / HuBERT gradient) | 8.6 | 8.8 | 8.0 | 7.5 | 9.7 | - | 8.3 | 8.7 | 9.1 | 8.7 |

- T2 (limit 0.16, half of the 0.31 between two real speakers): all pass. T1 (limit 0.913): **r51 does not pass**; he keeps the old loss only. The other nine persons hear HuBERT. A slower or faster recording is nearly as normal for HuBERT as the speaker himself (-0.02 to +0.05).
- The spread of the values of each person is within 6 % of the file of `../signal`: one file for all.
- The reason to expect a gain [measured]: at `m3` the mean spectral gradients of two persons have no common direction (cosine -0.16 to 0.24, mean 0.02): the shared network has nothing more to learn from that loss. The HuBERT gradients of ALL pairs have a common direction (0.11 to 0.74): one change of the shared network helps everybody.
- For the time, HuBERT hears 2 of the 4 persons of a step, with the weight x 2 (in `../signal` 2 of 4 crops).

## 3. Rules for the result (written 03:06 UTC, 2026-12-24, before any training)

Test: V + M, 70 texts, from text by the page's code (8 bit, live timing file; the women without the consonant curves, as woman 2 of the page), renders 0 and 1, each of the four real speakers in his own tube and pitch.
- **G1, GOOD** if all are true, `h` minus `a`: (1) mean over the four speakers and two seeds: `ear` lower by more than 2 SE (texts and seeds, as `../signal/stats.py`; both seeds negative); (2) no speaker worse by over 2 points; (3) words wrong (two recognisers, render 0, all four speakers together) not over 1 point more; (4) S and SH from 7.8 to 11 kHz (`hiss.py`) not over 3 dB from those of `m3`, for each speaker.
  **NOT SHOWN** if only (1) fails and it is not over +2 SE. **BAD** in the other cases. If only (4) fails, the filters above 7 kHz are taken from `m3` and the test (4) is made again; that is reported.
- Reported, no rule: near6, near9, fault7, utmos apart; DNSMOS; `voicing.py` for the breath at 2.5 to 4 kHz; the same against `m3`.
- **Choice:** if GOOD, the `h` with the lower `ear`. T20 one time after that.
- **Forecast [inferred]:** -6 +- 3 in the mean; the women gain less in utmos (they are near 0 there already) and more in fault7. Too much breath at 2.5 to 4 kHz comes with it, as for the man.
