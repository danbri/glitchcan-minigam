# Free area function against CMU ARCTIC bdl (2026-12-20)

Record (method, tables, conclusions): https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-freearea-20261220.md

- `dist-td.json`: time-domain distance per class (vowel, L, R, WY, nasal): RMS dB, level-free, static-free, envelope,
  fine, 4 band groups; conditions B, son, son2, free, freesrc, cf-shape, cf-free24. `selftest-td.json`: self-test.
- `framedist.json`: render against recording on the 1876 closed-form frames (the fair floor measure).
- `cf-<stage>.json`: closed-form summaries (floor per class and band, static offset, settings); `cf-lat12*.json` also
  the branch place and length chosen per frame.
- `fit-free.json`, `fit-freesrc.json`: time-domain corrections per 20 ms knot (relative to the planner's B score).
- `areas-free.json`, `areas-son2.json`: area functions (cm^2, glottis to lips, 43 sections) every 20 ms in the fitted
  frames of a0001, a0002, a0010, a0016, a0024. `area-ratios.json`: mean free / shape area ratio per section and class.
- `hyp-<cond>.json`: transcripts (4 judges x clean/phone) and UTMOS22; `table-vs-B.md`, `table-vs-son2.md`: WER
  tables; `boot-mean.txt`: four-judge mean and UTMOS22 differences with paired bootstrap SE (tools/wer-boot.py).
- `clips/`: 64 kb/s MP3, son2, free, cf-shape, cf-free24 for a0001, a0002, a0016. No recordings.
