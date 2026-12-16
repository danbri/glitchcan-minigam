# Large-set WER (150 Harvard sentences, lists 4 and 7-20)

Corpus WER in %. Engines: 8c2faeed (fricatives, glides), 86eff23a (voice source), cffbff89 (tube losses), 0c86691e (consonants).

| judge | condition | voice | fricatives, glides | voice source | tube losses | consonants |
|---|---|---|---|---|---|---|
| parakeet-tdt | clean | man | 9.7 | 9.7 | 9.1 | 8.2 |
| whisper-small | clean | man | 18.6 | - | - | - |
| parakeet-tdt | clean | woman | 12.7 | 13.4 | 12.8 | 13.1 |

Differences between consecutive engines (points of WER, paired-bootstrap SE over sentences; z = diff / SE;
sentences worse / better):

| judge | condition | voice | change | diff | SE | z | worse / better |
|---|---|---|---|---|---|---|---|
| parakeet-tdt | clean | man | voice source | +0.09 | 0.66 | +0.1 | 16 / 14 |
| parakeet-tdt | clean | man | tube losses | -0.68 | 0.55 | -1.2 | 10 / 17 |
| parakeet-tdt | clean | man | consonants | -0.85 | 0.74 | -1.2 | 17 / 25 |
| parakeet-tdt | clean | woman | voice source | +0.68 | 0.81 | +0.8 | 16 / 13 |
| parakeet-tdt | clean | woman | tube losses | -0.60 | 0.69 | -0.9 | 13 / 22 |
| parakeet-tdt | clean | woman | consonants | +0.26 | 0.67 | +0.4 | 16 / 13 |

| voice | change | cells | mean diff | worst z | cells worse by > 2 SE | cells better by > 2 SE |
|---|---|---|---|---|---|---|
| man | voice source | 1 | +0.09 | +0.1 | 0 | 0 |
| man | tube losses | 1 | -0.68 | -1.2 | 0 | 0 |
| man | consonants | 1 | -0.85 | -1.2 | 0 | 0 |
| woman | voice source | 1 | +0.68 | +0.8 | 0 | 0 |
| woman | tube losses | 1 | -0.60 | -0.9 | 0 | 0 |
| woman | consonants | 1 | +0.26 | +0.4 | 0 | 0 |
