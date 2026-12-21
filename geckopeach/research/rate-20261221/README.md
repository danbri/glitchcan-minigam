# Speech rate and timing structure (2026-12-21)

Record: docs/geckopeach-rate-20261221.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-rate-20261221.md). Lessons: the geckopeach
skill, "Speech rate". Nothing adopted; the knobs (`RATE_KNOBS`, src/planner.js) are all off.

| file | what it is |
|---|---|
| scripts/rmeas.py | timing per phone class, ARCTIC reference against engine (aligned or planner) times of the same texts; rates, final lengthening, pauses |
| scripts/run.sh | render 50 or 150 sentences with knobs + UTMOS22 + judges (copy of function-20261221 run.sh; judges "none" = UTMOS22 only) |
| scripts/mosd.py | UTMOS22 paired difference +- bootstrap SE, any number of sentences |
| knobs/*.json | the variants (names as in the record, section 4) |
| meas/meas-*.txt | timing tables; meas/*.json.gz: phone times (a-* aligned renders, e0-* planner), ARCTIC texts, man and woman |
| screen50-*.txt, runs50/ | 50-sentence screen (UTMOS22, Parakeet + Whisper), transcripts |
| man-150-2judges.txt, utmos150-*.txt, bg-150-W2-2judges.txt, runs150/ | 150-sentence results and transcripts. runs150/M-*: master; its transcripts are function-20261221 runs150/H1 (man, woman) and H1bg (boy, girl), UTMOS22 per clip identical |
| clips/U1S, clips/A1 | before (master) / after (variant) pairs, 64 kbit/s MP3 |

ARCTIC audio and renders stay in the scratchpad; they are not committed. Phone references: duration-20261216 (bdl/slt ann.json).
