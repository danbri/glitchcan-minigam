# Woman voice source: which part cost intelligibility, and a setting with no cost (2026-12-16)

Question: the large-set check (`../largeset-20261216/`) found that the woman source change of 86eff23a (Rd 0.95 > 2.3,
`openR` 0.2) made her clean speech harder for HuBERT (+2.82 +- 0.87) and Moonshine (+3.50 +- 1.28). Which part, and is
there a woman source setting that keeps the UTMOS22 gain with no WER cost?

## Method

- Sentences: the 150 large-set sentences (`../largeset-20261216/sentences.json`, Harvard lists 4, 7-20), woman only.
- Variants: `VOICES.woman` fields set per variant, rendered by `ws-eval.py` with the engine of master cc51a98e (and,
  for the split on the engine where the cost was found, the `geckopeach/{src,tools,data}` of 86eff23a). Renders stored
  as 16 kHz FLAC (the shared disk was full; the judges read 16 kHz).
- Judges and statistics as `tools/largeset-eval.py`: corpus WER, paired bootstrap over sentences (2000 draws, seed 0).
  HuBERT and Moonshine clean first for every variant; the four judges, clean and `tel`, for the chosen one.
- UTMOS22 on the 30 held-out sentences (`tools/source-ab.mjs`, `tools/prosody-score.py`), paired bootstrap SE.
  Scores: `utmos/`; re-check on master 1e5748bc (after the /w/ release change): `utmos-recheck/`.
- Transcripts: `hyp-<judge>.json`; table: `results.md`, `results.json`.

## Which part: the split on 86eff23a (woman, clean, WER %)

| setting | HuBERT | Moonshine |
|---|---|---|
| Rd 0.95, openR 0.9 (before the change) | 26.7 | 28.9 |
| Rd 2.3 only | 26.9 (+0.2) | 30.6 (+1.7) |
| openR 0.2 only | 28.1 (+1.4) | 28.0 (-0.9) |
| both (86eff23a) | 29.2 (+2.5) | 32.2 (+3.3) |

Both parts, and they add up to more together: HuBERT objects mostly to openR 0.2, Moonshine mostly to Rd 2.3. Both
damp the harmonics above 1-2 kHz: a high Rd tilts the source spectrum down, and a low glottal reflection over a long
open phase (Rd 2.3 means a long open phase) widens the formant bandwidths. The two together give the weakest F2/F3.

## Current engine (cc51a98e), differences to master settings M (Rd 2.3, openR 0.2)

| variant | Rd | openR | HuBERT clean | Moonshine clean | UTMOS22 |
|---|---|---|---|---|---|
| M (master) | 2.3 | 0.2 | 24.5 | 29.3 | 3.44 |
| P (before 86eff23a) | 0.95 | 0.9 | 24.4 (-0.09 +- 0.81) | 28.6 (-0.68 +- 1.08) | 3.38 (-0.061 +- 0.020) |
| A | 2.3 | 0.9 | 23.3 (-1.20 +- 0.53) | 28.4 (-0.94 +- 0.83) | 3.42 (-0.024 +- 0.007) |
| B | 0.95 | 0.2 | 24.4 (-0.09 +- 0.75) | 28.9 (-0.34 +- 1.13) | 3.46 (+0.023 +- 0.016) |
| C | 1.6 | 0.2 | 25.0 (+0.51 +- 0.53) | 27.6 (-1.71 +- 0.82) | 3.41 (-0.027 +- 0.007) |
| D | 1.3 | 0.2 | 24.6 (+0.09 +- 0.64) | 29.4 (+0.09 +- 1.21) | 3.48 (+0.041 +- 0.015) |
| E | 2.3 | 0.4 | 24.2 (-0.26 +- 0.26) | 29.0 (-0.26 +- 0.81) | 3.44 (+0.000 +- 0.002) |
| **F (adopted)** | 1.3 | 0.5 | 24.9 (+0.34 +- 0.67) | 26.6 (-2.65 +- 1.21) | 3.47 (+0.030 +- 0.016) |

- On the current engine the old cost is mostly gone: P and M are level on HuBERT and within 1 SE on Moonshine. The
  later tube losses and yielding walls (8ef5cd56) gave it back, and they also took most of the UTMOS22 gain
  (M - P is +0.06 now; it was +0.21 on 8c2faeed).
- The part that still costs is openR 0.2 on top of Rd 2.3: A (no interaction) is better on HuBERT by 1.20 +- 0.53
  (2.3 SE), but A loses UTMOS22 (-0.024 +- 0.007, 3.4 SE), so A fails the UTMOS guard.
- UTMOS22 is not monotonic in Rd here (C 1.6 is under both 1.3 and 2.3); read differences under 0.03 as noise.

## Four judges for F against M (150 sentences, WER points, paired-bootstrap SE)

| judge | clean M / F (d +- SE) | tel M / F (d +- SE) |
|---|---|---|
| Parakeet-TDT | 13.5 / 12.4 (-1.11 +- 0.66) | 18.4 / 17.7 (-0.77 +- 0.91) |
| Whisper small.en | 19.3 / 19.6 (+0.34 +- 0.66) | 24.9 / 25.4 (+0.51 +- 1.04) |
| Moonshine base | 29.3 / 26.6 (-2.65 +- 1.21) | 34.8 / 33.9 (-0.94 +- 1.23) |
| HuBERT large | 24.5 / 24.9 (+0.34 +- 0.67) | 31.0 / 32.2 (+1.20 +- 0.72) |

Mean -0.39 points; worst cell HuBERT tel +1.20 (1.7 SE); no cell worse by 2 SE. UTMOS22 +0.030 +- 0.016 (cc51a98e),
+0.035 +- 0.018 on master 1e5748bc. F passes the four-judge rule: adopted (`src/voices.js`, woman Rd 1.3, openR 0.5).
Against the old source (P) F is +0.09 UTMOS22, more than the +0.06 that master kept.

## Repeat

    python3 geckopeach/research/womansource-20261216/ws-eval.py render --work <dir> [--variants M,F]
    nice -n 15 python3 geckopeach/research/womansource-20261216/ws-eval.py judge --work <dir> --judge hubert-large --conds clean
    python3 geckopeach/research/womansource-20261216/ws-eval.py report
    node geckopeach/tools/source-ab.mjs <ut> F '{"VOICES.woman.Rd":1.3,"VOICES.woman.openR":0.5}' woman
    nice -n 10 python3 -I geckopeach/tools/prosody-score.py score <ut> --judges utmos22

Variant M in `ws-eval.py` sets Rd 2.3 and openR 0.2 explicitly, so it still renders the old master settings.
Time: HuBERT about 1.2 s per clip, Moonshine about 0.3 s, Whisper small.en about 2.5 s, at load 6-7 on 4 cores.
