# Geckopeach: a fresh held-out set for the adoptions of 2026-12-21

Question: on 2026-12-20 and 2026-12-21 many adoptions were decided on the same 150 confirm sentences
(`research/largeset-20261216/sentences.json`, Harvard lists 4 and 7-20). So master can be tuned to that set, and the
set is no longer held out (the pitch record suspected a winner's curse). Do the adoptions of 2026-12-21 still pass the
four-judge rule on sentences that no tuning, screen or confirm step has used?

Data, scripts, transcripts, tables: `geckopeach/research/freshset-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/freshset-20261221). Skill section: "Held-out
set rotation" in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

__RESULT__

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

__TABLES__

## 4. Reading

__READING__

## 5. Recommendation

__RECOMMEND__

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
