# Geckopeach: function words (2026-12-21)

Question: in every render, the words that the four judges miss most often are short function words ("and", "a", "to",
"the", "of", "in", "is"). Why, and does a planner or front-end change make them clearer?

Data, scripts, transcripts and clips: `geckopeach/research/function-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/function-20261221).
Skill: "Function words" in `geckopeach/skills/geckopeach/SKILL.md`.

Result: **`VOWEL_KNOBS.funcIH` 0.15 (an unstressed IH of a function word is reduced 0.15 in place of 0.6) is ADOPTED
for all four voices.** 150 sentences, four judges: man mean -0.50 +- 0.21 (all 8 cells better), woman -0.39 +-
0.18 (no cell worse by 2 SE); UTMOS22 -0.001 +- 0.001 for both. "in" missed: man 47 -> 15, woman 49 -> 17 of 160
judgements. Boy -0.37 +- 0.20, girl -0.61 +- 0.18 (no cell worse by 2 SE, UTMOS22 -0.001 +- 0.001); "in" missed boy
61 -> 35, girl 62 -> 33. The other candidates (closer schwa for all function words, closer schwa after /DH/,
a more open "a", a strong phrase-initial "a") are NOT adopted: they cost UTMOS22.

Main finding: function words are not too short and not too weak (their share of the time and their level match CMU
ARCTIC). The fault is vowel quality: every weak function-word vowel goes to the same neutral-tube vowel, so "a" sounds
like "the" and "in" like "and".

## 1. Method

- Errors: the four-judge transcripts of master (lateral-20261220 `runs150/C3-man`, `C3-woman`; a fresh render of master
  gave the same UTMOS22 per clip, maximum difference 0.0 on 8 sentences per voice) on the 150 large-set Harvard sentences
  (`research/largeset-20261216/sentences.json`), Whisper small.en, Parakeet-TDT 0.6B v2, Moonshine base, HuBERT large,
  clean and telephone band. `scripts/fwerr.py`: a word-level Levenshtein alignment of the normalised reference and
  hypothesis; per function word, the count of deletions and substitutions (and by what), the words the judges insert,
  and how often the next word is also wrong ("+next").
- Acoustics: the 150 CMU ARCTIC sentences of the duration work (bdl for the man, slt for the woman; all words in our
  lexicon; PocketSphinx forced alignment with OUR phones, `research/duration-20261216`). The engine renders the same
  phrased texts (`duration-20261216/scripts/dur-plan.mjs --wav`, 48 kHz) and the SAME aligner places its phones
  (`align.py`). `scripts/fwmeas.py` measures each function-word token on both sides: word, vowel and consonant
  duration; vowel level re the median stressed content-word vowel of the sentence; F1/F2 at the vowel middle (Praat
  Burg, 5000 Hz man, 5500 Hz woman); the 2-8 kHz burst level at each stop release re the same vowel level; and the
  word's share of the time of the word pair it starts (word + next word). `scripts/fwtable.py` gives the medians.
- Screen: the 50 Harvard sentences of `harness/sentences.py`, Parakeet + Whisper, clean + telephone, UTMOS22
  (`scripts/run.sh 50`). Confirmation: the 150 large-set sentences, four judges, UTMOS22 (`scripts/run.sh 150`),
  four-judge rule with paired-bootstrap SE (`research/prosody3-20261216/scripts/cmp5.py`).

## 2. What the judges miss (master, 150 sentences, 4 judges x clean/telephone = 8 cells per word token)

Function words are NOT missed more often than content words: man 8.1 % of function-word tokens (300 of 3720) against
23.7 % of content words; woman 9.9 % against 26.0 %. They are the most frequent errors in the per-word lists because
they are frequent and because two words carry most of the misses. Almost all misses are substitutions, not
deletions. Full tables: `fwerr-master-150-man.txt`, `fwerr-master-150-woman.txt`.

| word | tokens | man missed | man del / sub | man heard as | woman missed | woman del / sub | woman heard as |
|---|---|---|---|---|---|---|---|
| a | 344 | 26.2 % | 6 / 84 | "the" 75 | 30.8 % | 6 / 100 | "the" 87 |
| in | 160 | 29.4 % | 1 / 46 | "and" 23, "an" 5, "a" 4 | 30.6 % | 4 / 45 | "and" 23, "the" 6, "an" 4 |
| the | 1304 | 2.8 % | 8 / 29 | "their" 6, "they" 4, "a" 4 | 3.4 % | 9 / 35 | "a" 8, "they" 6 |
| is | 152 | 8.6 % | 1 / 12 | "as" 4 | 5.9 % | 0 / 9 | "his" 2 |
| to | 200 | 5.0 % | 1 / 9 | "will" 2, "play" 2 | 5.5 % | 1 / 10 | "until" 3, "into" 2 |
| at | 40 | 25.0 % | 1 / 9 | "in" 3, "with" 2 | 25.0 % | 0 / 10 | "in" 4, "that" 2 |
| on | 80 | 7.5 % | 0 / 6 | "in" 2, "of" 2 | 18.8 % | 2 / 13 | "than" 3, "of" 3 |
| and | 152 | 4.6 % | 0 / 7 | (scattered) | 6.6 % | 0 / 10 | "an" 3 |
| of | 224 | 2.2 % | 1 / 4 | "the" 3 | 4.5 % | 0 / 10 | "the" 6 |
| but | 24 | 41.7 % | 0 / 10 | "that" 7 | | | |
| that | 32 | 25.0 % | 0 / 8 | "the" 6 | 34.4 % | 0 / 11 | "the" 9 |

- "a" heard as "the" is the largest single error: 162 times (man 75, woman 87) in 2752 judgements of "a". It
  happens most at the start of a sentence ("A yacht", "A cramp", "A tusk"): man 46 of 112 phrase-initial tokens are
  missed, against 43 of 168 after a voiced sound and 1 of 56 after a voiceless one.
- "in" heard as "and" is the second (46). "at" heard as "in", "but"/"that" heard as "that"/"the" are smaller.
- Insertions: 107 (man) and 115 (woman) words in all, spread ("the" 12 and 9 the most).
- 30 to 45 % of the function-word misses have the next word wrong too ("+next" in the tables); the rest are clean
  substitutions in an otherwise right sentence.

## 3. Why (engine against CMU ARCTIC, same texts, same aligner; `fwtable-bdl-master.txt`, `fwtable-slt-master.txt`)

Medians per word. Level = vowel dB re the median stressed content-word vowel of the sentence. Share = the word's part
of the time of (word + next word).

| word | bdl F1/F2 | man F1/F2 | slt F1/F2 | woman F1/F2 | bdl / man vowel ms | bdl / man level dB | bdl / man share |
|---|---|---|---|---|---|---|---|
| the | 425/1434 | 575/1527 | 518/1852 | 694/1804 | 40 / 70 | -3.4 / -2.3 | 0.19 / 0.18 |
| a (phrase-medial) | 471/1449 | 575/1542 | 570/1808 | 694/1815 | 50 / 60 | -3.2 / -2.9 | 0.11 / 0.11 |
| a (phrase-initial) | 627/1263 | 591/1539 | 665/1785 | 721/1839 | 90 / 90 | +0.9 / -2.8 | |
| in | 429/1846 | 532/1813 | 589/2148 | 610/2103 | 40 / 60 | -3.3 / -2.4 | 0.41 / 0.39 |
| and | 514/1824 | 587/1545 | 677/2115 | 703/1812 | 65 / 40 | -5.9 / -2.3 | 0.31 / 0.33 |
| of | 483/1454 | 581/1517 | 589/1742 | 705/1790 | 40 / 60 | -3.1 / -2.2 | 0.32 / 0.28 |
| to | 350/1575 | 387/1030 | 391/2009 | 450/1162 | 40 / 110 | -5.8 / -4.1 | 0.24 / 0.31 |
| at | 477/1598 | 554/1534 | 555/2038 | 693/1817 | 50 / 50 | -3.8 / -2.6 | 0.47 / 0.42 |

Causes, per type:
1. **Not too short, not too weak.** The share of each function word in its word pair is the same as in ARCTIC (0.11
   to 0.47 on both sides): the engine is slower everywhere (about 1.3 x the word durations), not shorter in function
   words. The vowel levels are the same or LOUDER than in ARCTIC (man "and" -2.3 against -5.9 dB, "for" -1.8 against
   -11.6 dB). So a minimum duration or level would move them away from real speech.
2. **Wrong vowel quality: "a" and "the" have the same vowel.** Every weak function-word vowel reduces towards the
   neutral tube (VOICE_KNOBS.reduceFunc 0.6 to F1 571 Hz, man), so "a", "the", "of" all have F1 575-581 Hz / F2
   1520-1540 (man) and 694-705 Hz (woman). In ARCTIC, "the" is closer (F1 425 / 518) than "a" (471 / 570), and a
   phrase-initial "a" is a full open [V] (bdl 627/1263, 3.7 dB louder than the engine's). In the engine only the
   /DH/ tells "a" from "the", and a weak vowel after a voiced consonant or after silence was heard with a /DH/.
3. **Wrong vowel quality: "in" is too open.** CMUdict gives "in" IH0; reduction towards the neutral tube takes it to
   F1 532 Hz (man; bdl 429), near the engine's "and" (587/1545: weakOff keeps "and" as AH0 N D with a reduced vowel).
   Weak "his", "him" (HH IH0 Z/M) have the same fault (532 against 385).
4. **Consonant cues are not lost.** The /t/ releases of "to", "at", "it" are as strong as or stronger than ARCTIC's
   (2-8 kHz burst re stressed vowels: man "to" -9 against -15 dB, "at" -35 / -38, "it" -24 / -26). The /d/ of "and"
   is released much more strongly than bdl's (-10 against -28 dB; real speakers mostly drop it), and the /n/ of
   "and" is twice as long (120 against 60 ms). "to" keeps its strong UW (weakOff; F2 1030 against bdl's reduced 1575):
   it is missed in only 5 % of tokens, so it was not changed.
5. **Merging with the next word**: a third of the misses also lose the next word; the measures show no timing cause
   (the shares match ARCTIC), so this was not a candidate.

## 4. Candidates (knobs, all off by default; byte-identical renders with the defaults, all four voices)

| name | knobs | what it does | ARCTIC measure (man) |
|---|---|---|---|
| S1 | `VOWEL_KNOBS.funcSchwa` 1 | every weak function-word vowel reduces towards the IH/UW mean (F1 458), not the neutral tube | "the" 575 -> 510, "a" 580 -> 516, "in" 532 -> 467 Hz |
| V1 | `CONS_KNOBS.funcVelLead` 0.03 | the velum opens 30 ms (not 70) before a nasal in a function word | no change of the vowel F1 ("in" 532 -> 528): not screened |
| I1 | `FRONT_KNOBS.initStrong` 'a' | a phrase-initial "a" takes the strong form AH1 (`WEAK_FORMS.en.strong`) | (phones change; not aligned) |
| AD | `aReduce` 0.3 + `dhSchwa` 1 | "a" reduced less (stays nearer the open AH); the vowel after /DH/ ("the", "that", "them") towards the IH/UW mean | "the" 510, "a" 585/1390 |
| A1 | `VOWEL_KNOBS.aReduce` 0.3 | the vowel of "a" reduced 0.3 (not 0.6) | "a" 585/1390 (F2 down 150 Hz) |
| H1 | `VOWEL_KNOBS.funcIH` 0.15 | an unstressed IH in a function word reduced 0.15 (not 0.6) | "in" 532/1813 -> 463/1945 (bdl 429/1846); "his" 532 -> 462 |

## 5. Screen: 50 sentences, Parakeet + Whisper, clean + telephone (change re master, mean of the 4 cells)

| name | man mean | man UTMOS22 | woman mean | woman UTMOS22 | decision |
|---|---|---|---|---|---|
| S1 | +0.45 (Parakeet +1.5 / +1.8) | -0.031 +- 0.009 (drop) | +0.45 | -0.017 +- 0.011 | rejected |
| I1 | -0.38 | -0.008 +- 0.004 | -0.32 | -0.006 +- 0.007 | to 150 (with A1, as IA) |
| AD | -0.25 | -0.017 +- 0.007 (drop) | +0.32 | -0.019 +- 0.010 | rejected |
| A1 | -0.70 | -0.001 +- 0.002 | -0.38 | -0.005 +- 0.004 | to 150 (as IA, AH) |
| H1 | -0.38 | -0.002 +- 0.002 | -0.45 | +0.001 +- 0.002 | to 150 |

- S1 made "a" WORSE ("a" missed man 25.0 -> 28.3 %, woman 31.7 -> 40.0 %): a closer vowel in "a" is more like "the".
  A1 (a more open "a") made it better (25.0 -> 20.0 %, 31.7 -> 28.3 %). The judges need the CONTRAST, not the ARCTIC
  value of each word.
- H1: "in" missed man 4 -> 1, woman 12 -> 4 (of 40).
- Tables: `<name>-vs-B-50.txt`; transcripts `runs50/`.

## 6. Four-judge rule, 150 sentences (`<name>-vs-master-150-<voice>.txt`; transcripts `runs150/`)

Bases: master = lateral-20261220 `runs150/C3-man`, `C3-woman`, `C3-girl`, duration-20261216 `runs/B` (boy); UTMOS22
per clip of a fresh master render is identical to them.

UTMOS22 first:

| name | knobs | man | woman |
|---|---|---|---|
| IA | aReduce 0.3, initStrong 'a' | -0.004 +- 0.002 (drop) | -0.007 +- 0.003 (drop) |
| AH | aReduce 0.3, funcIH 0.15 | -0.004 +- 0.002 (drop) | -0.005 +- 0.002 (drop) |
| H1 | funcIH 0.15 | -0.001 +- 0.001 | -0.001 +- 0.001 |

The drop of IA and AH is in the 39 sentences with "a" (man -0.011 to -0.014, woman -0.016 to -0.026 per sentence);
the sentences with "in", "his", "him" change by -0.004 to -0.007. So the "a" changes cost UTMOS22 and are not adopted.
IA was stopped before its judges ran; AH was stopped after Parakeet (man +0.13 +- 0.35, woman -0.09 +- 0.31: flat).

H1, all 8 cells:

| cell | man master -> H1 | woman master -> H1 |
|---|---|---|
| Whisper clean | 15.3 -> 14.3 (-1.0 +- 0.4) | 16.3 -> 15.4 (-0.9 +- 0.4) |
| Whisper tel | 19.0 -> 18.4 (-0.7 +- 0.3) | 21.3 -> 21.3 (-0.1 +- 0.4) |
| Parakeet clean | 7.4 -> 7.2 (-0.3 +- 0.3) | 9.7 -> 9.9 (+0.2 +- 0.2) |
| Parakeet tel | 10.2 -> 10.1 (-0.1 +- 0.3) | 15.1 -> 14.9 (-0.3 +- 0.5) |
| Moonshine clean | 22.4 -> 21.7 (-0.7 +- 0.5) | 25.4 -> 24.4 (-1.0 +- 0.5) |
| Moonshine tel | 28.2 -> 27.8 (-0.3 +- 0.6) | 32.9 -> 32.5 (-0.3 +- 0.4) |
| HuBERT clean | 22.1 -> 21.6 (-0.5 +- 0.3) | 20.5 -> 20.2 (-0.3 +- 0.3) |
| HuBERT tel | 24.3 -> 23.8 (-0.4 +- 0.4) | 25.6 -> 25.2 (-0.4 +- 0.4) |
| **four-judge mean** | **-0.50 +- 0.21** | **-0.39 +- 0.18** |
| UTMOS22 | 3.627 -> 3.626 (-0.001 +- 0.001) | 3.561 -> 3.560 (-0.001 +- 0.001) |

Misses per function word, master -> H1 (4 judges x 2 conditions; `fwerr-H1-150-<voice>.txt`):

| word | tokens | man | woman |
|---|---|---|---|
| in | 160 | 47 -> 15 ("and" 23 -> 3) | 49 -> 17 |
| his | 32 | 8 -> 1 | 3 -> 1 |
| him | 8 | 2 -> 4 | 5 -> 6 |
| a | 344 | 90 -> 91 | 106 -> 104 |
| the | 1304 | 37 -> 36 | 44 -> 42 |
| is | 152 | 13 -> 14 | 9 -> 10 |
| to | 200 | 10 -> 12 | 11 -> 10 |
| all function words | 3720 | 300 -> 269 (8.1 -> 7.2 %) | 370 -> 334 (9.9 -> 9.0 %) |
| content words | 5648 | 1336 -> 1322 | 1470 -> 1463 |

Both voices pass: adopted (`src/voices.js`, man and woman `plan.VOWEL_KNOBS.funcIH` 0.15). With the new defaults the
man and woman renders equal the judged H1 renders (16-bit FLAC, maximum difference 1 LSB on 4 sentences x 2 voices),
and the boy and girl renders are byte-identical to master.

Chart point e424d6e0 for engine 4df6126e (30 held-out sentences, clean, one run; wer-history.py): man Parakeet 5.1 -> 5.6,
Whisper 15.0 -> 14.1; woman Parakeet 11.1 -> 9.8, Whisper 16.7 -> 16.7 (5f6e4ef8 -> 4df6126e). Showcase (both judges
fully right): man 12 of 30, woman 8 of 30. One run on 30 sentences is noisier than the paired 150-sentence test.
https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

Boy and girl (bases: duration-20261216 `runs/B` boy, lateral-20261220 `runs150/C3-girl`; transcripts `runs150/H1bg`):

| cell | boy master -> H1 | girl master -> H1 |
|---|---|---|
| Whisper clean | 21.2 -> 20.1 (-1.1 +- 0.7) | 20.8 -> 20.1 (-0.8 +- 0.3) |
| Whisper tel | 31.0 -> 30.6 (-0.4 +- 0.3) | 34.2 -> 32.8 (-1.4 +- 0.5) |
| Parakeet clean | 15.0 -> 15.1 (+0.1 +- 0.4) | 15.1 -> 14.9 (-0.3 +- 0.4) |
| Parakeet tel | 22.6 -> 22.6 (+0.0 +- 0.4) | 27.2 -> 25.9 (-1.4 +- 0.5) |
| Moonshine clean | 30.8 -> 30.2 (-0.6 +- 0.5) | 29.9 -> 29.4 (-0.5 +- 0.4) |
| Moonshine tel | 42.2 -> 41.6 (-0.6 +- 0.6) | 43.5 -> 42.9 (-0.6 +- 0.7) |
| HuBERT clean | 27.5 -> 27.2 (-0.3 +- 0.3) | 28.1 -> 27.9 (-0.2 +- 0.3) |
| HuBERT tel | 32.2 -> 32.1 (-0.1 +- 0.3) | 34.5 -> 34.7 (+0.2 +- 0.4) |
| **four-judge mean** | **-0.37 +- 0.20** | **-0.61 +- 0.18** |
| UTMOS22 | 3.234 -> 3.233 (-0.001 +- 0.001) | 3.234 -> 3.233 (-0.001 +- 0.001) |
| "in" missed (of 160) | 61 -> 35 | 62 -> 33 |

Both pass: adopted (boy `plan.VOWEL_KNOBS` { funcIH: 0.15 }, girl `funcIH` added to its plan). The adopted renders
equal the judged ones (1 LSB, 4 sentences each). Girl and boy clips, sentence 15:
[girl before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/girl-015-before.mp3),
[girl after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/girl-015-after.mp3),
[boy before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/boy-015-before.mp3),
[boy after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/boy-015-after.mp3).

## 7. Clips (64 kb/s MP3; before = master, after = funcIH 0.15)

| sentence | man | woman |
|---|---|---|
| 15 "Cars and busses stalled in snow drifts." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/man-015-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/man-015-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/woman-015-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/woman-015-after.mp3) |
| 128 "They felt gay when the ship arrived in port." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/man-128-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/man-128-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/woman-128-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/woman-128-after.mp3) |
| 41 "A wisp of cloud hung in the blue air." | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/man-041-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/man-041-after.mp3) | [before](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/woman-041-before.mp3), [after](https://danbri.github.io/glitchcan-minigam/geckopeach/research/function-20261221/clips/woman-041-after.mp3) |

Listen to "in": before, its vowel is near the schwa of "and"; after, it is a clear short [I].

## 8. Open

- "a" heard as "the" (162 of 2752 judgements) is still the largest function-word error. A more open "a" (aReduce
  0.3) and a strong phrase-initial "a" (initStrong) helped the judges on 50 sentences, but cost UTMOS22 by 2 SE on 150.
  Try a smaller value (aReduce 0.45) or an "a" with a different cue (length, a glottal onset after silence) with
  UTMOS22 as the first gate.
- "at" heard as "in" (25 % missed), "but"/"that" heard as "that"/"the": not studied.
- The /d/ of "and" is released 18 dB stronger than bdl's and its /n/ is twice as long: not changed (the judges miss
  "and" in only 5-7 %; earlier work found that matching ARCTIC release levels costs the judges).
- `funcVelLead` (velum lead in function words) moved no measure and was not screened. `funcSchwa` and `dhSchwa`
  (closer schwa) cost UTMOS22 by 2-3 SE.

## 9. How to run again

    S=/tmp/.../dur   # bdl/, slt/ from research/coda-d-20261216/cref.py + vowel-render.mjs --annotate (duration README)
    VOICE=man node geckopeach/research/duration-20261216/scripts/dur-plan.mjs . $S/bdl e.json [knobs.json] --wav w
    python3 -I geckopeach/research/duration-20261216/scripts/align.py e.json w a.json
    python3 -I geckopeach/research/function-20261221/scripts/fwmeas.py a.json w m.json [--fmax 5500]
    python3 -I geckopeach/research/function-20261221/scripts/fwtable.py m-bdl.json m.json [m2.json ...]
    REPO=. python3 -I geckopeach/research/function-20261221/scripts/fwerr.py <base run> [<run>] --voices man
    geckopeach/research/function-20261221/scripts/run.sh 50|150 <name> <knobs.json> man,woman <judges>
    VOICES=man python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base run> <run>
    python3 -I geckopeach/research/function-20261221/scripts/clips.py . <knobs.json> <outdir> man,woman 15,41,128

Wall time (4 shared cores): ARCTIC render + align + measure 2 min per voice; a 50-sentence candidate with two judges and
two voices 9-10 min; a 150-sentence candidate with four judges and two voices 40 min (Whisper is half of it).
