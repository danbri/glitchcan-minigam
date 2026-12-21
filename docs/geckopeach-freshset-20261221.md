# Geckopeach: a fresh held-out set for the adoptions of 2026-12-21

Question: on 2026-12-20 and 2026-12-21 many adoptions were decided on the same 150 confirm sentences
(`research/largeset-20261216/sentences.json`, Harvard lists 4 and 7-20). So master can be tuned to that set, and the
set is no longer held out (the pitch record suspected a winner's curse). Do the adoptions of 2026-12-21 still pass the
four-judge rule on sentences that no tuning, screen or confirm step has used?

Data, scripts, transcripts, tables: `geckopeach/research/freshset-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/freshset-20261221). Skill section: "Held-out
set rotation" in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

Result (four judges x clean/telephone, paired bootstrap SE; UTMOS22):
- **The total gain of 2026-12-21 is real on new text.** Base 1350af8e -> master 07f5adfa, fresh 150: four-judge mean
  man -0.69 +- 0.45, woman -0.72 +- 0.42, boy -0.80 +- 0.34, girl -0.80 +- 0.50; on 100 CMU ARCTIC prompts: man
  -1.99 +- 0.62, woman -0.86 +- 0.53, boy -1.34 +- 0.39, girl -0.68 +- 0.56. No judge-condition cell is worse by 2 SE in
  any voice on either set. UTMOS22: man +0.045 / +0.035, girl +0.036 / +0.017 (fresh / ARCTIC); woman flat; boy -0.006 /
  -0.018.
- **But it is smaller than the sum of the gains claimed on the old 150** (man: claimed -1.47, fresh -0.69; woman -1.42
  against -0.72). The old set was no longer held out.
- **Held:** `funcIH` 0.15 (fresh -0.43 to -0.66 per voice, as large as at adoption) and the vowel onset after silence
  (fresh -0.24 to -0.45; phrase-initial "a" missed 39 -> 13 of 96 for the man, 63 -> 25 for the boy).
- **Did not hold as an intelligibility gain:** `accentPeakSyl` (fresh: man +0.40 +- 0.36, woman +0.21 +- 0.39, girl
  +0.17 +- 0.41; ARCTIC +0.12, +0.09, -0.11). Its naturalness gain held for the man (UTMOS22 +0.048 / +0.039) and in
  part for the girl (+0.022 / -0.002). For the **woman** it holds in nothing: UTMOS22 -0.006 / +0.010, and on ARCTIC
  HuBERT clean is worse by 2 SE (+1.6 +- 0.8): it FAILS the four-judge rule there.
- **G1** (`onsetWords` '' for man and boy): no effect on the fresh Harvard set (+0.01 +- 0.06, -0.05 +- 0.04), a gain on
  ARCTIC (man -0.25 +- 0.22, boy -0.57 +- 0.27), where more phrases start with a vowel after a pause.
- **Girl `nuclear` 0.6:** WER flat on fresh (+0.16 +- 0.30), better on ARCTIC (-0.62 +- 0.36), UTMOS22 +0.034 +- 0.006 /
  +0.018 +- 0.007: holds.
- Recommendation: keep all, except the woman's `accentPeakSyl` 0.3: ask the owner to remove it (section 5). Master's voice
  settings were NOT changed by this work.

## 1. The new sets

- **Fresh Harvard set** (`sentences.json`): Harvard lists 21-35, 150 sentences, in list order. Text: the 720-sentence
  list of the Hugging Face dataset `nineninesix/harvard-sentences-tts-benchmark` (the source of the large set; its lists
  4 and 7-20 equal `research/largeset-20261216/sentences.json` word for word, checked). Check that no sentence was used
  (`scripts/make-sets.py`): the text, in lower case with letters only, occurs in no text file (and no `.json.gz` or
  `.txt.gz`) under `geckopeach/` and `docs/`, nor in the session scratchpad (less a clone of another project there whose
  TSP list holds all 720 Harvard sentences). Used lists found: 1-20, and one sentence of list 46 (a repeat). Lists 21-35:
  none used.
- **ARCTIC set** (`arctic.json`): 100 CMU ARCTIC prompts (text of `MikhailT/cmu-arctic`, bdl, 1131 prompts). 1004 of
  them have 6-16 words and no digit; 403 of these occur in the repository or the scratchpad (the duration, accent, pitch,
  rate, ceiling and copy-synthesis work used the first 450 of the a-set and some others). The 100 are drawn with
  `numpy default_rng(21)` from the 601 others, in file order (a0451 to b0530). They are harder text (names, quotes,
  longer words) and only 2 start with "a".
- Contents that the adoptions act on: phrase-initial "a" 14 (old 150) / 12 (fresh) / 2 (ARCTIC) sentences;
  vowel-initial first word 27 / 20 / 31; "in" 20 / 17 / 17.

## 2. Method

- Engines. Base = **1350af8e**, the last commit before the first adoption of 2026-12-21. Note: the task named "the
  parent of 4df6126e" (= db697b41), but db697b41 itself set `funcIH` 0.15 in the man and woman plans (4df6126e only
  wrote the record). So the parent of db697b41 is the right base. `git diff 1350af8e 07f5adfa -- geckopeach/src/voices.js`
  shows only the adoptions of the day (and new knobs, off by default). Master = **07f5adfa** (voices.js as at 58fd54c5).
- Leave-one-out: each adoption is turned back on master alone, through the knob `VOICES.<voice>.plan` = master's plan
  with the adopted keys removed (`scripts/knobs.mjs`, `knobs/*.json`): F = `funcIH` removed (all voices; default -1, the
  old reduction 0.6), P = `accentPeakSyl` removed (man, woman, girl; default 0 = `accentAlign` 0.6), O = `onsetRamp`,
  `onsetCreak`, `onsetWords` removed (all voices: the aweak adoption and, for man and boy, G1 with it), G = `onsetWords`
  'a' in place of '' (man, boy), N = girl `nuclear` removed (1.0). Control: master's own plans through the same path
  give the same bytes as master (2 sentences x 4 voices, md5 equal), and F changes only the sentence with "in".
  Master's voice settings were not changed.
- Renders: `scripts/run.sh` (copy of the pitch `run.sh`: `tools/render-batch.mjs`, peak 0.7, 16 kHz FLAC), base from a
  detached worktree of 1350af8e. Judges (prosody2 `judge2.py`): Whisper small.en, Parakeet-TDT, Moonshine base,
  HuBERT large; clean and telephone (`augment.py` tel, rng = sentence index). UTMOS22 (prosody2 `mos2.py`).
- Statistics: `research/prosody3-20261216/scripts/cmp5.py` (corpus WER; paired bootstrap over sentences, 2000 draws,
  seed 0, the same draws for every cell; SE of the mean over the cells), `scripts/compare.sh`, `scripts/summary.py`,
  `scripts/tables.py`. Direction: "without the change -> with it", so a negative change means the adoption helps.
- Rule column: FAIL = a judge-condition cell worse by more than 2 SE; PASS = mean better by more than 2 SE; PASS
  (UTMOS22) = mean within 2 SE and UTMOS22 up by more than 2 SE (the naturalness clause used for the girl's adoptions);
  "pass (mean better, < 2 SE)" = mean better but by less than 2 SE (the rule as applied on 2026-12-21 adopted such means,
  for example G1 man -0.04 +- 0.10); FLAT/worse = none of these.
- Cost: 600 renders in about 4.5 min (one worker); per 4-voice run of 150 sentences, two conditions: Parakeet 10 min,
  Moonshine 4-6, HuBERT 15-20, Whisper about 36 (two threads each, two judge processes at a time on 4 cores).

## 3. Results, per adoption (fresh set, 150 sentences; ARCTIC for the total)

Leave-one-out direction: (master with that knob turned back) -> master. "at adoption" is the record of the day,
measured on the old 150 on the master of its time. Cells and transcripts: `cmp/*.txt`, `runs/`; all rows: `summary-fresh.md`,
`summary-arctic.md`.

### Total of 2026-12-21: base 1350af8e -> master 07f5adfa

| voice | set | cells | mean WER change +- SE | worst cell | UTMOS22 change +- SE | rule |
|---|---|---|---|---|---|---|
| man | fresh (Harvard 21-35, 150) | 8 | -0.69 +- 0.45 | Whisper clean +0.2 +- 0.9 | +0.045 +- 0.006 | PASS (UTMOS22) |
| woman | fresh (Harvard 21-35, 150) | 8 | -0.72 +- 0.42 | Whisper clean +0.6 +- 0.7 | -0.005 +- 0.007 | pass (mean better, < 2 SE) |
| boy | fresh (Harvard 21-35, 150) | 8 | -0.80 +- 0.34 | Parakeet clean +0.0 +- 0.3 | -0.006 +- 0.005 | PASS |
| girl | fresh (Harvard 21-35, 150) | 8 | -0.80 +- 0.50 | Moonshine clean +0.5 +- 1.2 | +0.036 +- 0.010 | PASS (UTMOS22) |
| man | ARCTIC (100) | 8 | -1.99 +- 0.62 | Moonshine clean -1.6 +- 1.6 | +0.035 +- 0.007 | PASS |
| woman | ARCTIC (100) | 8 | -0.86 +- 0.53 | HuBERT clean +1.5 +- 0.8 | +0.008 +- 0.008 | pass (mean better, < 2 SE) |
| boy | ARCTIC (100) | 8 | -1.34 +- 0.39 | Parakeet clean +0.8 +- 0.8 | -0.018 +- 0.007 | PASS |
| girl | ARCTIC (100) | 8 | -0.68 +- 0.56 | HuBERT clean +0.8 +- 1.1 | +0.017 +- 0.012 | pass (mean better, < 2 SE) |

### funcIH 0.15 (all voices)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.50 +- 0.21 / -0.001 +- 0.001 | 8 | -0.54 +- 0.26 | HuBERT tel -0.2 +- 0.4 | -0.003 +- 0.001 | PASS | not run |
| woman | -0.39 +- 0.18 / -0.001 +- 0.001 | 8 | -0.59 +- 0.18 | Moonshine clean -0.4 +- 0.4 | -0.001 +- 0.001 | PASS | not run |
| boy | -0.37 +- 0.20 / -0.001 | 8 | -0.43 +- 0.26 | Parakeet clean +0.0 +- 0.2 | -0.002 +- 0.002 | pass (mean better, < 2 SE) | not run |
| girl | -0.61 +- 0.18 / -0.001 | 8 | -0.66 +- 0.24 | Moonshine tel +0.1 +- 0.6 | -0.003 +- 0.002 | PASS | not run |

### accentPeakSyl (man 0.25, woman 0.3, girl 0.25)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.50 +- 0.37 / +0.039 +- 0.005 | 8 | +0.40 +- 0.36 | Whisper tel +1.2 +- 0.8 | +0.048 +- 0.006 | PASS (UTMOS22) | +0.12 +- 0.34; HuBERT clean +0.7 +- 0.8; +0.039 +- 0.007; PASS (UTMOS22) |
| woman | -0.39 +- 0.31 / +0.013 +- 0.007 | 8 | +0.21 +- 0.39 | Moonshine clean +2.2 +- 1.3 | -0.006 +- 0.007 | FLAT/worse | +0.09 +- 0.42; HuBERT clean +1.6 +- 0.8; +0.010 +- 0.008; FAIL |
| girl | -0.05 +- 0.49 / +0.035 +- 0.011 | 8 | +0.17 +- 0.41 | Moonshine clean +1.2 +- 1.1 | +0.022 +- 0.009 | PASS (UTMOS22) | -0.11 +- 0.46; Moonshine clean +1.5 +- 1.3; -0.002 +- 0.011; pass (mean better, < 2 SE) |

### Vowel onset after silence: onsetRamp 0.025, onsetCreak 0.6, onsetWords (aweak and G1 together)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.43 +- 0.18 / +0.003 +- 0.002 | 8 | -0.24 +- 0.17 | Parakeet clean +0.2 +- 0.2 | +0.000 +- 0.002 | pass (mean better, < 2 SE) | not run |
| woman | -0.64 +- 0.22 / -0.001 +- 0.003 | 8 | -0.27 +- 0.13 | Whisper clean +0.3 +- 0.3 | -0.004 +- 0.002 | PASS | not run |
| boy | -0.33 +- 0.13 / +0.002 +- 0.003 | 8 | -0.45 +- 0.20 | Parakeet clean +0.2 +- 0.3 | -0.004 +- 0.004 | PASS | not run |
| girl | -0.51 +- 0.21 / +0.003 +- 0.003 | 8 | -0.28 +- 0.18 | Moonshine clean +0.6 +- 0.5 | -0.002 +- 0.003 | pass (mean better, < 2 SE) | not run |

### G1: onsetWords '' in place of 'a' (man, boy)

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| man | -0.04 +- 0.10 / -0.001 +- 0.002 | 8 | +0.01 +- 0.06 | Moonshine clean +0.2 +- 0.2 | -0.000 +- 0.001 | FLAT/worse | -0.25 +- 0.22; Parakeet clean +0.5 +- 0.4; -0.001 +- 0.004; pass (mean better, < 2 SE) |
| boy | -0.23 +- 0.16 / -0.001 +- 0.004 | 8 | -0.05 +- 0.04 | Parakeet clean +0.1 +- 0.1 | -0.004 +- 0.002 | pass (mean better, < 2 SE) | -0.57 +- 0.27; Parakeet clean +0.5 +- 0.6; -0.015 +- 0.007; PASS |

### Girl nuclear 0.6

| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |
|---|---|---|---|---|---|---|---|
| girl | +0.32 +- 0.33 / +0.026 +- 0.005 | 8 | +0.16 +- 0.30 | HuBERT tel +1.2 +- 0.6 | +0.034 +- 0.006 | PASS (UTMOS22) | -0.62 +- 0.36; HuBERT clean +0.8 +- 0.6; +0.018 +- 0.007; PASS (UTMOS22) |

First-word counts (`firstword-fresh.txt`, `scripts/firstword.py`): onset, first word "a" missed (all judges x clean/tel),
without -> with: man 39 -> 13, woman 41 -> 14, boy 63 -> 25, girl 58 -> 16 of 96. G1, every vowel-initial first word:
fresh man 23 -> 26, boy 39 -> 39 of 160; ARCTIC man 17 -> 16, boy 28 -> 28 of 186 (so G1's ARCTIC gain is not in the
first word: it acts also after a pause inside the sentence).

## 4. Reading

1. The base -> master change holds on two new sets, and it is larger on ARCTIC for the man and the boy. So the day's
   work is not an artefact of the old 150 sentences.
2. Winner's curse, measured: the adoption-time gains of man and woman add to about -1.45, the fresh total is about
   -0.70. The leave-one-out changes on the fresh set (funcIH + accentPeakSyl + onset) add to man -0.38, woman -0.65,
   boy -0.88, girl -0.61 (the parts are not quite additive).
3. What shrank was the contour/timing change (`accentPeakSyl`: -0.50 -> +0.40 for the man) and half of the onset gain
   for man, woman and girl. What did not shrink was the segmental fix of a counted word error (`funcIH`: "in" heard as
   "and"). A gain that is a count of a targeted word (first word "a", "in") travels to new text; a gain that is a small
   spread mean (-0.4 +- 0.3) can be selection.
4. UTMOS22 gains replicated better than WER gains: man `accentPeakSyl`, girl `nuclear` held on both new sets. UTMOS22 is
   one model; the owner has not listened to these.
5. The sets differ: ARCTIC has 31 vowel-initial first words against 20 (fresh) and only 2 phrase-initial "a". So G1 (any
   vowel-initial word) shows on ARCTIC, and the "a" onset is tested by the fresh set. funcIH and the onset were not run
   on ARCTIC (time); their fresh results are clear.
6. Small costs to watch: boy UTMOS22 -0.018 +- 0.007 for the day on ARCTIC (G1 alone -0.015 +- 0.007); man `funcIH`
   UTMOS22 -0.003 +- 0.001.

## 5. Recommendation

| adoption | voices | fresh set | ARCTIC | recommendation |
|---|---|---|---|---|
| funcIH 0.15 | all | better in all 4 voices (3 of 4 by 2 SE) | not run | KEEP |
| vowel onset after silence (aweak) | all | better in all 4 (2 of 4 by 2 SE); first "a" errors cut by 60-72 % | not run | KEEP |
| G1 onsetWords '' | man, boy | flat | better (boy by 2 SE) | KEEP (watch the boy's UTMOS22, -0.015 on ARCTIC) |
| accentPeakSyl 0.25 | man | WER flat (+0.40 +- 0.36), UTMOS22 +0.048 | WER flat, UTMOS22 +0.039 | KEEP for naturalness; it is NOT an intelligibility gain (correct the records' wording) |
| accentPeakSyl 0.25 | girl | WER flat, UTMOS22 +0.022 (2.4 SE) | WER flat, UTMOS22 flat | KEEP (weak); the owner may remove it |
| accentPeakSyl 0.3 | woman | WER flat, UTMOS22 -0.006 | FAIL: HuBERT clean +1.6 +- 0.8; UTMOS22 +0.010 (1.2 SE) | ASK THE OWNER TO REMOVE (`accentPeakSyl: 0.3` from the woman's `VOICE_KNOBS` in src/voices.js) |
| nuclear 0.6 | girl | WER flat, UTMOS22 +0.034 | WER -0.62 +- 0.36, UTMOS22 +0.018 | KEEP |

For future decisions: screen on the old 150 or the 50, confirm once on the fresh 150 (Harvard 21-35), and rotate to lists
36-72 after about 10 adoptions (skill section "Held-out set rotation").

## 6. How to run again

    S=<scratch>/runs; D=geckopeach/research/freshset-20261221
    node $D/scripts/knobs.mjs <repo> $D/knobs                                 # leave-one-out knob files from voices.js
    W=1 RR=<worktree of the base commit> $D/scripts/run.sh fresh B $D/knobs/M.json man,woman,boy,girl   # base
    W=1 $D/scripts/run.sh fresh M $D/knobs/M.json man,woman,boy,girl           # master (sets: fresh, arctic, 150)
    W=1 $D/scripts/run.sh fresh F $D/knobs/F.json man,woman,boy,girl           # a variant
    $D/scripts/lane.sh parakeet-tdt,moonshine-base,hubert-large,whisper-small $S/fresh/B $S/fresh/F   # judges (2 lanes max)
    $D/scripts/compare.sh; python3 -I $D/scripts/tables.py                     # cmp/*.txt, summary-*.md, tables
    $D/scripts/save.sh                                                         # transcripts and UTMOS22 into runs/
    python3 geckopeach/tools/largeset-eval.py render --set fresh --engines <sha>:<label>,<sha>:<label> --voices man,woman,boy,girl --work <dir>

`largeset-eval.py` without `--set` does the 2026-12-16 check as before (its report on the old transcripts is byte-identical).
