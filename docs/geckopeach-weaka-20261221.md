# Geckopeach: unstressed "a" after "and" and after an accent (2026-12-21, weaka)

Input: the open items of https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-avoiced-20261221.md
(section 8): "and a" is the most-missed pair (heard "and the"; a shorter, less nasal /n/ FAILED), and the "a" after
/p t k/ is 3.5-3.8 st lower than the vowel before it (CMU ARCTIC about 0). Data, scripts, transcripts, clips:
`geckopeach/research/weaka-20261221/` (https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/weaka-20261221).
Skill section: "Weak a" in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

Method: the rules of the avoiced record. Measure against CMU ARCTIC bdl/slt with the same aligner (the aa texts: 123/124
prompts with a medial "a"); screen on the aa set (Parakeet + Moonshine, clean + tel, changed clips only); confirm once on
the fresh set (Harvard 21-35) and the 100 ARCTIC prompts with four judges, judgediff.py (changed clips only). The master
bases were put together from master renders and the saved transcripts of the adopted avoiced runs (`scripts/mkbase.py`,
`basecheck.txt`: re-judged clips give the saved transcripts, also on clips the adoptions changed). The coordinator stopped
the work after the screens (the machine was needed for a larger measurement): one confirm, no new candidates.

Result:
- **ADOPTED, man, boy, girl: `VOWEL_KNOBS.andDrop` 3** (the /d/ of "and" before a medial "a" is the flap DX: no closure
  burst, 25 ms). aa screen: man -0.46 +- 0.26, boy -0.25 +- 0.23, girl -0.23 +- 0.19, every cell better or flat, UTMOS22
  -0.001 to -0.004 (under 2 SE); "and a" heard right 20 -> 25, 19 -> 22, 22 -> 24 of 36. ARCTIC 100 (1 sentence changed):
  man -0.03 +- 0.03, boy -0.03 +- 0.03, girl -0.01 +- 0.01; "and a" right 6 -> 8, 5 -> 8, 6 -> 7 of 8. Fresh set: the text
  has no "and a", 0 clips changed (so this is NOT a fresh-set adoption: the count stays at 4).
- **Woman: NOT adopted** (aa -0.04 +- 0.21, "and a" 22 -> 23; ARCTIC +0.01 +- 0.01, 8 -> 7 of 8).
- **Pitch: FAILED.** `VOICE_KNOBS.aHold` 1 (the accent holds its height up to the middle of the next "a") moves the "a"
  from -3.5 st to 0 st re the vowel before it (ARCTIC bdl -1.0, slt 0.0), but the screen is worse in every voice (+0.50 to
  +0.94; woman Parakeet clean, girl Parakeet tel worse by 2 SE) and UTMOS22 falls (woman -0.011, boy -0.025, girl -0.023,
  over 2 SE). Medial "a" missed more (man 71 -> 82 of 536). aHold 0.6 was not finished (stopped by the coordinator).
- Not useful for "and a": no /d/ (andDrop 1), the same with a longer /n/ (andN 1.6), a weaker /d/ release (andRel 0.3), a
  softer "and" (andEff -4 dB), the flap with a softer "and".

## 1. Knobs (off by default; with them off, renders are byte-identical to master)

| knob | table | default | what it does |
|---|---|---|---|
| andDrop | VOWEL_KNOBS | 0 | 1: the final /d/ of "and" is left out before a medial "a"; 2: before any vowel-initial word; 3: it becomes the flap DX before a medial "a" |
| andN | VOWEL_KNOBS | 1 | factor of the /n/ of "and" when its /d/ is left out (in place of aPreDN) |
| andRel | VOWEL_KNOBS | 1 | factor of the release noise and transient of the /d/ of "and" before a medial "a" |
| andEff | VOWEL_KNOBS | 0 | dB added to the vowel of "and" before a medial "a" |
| aHold | VOICE_KNOBS | 0 | an accent whose next vowel is a medial "a" (after a consonant, in the next word) holds its height for this share of the time from the peak to the middle of the "a", then falls |

Code: `geckopeach/src/planner.js` (segmentsOf: andDrop; consonant durations: andN; stop events: andRel; effort: andEff;
pitch bumps: aHold), `geckopeach/src/voices.js` (aHold; the plans of man, boy, girl: andDrop 3). Byte check
(`scripts/bytecheck.sh`, 12 large-set sentences x 4 voices, knobs off, against a detached master worktree): SAME, after
each knob was added. `node geckopeach/tools/check.mjs`: 0 FAIL (`check-summary.txt`). Adopted renders equal the judged
renders (`adoptcheck.txt`: 16 of 16 SAME: ARCTIC 38 and 0 for every voice, fresh 0 and 5).

## 2. "and a" against CMU ARCTIC (`meas/and-M.md`, `scripts/andmeas.py`, `andtable.py`)

9 tokens of "and a" per speaker in the aa texts (no pause after "and"). Medians:

| src | "and" ms | its vowel ms | N ms | D ms | dip dB | closure ms | 2-8 kHz release dB re "a" | "a" ms | "a" level re "and" vowel dB | "a" f0 re "and" st |
|---|---|---|---|---|---|---|---|---|---|---|
| bdl | 160 | 80 | 40 | 30 | -11.2 | 0 | +3.0 | 40 | +6.2 | +1.3 |
| man | 170 | 40 | 100 | 40 | -7.6 | 0 | +14.3 | 50 | -0.6 | -0.2 |
| slt | 120 | 60 | 30 | 30 | -1.8 | 0 | +1.1 | 50 | +4.0 | +0.1 |
| woman | 210 | 70 | 100 | 30 | -3.2 | 0 | +0.8 | 50 | +0.1 | -0.3 |
| boy | 210 | 70 | 100 | 40 | -8.6 | 0 | +2.0 | 50 | +1.1 | -0.1 |
| girl | 210 | 70 | 110 | 30 | -6.8 | 0 | +2.7 | 50 | -0.2 | -0.4 |

(D 30 ms = the aligner's 3-frame minimum: the real /d/ is mostly not there; slt's level dip is 2 dB, no closure.) Voicing
in the closure (50-400 Hz at the dip) and F1-F3 at the "a" onset are near ARCTIC (table in `meas/and-M.md`). The gaps: the
man's release is 11 dB too strong; every voice's "and" is 50-90 ms long (the nasal vowel, from the velum lead); the "a"
is 4-6 dB louder than the vowel of "and" in ARCTIC and level with it in the engine.

Real speech is heard right: the ARCTIC recordings of the 9 sentences, Parakeet + Moonshine, clean + tel: "and a" missed 1
of 72 (`meas/real-and.json`, `scripts/realand.py`). The engine: 14-17 of 36 per voice.

## 3. Screen ("and a": the 9 aa sentences; aHold: all 123) (`cmp/aa-*.txt`, `cmp/aa-and-heard.txt`)

| name | knobs | changed | man | woman | boy | girl | "and a" right of 36 (M: 20 22 19 22) |
|---|---|---|---|---|---|---|---|
| D1 | andDrop 1 | 9 | -0.27 +- 0.24 | +0.27 +- 0.14 | +0.15 +- 0.23 | -0.04 +- 0.22 | 24 25 19 23; UTMOS22 -0.005 to -0.007 (man, boy, girl, 2 SE) |
| D1N | andDrop 1, andN 1.6 | 9 | -0.21 +- 0.19 | +0.17 +- 0.19 | -0.08 +- 0.20 | +0.17 +- 0.21 | 25 25 19 22; UTMOS22 man, girl -0.008 (2 SE) |
| **DF** | andDrop 3 | 9 | **-0.46 +- 0.26** | -0.04 +- 0.21 | **-0.25 +- 0.23** | **-0.23 +- 0.19** | 25 23 22 24; UTMOS22 -0.004 to +0.001 |
| R30 | andRel 0.3 | 9 | -0.04 +- 0.07 | -0.10 +- 0.12 | +0.08 +- 0.10 | +0.02 +- 0.10 | 20 25 19 24 |
| E4 | andEff -4 | 9 | -0.13 +- 0.09 | -0.06 +- 0.24 | +0.19 +- 0.16 | +0.08 +- 0.11 | 23 21 18 21 |
| DFE4 | andDrop 3, andEff -4 | 9 | -0.38 +- 0.22 | -0.10 +- 0.20 | +0.08 +- 0.18 | -0.17 +- 0.17 | 23 25 21 24 |
| H10 | aHold 1 | 60-80 | +0.57 +- 0.35 | **+0.50 +- 0.29** | +0.52 +- 0.43 | **+0.94 +- 0.46** | (FAIL: 2 cells worse by 2 SE; UTMOS22 -0.008 to -0.025) |

What the judges heard in place of "and a": master "and the" (4-9 of 36), "in the"; with no /d/ (D1) or the flap, "and
the" mostly goes, and "in a" comes (man 4-6). The weaker release (R30) changes nothing, though it was the largest
measured gap for the man: the cue for "the" is the oral closure and its release into the vowel, not the burst level.

## 4. Pitch of the "a" after an accent (`meas/pitch-M.md`, `scripts/ptable.py`; relmeas f0rel)

Medians, st, "a" re the last vowel of the word before it, by the previous phone group and the previous word (c =
content, f = function):

| run | VLS c | VFR c | DN c | V c | VFR f | DN f | all c |
|---|---|---|---|---|---|---|---|
| bdl | -0.4 | -0.6 | -1.5 | -1.0 | -0.6 | +0.3 | -1.0 |
| slt | +0.4 | -0.9 | +0.1 | -0.2 | -0.3 | -0.2 | +0.0 |
| man | -3.6 | -3.3 | -3.3 | -0.9 | -0.1 | -0.2 | -3.5 |
| woman | -3.8 | -3.6 | -3.5 | -0.2 | -0.3 | -0.2 | -3.5 |
| boy | -3.2 | -3.4 | -3.0 | -0.3 | -0.2 | -0.2 | -2.9 |
| girl | -4.0 | -3.7 | -3.5 | -0.3 | -0.2 | -0.3 | -3.7 |
| man H10 | +0.2 | +0.0 | -0.2 | -0.9 | -0.1 | -0.2 | -0.0 |
| woman H10 | +0.3 | +0.0 | -0.2 | -0.2 | -0.3 | -0.2 | -0.1 |

The drop is not a /p t k/ effect: it is every accented content word that ends in a consonant. Where: planner.js, the
accent bumps of the pitch contour. The bump falls for `accentFall` (0.2 s) from its peak; the final consonant (60-120 ms)
and the "a" fall inside that time, so the "a" is near the baseline, an accent's height (about 3.5 st) under the peak.
After a vowel-final word the "a" comes right after the vowel and is still high (-0.2 to -0.9). aHold moves the measure to
ARCTIC (0 st), and the judges and UTMOS22 reject it (section 3): the low "a" marks it as a weak syllable for them.

## 5. Confirm (DF; `cmp/fresh-DF.txt`, `cmp/arctic-DF.txt`)

| voice | set | changed | mean +- SE | worst cell | UTMOS22 | "and a" right | decision |
|---|---|---|---|---|---|---|---|
| man | ARCTIC | 1 | -0.03 +- 0.03 | +0.0 | -0.000 | 6 -> 8 of 8 | ADOPTED |
| woman | ARCTIC | 1 | +0.01 +- 0.01 | Moonshine tel +0.1 +- 0.1 | +0.001 | 8 -> 7 | not adopted |
| boy | ARCTIC | 1 | -0.03 +- 0.03 | Parakeet tel +0.1 +- 0.1 | +0.001 | 5 -> 8 | ADOPTED |
| girl | ARCTIC | 1 | -0.01 +- 0.01 | Parakeet tel +0.1 +- 0.1 | +0.000 | 6 -> 7 | ADOPTED |
| all | fresh | 0 | 0.00 | | 0.000 | (no "and a" in Harvard 21-35) | |

The confirm sets hold 1 "and a" (ARCTIC 38, "He lifted his eyes, and a strange cry burst from his lips.") and 0 (fresh).
CMU ARCTIC has 11 "and a/an" in all (9 in the aa screen set). So the evidence is the screen's target count, one ARCTIC
sentence, and a change that cannot touch any other text. The owner can remove `andDrop: 3` from a voice's `plan` if
that is not enough (section 7).

The girl's base: master 78e9d854 (landed while this work ran) gave the girl aPreC, aPreVL 0.55 (the owner's decision).
Her screen and confirm were judged against the girl without them. Her ARCTIC 38 render with both is the same as the judged
DF clip (`adoptcheck.txt`); the aa screen sentences were not judged again with both.

## 6. Chart

The 30 chart sentences hold no "and a": their renders are byte-identical before and after (`chartcheck.txt`, 120 WAVs,
md5 SAME). No chart point was added; it would repeat a6a3cb92.
https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

## 7. For the owner

- andDrop 3 for man, boy, girl rests on a 9-sentence screen and 1 ARCTIC sentence (no fresh-set text). To remove it, take
  `andDrop: 3` out of the voice's `plan.VOWEL_KNOBS` in `geckopeach/src/voices.js`.
- The low "a" after an accent is a real difference from ARCTIC (3.5 st) that the judges like. A listening test is the
  only way to know if people hear it as wrong.

## 8. Clips (64 kb/s MP3, 16 kHz)

| sentence | before | after |
|---|---|---|
| man, ARCTIC 38 (adopted; Moonshine "and the strange cry" -> "and a strange cry") | https://danbri.github.io/glitchcan-minigam/geckopeach/research/weaka-20261221/clips/man-arctic38-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/weaka-20261221/clips/man-arctic38-after.mp3 |
| boy, ARCTIC 38 (adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/weaka-20261221/clips/boy-arctic38-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/weaka-20261221/clips/boy-arctic38-after.mp3 |
| woman, aa 6 "The other felt a sudden wave ..." (aHold 1, rejected) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/weaka-20261221/clips/woman-aa06-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/weaka-20261221/clips/woman-aa06-H10-rejected.mp3 |

## 9. Open

- "and a" is still missed 11-14 of 36 per voice in the screen (real speech 1 of 72). With the flap, "in a" is the new
  error for the man: the vowel of "and" (40 ms, nasal) is the next cue to measure.
- aHold 0.6 or 0.3 (a part of the way to ARCTIC) was not screened. H10 was worse in every voice, so expect a small gain
  at best.
- The man's /d/ release in "and" is 11 dB over bdl's before "a" and 19 dB before a consonant; the judges did not react to
  a weaker one (R30).

## 10. How to run again

    D=geckopeach/research/weaka-20261221; S=<scratch>/wk/runs
    python3 -I $D/scripts/mkbase.py $S/aa/AM $S/aa/MR man=<saved run> ...           # master base: master clips + saved transcripts
    F=<scratch>/wk $D/scripts/meas.sh <name> <knobs.json|-> <voice>                  # aa texts: render, align, relmeas
    python3 -I $D/scripts/andmeas.py <ann.json|a-*.json> <wavdir> <out.json>         # "and" tokens; andtable.py for medians
    python3 -I $D/scripts/ptable.py r-bdl.json r-<name>-<voice>.json ...            # f0 of "a" re the previous vowel
    ONLY='and an? ' $D/scripts/screen.sh <name> <knobs.json>                         # render only the "and a" sentences
    REPO=. python3 -I $D/scripts/andheard.py <base run> <run>                        # what "and a" was heard as
    ONLY='and an? ' $D/scripts/confirm.sh fresh|arctic <name> <knobs.json> <voices>
    SETF=freshset-20261221/arctic.json python3 -I $D/scripts/adoptcheck.py . <out> <voice>:<run>:<idx>
