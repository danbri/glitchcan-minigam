# Large-set WER (150 Harvard sentences, lists 4 and 7-20)

Corpus WER in %. Engines: 8c2faeed (fricatives, glides), 86eff23a (voice source), cffbff89 (tube losses), 0c86691e (consonants).

| judge | condition | voice | fricatives, glides | voice source | tube losses | consonants |
|---|---|---|---|---|---|---|
| hubert-large | clean | man | 25.1 | 24.8 | 24.2 | 24.2 |
| moonshine-base | clean | man | 25.8 | 24.9 | 23.2 | 24.7 |
| parakeet-tdt | clean | man | 9.7 | 9.7 | 9.1 | 8.2 |
| whisper-small | clean | man | 18.6 | 19.4 | 17.4 | 16.1 |
| hubert-large | clean | woman | 26.5 | 29.3 | 28.3 | - |
| moonshine-base | clean | woman | 28.7 | 32.2 | 30.1 | 28.0 |
| parakeet-tdt | clean | woman | 12.7 | 13.4 | 12.8 | 13.1 |
| whisper-small | clean | woman | 21.5 | 21.6 | 20.7 | 20.7 |
| moonshine-base | tel | man | 30.2 | 31.0 | 30.0 | 29.5 |
| parakeet-tdt | tel | man | 13.5 | 13.1 | 12.6 | 12.0 |
| moonshine-base | tel | woman | 37.3 | 36.6 | 35.5 | 36.8 |
| parakeet-tdt | tel | woman | 19.7 | 18.0 | 17.2 | 18.0 |

Differences between consecutive engines (points of WER, paired-bootstrap SE over sentences; z = diff / SE;
sentences worse / better):

| judge | condition | voice | change | diff | SE | z | worse / better |
|---|---|---|---|---|---|---|---|
| hubert-large | clean | man | voice source | -0.34 | 0.48 | -0.7 | 11 / 14 |
| moonshine-base | clean | man | voice source | -0.94 | 1.14 | -0.8 | 20 / 20 |
| parakeet-tdt | clean | man | voice source | +0.09 | 0.66 | +0.1 | 16 / 14 |
| whisper-small | clean | man | voice source | +0.77 | 0.84 | +0.9 | 19 / 13 |
| moonshine-base | tel | man | voice source | +0.77 | 1.23 | +0.6 | 27 / 27 |
| parakeet-tdt | tel | man | voice source | -0.43 | 0.93 | -0.5 | 26 / 22 |
| hubert-large | clean | man | tube losses | -0.51 | 0.69 | -0.7 | 19 / 19 |
| moonshine-base | clean | man | tube losses | -1.62 | 1.18 | -1.4 | 16 / 30 |
| parakeet-tdt | clean | man | tube losses | -0.68 | 0.55 | -1.2 | 10 / 17 |
| whisper-small | clean | man | tube losses | -1.96 | 0.87 | -2.3 | 12 / 25 |
| moonshine-base | tel | man | tube losses | -1.02 | 1.31 | -0.8 | 25 / 32 |
| parakeet-tdt | tel | man | tube losses | -0.43 | 0.76 | -0.6 | 20 / 23 |
| hubert-large | clean | man | consonants | +0.00 | 0.85 | +0.0 | 22 / 24 |
| moonshine-base | clean | man | consonants | +1.45 | 1.41 | +1.0 | 35 / 27 |
| parakeet-tdt | clean | man | consonants | -0.85 | 0.74 | -1.2 | 17 / 25 |
| whisper-small | clean | man | consonants | -1.37 | 1.27 | -1.1 | 18 / 24 |
| moonshine-base | tel | man | consonants | -0.51 | 1.43 | -0.4 | 38 / 42 |
| parakeet-tdt | tel | man | consonants | -0.60 | 1.11 | -0.5 | 26 / 27 |
| hubert-large | clean | man | net: 8c2faeed -> 0c86691e | -0.85 | 1.08 | -0.8 | 32 / 35 |
| moonshine-base | clean | man | net: 8c2faeed -> 0c86691e | -1.11 | 1.40 | -0.8 | 38 / 34 |
| parakeet-tdt | clean | man | net: 8c2faeed -> 0c86691e | -1.45 | 0.76 | -1.9 | 19 / 31 |
| whisper-small | clean | man | net: 8c2faeed -> 0c86691e | -2.56 | 1.29 | -2.0 | 22 / 37 |
| moonshine-base | tel | man | net: 8c2faeed -> 0c86691e | -0.77 | 1.50 | -0.5 | 38 / 41 |
| parakeet-tdt | tel | man | net: 8c2faeed -> 0c86691e | -1.45 | 1.26 | -1.1 | 29 / 33 |
| hubert-large | clean | woman | voice source | +2.82 | 0.87 | +3.2 | 39 / 18 |
| moonshine-base | clean | woman | voice source | +3.50 | 1.28 | +2.7 | 35 / 20 |
| parakeet-tdt | clean | woman | voice source | +0.68 | 0.81 | +0.8 | 16 / 13 |
| whisper-small | clean | woman | voice source | +0.09 | 1.05 | +0.1 | 21 / 20 |
| moonshine-base | tel | woman | voice source | -0.68 | 1.29 | -0.5 | 24 / 33 |
| parakeet-tdt | tel | woman | voice source | -1.71 | 0.94 | -1.8 | 14 / 31 |
| hubert-large | clean | woman | tube losses | -1.02 | 0.61 | -1.7 | 16 / 27 |
| moonshine-base | clean | woman | tube losses | -2.05 | 1.13 | -1.8 | 16 / 28 |
| parakeet-tdt | clean | woman | tube losses | -0.60 | 0.69 | -0.9 | 13 / 22 |
| whisper-small | clean | woman | tube losses | -0.94 | 0.68 | -1.4 | 13 / 19 |
| moonshine-base | tel | woman | tube losses | -1.11 | 1.23 | -0.9 | 24 / 30 |
| parakeet-tdt | tel | woman | tube losses | -0.77 | 0.70 | -1.1 | 17 / 20 |
| moonshine-base | clean | woman | consonants | -2.13 | 1.27 | -1.7 | 20 / 29 |
| parakeet-tdt | clean | woman | consonants | +0.26 | 0.67 | +0.4 | 16 / 13 |
| whisper-small | clean | woman | consonants | +0.00 | 0.82 | +0.0 | 22 / 20 |
| moonshine-base | tel | woman | consonants | +1.28 | 1.34 | +0.9 | 24 / 26 |
| parakeet-tdt | tel | woman | consonants | +0.77 | 0.78 | +1.0 | 23 / 12 |
| moonshine-base | clean | woman | net: 8c2faeed -> 0c86691e | -0.68 | 1.52 | -0.5 | 33 / 35 |
| parakeet-tdt | clean | woman | net: 8c2faeed -> 0c86691e | +0.34 | 0.99 | +0.3 | 21 / 24 |
| whisper-small | clean | woman | net: 8c2faeed -> 0c86691e | -0.85 | 1.13 | -0.8 | 25 / 33 |
| moonshine-base | tel | woman | net: 8c2faeed -> 0c86691e | -0.51 | 1.64 | -0.3 | 35 / 43 |
| parakeet-tdt | tel | woman | net: 8c2faeed -> 0c86691e | -1.71 | 1.04 | -1.6 | 24 / 32 |

| voice | change | cells | mean diff | worst z | cells worse by > 2 SE | cells better by > 2 SE |
|---|---|---|---|---|---|---|
| man | voice source | 6 | -0.01 | +0.9 | 0 | 0 |
| man | tube losses | 6 | -1.04 | -0.6 | 0 | 1 |
| man | consonants | 6 | -0.31 | +1.0 | 0 | 0 |
| man | net: 8c2faeed -> 0c86691e | 6 | -1.36 | -0.5 | 0 | 0 |
| woman | voice source | 6 | +0.78 | +3.2 | 2 | 0 |
| woman | tube losses | 6 | -1.08 | -0.9 | 0 | 0 |
| woman | consonants | 5 | +0.04 | +1.0 | 0 | 0 |
| woman | net: 8c2faeed -> 0c86691e | 5 | -0.68 | +0.3 | 0 | 0 |
