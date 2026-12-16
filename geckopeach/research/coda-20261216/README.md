# Word-final stops, /gl/ /kl/, and "well" (2026-12-16)

Record of the work on two open faults: word-final /k t p/ releases too loud against CMU ARCTIC bdl/slt ("glue" and
"hogs" misheard), and "well" heard as "rail". Summary: docs/geckopeach-errors-20261215.md, section "Word-final stops
and /l/ (2026-12-16)"; lesson: the geckopeach skill, "Word-final stops".

## Tools (this folder)

| file | what it does |
|---|---|
| coda.py | `measure <dir>...` / `compare` / `words`: each word-final stop in ARCTIC recordings (PocketSphinx phone times, `ref.json`) and in engine renders of the same texts (planner phone times, `tools/errors/vowel-render.mjs`): context (pause, vowel, consonant next), closure and silent duration, release found as a 1-8 kHz rise of 10 dB or more, burst level (blev) and band levels 0-1, 1-2, 2-4, 4-8 kHz re the same band of the vowel before, noise duration, energy, aspiration. Output: coda-arctic.txt / .json |
| gon.py | onset stop burst bands (0-.5 ... 4-8 kHz) re the next vowel, by next sound (L, R, back, front vowel): velar-onset-bands.txt |
| vtrack.py | `vtrack.py V NEXT fmax dir...`: F1-F3 at 20/50/80 % of vowel V before NEXT (`*` = any) |
| cref.py | copy of tools/ceiling-ref.py that writes 150 ARCTIC references (skips sentences that PocketSphinx cannot align, unique word tokens, no f0) |
| trace.mjs, seg.mjs | per-block trace of oral pressure, minimum area and burst for one text; engine phone times |
| mini.py | probe: a few Harvard indices under several knob sets in one directory (judge.py reads `<variant>_<voice>` as voices) |
| q.sh | sequential job queue under nice (one judge at a time): lines `dir judge [voices]` or `dir render:<knobs.json>` |
| knobs/*.json | the variants judged (below) |

ARCTIC audio stays in the scratchpad; it is not committed.

## Measurements: word-final stops (150 sentences per speaker)

blev = burst level in dB re the vowel before; rel% = share of tokens with a detected release. `eng0` = master.

| stop, context | bdl | engine man | slt | engine woman |
|---|---|---|---|---|
| T before pause: rel%, blev | 0 %, (none) | 100 %, -6.1 | 36 %, -25.6 | 100 %, -7.5 |
| T all: blev, 4-8 kHz band | -16.2, -4.1 | -6.5, +19.7 | -14.3, -3.0 | -7.2, +16.9 |
| D before pause: rel%, blev | 5 %, -20.8 | 100 %, -0.7 | 65 %, -15.3 | 100 %, -9.6 |
| D all: blev, 4-8 kHz | -12.3, -5.4 | -0.8, +22.9 | -8.1, -0.6 | -5.4, +11.7 |
| K before pause: rel%, blev | 50 %, -29.7 | 100 %, -8.7 | 0 % | 100 %, -16.2 |
| K all: blev | -17.3 | -12.0 | -16.8 | -16.9 |
| P all: blev | -17.8 | -27.0 | -16.4 | -27.6 |

So the excess is in the phrase-final /t d k/ (15-25 dB, not 8) and the alveolar 4-8 kHz band in every context; /p/
is already too weak. Release noise (burst plus frication) is short: engine 8-11 ms, ARCTIC 34-42 ms (T, D all).
Turning the release transient off (burstGain 0) or the release jet off (stopRelease 0) each removed part of the
excess: both sources share it.

A separate fault came out of the trace of "He closed now": the release transient fired when the VELUM opened during
the /d/ closure (the rule `closed = m < 0.002 && velum < 0.05` counts the nasal port as part of the closure), with the
oral pressure still held: 4-8 kHz 20-35 dB over bdl for /d t/ before /n m/. Knob `velumBurst` (1 = old rule, 0 =
oral closure only), tract-core.js and formant.js.

## Measurements: /gl/ /kl/ ("glue")

Onset velar burst bands re the vowel (velar-onset-bands.txt): bdl G+L -17/-16/-16 dB at 0-0.5/0.5-1/1-2 kHz, engine
man -8/-35/-38; K+L bdl -23/-19/-15, engine -55/-55/-40. The dark /l/ took the tongue body from the velar at once
(nextUses gave /l/ TIP+BODY), the body moved to the /l/ place during the closure, the closure slid and opened 40-60 ms
late with no burst: "glue" heard as "blue". Knob `GESTURE_KNOBS.lVelarGap` (s): after /k g/ the /l/ body waits this
long; 0.02 gives the release 24 ms after the segment end and G+L -13/-11 at 1-3 kHz (bdl -16/-32), but K+L is now
too loud at 1-4 kHz (+1 to +11 against bdl -15 to -25). The woman's "glue" fault is another one: her /g/ voice bar is at
the vowel level at 0-0.5 kHz (slt -13.5) and the judges hear /b/ or /m/ ("Blue", "Move"); not changed here.

## Measurements: "well"

The judges hear EY (rail, whale, HuBERT WALE). bdl EH before /l/ in the word: F2 1458/1421/1341 Hz at 20/50/80 %
(EH elsewhere 1630); the engine had 1751 (bdl's EY before /l/). slt EH+L 1657, engine woman 2022. Knob
`VOWEL_KNOBS.preL`: IH EH AE before /l/ in the same word move this share towards UH, tongue body only (q0-q3; the lips
stay the vowel's). preL 0.5: man EH+L F2 1567/1526/1512, F3 2581 (bdl 2752); woman 1808/1757/1748, F3 3038 (slt
3124). With UH's lips as well, F3 fell to 2497/2886 and Parakeet heard "help" as "earths", "well" as "whirl". IY is
not retracted in bdl and EY overshot, so they are not in the set. Engine EH is also 2x too long (160 ms against 60-90
ms, ARCTIC); durations are not changed here.

/w/ before the vowel: F2 1117 Hz between vowels (bdl 762), F3 2418 (bdl 2569); the w5 knobs of
research/w-20261216 (bdl's formants) turned "rail" into "whale" on the probe but did not win earlier; not taken.

## Judged variants and result

All cmp4.py outputs (all 50 and held-out 30): results.txt; error classes: classes-base.txt, classes-g5.txt,
classes-g8.txt; word counts: words.py. Taken: g8 (`velumBurst` 0, `lVelarGap` 0.02, `preL` 0.5). Man -0.13, woman
-0.32 WER points over four judges x clean/tel, no cell worse by 2 SE, UTMOS22 level; held-out -0.32 / -0.21. Not
taken: the glottalised and expanded codas (g4, g5): they match ARCTIC's levels and cost the judges (g4 man +0.89,
woman UTMOS22 -0.012 ± 0.005). Tables: docs/geckopeach-errors-20261215.md, "Word-final stops and /l/".
