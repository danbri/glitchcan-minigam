# Geckopeach: function words (2026-12-21)

Question: in every render, the words that the four judges miss most often are short function words ("and", "a", "to",
"the", "of", "in", "is"). Why, and does a planner or front-end change make them clearer?

Data, scripts, transcripts and clips: `geckopeach/research/function-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/function-20261221).
Skill: "Function words" in `geckopeach/skills/geckopeach/SKILL.md`.

RESULTS: see sections 4 to 6 (filled in as the work ran).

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
