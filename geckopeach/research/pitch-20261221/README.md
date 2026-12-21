# Pitch contour heights against CMU ARCTIC (2026-12-21)

Record: docs/geckopeach-pitch-20261221.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-pitch-20261221.md). Lessons: the geckopeach
skill, "Pitch contour fit". ADOPTED: `nuclear` 0.6 in the girl's `plan` (src/voices.js), for naturalness only.

| file | what it is |
|---|---|
| scripts/fitp.sh | planned f0 contour on the ARCTIC texts and its measures (accent-20261221 aplan.mjs + ameas.py plan) |
| scripts/run.sh | render 50 or 150 sentences with knobs + UTMOS22 + judges (copy of aweak-20261221 run.sh) |
| scripts/judges.sh | four judges in turn on a run dir |
| scripts/sub.py | a run dir with some voices of another (to judge only those) |
| scripts/mosd.py | UTMOS22 paired difference +- bootstrap SE |
| scripts/position.py, scripts/lastword.py | word misses by position; last-word misses +- paired SE |
| scripts/bytecheck.sh | 12 sentences x 4 voices, md5 of two checkouts with default knobs |
| knobs/*.json | the variants (names as in the record) |
| meas/*.md | planned-contour tables (man re bdl, woman re slt), girl/boy planned and aligned |
| utmos150.txt, screen50.txt | UTMOS22 of all variants on 150; the 50-sentence screen of N6 |
| *-vs-master-150-*.txt, lastword-150.txt | four-judge comparisons (cmp5.py) and last-word misses |
| runs150/, runs50/ | transcripts (hyp-*.json), mos.json, knobs, manifests. Base = master renders (dh-20261221 G1-man, G1-boy; aweak-20261221 Ga woman, girl) |
| clips/ | before / after MP3 pairs: girl (adopted), man N6 (rejected) |

ARCTIC audio and renders stay in the scratchpad; they are not committed.
