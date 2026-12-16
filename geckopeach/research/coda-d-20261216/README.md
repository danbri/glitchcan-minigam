# Coda /d/ and /b/ after a nasal (2026-12-16)

Record: docs/geckopeach-coda-d-20261216.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-coda-d-20261216.md). Lesson: the geckopeach
skill, "Coda /d/ and /b/ after a nasal".

## Files

| file | what it is |
|---|---|
| meas.py | `nd`: /b d g/ after a nasal (closure level re the nasal, 0.06-2, 0.06-0.4, 0.4-2 kHz; release); `bon`: word-initial /b/ (release, burst re the vowel, time for 0.3-3 kHz to come within 12/6/3 dB of the vowel), by next sound. Same code on ARCTIC (cref.py dirs) and engine renders (arc.sh dirs) |
| meas-nd.txt, meas-bon.txt | the tables (bdl, slt, engine e0 = master, and the variants) |
| cref.py, gon.py, arc.sh, q.sh, q150.sh | copies of the stops2 scripts with paths fixed (150 ARCTIC references; engine renders of the same texts; job queues under nice, one process per queue) |
| diffh.py | per-sentence transcript differences between two runs for one judge |
| save.sh | copies transcripts, manifests and UTMOS22 from the scratch runs into runs/ and runs150/ |
| knobs/*.json | the variants |
| qa.txt, qb.txt | the job lists of the two queues |
| runs/<variant>/ | 50-sentence transcripts (four judges), manifest, UTMOS22 (mos.json) |
| runs150/<variant>/ | 150-sentence transcripts (runs150/wbase: the woman base, all four judges, rendered from master here) |
| *-vs-base-50.txt, *-vs-base-150.txt | the four-judge rule (`research/prosody2-20261216/cmp4.py`) |
| *.stops.txt | stop error classes, both judges (`tools/errors/classes.py`, `stops.py classes`) |
| clips/*.mp3 | before/after pairs, 64 kbps (man: master vs M1; woman: master vs W1) |

Adopted: M1 (knobs/S5.json) for the man, W1 (knobs/W1.json) for the woman, in voices.js `plan.CONS_KNOBS`.

runs/base: master; its transcripts are those of research/stops2-20261216/runs/base (the Parakeet transcripts of a fresh
render were byte-identical). runs150/base: man from research/stops2-20261216/runs150/L-mbase, woman Parakeet, Moonshine
and HuBERT from the prosody3 baseline B1 (wip/geckopeach-prosody3; its man Parakeet transcripts are identical to
L-mbase), woman Whisper judged here.

ARCTIC audio and renders stay in the scratchpad; they are not committed.
