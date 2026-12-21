# Accent timing in syllables (2026-12-21)

Record: docs/geckopeach-accent-20261221.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-accent-20261221.md). Lessons: the geckopeach
skill, "Accent timing". ADOPTED: `accentPeakSyl` 0.25 in the man's and the girl's `plan`, 0.3 in the woman's (src/voices.js).

| file | what it is |
|---|---|
| scripts/aplan.mjs | planner phone times and the planned f0 contour for the CMU ARCTIC texts (copy of duration-20261216 dur-plan.mjs + f0); --wav renders |
| scripts/ameas.py | accent and pitch measures (peak alignment, rise, fall in ms and syllables, heights, declination, final fall, range, microprosody), the same code on Praat tracks of recordings / renders and on planned contours; `table` |
| scripts/run.sh | render 50 or 150 sentences with knobs + UTMOS22 + judges (copy of rate-20261221 run.sh; W=1 for one render worker) |
| scripts/mosd.py | UTMOS22 paired difference +- bootstrap SE |
| knobs/*.json | the variants (names as in the record) |
| meas/*.md | tables: master against ARCTIC, the variants (planned), man aligned P1/P2; meas/*.json.gz: per-accent measures |
| screen50-man.txt, runs50/ | 50-sentence screen of the man (UTMOS22, Parakeet + Whisper) |
| runs150/ | 150-sentence UTMOS22 and transcripts (P1 man two judges, P2 all voices four judges, UP2 man two judges, A4 UTMOS22 only, P3 woman and boy four judges). Bases: rate-20261221 runs150/M-man (man), function-20261221 runs150/H1 (woman) and H1bg (boy, girl) |
| clips/P2, clips/P3 | before (master) / after (adopted) MP3 pairs: man and girl (0.25), woman (0.3) |

ARCTIC audio and renders stay in the scratchpad; they are not committed. Phone references: duration-20261216 (bdl/slt ann.json).
