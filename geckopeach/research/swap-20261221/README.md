# Replacement test, 2026-12-21

Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap-20261221.md

- `ref.json`, `segs-A.json`: the 50 CMU ARCTIC bdl sentences (text, phone times, f0) and the rule timing.
- `scores.jsonl.gz`: one line for each sentence, condition and judge (j = ctc: v is the CTC loss of the text for each
  character, g the loss of the best free path; h transcript, e word errors, n words; ctc2 = wav2vec 2.0 base).
- `table.md`, `table.json`: conditions with Parakeet, HuBERT, Moonshine, CTC loss and UTMOS22. `table-filter.md`: all the
  vocoder-free conditions (Parakeet and HuBERT). `table-whisper.md`: the conditions with all four judges.
- `interactions.md`: contrasts, interactions, engine against human donor. `lags.json`, `contrast.json`, `levels.txt`,
  `spectra.txt`: measures of the engine's envelope against two speakers. `scripts/` made them.
- Condition names: fix = engine + real part, brk = recording + engine part (WORLD); ffix, fbrk = the same with a filter on
  the raw waveform; hum, fhum = recording + frames of a second human (rms); three letters XYZ = envelope, timing, f0,
  each R (real) or E (engine rule); EwE = B frames stretched to the rule timing; EcR = rule-timing frames compressed to
  bdl's timing; raw = no processing; ruleA/ruleB = gain rules on the raw engine; mod = the recording with one change.
No audio is committed.
