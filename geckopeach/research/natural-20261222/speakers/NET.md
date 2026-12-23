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
- **S3, a new voice is nobody:** a speaker recogniser gives one vector for a clip; a speaker = the mean vector of 20 clips; likeness = cosine. Two recognisers of two families; both must pass.
  - (a) against the RECORDINGS: the likeness of the new voice to each training speaker is not over the MEDIAN likeness of two different ARCTIC speakers of the same sex (recordings, 12 US and other speakers).
  - (b) against OUR OWN copies of the training speakers (because the engine itself can make all our voices alike): the same limit with our copies: not over the likeness of our `bdl` and our `rms` for a man, of our `slt` and our `clb` for a woman.
  - Control: our `bdl` must be nearer to the recordings of bdl than this limit, and so for each speaker. If not, the recogniser cannot hear our copies, test (a) says nothing, and (b) alone decides.
- **S4, a new voice is good:** `ear` on V from text not higher by more than 2 paired SE than the better one of the training voices of the same sex (man: also `k8`), words not over 2 points more.
- **Choice of the mix:** by S3 first; of the mixes that pass S3, the one with the lowest `ear` on V. The list of mixes is fixed before their `ear` is measured.
- T20 one time after the choice. `texts-e.json` is not opened.
