# Geckopeach: vowel durations against CMU ARCTIC (2026-12-16 to 2026-12-20)

Goal: vowel durations that match real speech, for fewer word errors and higher naturalness (UTMOS22). Starting points
(prosody 2 and 3, https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-prosody3-20261216.md): the
engine speaks at about 3.5 syllables/s, against 4.5 to 4.8 in CMU ARCTIC. Its vowels are about twice as long as bdl's.
A vowel before /l/ is about 160 ms, against 60 to 90 ms. Faster weak vowels gave no gain, and a uniform vowel rate that
was 15 % faster also gave no gain.

Data, scripts, transcripts and clips: `geckopeach/research/duration-20261216/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/duration-20261216).
Skill: "Vowel durations" in `geckopeach/skills/geckopeach/SKILL.md`.

Result: **`VOWEL_KNOBS.durTense` 0.85 (stressed tense vowels and diphthongs 15 % shorter) is ADOPTED for the woman and
the girl.** It is not adopted for the man or the boy. The other candidates (shorter vowels before /l/, /r/ and nasals,
with or without the time given to the coda, and the combinations) are not adopted for any voice. No duration
candidate raised UTMOS22 by more than 2 SE.

## 1. Method

- References: CMU ARCTIC bdl (man) and slt (woman), 150 sentences each, all words in our lexicon
  (`research/coda-d-20261216/cref.py`; PocketSphinx forced alignment with OUR phones). Annotation (stress, function word,
  phrase-final, next sound) comes from our g2p (`tools/errors/vowel-render.mjs --annotate`).
- Engine, the same phrased texts, measured in two ways: the planner segment times (`scripts/dur-plan.mjs`), and a
  PocketSphinx alignment of the engine render with the same phones (`scripts/align.py`; rendered at 48 kHz, resampled to
  16 kHz). The aligned times compare like with like: the aligner puts the vowel/sonorant boundary at the transition. It
  also puts part of the engine's planned vowel into the next consonant, because the closing gesture starts before the
  segment ends.
- Tables (`scripts/dclass.py`): both sides have the same phone list. Thus, for each class the table gives the median
  duration on both sides, the median per-token ratio engine/ARCTIC, and the class's share of the total vowel-time gap.
  Rate = syllables per second of phone time (pauses removed).
- Judging: the 150 unused Harvard sentences of `research/largeset-20261216/sentences.json`, all four voices. Order:
  UTMOS22 first (`scripts/scr.sh`, `scripts/mosd.py`); then Parakeet-TDT and Moonshine base; then HuBERT large and Whisper
  small.en for the candidates that were still open. Conditions: clean and telephone band. SE: paired bootstrap
  (`research/prosody3-20261216/scripts/cmp5.py`). There was no 50-sentence stage: all numbers here come from the
  150-sentence set.
- Baseline B = master at 81c595f6 (engine sources). Its UTMOS22 per clip was identical to the earlier runs coda-d
  `runs150/M1` (man), prosody3 `runs/O2` (woman), `B1` (boy) and `A1` (girl), so this work used their transcripts again.
  Master then took votCR 1.6 for the man and the woman (06323a7d). The woman was judged again on that base: B3 = the new
  master, with UTMOS22 per clip identical to release `runs150/WVC`. The girl's renders did not change (byte-identical,
  all 150 sentences).

## 2. Where the gap is (engine master against ARCTIC, 150 sentences per speaker)

Values are medians in ms. Ratio = median of the per-token ratio engine/ARCTIC. "aligned" = PocketSphinx on the engine
render; "planner" = the planned segment. Full tables: `table-bdl-master.md`, `table-slt-master.md`.

| class (stressed vowels, phrase-medial, unless named) | n bdl | bdl | man aligned (ratio) | man planner (ratio) | slt | woman aligned (ratio) | woman planner (ratio) |
|---|---|---|---|---|---|---|---|
| all vowels | 1976 | 80 | 120 (1.60) | 140 (2.00) | 70 | 120 (1.75) | 142 (2.00) |
| stressed, all | 797 | 110 | 200 (1.73) | 234 (2.00) | 100 | 210 (1.83) | 234 (2.00) |
| unstressed content word | 485 | 60 | 80 (1.50) | 100 (2.00) | 60 | 90 (1.56) | 100 (1.80) |
| function word | 694 | 60 | 80 (1.50) | 100 (2.00) | 60 | 90 (1.69) | 100 (2.00) |
| phrase-final stressed | 81 | 190 | 350 (1.84) | 396 (1.95) | 180 | 360 (1.78) | 396 (1.94) |
| lax (IH EH UH AH) | 261 | 70 | 100 (1.50) | 140 (2.00) | 70 | 120 (1.62) | 140 (1.80) |
| tense (IY EY AE AA AO OW UW ER) | 375 | 120 | 220 (1.82) | 240 (2.00) | 110 | 220 (2.00) | 240 (2.17) |
| diphthong (AY AW OY) | 80 | 140 | 230 (1.66) | 260 (1.86) | 140 | 240 (1.83) | 260 (1.95) |
| before a voiceless obstruent | 187 | 100 | 190 (1.56) | 216 (1.80) | 100 | 200 (1.75) | 216 (1.80) |
| before a voiced obstruent | 140 | 120 | 210 (1.57) | 240 (1.75) | 110 | 210 (1.76) | 240 (1.93) |
| before /l/ | 67 | 60 | 150 (2.09) | 160 (2.50) | 70 | 170 (2.10) | 160 (2.18) |
| before /r/ | 63 | 90 | 200 (2.10) | 240 (2.40) | 70 | 190 (2.37) | 240 (3.00) |
| before a nasal | 186 | 90 | 190 (1.83) | 220 (2.17) | 90 | 200 (1.86) | 220 (2.20) |
| at a word end (open syllable) | 58 | 145 | 220 (1.51) | 260 (1.73) | 130 | 225 (1.71) | 260 (2.00) |
| words of 1 / 2 / 3+ syllables (ratio) | 301/290/125 | 120/100/90 | 1.62/1.82/1.73 | | 110/90/90 | 1.73/1.92/1.89 | |
| /l/ consonant: onset, coda | 141, 72 | 100, 100 | 110, 90 (1.10, 0.83) | 80, 80 | 70, 70 | 50, 60 (0.71, 0.75) | 57, 57 |
| /r/ consonant: onset, coda | 118, 99 | 80, 70 | 70, 70 (0.87, 1.00) | 57, 57 | 60, 70 | 60, 80 (1.00, 1.00) | 57, 57 |
| nasal consonants | 539 | 80 | 100 (1.22) | 57 (0.70) | 70 | 100 (1.29) | 57 (0.77) |
| rate, syllables/s | | 4.52 | 3.48 | 3.52 | 4.82 | 3.50 | 3.55 |

Gap share (aligned, man / woman): stressed vowels have 62 % / 61 % of the extra vowel time, function words 21 % / 24 %,
and unstressed vowels 17 % / 15 %. In the stressed vowels, the tense vowels have 35 % / 33 %.

Readings:
1. The planned durations are 2.0 x the bdl medians in every class (`VOWEL_MS` x `durScale` 2), so the planner itself
   has no class with a larger gap. The class pattern occurs in the acoustic (aligned) durations.
2. **Vowels before /l/, /r/ and nasals** are the longest relative to ARCTIC: 2.1 to 2.4 x (aligned), against 1.5 to
   1.75 x before obstruents. The `VOWEL_MS` medians mix all contexts, and real vowels before a sonorant coda are shorter
   (Klatt 1979, rule 9: before a nasal 0.85; Peterson and Lehiste 1960). The /l/ is not the cause: the man's coda /l/ is
   0.83 of bdl's, and the woman's is 0.75 of slt's. The liquid is short, not long.
3. **Tense vowels** are relatively longer than lax vowels (man 1.82 against 1.50; woman 2.00 against 1.62). The planner
   gives both 2.0 x, but the closing gesture of the next consonant takes an almost constant part of each vowel. Thus a
   short lax vowel loses a larger share.
4. Phrase-final lengthening, the voicing effect and the weak-vowel ratios already agree within the 10 ms step of the
   aligner. The vowel at a word end is relatively short (1.51 / 1.71).

## 3. Candidates (new `VOWEL_KNOBS` in `src/planner.js`; identity by default)

- `preLDur`, `preRDur`, `preNasDur`: a factor on a stressed content-word vowel when the next phone in its word is /l/,
  /r/ or a nasal. The candidate values come from the measured ratios (section 2): 0.8, 0.75, 0.85.
- `sonShift`: the share of the time taken from that vowel that goes to the coda sonorant.
- `durTense`: a factor on a stressed content-word tense vowel or diphthong.

UTMOS22 paired difference re B, 150 sentences (* = more than 2 SE). Baseline UTMOS22: man 3.613, woman 3.563 (3.559 on
the votCR base), boy 3.234, girl 3.227.

| variant | knobs | man | woman | boy | girl |
|---|---|---|---|---|---|
| K1 | preLDur 0.8, preRDur 0.75, preNasDur 0.85 | +0.007 ± 0.006 | -0.019 ± 0.009 * | +0.010 ± 0.009 | -0.009 ± 0.012 |
| K2 | K1 + sonShift 0.5 | -0.007 ± 0.006 | -0.023 ± 0.008 * | -0.020 ± 0.010 * | -0.014 ± 0.012 |
| K1N | K1 + durScale 2.09 (same total vowel time) | -0.007 ± 0.007 | -0.007 ± 0.008 | -0.015 ± 0.012 | -0.008 ± 0.013 |
| T1 | durTense 0.85 | +0.006 ± 0.006 | -0.007 ± 0.009 | +0.009 ± 0.012 | +0.006 ± 0.013 |
| T2 | durTense 0.75 | | -0.020 ± 0.010 | | +0.009 ± 0.012 |
| KT | K1 + T1 | +0.007 ± 0.007 | -0.017 ± 0.009 | -0.026 ± 0.012 * | -0.002 ± 0.013 |
| T3 | T1 on the votCR base | | -0.002 ± 0.009 | | |

K1 brought the man's aligned pre-sonorant vowels to 1.50 to 1.67 x bdl (from 1.83 to 2.10), the same as before
obstruents (`table-bdl-K1-T1-aligned.md`). No voice gained UTMOS22.

## 4. Four judges, 150 sentences (WER %, B > variant, difference ± paired-bootstrap SE)

Mean of the judge-condition cells (n = number of cells judged):

| variant | man | woman | boy | girl |
|---|---|---|---|---|
| K1 | +1.28 ± 0.50 (4); Moonshine tel +2.3 ± 1.1, worse by more than 2 SE | (UTMOS22 drop; not judged) | +0.64 ± 0.62 (4) | +0.09 ± 0.61 (4) |
| K1N | +0.53 ± 0.58 (4) | -0.09 ± 0.62 (4) | -0.17 ± 0.65 (4) | +0.36 ± 0.70 (4) |
| T1 | +0.83 ± 0.53 (4) | -0.45 ± 0.41 (8) | +0.02 ± 0.64 (4) | **-1.17 ± 0.51 (8)** |
| T2 | | +0.26 ± 0.71 (4) | | +0.15 ± 0.74 (4) |
| T3 (T1, votCR base) | | **-0.15 ± 0.41 (8)** | | |

The rows with 4 cells are Parakeet and Moonshine. Judging stopped there because the mean was already worse or flat.

T3, woman, on the votCR 1.6 master (all 8 cells; `T3-vs-B3-150-woman-4judges.txt`):

| judge | clean | tel |
|---|---|---|
| Whisper small.en | 17.8 > 17.3 (-0.4 ± 0.9) | 22.5 > 21.9 (-0.5 ± 1.2) |
| Parakeet-TDT | 10.2 > 10.0 (-0.3 ± 0.6) | 15.5 > 15.5 (+0.0 ± 0.9) |
| Moonshine base | 24.3 > 26.0 (+1.7 ± 1.3) | 32.9 > 33.1 (+0.3 ± 1.2) |
| HuBERT large | 21.7 > 20.4 (-1.3 ± 0.9) | 26.6 > 25.9 (-0.7 ± 1.0) |

Mean -0.15 ± 0.41. No cell is worse by more than 2 SE (the worst is Moonshine clean, 1.3 SE). UTMOS22 3.559 > 3.557
(-0.002 ± 0.009). On the base before votCR (T1): mean -0.45 ± 0.41, worst cell +0.1 (`T1-vs-B-150-woman-4judges.txt`).

T1, girl (all 8 cells; the girl's base did not change with votCR):

| judge | clean | tel |
|---|---|---|
| Whisper small.en | 22.6 > 22.3 (-0.3 ± 1.2) | 35.8 > 35.6 (-0.2 ± 1.3) |
| Parakeet-TDT | 15.5 > 15.5 (-0.1 ± 1.0) | 27.3 > 25.6 (-1.7 ± 1.2) |
| Moonshine base | 31.3 > 30.1 (-1.2 ± 1.2) | 44.6 > 43.0 (-1.6 ± 1.6) |
| HuBERT large | 28.7 > 28.5 (-0.2 ± 0.8) | 38.9 > 34.8 (-4.1 ± 1.2) |

Mean -1.17 ± 0.51. No cell is worse by more than 2 SE. UTMOS22 3.227 > 3.233 (+0.006 ± 0.013).

T1, man (Parakeet, Moonshine): clean +0.9 ± 0.6 / +0.7 ± 0.8, tel +0.8 ± 0.8 / +0.9 ± 1.4. Boy: clean -0.1 / +1.2,
tel +0.7 / -1.7.

## 5. Decision per voice

| voice | decision | change (`src/voices.js`, `plan.VOWEL_KNOBS`) | four-judge mean | UTMOS22 |
|---|---|---|---|---|
| man | not adopted | none | (T1 +0.83 ± 0.53 on 4 cells; K1 fails Moonshine tel) | (T1 +0.006 ± 0.006) |
| woman | ADOPTED | durTense 0.85 | -0.15 ± 0.41 (votCR base) | -0.002 ± 0.009 |
| boy | not adopted | none | (T1 +0.02 ± 0.64 on 4 cells) | (T1 +0.009 ± 0.012) |
| girl | ADOPTED | durTense 0.85 | -1.17 ± 0.51 | +0.006 ± 0.013 |

The woman and the girl pass the rule as an intelligibility change: the mean WER is lower, no cell is worse by more than
2 SE, and UTMOS22 does not fall by more than 2 SE. UTMOS22 does not rise by more than 2 SE, so this predictor shows no
gain in naturalness. The woman's gain is small (0.4 SE of the mean on the votCR base); the girl's gain is 2.3 SE.
With the new defaults, the renders are byte-identical to the judged renders (T3 woman and T1 girl are renders of this
tree; the man and the boy are identical to B on sentence 7).

Syllable rate (planner, ARCTIC texts, pauses removed): woman and girl 3.55 > 3.69 (slt 4.82). Man 3.52 and boy: not
changed (bdl 4.52). For reference, the man with T1 would go from 3.48 to 3.61 (aligned).

Clips (64 kbps MP3 from the judged 16 kHz renders). Woman: before = the votCR master (B3), after = T3. Girl: before =
master B, after = T1. Harvard large-set sentences 3 "Wipe the grease off his dirty face.", 7 "The young girl gave no
clear response.", 44 "The play seems dull and quite stupid.":
- woman 7: https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/woman-7-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/woman-7-after.mp3
- woman 3: https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/woman-3-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/woman-3-after.mp3
- girl 44: https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/girl-44-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/girl-44-after.mp3
- girl 3: https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/girl-3-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/duration-20261216/clips/girl-3-after.mp3

## 6. Lessons

- Measure durations with the same aligner on both sides. The planner times showed a uniform 2.0 x gap. The aligned
  render showed which classes have the gap (vowels before sonorants and tense vowels), because the consonant gestures
  take part of each planned vowel.
- The long vowel before /l/ (the 160 ms in the handover) is a class effect, not an /l/ effect. All vowels before /l/,
  /r/ and nasals are long relative to ARCTIC, and the liquids are short, not long.
- When K1 matched the pre-sonorant contrast, it shortened exactly the vowels that were too long. But the judges lost
  words (man Moonshine tel +2.3 ± 1.1) and UTMOS22 did not rise. It did not help to give that time to the coda (K2) or to
  the other vowels (K1N).
- Shorter tense vowels helped the two voices that are fitted to slt (woman, girl) and cost the man. The tense vowels of
  the woman and the girl were the furthest from their reference (2.0 x slt, against 1.82 x bdl for the man).
- UTMOS22 almost does not see these duration changes (all within ± 0.03 on 150 sentences). Prosody 2 found the same
  for a uniform rate change. Thus duration work is judged on WER.
- A per-voice `plan.VOWEL_KNOBS` value overrides the global knob. To render a "before" for such a voice, use a
  worktree of the earlier commit, not a knob file.
- The engine stays slow (3.5 to 3.7 syllables/s, against 4.5 to 4.8). The remaining gap is spread over all classes. A
  larger rate change needs a judge that does not prefer slow speech, or a listening test.

## 7. Open

- Man and boy durations: T1 and K1 cost them. A smaller value (`durTense` 0.9) could be tried on the 150-sentence set.
- The rate as a whole: all candidates kept `durScale` 2. ARCTIC's rate needs about 1.6.
- Consonant durations: the planned nasals are 0.70 to 0.77 of ARCTIC, and the woman's /l/ is 0.71 to 0.75. They were
  not changed here, because consonant timing belongs to the consonant work.
