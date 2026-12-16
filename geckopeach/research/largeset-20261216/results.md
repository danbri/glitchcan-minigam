# Large-set WER (150 Harvard sentences, lists 4 and 7-20)

Corpus WER in %. Engines: 8c2faeed (fricatives, glides), 86eff23a (voice source), cffbff89 (tube losses), 0c86691e (consonants).

| judge | condition | voice | fricatives, glides | voice source | tube losses | consonants |
|---|---|---|---|---|---|---|
| parakeet-tdt | clean | man | 9.7 | 9.7 | 9.1 | 8.2 |
| whisper-small | clean | man | 18.6 | - | - | - |
| parakeet-tdt | clean | woman | 12.7 | 13.4 | 12.8 | 13.1 |
| whisper-small | clean | woman | 21.5 | - | - | - |
| parakeet-tdt | tel | man | 13.5 | 13.1 | 12.6 | 12.0 |
| parakeet-tdt | tel | woman | 19.7 | 18.0 | 17.2 | 18.0 |

Differences between consecutive engines (points of WER, paired-bootstrap SE over sentences; z = diff / SE;
sentences worse / better):

| judge | condition | voice | change | diff | SE | z | worse / better |
|---|---|---|---|---|---|---|---|
| parakeet-tdt | clean | man | voice source | +0.09 | 0.66 | +0.1 | 16 / 14 |
| parakeet-tdt | tel | man | voice source | -0.43 | 0.93 | -0.5 | 26 / 22 |
| parakeet-tdt | clean | man | tube losses | -0.68 | 0.55 | -1.2 | 10 / 17 |
| parakeet-tdt | clean | man | consonants | -0.85 | 0.74 | -1.2 | 17 / 25 |
| parakeet-tdt | tel | man | tube losses | -0.43 | 0.76 | -0.6 | 20 / 23 |
| parakeet-tdt | tel | man | consonants | -0.60 | 1.11 | -0.5 | 26 / 27 |
| parakeet-tdt | clean | woman | voice source | +0.68 | 0.81 | +0.8 | 16 / 13 |
| parakeet-tdt | tel | woman | voice source | -1.71 | 0.94 | -1.8 | 14 / 31 |
| parakeet-tdt | clean | woman | tube losses | -0.60 | 0.69 | -0.9 | 13 / 22 |
| parakeet-tdt | clean | woman | consonants | +0.26 | 0.67 | +0.4 | 16 / 13 |
| parakeet-tdt | tel | woman | tube losses | -0.77 | 0.70 | -1.1 | 17 / 20 |
| parakeet-tdt | tel | woman | consonants | +0.77 | 0.78 | +1.0 | 23 / 12 |

| voice | change | cells | mean diff | worst z | cells worse by > 2 SE | cells better by > 2 SE |
|---|---|---|---|---|---|---|
| man | voice source | 2 | -0.17 | +0.1 | 0 | 0 |
| man | tube losses | 2 | -0.56 | -0.6 | 0 | 0 |
| man | consonants | 2 | -0.72 | -0.5 | 0 | 0 |
| woman | voice source | 2 | -0.51 | +0.8 | 0 | 0 |
| woman | tube losses | 2 | -0.69 | -0.9 | 0 | 0 |
| woman | consonants | 2 | +0.52 | +1.0 | 0 | 0 |
