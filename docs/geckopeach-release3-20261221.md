# Geckopeach: release time, tongue-body gesture and velum time, with the durations moved together (2026-12-21/22)

Input: the physics audit (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-physics-20261221.md)
found three faults and put the repairs in the code, off. No judge had scored them:

- **R**: each stop and nasal opens 5 to 24 ms late (`GESTURE_KNOBS.relLead`).
- **L**: /t d n s z/ have no tongue-body gesture, so F2 at the release does not go to a locus (`GESTURE_KNOBS.corBody`).
- **V**: the velum closes late after a nasal (`CONS_KNOBS.nvLead`).

Question: do the repairs help when the knobs that were tuned around the faults move with them?

Data, scripts, transcripts, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/release3-20261221
Skill section "Release, locus and velum repairs": https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

## 1. Short answer

1. **Yes, in the man voice, by a large step.** Setting "GC" (11 knobs) on sentences that the search did not use: Harvard 21-35
   (150): four-judge mean WER **-3.38 +- 0.63 points**, UTMOS22 **+0.070 +- 0.011**. 100 ARCTIC prompts: **-3.20 +- 0.61**, UTMOS22
   **+0.068 +- 0.012**. All 8 judge-condition cells are better on both sets. ADOPTED for the man
   (531835abd). On 2026-12-22 the coordinator put the joint step of the loss record on top of GC (d9f3f98c4); that is the present man
   voice: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/combo-20261222
2. **The repairs and the new timing both give a part of the word gain; the shares are not known** (section 5, corrected). The repairs alone carry the gain in UTMOS22, mostly
   the tongue-body gesture. No single repair carries the words: each part is under or near the noise of the test, so one-knob steps did not find it.
3. **The largest co-tuned knobs are durations, not release gains**: longer consonants, shorter stressed vowels.
4. **The opening times and the locus slopes are now near bdl** (section 9). The cost of a faster speech rate is smaller (section 6).
5. **Woman: the same setting without `vStress` is a larger step:** fresh set **-5.53 +- 0.78**, ARCTIC **-3.70 +- 0.75**, UTMOS22 +0.098 +- 0.015 and
   +0.116 +- 0.018, all 16 cells better. ADOPTED.
6. **Boy: the man's setting and `votCR` 1.6:** fresh set **-7.58 +- 0.84**, ARCTIC **-5.58 +- 0.94**, UTMOS22 +0.054 +- 0.018 and +0.027 +- 0.017, all 16 cells
   better. ADOPTED.
7. **Girl: the man's setting:** fresh set **-5.93 +- 0.73**, ARCTIC **-4.60 +- 0.93**, UTMOS22 +0.029 +- 0.018 and +0.031 +- 0.022, all 16 cells better. ADOPTED.
8. So all 64 judge-condition cells of the four voices are better. The three higher voices gain more; they started with more errors.

## 2. The setting (GC)

| knob | before | GC | what it does |
|---|---|---|---|
| `GESTURE_KNOBS.relLead` | 0 | 1 | repair R: the opening starts early by the time to break the contact |
| `GESTURE_KNOBS.corBody` | 0 | 0.62 | repair L: the tongue body goes 0.62 of the way to the IH shape in /t d n s z/ |
| `CONS_KNOBS.nvLead` | -0.03 | 0.04 | repair V: the velum starts to close 40 ms before the end of the nasal |
| `CONS_KNOBS.stopDur` (new) | 1 | 1.14 | closure time of /p t k b d g/; this gives back the closed time that `relLead` takes away |
| `CONS_KNOBS.nasDur` (new) | 1 | 1.1 | the same for /m n ng/ |
| `CONS_KNOBS.fricDur` | 1.2 | 1.36 | fricative duration |
| `RATE_KNOBS.vStress` | 1 | 0.91 | stressed vowels shorter (woman: 1, no change) |
| `RATE_KNOBS.vWeak` | 1 | 1.05 | weak vowels longer |
| `CONS_KNOBS.votShort` | 0.03 | 0.014 | VOT of an unaspirated voiceless stop (s) |
| `CONS_KNOBS.closureLead` | 0.04 | 0.024 | start time of the closing gesture before the closure (s; x1.5 for velars) |
| `GESTURE_KNOBS.contactTip` | 1.3 | 1.0 | factor of the tongue-tip closing lead |

The setting is one unit. Do not turn back one part of it. The boy has `CONS_KNOBS.votCR` 1.6 in addition; the
woman has no `vStress` change (section 8).

The new knobs `stopDur` and `nasDur` are 1 by default. With 1 all four voices are byte-identical to master.
The total speech time of the man changes by only +1.3 % (fresh set: 518.7 to 525.4 s), so slower speech is not a probable cause of his gain. The other voices are
slower by more (fresh set and ARCTIC): woman +3.7 and +3.8 %, boy +2.0 and +2.2 %, girl +1.8 and +2.1 %. No test separates this from the repairs; for the woman it is an open question.

## 3. Method

- **Score for the search:** the CTC loss of the correct text (`tools/ctcloss.py`, branch wip/geckopeach-loss), here in
  thousandths of a nat for each character ("mnat"; negative = better), clean and telephone. Search with w2v2-base; the
  second judge (hubert-large) checks. A knob that a voice plan holds is changed IN the plan (`scripts/worker.mjs`).
- **Search sets** (`scripts/sets.py`), all from the old 150 Harvard sentences and the ARCTIC "aa" set, mixed 2:1, with no
  common sentence: `search` (60), `search2` (60), `check` (105).
- **Search:** two orthogonal two-level designs. Each run moves all knobs, so each run gives information on each knob.
  d1: 24 runs, 15 knobs. d2: 16 runs, 13 knobs. Then a line search along the fitted direction. One noise seed (7): the seed is
  the same for base and candidate, and a design averages the seed noise over 16 to 24 runs.
- **More knobs than planned:** the task allowed about 12. d1 moved 15 and d2 13. The final setting has 11 (3 repairs, 8 co-tuned).
- **Confirm, one time:** Harvard 21-35 (150) and 100 ARCTIC prompts, four judges, clean and telephone, UTMOS22. The base
  transcripts are the saved ones of the present master; `verifybase.txt` shows that new renders give the same
  UTMOS22 and the same text.

## 4. Search, man voice

Step 1, the repairs with the old values (search set, 60 sentences, base 617):

| setting | loss change |
|---|---|
| R | -41 +- 22 |
| L | -33 +- 27 |
| V | -4 +- 9 |
| R + L + V, `vot` 0.047 (old value) | -65 +- 30 |
| R + L + V, `vot` 0.040 | -60 +- 28 |
| R + L + V, `vot` 0.035 | -69 +- 32 |

The audit expected a best `vot` of 0.035 to 0.040. **This is not confirmed: the loss is flat in `vot`** (also in d1: -4 +- 3 for +8 ms,
and d2: +2 +- 4 for +7 ms). GC keeps 0.047.

Step 2, the designs (`tables/designs.txt`): the main effects are the **durations**, not the release gains:

- d1: `RATE_KNOBS.cons` +0.08: -27 +- 7. All other effects are under 2 SE. `vBurst`, `vRelDur`, `stopRelease`, `burstGain`, `codaNoise`
  and `contactBody`: at most 1 SE.
- d2: stressed vowels +7 %: +26 +- 6 (so shorter is better); weak vowels +7 %: -9 +- 3; fricatives +0.12: -13 +- 6;
  `votShort` +7 ms: +6 +- 4; `corBody` +0.15: -8 +- 5.
- On `search2`, which is not the set of d1, the repairs gave -96 +- 25, the centre of d2 -188 +- 30 (base 796). All 16 runs of d2 were better than the base.

Step 3, the line: G10 (22 changed knobs) -130 +- 34 on `search`. GC keeps only the 11 knobs of section 2. On the check set
GC is equal to G10 (+3 +- 7 mnat with both CTC judges; WER +0.1 +- 0.5). `aPreDN` stays at 0.55: the design showed no effect (+3 +- 3).
`aPreC` and `aPreVL` (woman, boy, girl) were not searched.

## 5. Which part carries the gain? (check set, 105 sentences, man, one seed)

Loss (mnat) and WER: the mean of both CTC judges, clean and telephone. G10 is the 22-knob winner; "no R" is G10 with R turned back, and so
on. Full table with each judge: `tables/ablation.txt`.

| setting | loss against the base (443) | WER against the base (28.9 %) | UTMOS22 against the base |
|---|---|---|---|
| R only | +21 +- 12 | +0.9 +- 0.7 | +0.020 +- 0.007 |
| the three repairs, all other knobs old | -22 +- 17 | -1.1 +- 1.0 | **+0.086 +- 0.008** |
| timing and gains only, no repair | **-43 +- 13** | **-1.8 +- 0.8** | -0.028 +- 0.009 |
| **both (G10)** | **-83 +- 21** | **-3.9 +- 1.1** | **+0.061 +- 0.012** |
| GC (11 knobs, the adopted setting) | -80 +- 21 | -3.8 +- 1.1 | +0.066 +- 0.013 |

| G10 with one part turned back | loss against G10 | WER against G10 | UTMOS22 against G10 |
|---|---|---|---|
| no R (release) | +14 +- 12 | +0.3 +- 0.7 | -0.024 +- 0.008 |
| no L (tongue body) | +13 +- 14 | +0.5 +- 0.7 | **-0.064 +- 0.009** |
| no V (velum) | +10 +- 5 | +0.9 +- 0.4 | -0.005 +- 0.003 |
| no repair | **+41 +- 16** | **+2.0 +- 0.9** | **-0.089 +- 0.010** |
| repairs, but the old timing | **+61 +- 16** | **+2.8 +- 0.9** | +0.025 +- 0.009 |

- **Words: both parts help; the shares are not known.** Each part has a gain when the other part is on (2.5 and 3.8 SE). On this set the shares look like one half each, but the
  repairs alone have another size on the other sets (w2v2 judge): -65 +- 30, -96 +- 24 and -13 +- 21; together -50 +- 14 on 225 sentences. The timing alone was tested on this set only.
- **No single repair carries the word gain.** Only the velum is over 2 SE, and only in WER.
- **UTMOS22: the repairs carry all of it**, and most of that is the tongue-body gesture. The new timing alone lowers UTMOS22.
- **R alone has no measurable effect.** This set gives +21 +- 12, but the first screen gave -41 +- 23 for the same setting; w2v2 judge, both sets, 165 sentences: -0.4 +- 13.5.
  It shortens the closures. That `stopDur` must give the time back is an inference; the two were never tested as a pair.
- **Correction.** An earlier version of this record (master, 2026-12-22, 04:45 to 10:20 UTC) said that each half alone gives almost nothing and that only both
  together give the gain. That came from one judge (w2v2-base: -13 +- 21, -28 +- 18, both -95 +- 25). With the second judge the halves
  add: the extra gain of the combination is -18 +- 15 mnat and -0.9 +- 0.9 WER points, which is not significant. A second correction (13:00 UTC, independent check,
  https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/verify-20261222/README.md): "about half each" and "R alone is worse" were too strong. The text above is correct now.

## 6. Speech rate with the repairs on (search2, 60 sentences, man, one seed)

`RATE_KNOBS.rate` 1.1 and 1.2 (speech time -8 % at 1.1; the VOT keeps its length). Mean of both CTC judges (`tables/rate.txt`):

| cost of the faster rate | rate 1.1: loss, WER, UTMOS22 | rate 1.2: loss, WER, UTMOS22 |
|---|---|---|
| old voice | +9 +- 17, +1.1 +- 0.8, +0.008 +- 0.012 | +37 +- 19, **+2.4 +- 1.1**, -0.014 +- 0.012 |
| G10 | -3 +- 14, -1.7 +- 0.9, +0.016 +- 0.009 | +4 +- 17, +0.2 +- 1.0, +0.014 +- 0.011 |
| difference of the two costs | -12 +- 18, **-2.8 +- 1.0** | -33 +- 18, -2.2 +- 1.2 |

**Yes, the cost of a faster rate is smaller now.** The old voice loses 2.4 points at rate 1.2; G10 shows no loss up to 1.2 here. **This is not true for the live man
voice**: four judges, two seeds: +0.3 +- 0.5 points at 1.1 and +1.6 +- 0.6 at 1.2
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/rate-live-20261222/README.md). The
evidence of the table is moderate: 60 screen sentences, one seed, two judges, and the difference is 1.8 to 2.9 SE in three of the four numbers. No rate was
adopted. A faster rate of 1.1 is a good candidate for the four-judge confirm step, in each voice.

## 7. Confirm

Four judges, WER in points (before -> after), paired bootstrap SE, noise seed 7 for both sides:

| judge, condition | man, Harvard 21-35 (150) | man, ARCTIC (100) |
|---|---|---|
| Whisper clean | 13.8 -> 11.2, -2.7 +- 1.0 | 15.2 -> 10.7, -4.4 +- 1.6 |
| Whisper telephone | 17.7 -> 12.1, -5.6 +- 1.4 | 17.8 -> 12.5, -5.3 +- 1.5 |
| Parakeet clean | 6.7 -> 4.6, -2.2 +- 0.7 | 6.0 -> 5.2, -0.8 +- 0.8 |
| Parakeet telephone | 10.6 -> 6.0, -4.6 +- 1.0 | 7.2 -> 5.9, -1.3 +- 0.7 |
| Moonshine clean | 22.7 -> 19.5, -3.2 +- 1.6 | 28.0 -> 22.3, -5.7 +- 2.0 |
| Moonshine telephone | 28.1 -> 27.1, -1.1 +- 1.6 | 29.0 -> 25.0, -4.0 +- 2.0 |
| HuBERT clean | 24.4 -> 21.7, -2.7 +- 1.2 | 21.4 -> 19.8, -1.6 +- 1.3 |
| HuBERT telephone | 27.1 -> 22.0, -5.1 +- 1.4 | 20.2 -> 17.7, -2.5 +- 1.2 |
| **mean of 8** | **-3.38 +- 0.63** | **-3.20 +- 0.61** |
| UTMOS22 | 3.608 -> 3.677, +0.070 +- 0.011 | 3.507 -> 3.575, +0.068 +- 0.012 |

Each voice passes the rule by more than 4.5 SE on each set (tables below). The SE is over sentences and does not contain the noise-seed variation.
The woman (no `vStress`):

| judge, condition | woman, Harvard 21-35 (150) | woman, ARCTIC (100) |
|---|---|---|
| Whisper clean | 12.9 -> 10.1, -2.8 +- 1.2 | 17.2 -> 13.7, -3.5 +- 1.3 |
| Whisper telephone | 21.3 -> 14.4, -6.9 +- 1.4 | 22.3 -> 17.9, -4.4 +- 1.6 |
| Parakeet clean | 9.6 -> 4.9, -4.7 +- 1.1 | 7.7 -> 5.9, -1.8 +- 0.9 |
| Parakeet telephone | 17.9 -> 7.8, -10.1 +- 1.6 | 9.9 -> 7.3, -2.6 +- 1.1 |
| Moonshine clean | 29.1 -> 21.1, -8.1 +- 2.0 | 29.3 -> 27.3, -2.0 +- 1.6 |
| Moonshine telephone | 36.8 -> 28.2, -8.6 +- 2.1 | 34.9 -> 29.7, -5.2 +- 2.1 |
| HuBERT clean | 23.1 -> 21.9, -1.2 +- 1.3 | 21.8 -> 15.7, -6.1 +- 1.2 |
| HuBERT telephone | 28.1 -> 26.2, -1.9 +- 1.5 | 23.1 -> 19.1, -4.0 +- 1.5 |
| **mean of 8** | **-5.53 +- 0.78** | **-3.70 +- 0.75** |
| UTMOS22 | 3.520 -> 3.618, +0.098 +- 0.015 | 3.419 -> 3.535, +0.116 +- 0.018 |

The boy (with `votCR` 1.6):

| judge, condition | boy, Harvard 21-35 (150) | boy, ARCTIC (100) |
|---|---|---|
| Whisper clean | 20.0 -> 14.5, -5.5 +- 1.3 | 19.7 -> 15.1, -4.6 +- 1.4 |
| Whisper telephone | 31.1 -> 19.1, -12.0 +- 1.8 | 29.0 -> 21.7, -7.3 +- 1.7 |
| Parakeet clean | 16.6 -> 8.1, -8.5 +- 1.4 | 10.1 -> 7.3, -2.9 +- 1.2 |
| Parakeet telephone | 26.4 -> 16.2, -10.2 +- 1.7 | 16.4 -> 10.8, -5.6 +- 1.5 |
| Moonshine clean | 31.4 -> 24.1, -7.2 +- 1.9 | 32.2 -> 28.9, -3.4 +- 2.1 |
| Moonshine telephone | 43.0 -> 36.0, -7.1 +- 2.0 | 44.6 -> 34.9, -9.7 +- 2.7 |
| HuBERT clean | 28.1 -> 26.0, -2.2 +- 1.3 | 28.1 -> 21.3, -6.8 +- 1.7 |
| HuBERT telephone | 37.1 -> 29.1, -8.0 +- 1.5 | 29.8 -> 25.4, -4.4 +- 1.6 |
| **mean of 8** | **-7.58 +- 0.84** | **-5.58 +- 0.94** |
| UTMOS22 | 3.184 -> 3.238, +0.054 +- 0.018 | 3.080 -> 3.107, +0.027 +- 0.017 |

The girl:

| judge, condition | girl, Harvard 21-35 (150) | girl, ARCTIC (100) |
|---|---|---|
| Whisper clean | 19.5 -> 15.1, -4.4 +- 1.4 | 20.1 -> 18.6, -1.5 +- 1.6 |
| Whisper telephone | 32.6 -> 26.3, -6.2 +- 1.9 | 38.1 -> 31.0, -7.2 +- 2.4 |
| Parakeet clean | 13.4 -> 8.9, -4.5 +- 1.2 | 11.1 -> 7.8, -3.3 +- 1.2 |
| Parakeet telephone | 29.0 -> 18.2, -10.7 +- 1.8 | 18.8 -> 13.6, -5.2 +- 1.4 |
| Moonshine clean | 30.6 -> 25.8, -4.8 +- 1.6 | 35.0 -> 27.0, -8.0 +- 1.7 |
| Moonshine telephone | 46.1 -> 38.7, -7.4 +- 2.0 | 47.6 -> 44.1, -3.5 +- 3.0 |
| HuBERT clean | 29.3 -> 25.1, -4.2 +- 1.2 | 25.6 -> 21.7, -3.9 +- 1.4 |
| HuBERT telephone | 37.7 -> 32.6, -5.2 +- 1.6 | 31.2 -> 26.9, -4.3 +- 1.5 |
| **mean of 8** | **-5.93 +- 0.73** | **-4.60 +- 0.93** |
| UTMOS22 | 3.242 -> 3.271, +0.029 +- 0.018 | 3.104 -> 3.135, +0.031 +- 0.022 |

Each word group is better in each voice (`tables/words.md`, both sets together): content words that start with a stop letter 24.3 -> 20.3 %
missed (man), 26.8 -> 22.0 (woman), 38.2 -> 28.0 (boy), 38.1 -> 31.3 (girl); the word "a" 14.1 -> 9.8, 18.0 -> 8.8, 19.5 -> 12.9, 20.1 -> 11.5.
The gain is not only in stops and nasals: words that start with s, f, th, h, l, r, w, y or a vowel gain about the same.

Adoption check: the renders of `voices.js` equal the renders that the judges heard (`adoptcheck.txt`). With the old plans, the
new code gives the same bytes as master for all four voices (12 sentences each). `node geckopeach/tools/check.mjs`: 0 FAIL.

## 8. Other voices: small check before the confirm (check set, w2v2 loss, one seed)

| voice | base loss | GC | variant | UTMOS22 GC |
|---|---|---|---|---|
| woman | 686 | -133 +- 28 | `vStress` 1 in place of 0.91: -145 +- 27 (taken) | +0.066 +- 0.019 (variant +0.075 +- 0.018) |
| boy | 850 | -186 +- 30 | `votCR` 1.6: -215 +- 30 (taken) | +0.032 +- 0.019 (variant +0.023 +- 0.020) |
| girl | 878 | -130 +- 31 | `vStress` 1: -118 +- 32; `votCR` 1.6: -130 +- 32 (not taken) | +0.037 +- 0.021 |

The woman already had `durTense` 0.85 (stressed tense vowels shorter), so a second cut of the stressed vowels is not necessary.
No other search was done for these voices. `corBody` 0.62 was fitted to the man and to bdl only.

## 9. Acoustic check against bdl (man, the scripts of the audit)

Release time (`acoustic/release-*.txt`), opening after the segment end (ms), over three following vowels:

| phone | before | GC | |
|---|---|---|---|
| /b/ | 4 to 14 | -1 to 8 | 8 only before /u/ (lips stay narrow) |
| /d/ | 16 | 1 | |
| /g/ | 23 to 24 | -1 to 0 | |
| /m/ | 4 to 13 | -1 to 8 | |
| /n/ | 16 | 0 | |
| closure /d/, planned and made | 75, 102 | 85, 87 | |
| closure /g/, planned and made | 80, 116 | 91, 92 | |

The made closures are now what the planner asks. /g/ and /k/ closures are 23 ms shorter than before, /t d/ 15 ms, /n/ 20 ms.
/p b m/ closures stay about the same.

Locus slope (F2 8 ms after the release against F2 of the vowel; `acoustic/cvaudio.txt`):

| | bdl | before | GC |
|---|---|---|---|
| /n/ | 0.51 +- 0.07 | 0.93 +- 0.02 | **0.46 +- 0.04** |
| /d/ | 0.53 +- 0.11 | 0.83 +- 0.06 | **0.44 +- 0.03** |
| /m/ | 0.80 +- 0.04 | 0.68 +- 0.08 | 0.73 +- 0.07 |
| /b/ | 0.77 +- 0.11 | 0.36 +- 0.20 | 0.19 +- 0.30 (no information; bdl n = 10) |
| /g/ | 0.84 +- 0.26 | 0.80 +- 0.17 | 0.74 +- 0.15 |
| /k/ | 0.62 +- 0.22 | 0.33 +- 0.11 | 0.12 +- 0.12 (farther from bdl) |

Release re the boundary for the voiceless stops (this contains the VOT): /p/ -32 ms (bdl -32, before -27), /t/ -17 (bdl -25, before
-17), /k/ -53 (bdl -46, before -29).

Velum: the port is open for 47 to 49 ms of the next vowel (124 before). The nasal part of the vowel after /n/ or /m/ falls from 49-69 %
to 20-26 %. The vowel before the nasal does not change (28 ms).

## 10. Not done, limits

- `aPreC`, `aPreVL` and `contactBody` stay at the old values. `aPreDN` has no measured effect together with the repairs (+3 +- 3 mnat);
  0.55 stays, because it was adopted for the word "a", and the search did not count that word.
- /k/: the locus slope is farther from bdl than before (0.12 +- 0.12; bdl 0.62 +- 0.22, n = 20). The audit already has the open item "velar transitions".
- /m b/ before a rounded vowel still open 8 ms late: the lips stay narrow.
- One noise seed in the search and in the confirm step. No decision was close (4.9 to 9 SE in each voice and set), so three seeds were not run.
- The sets were seen before by other changes: Harvard 21-35 decided 4 adoptions before these 4 (now 8 of about 10: rotate soon).
- bdl is the only acoustic reference. The woman, boy and girl were not measured against a real speaker.
- No person has judged the result yet. Clips (six fixed sentences, not selected by ear or score):
  https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/release3-20261221/clips
