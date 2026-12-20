# Stop releases (2026-12-16 to 2026-12-20)

Record: docs/geckopeach-release-20261216.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release-20261216.md). Lesson: the geckopeach
skill, "Stop releases". Adopted: `votCR` 1.6 for man and woman (voices.js `plan.CONS_KNOBS`).

| file | what it is |
|---|---|
| rel.py | stop releases by stop and context (`table`), 1-8 kHz envelope at the release (`env`); same code on ARCTIC and renders |
| meas.py, cref.py, arc.sh, q.sh, q150.sh, save.sh, mosd.py, diffh.py | copies of the coda-d scripts with paths fixed |
| mrun.sh | ARCTIC render (arc.sh) then rel.py, one job at a time |
| meas-*.txt, env-*.txt | the measurement tables (e0 = master; nb transient off, nf release noise off; c1m/c1w, lv*, vc* calibration) |
| knobs/*.json | the variants |
| runs/<name>/ | 50-sentence transcripts (four judges), manifest, UTMOS22 |
| runs150/<name>/ | 150-sentence transcripts; wbase2 = the woman base on the new master (prosody 3 O2) |
| *-vs-base-50.txt, *-150.txt | the four-judge rule (research/prosody2-20261216/cmp4.py) |
| *.stops.txt | both-judge stop error classes (tools/errors/classes.py, stops.py classes) |
| screen-utmos.txt | the UTMOS22 screen |
| clips/*.mp3 | before/after pairs, 64 kbps |

ARCTIC audio and renders stay in the scratchpad; they are not committed.
