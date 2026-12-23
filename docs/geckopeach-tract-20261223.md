# Geckopeach: why the live tract is worse than its differentiable copy (2026-12-23)

Work: `geckopeach/research/natural-20261222/tract/`. Branch `wip/geckopeach-tract`. Judge: `ear.py`, here x 100 (0 = real speech, 100 = our live voices). Nobody listened.

## Rules (written 2026-12-23 07:35 UTC, before any score of this study)

- **Question:** the same controls cost +16 +- 2 (one mouth target for each phone, `a-ph1`) and +24 +- 3 (free tracks, `a-long`) through the live time-domain tract. Why?
- **Material:** the ten sentences of the earlier test (a0001-a0004, a0006-a0011), both sets of fits. All versions use the same noise samples (key 99). So a difference comes only from the tract.
- **Exchange test:** start from the old render, change one thing. Then start from the render with all repairs, take one repair away. A cause counts as "large" when one of these two paired differences is 3 points or more and more than 2 SE.
- **Constant shapes first:** engine and copy must agree within 1 dB in each band up to 5 kHz (voice AND hiss source).
- **Which side is correct:** the physics decides, not the score. The reference for moving shapes is a tract whose areas move in each sample.
- **Gate:** repaired live tract minus copy, paired, `ear` under 10 points as the mean of the ten sentences, for `a-ph1` AND for `a-long`. If only one passes, the gate is not passed.
- **Real time:** CPU cost before and after, same machine, same sentences. The repaired tract may cost 20 % more at most.
- **Live voices:** each new behaviour of `src/` is behind a switch that is off; renders of the live voices are the same bytes; `tools/check.mjs` passes.
- **Limit of the scale:** the copy with another noise key shows how much `ear` moves by chance.
