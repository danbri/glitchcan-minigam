# Woman source variants, 150 large-set sentences

Corpus WER %; diff to M (master) +- paired-bootstrap SE.

| judge | cond | M {} | P {"Rd": 0.95, "openR": 0.9} | A {"openR": 0.9} | B {"Rd": 0.95} | C {"Rd": 1.6} | D {"Rd": 1.3} | E {"openR": 0.4} |
|---|---|---|---|---|---|---|---|---|
| hubert-large | clean | 24.5 | 24.4 (-0.09 +- 0.81) | 23.3 (-1.20 +- 0.53) | 24.4 (-0.09 +- 0.75) | 25.0 (+0.51 +- 0.53) | 24.6 (+0.09 +- 0.64) | 24.2 (-0.26 +- 0.26) |
