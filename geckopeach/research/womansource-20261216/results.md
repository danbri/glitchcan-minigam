# Woman source variants, 150 large-set sentences

Corpus WER %; diff to M (master settings on this checkout; M86 for the 86eff23a rows) +- paired-bootstrap SE.

| judge | cond | M {} | P {"Rd": 0.95, "openR": 0.9} | A {"openR": 0.9} | B {"Rd": 0.95} | C {"Rd": 1.6} | D {"Rd": 1.3} | E {"openR": 0.4} | M86 {"@": "86eff23a"} | P86 {"@": "86eff23a", "Rd": 0.95, "openR": 0.9} | A86 {"@": "86eff23a", "openR": 0.9} | B86 {"@": "86eff23a", "Rd": 0.95} |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hubert-large | clean | 24.5 | 24.4 (-0.09 +- 0.81) | 23.3 (-1.20 +- 0.53) | 24.4 (-0.09 +- 0.75) | 25.0 (+0.51 +- 0.53) | 24.6 (+0.09 +- 0.64) | 24.2 (-0.26 +- 0.26) | - | - | - | - |
| moonshine-base | clean | 29.3 | 28.6 (-0.68 +- 1.08) | 28.4 (-0.94 +- 0.83) | 28.9 (-0.34 +- 1.13) | 27.6 (-1.71 +- 0.82) | 29.4 (+0.09 +- 1.21) | 29.0 (-0.26 +- 0.81) | - | - | - | - |
