# One network for several speakers, and a new man and woman (started 2026-12-23, 17:56 UTC)

Branch `wip/geckopeach-r3-speakers`. The speech: `README.md` in this folder. `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better. No person has listened.
Speech for the training here: only a0001 to **b0148**, 126 minutes (bdl 27.8, rms 34.6, slt 29.7, clb 33.9). The sentences b0149 to b0450 are released, but `../more` found no gain from them for bdl (+0.5 +- 1.1), so they stay unused, unheard and unscored here.

## 1. Form (18:03 UTC)

`mnet.py`: the network of `k8` (`../r3net`), shared by all. Each speaker has a small vector (his four numbers are 1 0 0 0, 0 1 0 0 ...). It moves the biases of the three hidden layers and of the outputs and the gain of the planner, and it has its own constants (source, equaliser, noises).
A voice is a MIX of speakers: four numbers with sum 1. So each voice is again a network of the old form with other biases, and the page needs no new kind of code.
Tube: whole sections of the page. bdl 45, rms 48, slt 36, clb 38 (fits: 45.0, 48.0, 35.6, 37.5). The length is not trained.
Pitch input: relative to the median of the speaker. Releases of the stops: measured for each speaker as for `k8` (bdl: equal to the data of `k8` in 614 of 614 sentences). Planner tracks: those of the man for all speakers.

## 2. Rules, written 18:03 UTC, before any result of a training

**Reference.** `rms`, `slt` and `clb` are IN the reference of the ear measure (also in `nobdl`), and now we learn from them. So all scores here use a new reference without the four training speakers: only `aew`, `ljm`, `lnh` (`none4`, `makeref_none4.py`). Numbers with other references are not comparable.

**Test from text:** `join/say.mjs`, the page's code, with the new melody (`../melody`), V (20 texts), mean of four renders (seeds 0 to 3), paired by sentence. Each voice speaks with its own median pitch. Times: those of the man for all voices.

- **S1, the man is as good as before:** `bdl` of the new network against `k8`, same times and pitch: passes if `ear` is not higher by more than 2 paired SE and the words wrong are not over 2 points more. If it fails, the man of the page stays `k8`, and the mixed man must be compared with `k8` too.
- **S2, the woman:** `slt` and `clb` of the new network against the live woman of the page (from text). Better = lower by more than 2 paired SE, words not over 2 points more.
- **S3, a new voice is nobody:** a speaker recogniser gives one vector for a clip; a speaker = the mean vector of 20 clips; likeness = cosine. THREE recognisers of three families (`likeness.py`: ResNet34, TitaNet, ERes2Net); all must pass.
  - (a) against the RECORDINGS of each training speaker: not over the MEDIAN likeness of two different ARCTIC speakers of the same sex (recordings; men bdl rms aew ahw jmk, women slt clb ljm lnh eey; 10 pairs each).
  - (b) against OUR OWN copy of each training speaker: not over the HIGHEST likeness of two different ARCTIC speakers of the same sex.
    (Changed at 18:10 UTC, before any mixed voice or trained network existed. The first form asked for the likeness of our own bdl and rms: a mix lies between them by its form, so no mix could pass. Our engine also gives all our voices a common sound.)
  - Control: our copy of a speaker must be nearer to his recordings than the limit of (a). If not, the recogniser does not hear our copies and (a) says nothing.
- **S4, a new voice is good:** `ear` on V from text not higher by more than 2 paired SE than the better one of the training voices of the same sex (man: also `k8`), words not over 2 points more.
- **Choice of the mix:** by S3 first; of the mixes that pass S3, the one with the lowest `ear` on V. The list of mixes is fixed before their `ear` is measured.
- T20 one time after the choice. `texts-e.json` is not opened.

## 3. The recognisers hear our copies (18:10 UTC) [measured, `k8` and `y574` on V, recordings: 20 sentences of each speaker]

| likeness | ResNet34 | TitaNet | ERes2Net |
|---|---|---|---|
| **`k8` to the recordings of bdl** | **0.56** | **0.74** | **0.61** |
| `k8` to the other nine speakers, highest | 0.25 (aew) | 0.37 (aew) | 0.30 (aew) |
| two different men: median / highest = limits (a) / (b) | 0.24 / 0.42 | 0.31 / 0.49 | 0.25 / 0.38 |
| two different women: median / highest = limits (a) / (b) | 0.26 / 0.53 | 0.33 / 0.52 | 0.24 / 0.45 |

So the present trial voice IS the voice of one training speaker for a machine: the reason for this work is measured now.

## 4. Checks and baselines (18:30 UTC) [measured]

- The tubes: the first training run (stopped after some minutes, not used) had one nose for all speakers; the page scales the nose with the tube. Now each speaker is trained in exactly the tube of the page.
  Page engine against Python for the same tracks (8 sentences of V, network after 500 steps): mean band difference -0.9 to +0.1 dB for slt (36 sections) and -0.8 to -0.1 dB for rms (48).
- Reference `none4`, from text, V, n = 20: live man **111 +- 5**, live woman **114 +- 5**, `k8` with the new melody **44 +- 5** (four renders: 43, 45, 43, 45).

## 5. First training `m1`: the hiss inside the tube came back and spoiled the voices (18:55 UTC) [measured, V, n = 20, one render, reference `none4`]

`k8` keeps the output `fr` (hiss at a place inside the tube) at its low end. In `m1` the three new speakers woke it (bdl: -7.8 to -4.2), and the shared output layer gave it to bdl too.

| `m1` after 1,500 steps | EAR as trained | EAR with `fr` off |
|---|---|---|
| bdl (start = `k8`: 43) | 75 +- 6 | **45 +- 6** |
| rms | 52 +- 4 | 53 +- 4 |
| slt | 87 +- 5 | **45 +- 5** |
| clb | 58 +- 5 | 55 +- 5 |

(`fr` off alone was tested for bdl; for the others `fr`, asp and two breath bands were off. The two breath bands alone change nothing: bdl 76, slt 87.) Of the four parts, utmos is hurt most (bdl 126, then 41).
The hiss outside the lips (`fout`) makes the same sounds, so `fr` is now taken out of the training. **`m2`**: from the state of `m1` at step 1,500, `fr` off, 6,000 steps. This is a repair, not a choice between versions: S1 to S4 stay the same.

First look at mixes with this early network (`mixes.py`, 8 texts, no `ear` read): the mix of bdl and rms is still too near bdl (ResNet34 0.40, limit 0.24), and near OUR copies of both (0.87, limit 0.42).
