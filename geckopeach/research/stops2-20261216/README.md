# Voiced stops 2: /g/, "glue", "hogs" (2026-12-16)

Record: docs/geckopeach-stops2-20261216.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-stops2-20261216.md). Lesson: the geckopeach
skill, "Voiced stops 2".

## Files

| file | what it is |
|---|---|
| meas-base.txt | `tools/errors/stops.py measure` + `bars`: bdl, engine man (e0-man), slt, engine woman (e0-woman), 150 ARCTIC sentences |
| meas-ww.txt | the same, woman with wall 0.8 and 1.2 |
| gon-*.txt | onset burst bands by next sound (`gon.py`, a copy of research/coda-20261216/gon.py with the path fixed) |
| cref.py | copy of research/coda-20261216/cref.py (150 ARCTIC references with PocketSphinx phone times) |
| arc.sh | render the 150 ARCTIC texts for one voice with a knob file (ref.json for stops.py and gon.py) |
| q.sh | copy of research/coda-20261216/q.sh that waits for new lines until a line STOP (50-sentence jobs) |
| q150.sh | queue for the 150 large-set sentences (prosody2 lrender.py, judge2.py, mos2.py) |
| knobs/*.json | the variants (wallGain 0.10417 = woman wall 1.0 when only the woman is rendered) |
| pv.json, pw.json, pm.json; probe*-parakeet.json | 6-sentence probes (sentences 1, 3, 7, 19, 34, 38) and their Parakeet transcripts |
| runs/<variant>/ | 50-sentence transcripts (four judges), manifest, UTMOS22 |
| runs150/<variant>/ | 150-sentence transcripts (man) |
| *-vs-base-50.txt/json, ml4-vs-base-150.txt/json | the four-judge rule (`research/prosody2-20261216/cmp4.py`) |
| *.w.stops.txt, *.m.stops.txt | stop error classes, both judges (woman, man) |
| clips/*.mp3 | before/after pairs, 64 kbps |

ARCTIC audio and renders stay in the scratchpad; they are not committed.
