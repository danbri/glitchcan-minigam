# /l r/ gesture fitted with the lateral branch open (2026-12-21)

Record (method, tables, decision): https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-lgesture-20261221.md

- `cf-L-vow.json`, `cf-L-own.json`, `cf-L-bodylat-*.json`, `cf-R-vow.json` (+ `.log`): closed-form shared-target fits
  per allophone (tools/lgesture.mjs): per set the parameter names, fitted values, start values, mid-frame dB fitted and
  cross-validated, all-frame dB. vow = vowel channel offset only; own = class offset removed too.
- `rgrid-B.txt`, `rdist-*.json`: rendered condition B (man) against bdl by allophone (tools/lgdist.mjs; own / vow dB).
- `k-*.json`: the candidate knob files (tools/lgknobs.py). LA gest lFit 1, LB gestlip, LC gest lFit 0.5, LD pooled,
  LE bodylat, LH lFit 0.25, LI coda only, RB /r/ gestlip.
- `man-50-vs-master.txt`, `lrwords-50-man.txt`, `runs50/`: 50-sentence screen (Parakeet, Whisper; UTMOS22).
- `LC-vs-master-150-<voice>.txt`, `lrwords-150-<voice>.txt`, `runs150/`: four-judge check on the 150 large-set sentences.
- `clips/`: 64 kb/s MP3, before (master) / after (LC) / full (LA).
