### Total of 2026-12-21: base 1350af8e -> master 07f5adfa

| voice | set | cells | mean WER change +- SE | worst cell | UTMOS22 change +- SE | rule |
|---|---|---|---|---|---|---|
| man | fresh (Harvard 21-35, 150) | 8 | -0.69 +- 0.45 | Whisper clean +0.2 +- 0.9 | +0.045 +- 0.006 | PASS (UTMOS22) |
| woman | fresh (Harvard 21-35, 150) | 8 | -0.72 +- 0.42 | Whisper clean +0.6 +- 0.7 | -0.005 +- 0.007 | pass (mean better, < 2 SE) |
| boy | fresh (Harvard 21-35, 150) | 8 | -0.80 +- 0.34 | Parakeet clean +0.0 +- 0.3 | -0.006 +- 0.005 | PASS |
| girl | fresh (Harvard 21-35, 150) | 8 | -0.80 +- 0.50 | Moonshine clean +0.5 +- 1.2 | +0.036 +- 0.010 | PASS (UTMOS22) |
| man | ARCTIC (100) | 8 | -1.99 +- 0.62 | Moonshine clean -1.6 +- 1.6 | +0.035 +- 0.007 | PASS |
| woman | ARCTIC (100) | 8 | -0.86 +- 0.53 | HuBERT clean +1.5 +- 0.8 | +0.008 +- 0.008 | pass (mean better, < 2 SE) |
| boy | ARCTIC (100) | 8 | -1.34 +- 0.39 | Parakeet clean +0.8 +- 0.8 | -0.018 +- 0.007 | PASS |
| girl | ARCTIC (100) | 8 | -0.68 +- 0.56 | HuBERT clean +0.8 +- 1.1 | +0.017 +- 0.012 | pass (mean better, < 2 SE) |

### funcIH 0.15 (all voices)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.50 +- 0.21 / -0.001 +- 0.001 | 8 | -0.54 +- 0.26 | HuBERT tel -0.2 +- 0.4 | -0.003 +- 0.001 | PASS | not run |
| woman | -0.39 +- 0.18 / -0.001 +- 0.001 | 8 | -0.59 +- 0.18 | Moonshine clean -0.4 +- 0.4 | -0.001 +- 0.001 | PASS | not run |
| boy | -0.37 +- 0.20 / -0.001 | 8 | -0.43 +- 0.26 | Parakeet clean +0.0 +- 0.2 | -0.002 +- 0.002 | pass (mean better, < 2 SE) | not run |
| girl | -0.61 +- 0.18 / -0.001 | 8 | -0.66 +- 0.24 | Moonshine tel +0.1 +- 0.6 | -0.003 +- 0.002 | PASS | not run |

### accentPeakSyl (man 0.25, woman 0.3, girl 0.25)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.50 +- 0.37 / +0.039 +- 0.005 | 8 | +0.40 +- 0.36 | Whisper tel +1.2 +- 0.8 | +0.048 +- 0.006 | PASS (UTMOS22) | +0.12 +- 0.34; HuBERT clean +0.7 +- 0.8; +0.039 +- 0.007; PASS (UTMOS22) |
| woman | -0.39 +- 0.31 / +0.013 +- 0.007 | 8 | +0.21 +- 0.39 | Moonshine clean +2.2 +- 1.3 | -0.006 +- 0.007 | FLAT/worse | +0.09 +- 0.42; HuBERT clean +1.6 +- 0.8; +0.010 +- 0.008; FAIL |
| girl | -0.05 +- 0.49 / +0.035 +- 0.011 | 8 | +0.17 +- 0.41 | Moonshine clean +1.2 +- 1.1 | +0.022 +- 0.009 | PASS (UTMOS22) | -0.11 +- 0.46; Moonshine clean +1.5 +- 1.3; -0.002 +- 0.011; pass (mean better, < 2 SE) |

### Vowel onset after silence: onsetRamp 0.025, onsetCreak 0.6, onsetWords (aweak and G1 together)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.43 +- 0.18 / +0.003 +- 0.002 | 8 | -0.24 +- 0.17 | Parakeet clean +0.2 +- 0.2 | +0.000 +- 0.002 | pass (mean better, < 2 SE) | not run |
| woman | -0.64 +- 0.22 / -0.001 +- 0.003 | 8 | -0.27 +- 0.13 | Whisper clean +0.3 +- 0.3 | -0.004 +- 0.002 | PASS | not run |
| boy | -0.33 +- 0.13 / +0.002 +- 0.003 | 8 | -0.45 +- 0.20 | Parakeet clean +0.2 +- 0.3 | -0.004 +- 0.004 | PASS | not run |
| girl | -0.51 +- 0.21 / +0.003 +- 0.003 | 8 | -0.28 +- 0.18 | Moonshine clean +0.6 +- 0.5 | -0.002 +- 0.003 | pass (mean better, < 2 SE) | not run |

### G1: onsetWords '' in place of 'a' (man, boy)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.04 +- 0.10 / -0.001 +- 0.002 | 8 | +0.01 +- 0.06 | Moonshine clean +0.2 +- 0.2 | -0.000 +- 0.001 | FLAT/worse | -0.25 +- 0.22; Parakeet clean +0.5 +- 0.4; -0.001 +- 0.004; pass (mean better, < 2 SE) |
| boy | -0.23 +- 0.16 / -0.001 +- 0.004 | 8 | -0.05 +- 0.04 | Parakeet clean +0.1 +- 0.1 | -0.004 +- 0.002 | pass (mean better, < 2 SE) | -0.57 +- 0.27; Parakeet clean +0.5 +- 0.6; -0.015 +- 0.007; PASS |

### Girl nuclear 0.6

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| girl | +0.32 +- 0.33 / +0.026 +- 0.005 | 8 | +0.16 +- 0.30 | HuBERT tel +1.2 +- 0.6 | +0.034 +- 0.006 | PASS (UTMOS22) | -0.62 +- 0.36; HuBERT clean +0.8 +- 0.6; +0.018 +- 0.007; PASS (UTMOS22) |

