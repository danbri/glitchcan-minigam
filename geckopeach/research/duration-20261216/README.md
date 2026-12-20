# Vowel durations against CMU ARCTIC (2026-12-16 to 2026-12-20)

Record: docs/geckopeach-duration-20261216.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-duration-20261216.md). Lessons: the geckopeach
skill, "Vowel durations".

| file | what it is |
|---|---|
| scripts/dur-plan.mjs | planner phone times of the ARCTIC texts for a voice and knobs (no render); `--wav <dir>` also renders at 48 kHz |
| scripts/align.py | PocketSphinx phone times of those renders, the same aligner and phones as the ARCTIC references |
| scripts/dclass.py | durations per class (stress, phrase position, next sound, tense/lax/diphthong, syllables in the word, /l/ /r/ nasals), token by token against the reference; syllable rate |
| scripts/scr.sh | render the 150 large-set Harvard sentences with knobs (2 workers, nice) + UTMOS22 |
| scripts/jq.sh | judge queue: lines "dir voices judge" (prosody2 judge2.py, clean + tel) |
| scripts/mosd.py | UTMOS22 paired difference +- bootstrap SE on 150 sentences |
| scripts/save.sh | copy transcripts, manifests, knobs, UTMOS22 from the scratch runs into runs/ |
| table-*.md | the duration tables (engine vs bdl / slt; planner and aligned times) |
| times/*.json.gz | phone times: ARCTIC (bdl-ann, slt-ann), engine planner (e0-*, p-<variant>-*), aligned (a-*). gunzip before dclass.py |
| knobs/*.json | the variants |
| runs/<variant>/ | 150-sentence transcripts, manifest, UTMOS22 (mos.json). runs/B: master; its transcripts are copies of coda-d runs150/M1 (man), prosody3 runs/O2 (woman), B1 (boy), A1 (girl): their UTMOS22 per clip were identical to a fresh render of master |
| *-vs-B-150-*.txt | the four-judge rule (`research/prosody3-20261216/scripts/cmp5.py`) |
| screen-utmos150.txt | UTMOS22 screen, all variants |
| clips/*.mp3 | before (master) / after (adopted T1) pairs, 64 kbps, from the judged 16 kHz renders |

Adopted: T1 (`VOWEL_KNOBS.durTense` 0.85) for woman and girl, in voices.js `plan.VOWEL_KNOBS`. The woman was judged again on the votCR 1.6 master (runs/B3 = that master, its transcripts from release-20261216 runs150/WVC; runs/T3 = T1 on it).
ARCTIC audio and renders stay in the scratchpad; they are not committed.

Commands (scratch dir with bdl/ and slt/ from research/coda-d-20261216/cref.py, then
`node geckopeach/tools/errors/vowel-render.mjs <repo> <dir> --annotate`):

    VOICE=man node scripts/dur-plan.mjs <repo> bdl e0-man.json [knobs.json] [--wav w-e0-man]
    python3 -I scripts/align.py e0-man.json w-e0-man a-e0-man.json
    python3 -I scripts/dclass.py bdl/ann.json a-e0-man.json e0-man.json
