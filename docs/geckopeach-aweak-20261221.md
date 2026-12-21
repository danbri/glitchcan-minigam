# Geckopeach: "a" heard as "the" (2026-12-21)

Question: the largest function-word error of the engine is "a" heard as "the" (function-word study: 162 of 2752
judgements, most at the start of a sentence). Find a cue for "a" against "the" that the four judges hear and that
UTMOS22 does not penalise. Then look at "at" heard as "in" and "but"/"that" heard as "that"/"the".

Data, scripts, transcripts and clips: `geckopeach/research/aweak-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/aweak-20261221).
Skill: "a and the" in `geckopeach/skills/geckopeach/SKILL.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md).
Earlier work: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-function-20261221.md

Result: **a soft, creaky voice onset of a phrase-initial "a" (`VOWEL_KNOBS` onsetRamp 0.025, onsetCreak 0.6,
onsetWords 'a') is ADOPTED for all four voices.** 150 sentences, four judges: man -0.43 +- 0.18 (all 8 cells better), woman -0.64 +- 0.22 (all 8 better), boy -0.33 +- 0.13, girl -0.51 +- 0.21 (no cell worse by more than 2 SE; boy Parakeet tel +0.4 +- 0.2 is at the limit).
Phrase-initial "a" missed (4 judges x 2 conditions, 112 judgements): man 47 -> 18, woman 57 -> 12, boy 81 -> 31, girl 78 -> 23. UTMOS22 did not fall for any voice
(-0.001 to +0.003). Earlier "a" changes (a more open "a", a strong phrase-initial "a") had cost 2 SE of UTMOS22.

Main finding: the confusion after silence was not a weak /DH/ and not the vowel. The engine's vowel onset after silence
rose in 5 ms with regular pulses. In CMU ARCTIC a phrase-initial "the" starts with a near-silent /DH/ (level 34 dB under
the vowel, no voicing), so its audible part is a release into the vowel: an abrupt onset. The engine's "a" had the
same abrupt onset, so it sounded like "the" with the /DH/ cut. Real phrase-initial "a" rises in 10-20 ms. A 25 ms
voicing ramp with 40 ms of creak removed two thirds of the phrase-initial misses. After a voiced sound ("carved a
head", "on a swim") the misses did not change; that is the open part.

## 1. Method

- Errors: `scripts/awcount.py` (word Levenshtein alignment as `function-20261221/scripts/fwerr.py`): per target word,
  tokens and misses by position (sentence-initial; after a word ending in a voiced or voiceless letter) and what the
  judges heard. Bases (current master, 150 large-set sentences, four judges): accent-20261221 `runs150/P2-man`,
  `P3-woman`, `P2-bg` (girl), function-20261221 `runs150/H1bg` (boy). A fresh master render gives the same UTMOS22 per
  clip as P2-man (only the 14 sentences that start with "A" changed under the candidate).
- Acoustics: the 150 CMU ARCTIC sentences of the duration work (bdl for the man, slt for the woman), PocketSphinx
  alignment with our phones on both sides (`research/duration-20261216/scripts/align.py`); the engine renders the same
  texts at 48 kHz (`dur-plan.mjs --wav`). `scripts/awmeas.py` per token of a, the, that, but, at, in: word and vowel
  duration, vowel level re the sentence's median stressed content-word vowel, F1/F2 (Burg), f0, the onset of a
  vowel-initial word after silence (rise time from -30 to -6 dB of the vowel's peak, 5 ms frames; share of irregular
  or untracked pitch frames in the first 40 ms), and the first consonant (/DH/, /B/): duration, level re the vowel,
  2-8 kHz and 50-400 Hz bands re the vowel's same bands, harmonicity, the level dip. `scripts/awtable.py`: medians.
- Fast check of the intended effect (not the adoption test): `scripts/quick.sh` renders only the large-set sentences
  with the target word (39 with "a"), Parakeet or Whisper, clean + telephone.
- Adoption: UTMOS22 on 150 sentences first (`scripts/run.sh 150 <name> <knobs> <voices> none`, `scripts/mosd.py`),
  then the four judges and the four-judge rule (`research/prosody3-20261216/scripts/cmp5.py`).

## 2. What the judges miss (master, 150 sentences, 4 judges x 2 conditions)

| word | position | man | woman | boy | girl |
|---|---|---|---|---|---|
| a | sentence-initial (112) | 47 | 57 | 81 | 78 |
| a | after a voiced sound (120) | 40 | 46 | 52 | 60 |
| a | after a voiceless sound (112) | 4 | 5 | 14 | 15 |
| a | heard as "the" (all 344) | 76 | 80 | 118 | 120 |
| the | all (1304) | 34 | 35 | 42 | 53 |
| at | all (40) | 10 ("in" 3) | 11 ("in" 4) | 14 ("with" 5) | 10 ("with" 4) |
| but | all (24) | 9 ("that" 7) | 4 | 7 | 11 ("that" 6) |
| that | all (32) | 11 ("the" 7) | 12 ("the" 8) | 7 | 8 |

- "a" is lost almost only at the start of a sentence or after a voiced sound. After a voiceless sound it is nearly
  always right. The worst medial cases follow /d/ or /n/: "carved a head" 8 of 8, "on a swim" 7, "moved a limb" 5,
  "in a high" 5 (man).
- "that" after a voiceless sound and "but" are 2-3 sentences each ("at that high", "coin but failed", "crate but
  don't"); "at" heard as "in" is mostly "glaring at the" (6 of 8).

## 3. Measures against CMU ARCTIC (`meas/table-master.md`; medians; same texts and aligner)

| token | source | n | vowel ms | vowel dB | F1/F2 | onset rise ms | /DH/ ms | /DH/ dB re vowel | /DH/ 2-8 kHz | /DH/ 50-400 Hz |
|---|---|---|---|---|---|---|---|---|---|---|
| "a", sentence-initial | bdl | 8 | 90 | +0.9 | 627/1263 | 10 | | | | |
| | engine man | 8 | 90 | -2.9 | 591/1539 | 5 | | | | |
| | engine man, onset knobs | 8 | 90 | -4.4 | 586/1544 | 20 | | | | |
| | slt | 8 | 70 | -2.5 | 665/1785 | 20 | | | | |
| | engine woman | 8 | 95 | -4.0 | 721/1839 | 5 | | | | |
| "the", sentence-initial | bdl | 8 | 50 | -1.1 | 421/1674 | | 90 | -34.5 | -24.2 | -41.2 |
| | engine man | 8 | 65 | -2.2 | 572/1526 | | 100 | -17.5 | -5.0 | -13.9 |
| | slt | 8 | 40 | +2.1 | 425/1862 | | 65 | -34.0 | -20.5 | -35.2 |
| | engine woman | 8 | 65 | -2.1 | 668/1826 | | 100 | -19.8 | -25.1 | -12.8 |
| "the", after a voiced sound | bdl | 47 | 40 | -3.5 | 420/1454 | | 50 | -13.5 | -15.8 | -10.4 |
| | engine man | 47 | 70 | -2.3 | 575/1528 | | 50 | -13.0 | -3.7 | -10.2 |
| | slt | 48 | 40 | -2.1 | 524/1852 | | 40 | -7.5 | -9.1 | -5.3 |
| | engine woman | 48 | 60 | -3.2 | 694/1800 | | 50 | -13.6 | -8.1 | -10.5 |
| "the", after a voiceless sound | bdl | 14 | 40 | -3.4 | 440/1333 | | 55 | -27.5 | -13.1 | -33.9 |
| | engine man | 14 | 65 | -1.9 | 578/1527 | | 65 | -12.7 | +6.8 | -30.4 |
| | slt | 14 | 40 | -2.5 | 529/1761 | | 60 | -29.5 | -11.9 | -35.0 |
| | engine woman | 14 | 65 | -3.6 | 725/1798 | | 60 | -27.2 | -14.7 | -30.8 |
| "a", after a voiced sound | bdl | 25 | 40 | -3.2 | 474/1442 | | | | | |
| | engine man | 25 | 60 | -2.7 | 564/1504 | | | | | |

Findings:
1. **The engine's /DH/ is not weak.** Inside a phrase its level matches ARCTIC; the man's /DH/ has 12-20 dB MORE
   2-8 kHz frication than bdl (after a voiceless sound +6.8 against -13.1 dB re the vowel). At the start of a sentence
   the real /DH/ is nearly silent (-34 dB, no voicing in 50-400 Hz: a dental closure); the engine's is 15-17 dB louder
   and voiced. So "a weak /DH/" is not the cause of "a" heard as "the"; a stronger /DH/ was not tried.
2. **The onset after silence was the difference.** Real phrase-initial "a" rises in 10 (bdl) to 20 ms (slt); the
   engine's rose in 5 ms (voicing smoothing 8 ms, full lung pressure before the vowel). The audible part of a real
   phrase-initial "the" is a release from a silent closure into the vowel, an abrupt onset. The irregular-frame share
   (creak) at the real onsets is about 0.4; the engine's value is not reliable (Praat does not track the first frames
   of an abrupt onset), so it is not used as evidence.
3. The engine's phrase-initial "a" is 3.8 dB weaker than bdl's and its F2 is 280 Hz higher (bdl a full [V]). Earlier
   work made it fuller (`initStrong`, `aReduce` 0.3) and UTMOS22 fell.
4. Duration does not tell them apart in ARCTIC: "a" and "the" have the same vowel length (40-50 ms inside a phrase);
   only the /DH/ adds time. The engine's vowels are 1.5 x longer in both.

## 4. Candidates (knobs off by default; byte-identical renders of all four voices, 12 sentences each)

| name | knobs | what it does |
|---|---|---|
| Ga | `VOWEL_KNOBS` onsetRamp 0.025, onsetCreak 0.6, onsetWords 'a' | a phrase-initial "a": voicing 0.3 -> 0.65 -> 1 over 25 ms, and creak (alternating periods, weaker odd pulses, f0 -15 %) for 40 ms from the vowel onset |
| Gr | onsetRamp 0.025, onsetWords 'a' | the ramp only |
| Gc | onsetCreak 0.6, onsetWords 'a' | the creak only |
| GaM | Ga + onsetMedial 1 | also creak on "a" after a voiced consonant inside a phrase |
| G1 | Ga with onsetWords '' | every vowel-initial word after silence (measured only) |
| A45 | `aReduce` 0.45 | the vowel of "a" reduced 0.45, not 0.6 (the smaller step the earlier study proposed) |
| T1 | `FRONT_KNOBS.weakOff` + ' at' | "at" in its strong form AE1 T |

Code: `src/planner.js` (VOWEL_KNOBS onsetRamp, onsetCreak, onsetCreakT, onsetWords, onsetMedial, aInit), score source
field `creakOn` (`src/engine.js` passes it, `src/tract-core.js` Glottis adds creak with it; 0 = off, the old code path).
`aInit` (reduction of a phrase-initial "a" only) exists and was not run.

## 5. Fast check: the 39 "a" sentences, man, "a" missed of 86 (clean + telephone)

| name | Parakeet: initial / after voiced / all | Whisper: initial / after voiced / all |
|---|---|---|
| master | 10/28, 4/30, 16 | 15/28, 15/30, 31 |
| Ga | 3/28, 3/30, 8 | 6/28, 15/30, 22 |
| Gr (ramp only) | 3/28, 3/30, 8 | |
| Gc (creak only) | 6/28, 4/30, 12 | |
| GaM (also medial) | 4/28, 4/30, 10 | |
| A45 (aReduce 0.45) | 10/28, 4/30, 15 | |

The ramp does most of it; creak alone does half. Creak after a voiced consonant inside a phrase did nothing. aReduce
0.45 did nothing. Transcripts: `runsquick/`.

After the adoption (master = Ga), the medial "a" after a voiced consonant, man, "a" after a voiced sound missed of 30:

| name | knobs (over the adopted master) | Parakeet | Whisper | UTMOS22, 150 sentences |
|---|---|---|---|---|
| master (Ga) | | 3 | 15 | |
| M1 | onsetMedial 1: voicing dips to 0.3 and ramps over 25 ms, with creak | 5 | 14 | not run |
| M2 | onsetMedial 2: voicing to 0 (a glottal stop), ramp, creak | 4 | 13 | -0.006 +- 0.002 (drop > 2 SE) |

Neither moved the medial confusion beyond noise, and M2 costs UTMOS22: rejected. (GaM in the first table ran an
earlier code state in which onsetMedial gave creak only, no ramp.)

## 6. UTMOS22, 150 sentences (`utmos150.txt`)

| name | man | woman | boy | girl |
|---|---|---|---|---|
| Ga | +0.003 +- 0.002 | -0.001 +- 0.003 | +0.002 +- 0.003 | +0.003 +- 0.003 |
| Gr | +0.002 +- 0.001 | +0.002 +- 0.001 | +0.001 +- 0.000 | +0.002 +- 0.001 |

(Read each voice against its own base: in `utmos150.txt` the boy column against P2-bg and the girl column against H1bg
are against the wrong base.) No drop. This is the first "a" change that UTMOS22 does not punish: it changes only the
first 25-40 ms of 14 sentences, not the vowel quality of every "a".

## 7. Four-judge rule, 150 sentences, Ga against master (`Ga-vs-master-150-<voice>.txt`; transcripts `runs150/`)

| cell | man | woman | boy | girl |
|---|---|---|---|---|
| Whisper clean | 13.4 -> 12.7 (-0.7 +- 0.3) | 14.5 -> 14.3 (-0.3 +- 0.1) | 20.1 -> 19.6 (-0.5 +- 0.3) | 21.6 -> 21.0 (-0.6 +- 0.6) |
| Whisper tel | 18.4 -> 18.3 (-0.1 +- 0.2) | 21.4 -> 20.2 (-1.2 +- 0.5) | 30.6 -> 30.5 (-0.1 +- 0.5) | 33.1 -> 32.2 (-0.9 +- 0.5) |
| Parakeet clean | 6.5 -> 6.1 (-0.4 +- 0.2) | 10.2 -> 9.6 (-0.7 +- 0.3) | 15.1 -> 14.9 (-0.3 +- 0.2) | 13.6 -> 13.2 (-0.4 +- 0.3) |
| Parakeet tel | 9.9 -> 9.3 (-0.6 +- 0.4) | 14.6 -> 14.3 (-0.3 +- 0.3) | 22.6 -> 23.1 (+0.4 +- 0.2) | 25.2 -> 25.4 (+0.3 +- 0.5) |
| Moonshine clean | 22.4 -> 21.8 (-0.6 +- 0.4) | 23.1 -> 21.9 (-1.1 +- 0.5) | 30.2 -> 29.5 (-0.8 +- 0.7) | 29.0 -> 28.0 (-1.0 +- 0.7) |
| Moonshine tel | 26.7 -> 26.6 (-0.1 +- 0.4) | 31.5 -> 30.6 (-0.9 +- 0.6) | 41.6 -> 40.6 (-0.9 +- 0.4) | 43.4 -> 42.2 (-1.2 +- 0.5) |
| HuBERT clean | 20.8 -> 20.1 (-0.7 +- 0.3) | 20.3 -> 19.8 (-0.5 +- 0.4) | 27.2 -> 27.1 (-0.2 +- 0.3) | 27.3 -> 27.2 (-0.2 +- 0.3) |
| HuBERT tel | 22.8 -> 22.5 (-0.3 +- 0.4) | 24.9 -> 24.8 (-0.2 +- 0.4) | 32.1 -> 31.8 (-0.3 +- 0.3) | 34.8 -> 34.8 (+0.0 +- 0.3) |
| **four-judge mean** | **-0.43 +- 0.18** | **-0.64 +- 0.22** | **-0.33 +- 0.13** | **-0.51 +- 0.21** |
| UTMOS22 | 3.665 -> 3.668 (+0.003 +- 0.002) | 3.574 -> 3.572 (-0.001 +- 0.003) | 3.233 -> 3.236 (+0.002 +- 0.003) | 3.268 -> 3.271 (+0.003 +- 0.003) |

The boy's Parakeet tel (+0.4 +- 0.2) is at the 2 SE limit; cmp5.py (unrounded values) passes it.

"a" missed, master -> Ga (4 judges x 2 conditions; `awcount-Ga-150-<voice>.txt`):

| "a" | man | woman | boy | girl |
|---|---|---|---|---|
| sentence-initial (112) | 47 -> 18 | 57 -> 12 | 81 -> 31 | 78 -> 23 |
| after a voiced sound (120) | 40 -> 39 | 46 -> 44 | 52 -> 52 | 60 -> 60 |
| after a voiceless sound (112) | 4 -> 4 | 5 -> 5 | 14 -> 14 | 15 -> 15 |
| heard as "the" (344) | 76 -> 49 | 80 -> 40 | 118 -> 71 | 120 -> 70 |
| all "a" missed (344) | 91 -> 61 | 108 -> 61 | 147 -> 97 | 153 -> 98 |
| "the" missed (1304) | 34 -> 34 | 35 -> 35 | 42 -> 41 | 53 -> 52 |

"the" did not change (no new "the" heard as "a"). Gr was not judged on 150 sentences (Ga was taken to the judges first
and passed for every voice); its UTMOS22 is as good, so the creak can be dropped later if a listener dislikes it.

Adopted: `src/voices.js`, each voice's `plan.VOWEL_KNOBS` gets onsetRamp 0.025, onsetCreak 0.6, onsetWords 'a'. The adopted
renders of all four voices equal the judged Ga renders (16-bit FLAC, difference 0 on 4 sentences per voice). check.mjs: 0 FAIL; cost unchanged (about 10 % of a core per voice).

Chart point 7f37b09a (30 held-out sentences, clean, one run; wer-history.py), against 3746839c: man Parakeet 6.4 -> 6.8, Whisper 12.8 -> 11.5; woman Parakeet 9.4 -> 9.4, Whisper 11.5 -> 12.0. Showcase (both judges fully right): man 11 -> 12, woman 10 -> 9 of 30. One run on 30 sentences is noisier than the paired 150-sentence test. https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

## 8. "at", "but", "that"

- T1 ("at" strong, AE1 T), fast check on the 11 sentences with at/but/that, Parakeet + Whisper, clean + telephone:
  "at" missed man 2 -> 3, woman 5 -> 2 of 20. No clear effect on so few tokens; not taken to 150.
- "but" heard as "that" (man 7 of 24) is 2 sentences ("coin but failed", "crate but don't"). Two ARCTIC tokens only:
  the woman's /B/ of "but" is 19 dB louder than slt's and has no level dip (-5.7 against -31 dB): no closure is heard.
  Not changed (2 ARCTIC tokens; the voice bar level `wall` is a per-voice setting from earlier work).
- "that" heard as "the" (man 7 of 8 in "at that high"): one sentence. Not studied.

## 9. Clips (64 kb/s MP3; before = master, after = Ga)

| sentence | man | woman | boy | girl |
|---|---|---|---|---|
| 20 "A yacht slid around the point into the bay." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/man-020-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/man-020-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/woman-020-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/woman-020-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/boy-020-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/boy-020-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/girl-020-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/girl-020-after.mp3) |
| 80 "A cramp is no small danger on a swim." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/man-080-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/man-080-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/woman-080-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/woman-080-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/boy-080-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/boy-080-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/girl-080-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/girl-080-after.mp3) |
| 47 "A Tusk is used to make costly gifts." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/man-047-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/man-047-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/woman-047-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/woman-047-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/boy-047-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/boy-047-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/girl-047-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/aweak-20261221/clips/girl-047-after.mp3) |

Listen to the first word: before, "A" starts like a click and is heard as "The"; after, it starts softly with a short
creak.

## 10. Open

- "a" after a voiced sound inside a phrase (man 39 of 120 still missed, girl 44 of 90 of three judges): "carved a
  head", "on a swim", "in a high". Creak there did nothing (GaM). Next ideas: the release of the /d n/ into the "a"
  (a tip release sounds like a dental stop), a shorter "a" (bdl 40 ms, engine 60). A voicing dip or glottal stop there
  (M1, M2) did not help and M2 cost UTMOS22.
- The phrase-initial /DH/ is 15-17 dB too loud and voiced against ARCTIC, and the man's /DH/ has 12-20 dB too much
  2-8 kHz frication everywhere. Matching ARCTIC may make "the" weaker for the judges; not tried.
- Onset knobs for every vowel-initial word after silence (G1: "In", "Each", "Our") were measured, not judged.
- Gr (no creak) has the same fast-check effect and UTMOS22: a human listening test can choose between them.
- "at" (T1 inconclusive on 11 sentences), "but" (the woman's /B/ closure is not silent), "that" (one sentence).

## 11. How to run again

    S=/tmp/.../dur    # bdl/, slt/ as research/duration-20261216/README.md
    VOICE=man node geckopeach/research/duration-20261216/scripts/dur-plan.mjs . $S/bdl e.json [knobs.json] --wav w
    python3 -I geckopeach/research/duration-20261216/scripts/align.py e.json w a.json
    python3 -I geckopeach/research/aweak-20261221/scripts/awmeas.py a.json w m.json [--fmax 5500 --f0 100,400]
    python3 -I geckopeach/research/aweak-20261221/scripts/awtable.py m-bdl.json m.json [...] [--words a,the]
    geckopeach/research/aweak-20261221/scripts/quick.sh <name> <knobs.json> man [judges] [words]
    REPO=. python3 -I geckopeach/research/aweak-20261221/scripts/awcount.py <base run> <run> --voices man
    W=1 geckopeach/research/aweak-20261221/scripts/run.sh 150 <name> <knobs.json> man,woman,boy,girl none|<judges>
    python3 -I geckopeach/research/aweak-20261221/scripts/mosd.py <base run> <run>
    VOICES=man python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base run> <run>

Wall time (4 shared cores): ARCTIC render + align + measure 2 min per voice; a fast check (39 sentences, one judge) 1-2
min; 150 sentences UTMOS22 for 4 voices 6 min; four judges on 150 sentences, one voice 17 min, three voices 45 min.
