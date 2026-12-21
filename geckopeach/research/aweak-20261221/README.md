# "a" heard as "the" (2026-12-21)

Record: docs/geckopeach-aweak-20261221.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-aweak-20261221.md). Lessons: the geckopeach
skill, "a and the". ADOPTED: `VOWEL_KNOBS` onsetRamp 0.025, onsetCreak 0.6, onsetWords 'a' in every voice's `plan`
(src/voices.js).

| file | what it is |
|---|---|
| scripts/awcount.py | misses of chosen words per run and voice, by position (sentence-initial / after voiced / after voiceless), heard as what |
| scripts/awmeas.py, awtable.py | measures of a, the, that, but, at, in against CMU ARCTIC (onset rise, /DH/ level and bands, F1/F2, f0) and their table |
| scripts/quick.sh | render only the large-set sentences with a word + one or two judges: fast check of the intended effect |
| scripts/run.sh, mosd.py | 150 sentences: render + UTMOS22 (+ judges); UTMOS22 paired difference (copies of the accent-20261221 scripts) |
| knobs/*.json | the variants (names as in the record) |
| meas/ | table-master.md and per-token measures (bdl, slt, engine master, G1) |
| runs150/ | 150-sentence UTMOS22 and transcripts: Ga-man, Ga (woman, boy, girl), Gr (UTMOS22 only), M2 (UTMOS22 only) |
| runsquick/ | fast-check transcripts (39 "a" sentences; Bat, T1at: 11 at/but/that sentences) |
| Ga-vs-master-150-*.txt, awcount-Ga-150-*.txt, utmos150.txt | four-judge rule, "a" counts, UTMOS22 tables |
| clips/ | before (master) / after (Ga) MP3 pairs, sentences 20, 47, 80, all voices |

Bases (current master before this work): accent-20261221 runs150/P2-man, P3-woman, P2-bg (girl); function-20261221
runs150/H1bg (boy). ARCTIC audio and renders stay in the scratchpad.
