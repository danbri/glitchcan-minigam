# Copy synthesis against CMU ARCTIC bdl (2026-12-20)

Record (method, tables, conclusions): https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-copysynth-20261220.md

- `ref.json`: 25 bdl sentences, phone times (PocketSphinx, planner phones), f0 (YIN, 10 ms). No audio.
- `hyp-<cond>.json`: transcripts per judge x augment, UTMOS22 per sentence. Conditions rec, A, Bt, B, son, son2, art, full, full2.
- `table-vs-B.md/.json`, `table-vs-A.md/.json`: corpus WER per cell with paired bootstrap SE; `words.json`: word misses per phone class.
- `dist.json`: log-mel distance to the recording per phone class and per mel band; `selftest.json`: the fit on the engine's own renders.
- `fit-<stage>.json`: fitted corrections per 20 ms knot, relative to the planner's B score (planner at master 26fd8c4f).
- `tracks-son.json`, `tracks-full.json`: absolute control tracks of the fitted renders every 20 ms (training data).
- `clips/`: 64 kb/s MP3 renders, A, B, son, full for a0002, a0010, a0024, a0025.
