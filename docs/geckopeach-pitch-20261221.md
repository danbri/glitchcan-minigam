# Geckopeach: pitch contour heights against CMU ARCTIC (2026-12-21)

Question: the owner hears "odd pitch" and "computery". The accent record
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-accent-20261221.md) left these faults open: the
accents are 1 to 1.7 st taller than CMU ARCTIC, the declination is a third of ARCTIC's, and the final fall is too large.
Fit the accent heights, declination, final fall and range to ARCTIC (bdl for the man, slt for the woman, boy and
girl), for intelligibility first and naturalness second.

Data, scripts, transcripts, tables, clips: `geckopeach/research/pitch-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/pitch-20261221). Skill section: "Pitch
contour fit" in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

Result:
- **One knob fits most of the gap: `nuclear`** (it was already in the planner, default 1; the scale of the last accent
  of a phrase with two or more accents). At 0.6 the planned contour moves to ARCTIC on the last peak (man 2.6 -> 1.0 st
  over the median, bdl 0.6), the final fall (6.3 -> 4.7 st, bdl 4.8), the top line (-0.6 -> -1.1 st/s, bdl -1.5) and
  the step between peaks (-0.4 -> -0.8 st, bdl -0.7). The same for the other voices against slt.
- **ADOPTED for the girl only, for naturalness: `nuclear` 0.6** in her `plan` (`src/voices.js`). 150 sentences:
  UTMOS22 +0.026 +- 0.005 (5 SE); four-judge mean WER +0.32 +- 0.33 (flat: 1 SE worse, not better); no cell worse by 2 SE.
  The intelligibility did NOT improve. This passes the rule only through the clause "flat on WER, UTMOS22 up by more
  than 2 SE". If the owner wants the strict reading (intelligibility must improve), remove `nuclear: 0.6` from the
  girl's `plan`.
- **NOT adopted for the man, the woman or the boy.** A lower last accent costs Moonshine base by more than 2 SE (man
  N8 Moonshine tel +2.3 +- 0.9; woman N6 Moonshine clean +1.5 +- 0.7; boy N6 +1.5 +- 0.7). The man's UTMOS22 also falls
  with every step towards bdl (-0.004 to -0.026). A TALLER last accent (nuclear 1.2) also costs Moonshine (man tel +1.8,
  woman clean +2.1) and UTMOS22: the master setting is a local optimum for these judges in both directions.
- Smaller accents (accent 1.1-1.2), downstep (accentStep 0.88), a steeper baseline (declination 3.5), a higher final low
  (finalLow -1.5, -2) and a new top line in time (accentDecl, below) all lowered UTMOS22 or did not raise it.

## 1. Method

- References: the 150 CMU ARCTIC sentences of the duration, rate and accent work (bdl, slt; PocketSphinx phone times in
  our phones, `research/duration-20261216`). Measures: `research/accent-20261221/scripts/ameas.py` (Praat f0, 10 ms;
  semitones re the speaker's median; accent = primary-stress vowel of a content word; peak, rise, fall, heights of the
  first and last accent, phrase slope, top line through the peaks, step between peaks, final fall from the last peak to
  the end of voicing, final low, p95-p5 range).
- Engine: the planner's own contour on the same texts (`scripts/fitp.sh`, which runs accent-20261221 `aplan.mjs` and
  `ameas.py plan`; seconds per variant), so the knobs are fitted by analysis by synthesis. For the adopted setting the
  renders were also aligned with the SAME aligner (`duration-20261216/scripts/align.py`) and tracked by the SAME Praat
  settings as the recordings (section 5).
- Boy and girl: the slt targets. All measures are in semitones re the speaker's own median, so slt's values apply
  without scaling (as in the accent record).
- Judging: UTMOS22 on the 150 large-set sentences for every candidate first (`scripts/run.sh`, `scripts/mosd.py`), a
  50-sentence screen of N6 (UTMOS22 + Parakeet-TDT, `screen50.txt`), then the four judges on 150 sentences (Whisper
  small.en, Parakeet-TDT, Moonshine base, HuBERT large; clean and telephone band; paired bootstrap SE over sentences,
  `research/prosody3-20261216/scripts/cmp5.py`). A candidate was stopped as soon as one cell was worse by more than
  2 SE or UTMOS22 fell by more than 2 SE.
- Base: master 72e89e94. Its renders equal the judged renders of the /DH/ record (man and boy, G1) and the "a" record
  (woman and girl, Ga): 3 sentences x 4 voices, sample difference 0. So those transcripts are the base (`runs/150/B`).
- Byte check: with the new knob at its default, 12 large-set sentences x 4 voices give the same md5 as master
  (`scripts/bytecheck.sh`, "SAME"). check.mjs 0 FAIL (10.7 % of a core per voice).

## 2. Master against CMU ARCTIC (planned contour, 150 sentences; medians)

Full tables: `meas/planned-man.md`, `meas/planned-woman.md`, `meas/girl-boy-planned-aligned.md`.

| measure | bdl | man | slt | woman | boy | girl |
|---|---|---|---|---|---|---|
| rise, st (peak - valley before) | 3.12 | 4.04 | 2.65 | 4.39 | 4.01 | 4.40 |
| fall, st | 3.74 | 4.42 | 3.18 | 4.77 | 4.39 | 4.79 |
| first accent peak re median, st | 3.36 | 4.15 | 3.42 | 4.41 | 4.02 | 4.46 |
| last accent peak re median, st | 0.57 | 2.58 | 0.43 | 2.86 | 2.45 | 2.93 |
| phrase range p95-p5, st | 7.32 | 5.65 | 5.09 | 5.82 | 5.37 | 5.87 |
| phrase slope, st/s | -1.84 | -0.64 | -1.40 | -0.70 | -0.66 | -0.71 |
| top line through the peaks, st/s | -1.49 | -0.59 | -1.57 | -0.63 | -0.61 | -0.62 |
| step between peaks, st | -0.71 | -0.40 | -0.73 | -0.41 | -0.42 | -0.41 |
| final fall (last peak to end of voicing), st | 4.84 | 6.34 | 2.52 | 6.67 | 6.28 | 6.70 |
| final fall, ms | 305 | 410 | 340 | 360 | 375 | 380 |
| final low re median, st | -4.65 | -3.76 | -2.17 | -3.82 | -3.83 | -3.79 |

Readings:
1. The largest gap is the LAST accent: 2 to 2.5 st too high in every voice. The first accent is only 0.7-1 st too high.
   So the top line is too flat and the final fall too large (the fall starts from a high last peak; the final low is near
   ARCTIC for the man, 1.6 st too low for the slt voices).
2. The rises and falls are 0.9-1.7 st taller than ARCTIC in every voice.
3. The man's range is SMALLER than bdl's (5.7 against 7.3 st): bdl's range comes from the declination (first accent
   +3.4, final low -4.7), not from the accents.

## 3. Knobs

| knob | table | default | what it does |
|---|---|---|---|
| `nuclear` | VOICE_KNOBS | 1 | (existing) scale of the last accent of a phrase with two or more accents |
| `accentStep` | VOICE_KNOBS | 1 | (existing) downstep: each accent is this share of the one before |
| `accent` | VOICE_KNOBS | 1.37 | (existing) scale of all accent heights |
| `declination`, `pitchTop`, `finalLow` | VOICE_KNOBS | 2.1, 1, -3 | (existing) baseline fall (cap, st), start, final target |
| `accentDecl` | VOICE_KNOBS | 0 | NEW: each accent's height falls by this many st per second of its peak after the phrase start, at most to a quarter of its height (a top line in time, independent of the number of accents) |

Code: `src/voices.js` (VOICE_KNOBS, VOICE_KNOB_RANGES), `src/planner.js` (the accent bumps). The planner had knobs for
every measure; the new one is a top line in time, because `accentStep` downsteps by accent count.

Planned contour of the candidates (man re bdl; full table `meas/planned-man.md`):

| name | knobs | rise st | last peak st | top line st/s | step st | final fall st | final low st | range st |
|---|---|---|---|---|---|---|---|---|
| bdl | | 3.12 | 0.57 | -1.49 | -0.71 | 4.84 | -4.65 | 7.32 |
| master | | 4.04 | 2.58 | -0.59 | -0.40 | 6.34 | -3.76 | 5.65 |
| N6 | nuclear 0.6 | 4.00 | 1.02 | -1.11 | -0.82 | 4.68 | -3.68 | 6.07 |
| N4 | nuclear 0.4 | 4.00 | 0.29 | -1.32 | -1.03 | 3.86 | -3.59 | 6.29 |
| S88 | accentStep 0.88 | 3.04 | 1.05 | -1.18 | -0.82 | 4.65 | -3.63 | 5.71 |
| AD1 | accentDecl 1.0 | 2.14 | 0.15 | -1.55 | -0.98 | 3.52 | -3.40 | 5.50 |
| A11 | accent 1.1 | 3.30 | 1.91 | -0.59 | -0.40 | 5.60 | -3.70 | 5.11 |
| DC35 | declination 3.5 | 3.96 | 1.73 | -0.98 | -0.66 | 5.11 | -3.40 | 6.01 |
| FL15 | finalLow -1.5 | 4.04 | 2.56 | -0.58 | -0.40 | 4.85 | -2.30 | 5.16 |
| N6A12 | nuclear 0.6, accent 1.2 | 3.54 | 0.78 | -1.04 | -0.77 | 4.40 | -3.64 | 5.71 |

For the woman (re slt) N5F15 (nuclear 0.5, finalLow -1.5) is the closest fit: last peak 0.71 (slt 0.43), final fall 2.92
(2.52), final low -2.23 (-2.17), top line -1.38 (-1.57). `accentDecl` 1.0 matches bdl's top line (-1.55) but makes every
accent after the first small (median rise 2.1 st, bdl 3.1): in a 2-3 s phrase the middle accents lose 1-2 st, as much
as the last one does with `nuclear`.

## 4. Results (150 sentences)

UTMOS22, paired difference +- bootstrap SE re master (`utmos150.txt`; * = more than 2 SE):

| name | knobs | man | woman | boy | girl |
|---|---|---|---|---|---|
| N6 | nuclear 0.6 | -0.006 +- 0.002 * | -0.000 +- 0.004 | **+0.016 +- 0.004 *** | **+0.026 +- 0.005 *** |
| N4 | nuclear 0.4 | -0.013 +- 0.002 * | | +0.018 +- 0.005 * | +0.032 +- 0.005 * |
| N8 | nuclear 0.8 | -0.004 +- 0.002 | +0.011 +- 0.003 * | +0.002 +- 0.004 | +0.014 +- 0.004 * |
| NU12 | nuclear 1.2 (the other way) | -0.005 +- 0.002 * | -0.006 +- 0.003 * | | |
| S88 | accentStep 0.88 | -0.015 +- 0.004 * | | | |
| N6A12 | nuclear 0.6, accent 1.2 | -0.026 +- 0.005 * | | | |
| A12 | accent 1.2 | | | -0.016 +- 0.010 | -0.012 +- 0.011 |
| A12NU | accent 1.2, nuclear 1.14 | | | -0.017 +- 0.010 | -0.019 +- 0.011 |
| DC35 | declination 3.5 | -0.011 +- 0.005 | | | |
| AD05 | accentDecl 0.5 | -0.023 +- 0.004 * | +0.007 +- 0.008 | -0.014 +- 0.010 | +0.014 +- 0.011 |
| N6F2 | nuclear 0.6, finalLow -2 | | -0.016 +- 0.004 * | | |
| N5F15 | nuclear 0.5, finalLow -1.5 (slt fit) | | -0.024 +- 0.004 * | -0.051 +- 0.006 * | -0.034 +- 0.006 * |

50-sentence screen of N6 (UTMOS22, Parakeet clean / tel; `screen50.txt`): man -0.001, +0.5 / 0.0; woman +0.005, +0.3 /
+0.5; boy +0.012, 0.0 / -0.3; girl +0.027 (3 SE), -0.3 / -0.3. Flat; it could not rank the voices.

Four judges, WER %, master -> variant, paired SE (`*-vs-master-150-*.txt`; transcripts `runs150/`):

| cell | N6 woman | N6 boy | N6 girl | N8 man | N8 woman | N8 boy | NU12 man | NU12 woman |
|---|---|---|---|---|---|---|---|---|
| Whisper clean | | | +0.7 +- 0.7 | | | | | |
| Whisper tel | | | +1.4 +- 0.9 | | | | | |
| Parakeet clean | +0.3 +- 0.4 | -0.9 +- 0.7 | -0.1 +- 0.6 | +0.6 +- 0.3 | +0.2 +- 0.4 | +0.1 +- 0.6 | +0.7 +- 0.4 | +0.3 +- 0.3 |
| Parakeet tel | -0.4 +- 0.8 | -2.3 +- 0.8 | -1.0 +- 1.0 | -0.6 +- 0.5 | -0.3 +- 0.8 | -1.5 +- 1.1 | -0.6 +- 0.5 | -0.9 +- 0.7 |
| Moonshine clean | **+1.5 +- 0.7** | **+1.5 +- 0.7** | -0.3 +- 0.7 | -0.8 +- 0.8 | +1.3 +- 0.7 | +1.3 +- 0.8 | -0.1 +- 0.7 | **+2.1 +- 0.8** |
| Moonshine tel | +1.7 +- 1.1 | +1.6 +- 0.9 | +0.8 +- 1.2 | **+2.3 +- 0.9** | +0.9 +- 0.7 | +1.9 +- 1.0 | **+1.8 +- 0.9** | +0.1 +- 0.7 |
| HuBERT clean | -0.2 +- 0.4 | +0.6 +- 0.4 | +0.5 +- 0.5 | | -0.1 +- 0.5 | | | |
| HuBERT tel | -0.1 +- 0.5 | -0.3 +- 0.6 | +0.6 +- 0.7 | | +0.2 +- 0.4 | | | |
| mean (cells run) | +0.47 +- 0.29 | +0.03 +- 0.27 | **+0.32 +- 0.33** | +0.38 +- 0.33 | +0.37 +- 0.22 | +0.43 +- 0.46 | +0.45 +- 0.31 | +0.38 +- 0.33 |
| decision | rejected | rejected | ADOPTED (naturalness) | rejected | rejected | rejected | rejected | rejected |

Bold = worse by more than 2 SE (or the adopted mean). Runs were stopped after the first failing cell, to save the slow
judges; Whisper was run only for the girl.

Where the misses are (`lastword-150.txt`, `scripts/lastword.py`, `scripts/position.py`): the cost is NOT in the last
word. Last word missed, master -> variant: girl N6 390 -> 409 of 1200 (+19 +- 12), woman N6 218 -> 225, boy N6 307 ->
305, man N8 125 -> 121, boy N8 195 -> 191 (of 600-900). The Moonshine losses are spread over the middle words.

## 5. Did the intended effect occur? (girl, slt texts; planned contour and Praat on the renders with aligner times)

`meas/girl-boy-planned-aligned.md`:

| measure | slt | girl planned | girl N6 planned | girl aligned | girl N6 aligned |
|---|---|---|---|---|---|
| last accent peak re median, st | 0.43 | 2.93 | 1.21 | 2.69 | 1.06 |
| final fall, st | 2.52 | 6.70 | 4.90 | 6.52 | 4.83 |
| top line, st/s | -1.57 | -0.62 | -1.27 | -0.61 | -1.22 |
| step between peaks, st | -0.73 | -0.41 | -0.88 | -0.40 | -0.85 |
| phrase slope, st/s | -1.40 | -0.71 | -0.95 | -0.69 | -0.90 |
| rise, st | 2.65 | 4.40 | 4.35 | 4.42 | 4.21 |

Yes: the last peak, final fall, top line and step moved about two thirds of the way to slt on the renders too. The rises
(4.2-4.4 st against 2.65) did not change; smaller rises lower UTMOS22 in every voice (prosody2 F2, A11, A12 here).

## 6. Decision

| voice | setting | four-judge mean (150) | worst cell | UTMOS22 | decision |
|---|---|---|---|---|---|
| man | nuclear 0.8 (0.6: UTMOS22 -3 SE) | +0.38 +- 0.33 (4 cells) | Moonshine tel +2.3 +- 0.9 | -0.004 +- 0.002 | not adopted |
| woman | nuclear 0.6 | +0.47 +- 0.29 (6 cells) | Moonshine clean +1.5 +- 0.7 | -0.000 | not adopted |
| woman | nuclear 0.8 | +0.37 +- 0.22 (6 cells; Whisper not run) | Moonshine clean +1.3 +- 0.7 | +0.011 +- 0.003 | not adopted (mean 1.7 SE worse) |
| boy | nuclear 0.6 | +0.03 +- 0.27 (6 cells) | Moonshine clean +1.5 +- 0.7 | +0.016 +- 0.004 | not adopted |
| boy | nuclear 0.8 | +0.43 +- 0.46 (4 cells) | Moonshine tel +1.9 +- 1.0 | +0.002 | not adopted |
| girl | nuclear 0.6 | +0.32 +- 0.33 (8 cells) | Whisper tel +1.4 +- 0.9 | +0.026 +- 0.005 | ADOPTED (girl `plan`), naturalness only |

Checks with the adopted setting: 4 sentences x 4 voices rendered by the new tree equal the judged renders (girl = N6,
the others = master; sample difference 0); check.mjs 0 FAIL.

Caution for the girl: her WER did not improve (+0.32 +- 0.33, 1 SE worse); Whisper tel +1.4 +- 0.9 is 1.6 SE worse.
She is adopted under the clause "flat on WER, UTMOS22 up by more than 2 SE", as her accent timing was. The judges
reject the same change for the other three voices.

Chart point 58fd54c5 (`tools/wer-history.py`, 30 held-out sentences, clean, one run; the chart shows only man and
woman, which this work did not change): man Parakeet 7.3, Whisper 11.5; woman 9.4 / 12.0 (unchanged). Showcase (both
judges fully right): man 12, woman 9 of 30 (unchanged). https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

## 7. Lessons

- Fit the planned contour first: one variant takes seconds (`fitp.sh`), so the knob that matches most measures at once
  (here `nuclear`) is found before any render is judged.
- The ARCTIC contour is "first accent high, a declining top line, the last accent low". The engine's is "every accent
  equally tall on a nearly flat baseline". Lowering the last accent fits four measures at once, and UTMOS22 rewards it
  for the children's voices, but not for the man.
- The judges, Moonshine most, reject a change of the last accent in BOTH directions (0.6, 0.8 and 1.2). The cost is not in
  the last word. A likely part of it: the 150 sentences have decided many adoptions, so master is selected on them, and
  a new random change tends to look worse there (winner's curse). A fresh sentence set for the next decisions would
  remove that doubt.
- UTMOS22 again rewards tall accents and a large final fall (smaller accents, a higher final low, slt's small final fall:
  all -0.01 to -0.05). Fitting all of ARCTIC's pitch measures at once costs naturalness on this engine, as in prosody2.
- A top line in time (`accentDecl`) is the wrong shape for these judges: it shrinks every accent after the first (man
  UTMOS22 -0.023 at 0.5 st/s). ARCTIC's top line comes mostly from a low LAST accent.

## 8. Clips (64 kb/s MP3, 16 kHz; large-set sentences)

| sentence | before (master) | after |
|---|---|---|
| girl 15 "Cars and busses stalled in snow drifts." (adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/girl-015-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/girl-015-after.mp3 |
| girl 41 "A wisp of cloud hung in the blue air." (adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/girl-041-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/girl-041-after.mp3 |
| girl 77 "The wharf could be seen at the farther shore." (adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/girl-077-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/girl-077-after.mp3 |
| man 77 (N6, rejected) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/man-077-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/pitch-20261221/clips/man-077-N6-rejected.mp3 |

The owner has not heard these. To the ear: the last stressed word of the phrase is lower and the end falls less.

## 9. Open

- The rises are still 1-1.7 st taller than ARCTIC in every voice; the judges and UTMOS22 both like them.
- The man's range (5.7 st against bdl 7.3) comes from bdl's declination; the declination variants cost Whisper clean
  (prosody3) or UTMOS22 (DC35 here).
- The engine accents every content word with the same shape (98 % of accents rise by 1 st or more; ARCTIC 84-87 %,
  heights spread widely). A variation of accent height by information structure was not tried.
- A fresh sentence set (not used for earlier decisions) would show whether the Moonshine costs are real or a
  selection effect of the 150 set.

## 10. How to run again

    F=<scratch>; D=<scratch>/dur   # D holds bdl/ and slt/ ann.json (duration-20261216)
    F=$F D=$D geckopeach/research/pitch-20261221/scripts/fitp.sh <name> <abs knobs.json|-> <voice>     # planned contour
    python3 -I geckopeach/research/accent-20261221/scripts/ameas.py table <m-bdl.json> $F/m-M-man.json $F/m-<name>-man.json --md
    S=<runs> geckopeach/research/pitch-20261221/scripts/run.sh 150 <name> <knobs.json> <voices> none   # UTMOS22 first
    python3 -I geckopeach/research/pitch-20261221/scripts/mosd.py <runs>/150/B <runs>/150/<name>
    python3 -I geckopeach/research/pitch-20261221/scripts/sub.py <run> <run>-x <voices>   # judge some voices only
    geckopeach/research/pitch-20261221/scripts/judges.sh <run>-x [judges]
    VOICES=girl python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base run> <run>
    python3 -I geckopeach/research/pitch-20261221/scripts/lastword.py <base run> <run> <voice> [judges]

`run.sh` does not compute UTMOS22 again when `mos.json` exists: use a new run name for a new voice group.
