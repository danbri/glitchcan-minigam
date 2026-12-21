# /DH/ level, G1, medial "a" (2026-12-21)

Record: docs/geckopeach-dh-20261221.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-dh-20261221.md). Lessons: the geckopeach skill,
"/DH/ level". ADOPTED: onsetWords '' in the man and boy `plan` (src/voices.js). /DH/ knobs: rejected (off).

| file | what it is |
|---|---|
| scripts/meas.sh | ARCTIC texts: render, align, awmeas (aweak-20261221 scripts) for one knob set and voice |
| scripts/judges.sh, quick1.sh | four judges in turn; the aweak fast check with one render worker |
| scripts/firstword.py | first word of chosen sentences right or not, per judge and condition |
| scripts/bytecheck.sh | md5 of 12 sentences x 4 voices, default knobs, two checkouts |
| knobs/ | D1, D1w, D1k, D2, D12, DA, DB (/DH/), G1-<voice> (whole plan with onsetWords ''), A65, R3 (medial "a") |
| meas/ | per-token measures (gz) and tables against bdl / slt |
| runs150/ | 150-sentence transcripts and UTMOS22: D1-man, D2-man, D12-man (3 judges), D1w (woman), G1-man, G1-boy, G1-wbg (UTMOS22 only) |
| runsquick/ | fast-check transcripts A65, R3 (39 "a" sentences, man) |
| *-vs-master-150-*.txt, awcount-*.txt, firstword-*.txt, utmos150.txt | four-judge rule, miss counts, UTMOS22 |
| clips/ | MP3 before/after: man 111 and boy 130 (G1), man 6 (D1, rejected) |

Bases: the master renders of research/aweak-20261221 (runs150/Ga-man, Ga). Audio stays in the scratchpad.
