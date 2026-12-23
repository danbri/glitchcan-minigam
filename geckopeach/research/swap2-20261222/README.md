# Replacement test 2, on the live man voice (2026-12-22)

Record (after the run): https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap2-20261222.md
**Independent check, 2026-12-22**: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/swap2-20261222/independent-check.md. The record is corrected; the plan below is not changed.
The proof of the push times is 4dcae4c5a (13:51 UTC) and 2b1670d11 (13:54 UTC) on the branch `wip/geckopeach-swap2`. The commits on master (c4b802b30, cfe641e18) are rebased and have the later voice.
"The live man" and "this commit" mean the man of d9f3f98c4 in the tree of 4dcae4c5a, before the hiss repair.
First test (voice of 2026-12-20): https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap-20261221.md

**This part was written and pushed before any score was read (2026-12-22, 13:51 UTC).** The time of the push is in the git history.

## Question

Is the remaining gap to real speech in the MOVEMENT between the sounds, or in the SHAPES at the centres of the sounds, and for
which classes of sounds? Which shares did the repairs and the joint step close?

## Material

- 100 CMU ARCTIC prompts (`sentences.json`, `scripts/pick.py`), random from 590 that are in no committed file of this project: not in the
  first replacement test, not in a search, fit or adoption set. None is shared with the first test. One falls out in the alignment (under
  6 words). `subset.json`: a random subset of 66 for tiers B and S.
- Speakers: base `bdl` (US man) with donor `rms` (US man); second base `aew` (US man) with donor `bdl`. So "real speech" is one
  speaker in each table, and three speakers in total. Source: https://huggingface.co/datasets/MikhailT/cmu-arctic (card: MIT; the
  original CMU ARCTIC has a free licence of the BSD type). No recording is committed.
- Engines: the live man (this commit) and the man of master 92546e23 (2026-12-20). Both at the recorded phone times and f0; also at the rule timing.

## Conditions (`scripts/swap2.py`, `python3 -I scripts/swap2.py list`)

fix = engine with a real part, fixD = engine with the same part of the donor, brk = recording with the engine's part, hum = recording with the
donor's part (the human control). Parts: envelope; under and over 2.5 kHz; within 15 and 30 ms of a boundary; the rest (centres);
vowels; stops and affricates, closure and release; /l r w y/; nasals; fricatives; local timing (dtw). New: **shp** and **mov**. Each phone
has a node at its centre (two for diphthongs and for stops: closure and release). The path through the nodes (straight lines in the
log envelope) is the SHAPES; the envelope minus the path is the MOVEMENT. shp + mov = the whole envelope. shp@k and mov@k do this for
one class. lin and law: only the nodes, joined by straight lines, or held with 60 ms cosine changes on the boundaries (no other movement).
Before the split each envelope gets a floor 40 dB under the base's median vowel frame, and a hybrid may not be louder than the louder of its two
signals within 30 ms (added 2026-12-22, 13:54 UTC, after a look at the sample peaks and before any score).
Left out, because the first test showed them empty: over 5 kHz, 2.5-5 kHz, loudness contour, long-term spectrum, gain rules, pauses.

Tiers: A (live engine, 31 conditions) and O (old engine, 15) on all sentences; B (controls, 74) and S (second base, 52) on the subset.
Judges: Moonshine base and Parakeet-TDT on all; HuBERT large (words and CTC loss) on A and O; Whisper small.en on the main conditions
(ERR, fix: edge15, mid30, shp, mov, vow, stop, lrwy, and ERR, shp, mov of the old engine, RRR); UTMOS22 on A, O, brk, hum, prosody, lin, law. Clean speech only.

## Decision rules

Gap = ERR - RRR (engine and recording, both through WORLD, at the recorded times and f0). SE: paired bootstrap over sentences. "Mean" = mean word
error of all judges that ran on the condition set. z = difference / SE.

1. **Movement or shapes, main contrast:** d1 = WER(fix:mov) - WER(fix:shp) on tier A. d1 > 0 means that the shapes give more. Second contrast, equal time
   (about 35 % each): d2 = WER(fix:edge15) - WER(fix:mid30); d2 < 0 means that the boundaries give more. Third: lin and law: is
   law:R (real shapes, no real movement) nearer to the recording than fix:mov?
   - "SHAPES" if d1 > 1.645 SE, the sign is the same in at least three of four judges and with base aew, and d2 is not < -1.645 SE.
   - "MOVEMENT" if d1 < -1.645 SE with the same conditions, and d2 is not > 1.645 SE.
   - Else "BOTH or not decided", with the sizes. If d1 and d2 disagree, I say what each one measures and do not choose.
   The interaction (ERR + env - shp - mov) is given with its SE for each judge.
2. **Classes:** a class has a proved share if its fix gain is > 2.33 SE (five classes) on the mean and > 0 in at least two judges, and the donor's part (fixD)
   gives a gain of the same sign. 1.645 to 2.33: probable. For each class, shp@k against mov@k by the same limits.
3. **Second human:** a part of the recording's damage is the engine's only as brk - hum. A gain is "real speech in general" only if fix and fixD (another man) both
   give it. Difference fix - fixD is given.
4. **Old against live:** change of the gap, and for each part gain(old) - gain(live), each with its SE. A share is "closed" if this difference is > 1.645 SE.
5. **UTMOS22** counts only over 0.03 and only as engine minus human control for mixtures. It cannot decide rule 1.
6. No condition is added to the decision after the scores. Later conditions are marked "added after the scores".

Checks on the engine's own tracks after the scores: edge lags for each class pair, movement of the articulators, formants at the nodes against the
three men, spectral contrast, burst and closure levels. They explain; they do not decide.

## Changes after the first scores (2026-12-22, 14:35 UTC; I had read Moonshine on tiers A and O)

- The machine is slower than planned (three other processes). New order, most important first (`run.sh`): Parakeet A and O; tier S; tier B; HuBERT on the main conditions of A and O;
  UTMOS22; Whisper. HuBERT leaves out raw, prosody, env, b2.5-8k and the class splits of stops and fricatives. What did not run is in the record.
- Added: `EcR` (engine frames made at the rule timing, moved to the recorded times), because the engine at its own timing had 9 points fewer errors than at
  the recorded timing. It asks whether the movement is worse at the faster rate, or whether short sounds are enough to explain it.
- Added (15:05 UTC): tier V, engine variants at the recorded times (`scripts/variants.mjs`): faster articulators, wider and narrower vowel shapes, articulators 10 ms earlier.
  They test the explanation on the engine itself. They do not decide a rule. Two judges (Moonshine, Parakeet).
- Added (16:40 UTC, after I had read tier V: faster articulators gave 3.7 +- 0.9 points at the recorded times): tier W, the same idea at the engine's OWN times, raw audio:
  is it also a gain for the voice as it runs, and at rate 1.2? Exploration only, two judges, clean speech.
- Added (17:55 UTC, after tier W: a uniform 1.5 times faster articulator is NOT a gain at the engine's own times, -2.1 +- 0.7): tier X, the opening movement
  of /l r w y/ and of the fricatives 20 ms earlier, at the engine's own times (rawA) and at the recorded times (rawB). Reason: `reltime.json` shows that the planner starts these
  openings at the END of the segment, so half of the way is done 15-26 ms after it. Exploration only, two judges, clean speech. Order: tier X before HuBERT, UTMOS22 and Whisper.
- Speed again (19:00 and 19:22 UTC): HuBERT on 7 of the 10 planned conditions of tier O; Whisper on 8 conditions of tier A only; UTMOS22 on 20 conditions of A, 4 of O and 16 of B. The conditions were chosen for the main contrasts,
  after I had read Moonshine and Parakeet.

## Result

The rule gives "BOTH or not decided": d1 = +1.4 +- 0.8 (z 1.6, four judges), d2 = -3.2 +- 1.1. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap2-20261222.md

## Files

- `tables.md`: all tables. A block leaves out a judge that is missing for one of its rows, so "aew: engine with real parts" is Moonshine only; use "aew: main conditions, two judges". `rows.jsonl.gz`: each score and transcript (b = base, c = condition, j = judge; `ctc` = HuBERT large with words and loss v; e = errors, n = words). Again: `python3 -I scripts/table2.py rows.jsonl.gz --out .`
- `tracks-bdl.json`, `tracks-aew.json`: `scripts/tracks.py` (E live engine, O old engine, D second man, R base). `forms.json`: `scripts/forms.py` (LPC formants). `reltime.json`: `scripts/reltime.mjs`.
- Order to run: `pick.py`, `ref2.py`, `render2.mjs`, `variants.mjs`, then `run.sh` (paths in it are from the run; the old engine is a `git archive` of 92546e23 with `tools/swap-render.mjs`).
- 98 of the 100 sentences were scored. Sentence b0053 had a different phone sequence in one speaker, and one more had fewer than 6 words.
- Share of the speech time, bdl: within 15 ms of a boundary 36 %, within 30 ms 66 %, more than 30 ms 34 %; vowels 41, stops and affricates 17, /l r w y/ 13, nasals 10, fricatives 19 %. aew: 31, 58, 42; 39, 18, 13, 10, 21 %.
