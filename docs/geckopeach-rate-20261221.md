# Geckopeach: speech rate and timing structure (2026-12-21)

Question (handover lead 3): the engine speaks at about 3.5 syllables/s, CMU ARCTIC bdl/slt at 4.5 to 4.8, and the
engine's vowels are about twice as long as bdl's. Where in the timing is the gap, and does a faster or differently
structured timing help the judges (intelligibility first) or UTMOS22?

Data, scripts, transcripts, tables and clips: `geckopeach/research/rate-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/rate-20261221).
Skill: "Speech rate" in `geckopeach/skills/geckopeach/SKILL.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md).

Result: **nothing is adopted.** Each step towards the ARCTIC rate made the judges worse or lowered UTMOS22 on 150
sentences, for all four voices. The knobs (`RATE_KNOBS` in `src/planner.js`) stay in the engine, all off.
With the knobs off, all four voices render byte-identical to master.

Main findings:
1. The gap is in the vowels, mostly the stressed ones. Consonants and pauses are near ARCTIC already.
2. In the engine the duration contrast between stressed and weak vowels is LARGER than in ARCTIC (man: weak/stressed
   0.40 against bdl 0.60). So "shorten the unstressed syllables more than the stressed ones" moves the man further from
   real speech; the ARCTIC direction is to shorten the stressed vowels most.
3. The judges do not accept that direction: every candidate that shortened the stressed vowels or the consonants raised
   the four-judge WER (man, 150 sentences: +1.7 to +2.4 points). Only shorter weak vowels were near flat (+0.8).
4. Faster articulators (task item b) help a faster rate: at rate 1.15 they took back 0.5 of the 2.4-point cost
   (Parakeet clean -1.3 +- 0.5). Alone (at the old rate) they cost UTMOS22 (man -0.031, woman -0.045).
5. UTMOS22 on 150 sentences punished every change tried for the woman (-0.02 to -0.06) and the faster rate for the boy
   and girl (-0.05, -0.04), and is near blind to rate for the man (-0.005 to -0.013). Stronger phrase-final lengthening
   (task item c) cost UTMOS22 on 50 sentences. Consonant articulators 1.2 x faster at the old rate (`artSpeedC`) looked
   good on 50 sentences (-1.2 points) and were flat on 150 with a UTMOS22 drop.

## 1. Method

- References: the 150 CMU ARCTIC sentences of the duration work, bdl (man) and slt (woman), all words in our lexicon;
  PocketSphinx forced alignment with OUR phones (`research/duration-20261216`, `ann.json` from `cref.py` and
  `tools/errors/vowel-render.mjs --annotate`).
- Engine: the same phrased texts, rendered at 48 kHz (`duration-20261216/scripts/dur-plan.mjs --wav`) and placed by the
  SAME aligner (`duration-20261216/scripts/align.py`). The planner times (no render) are given as well.
- Tables: `scripts/rmeas.py` (new): per phone class the median duration on both sides and the median per-token ratio
  engine/ARCTIC; vowels by stress, function word and phrase position (the last vowel of a phrase is "final");
  consonants by manner, onset/coda and phrase-final; word durations; articulation rate (syllables per second of phone
  time, pauses out) and speaking rate (pauses in); phrase-final lengthening (median final stressed vowel / median medial
  stressed vowel, each side); weak/stressed ratio; pauses at phrase breaks.
- Judging: screen on the 50 Harvard sentences of `harness/sentences.py` (UTMOS22, then Parakeet-TDT and Whisper small.en,
  clean and telephone band; `scripts/run.sh`, a copy of the function-word `run.sh`); then the 150 large-set sentences
  (`research/largeset-20261216/sentences.json`): UTMOS22 first, then Parakeet-TDT and Moonshine base. Whisper and HuBERT
  were not run, because each candidate already failed on UTMOS22 or on the first two judges. SE: paired bootstrap over
  sentences (`research/prosody3-20261216/scripts/cmp5.py`, `scripts/mosd.py`).
- Bases: master 92b40fbf. Its UTMOS22 per clip is identical (maximum difference 0.0) to the function-word runs H1
  (man, woman; 50 and 150 sentences) and H1bg (boy, girl; 150), so their transcripts are used again.

## 2. Where the gap is (master against ARCTIC, 150 sentences, aligned)

Values are medians in ms; ratio = median of the per-token ratio engine/ARCTIC. Full tables (also onset/coda and the
planner times): `meas/meas-man-master.txt`, `meas/meas-woman-master.txt`.

| class | n | bdl | man (ratio) | slt | woman (ratio) |
|---|---|---|---|---|---|
| all vowels | 1976 | 80 | 120 (1.60) | 70 | 120 (1.67) |
| stressed vowel, phrase-medial | 716 | 100 | 200 (1.69) | 100 | 170 (1.67) |
| stressed vowel, phrase-final | 81 | 190 | 350 (1.84) | 180 | 310 (1.62) |
| unstressed vowel, medial | 425 | 50 | 70 (1.33) | 50 | 80 (1.50) |
| function-word vowel, medial | 677 | 60 | 80 (1.50) | 50 | 90 (1.75) |
| all consonants | 3126 | 80 | 100 (1.14) | 70 | 90 (1.17) |
| voiceless stops | 552 | 70 | 110 (1.33) | 70 | 110 (1.40) |
| voiced stops | 402 | 60 | 100 (1.50) | 50 | 100 (1.62) |
| fricatives (with /h/ and affricates) | 1039 | 90 | 90 (1.00) | 90 | 90 (1.00) |
| nasals | 539 | 80 | 100 (1.22) | 70 | 100 (1.25) |
| liquids and glides | 594 | 90 | 90 (1.00) | 60 | 60 (1.00) |
| consonants after the phrase's last vowel | 164 | 120 | 155 (1.20) | 150 | 150 (0.94) |
| content word | 758 | 410 | 550 (1.32) | 390 | 520 (1.32) |
| function word | 681 | 160 | 210 (1.29) | 140 | 210 (1.42) |

| measure | bdl | man | slt | woman |
|---|---|---|---|---|
| articulation rate, syllables/s (pauses out) | 4.52 | 3.45 | 4.82 | 3.60 |
| speaking rate, syllables/s (pauses in) | 4.50 | 3.42 | 4.79 | 3.56 |
| phrase-final lengthening (final / medial stressed vowel) | 1.90 | 1.75 | 1.80 | 1.82 |
| weak / stressed vowel, phrase-medial | 0.60 | 0.40 | 0.50 | 0.47 |
| pause at a phrase break (n; median ms) | 8; 125 | 8; 130 | 16; 140 | 16; 145 |
| gaps over 30 ms between words in a phrase | 18 | 42 | 16 | 36 |

Readings:
1. The planned durations are exact multiples of the bdl medians (vowels 2.0 x, consonants 0.7 to 1.3 x). The aligner
   moves part of each planned vowel into the next consonant (the closing gesture starts before the segment ends), so
   aligned vowels are 1.3 to 1.8 x and aligned stops 1.3 to 1.6 x. Fricatives, liquids and glides are equal to ARCTIC.
2. Pauses are not the cause: the ARCTIC sentences have few phrase breaks, and their pauses equal the engine's (the
   planner gives 200 ms after a comma; the aligner places the voice tail inside it). The engine has more short gaps
   inside phrases (42 against 18): stop closures that the aligner calls silence.
3. Phrase-final lengthening is right for the woman and 8 % short for the man. The woman's weak/stressed ratio is right;
   the man's weak vowels are relatively short (0.40 against 0.60): his stressed vowels carry the extra time.
4. So the ARCTIC direction for the man is: stressed vowels x 0.6, weak vowels x 0.75, stops x 0.7, fricatives and liquids
   unchanged, phrase-final syllable a little longer than the body.

## 3. Knobs (`RATE_KNOBS`, `src/planner.js`; all 1 = off)

| knob | what it does |
|---|---|
| `vStress` | factor on a stressed content-word vowel that is not the last vowel of its phrase |
| `vWeak` | factor on an unstressed or function-word vowel that is not the last |
| `cons` | factor on a consonant before the phrase's last vowel (the VOT part of a voiceless stop keeps its length) |
| `final` | factor on the phrase's last vowel and the consonants after it |
| `pause` | factor on the pause after a phrase |
| `rate` | as `plan()` opts.rate: every segment and the VOT |
| `artSpeed` | times the natural frequency of every articulator (OMEGA in `articulators.js`), sent as a score event at time 0 so that a voice plan can set it |
| `artSpeedC` | the same for the consonant articulators only (lips, tongue tip and body constrictions, velum), not the vowel modes |

With all knobs at 1 the planner and engine take the old code path (no event is sent): 12 large-set sentences x 4 voices
gave the same md5 as master 92b40fbf, and check.mjs has 0 FAIL (speed 9.3 % of a core per voice; the speed knobs cost
nothing).

## 4. Screen: man, 50 sentences (change re master; 2 judges x clean/tel; `screen50-*.txt`, `runs50/`)

Rate = aligned articulation rate on the ARCTIC texts where measured (master 3.45), else the planner rate (master 3.49).

| name | knobs | rate | UTMOS22 | WER mean of 4 cells | worst cell |
|---|---|---|---|---|---|
| U1 | rate 1.15 | 3.94 | -0.003 +- 0.014 | +1.91 +- 0.87 | Parakeet tel +4.3 +- 1.8 (fail) |
| U1S | rate 1.15, artSpeed 1.15 | 3.94 | +0.002 +- 0.015 | +1.34 +- 0.80 | Whisper +2.0 |
| U2S | rate 1.3, artSpeed 1.3 | (4.5) | -0.067 +- 0.021 (drop) | not judged | |
| S0 | artSpeed 1.2 | 3.45 | -0.010 +- 0.010 | -0.06 +- 0.69 | Whisper tel +1.0 |
| S1 / S2 | artSpeed 1.1 / 1.35 | 3.45 | -0.007 / -0.037 (drop) | not judged | |
| N1 | vStress 0.8, vWeak 0.9, cons 0.9, final 0.9 (ARCTIC direction) | (3.98) | +0.000 +- 0.015 | +2.35 +- 0.97 | Whisper clean +3.6, Parakeet tel +4.3 (fail) |
| N1S | N1 + artSpeed 1.2 | | -0.021 +- 0.014 | +1.72 +- 0.94 | Parakeet tel +2.5 |
| A1 | vStress 0.95, vWeak 0.8, cons 0.9 (task item a) | 3.79 | -0.011 +- 0.014 | +0.06 +- 1.03 | Parakeet tel +2.3 |
| A1S | A1 + artSpeed 1.15 | | -0.019 +- 0.013 | +1.15 +- 0.92 | Parakeet tel +1.8 |
| A2 | vWeak 0.8, cons 0.85 | | -0.010 +- 0.013 | +2.99 +- 1.17 | Parakeet tel +6.1 (fail) |
| W1 | vWeak 0.85 | | -0.006 +- 0.010 | -0.06 +- 0.90 | Parakeet tel +1.8 |
| K1 | cons 0.85 | | +0.008 +- 0.013 | +1.84 +- 0.75 | Parakeet tel +2.5 (fail) |
| C1 | vStress 0.8, vWeak 0.85, cons 0.85, final 1.05, artSpeed 1.15 (task item c) | (4.05) | -0.019 +- 0.016 | +2.23 +- 0.93 | Parakeet tel +3.1 (fail) |
| F1 | final 1.15 | | -0.018 +- 0.007 (drop) | not judged | |
| F2 | final 1.15, vStress 0.9, vWeak 0.95 | | -0.014 +- 0.013 | not judged | |
| U1S2 | rate 1.15, artSpeed 1.35 | | -0.045 +- 0.015 (drop) | not judged | |
| C0 | artSpeedC 1.2 (consonant articulators only) | 3.45 | +0.010 +- 0.010 | **-1.21 +- 0.64** | none worse (Whisper tel -2.8) |
| UC | rate 1.15, artSpeedC 1.2 | | +0.006 +- 0.013 | +0.70 +- 0.81 | Whisper clean +2.0 |
| UC2 | rate 1.15, artSpeedC 1.4 | | -0.018 +- 0.013 | not judged | |
| C2 | artSpeedC 1.4 | | -0.015 +- 0.010 | not judged | |
| C0, woman | artSpeedC 1.2 | | -0.005 +- 0.018 | -0.32 +- 0.76 | Whisper tel +0.8 |

At rate 1.15, the consonant articulators alone (UC, +0.70) took back more of the cost than all articulators (U1S, +1.34;
U1 +1.91). C0 was the only candidate with a gain on 50 sentences.

## 5. 150 sentences

UTMOS22 (`utmos150-man.txt`; `*` = more than 2 SE):

| name | man | woman | boy | girl |
|---|---|---|---|---|
| A1 | -0.008 +- 0.007 | | | |
| W1 (vWeak 0.85) | -0.018 +- 0.007 * | | | |
| W2 (vWeak 0.8) | -0.013 +- 0.007 | -0.034 +- 0.010 * | -0.002 +- 0.012 | +0.001 +- 0.013 |
| A3 (vWeak 0.8, vStress 0.95) | -0.013 +- 0.006 | | | |
| S0 (artSpeed 1.2) | -0.031 +- 0.007 * | -0.045 +- 0.009 * | | |
| U1 (rate 1.15) | -0.005 +- 0.008 | | | |
| U1S (rate 1.15, artSpeed 1.15) | -0.009 +- 0.008 | -0.063 +- 0.012 * | -0.048 +- 0.013 * | -0.037 +- 0.014 * |
| C0 (artSpeedC 1.2) | -0.019 +- 0.007 * | -0.024 +- 0.009 * | | |
| C3 (artSpeedC 1.1) | -0.007 +- 0.006 | +0.004 +- 0.008 | +0.002 +- 0.010 | -0.010 +- 0.010 |

Man, Parakeet-TDT and Moonshine base, clean and telephone (`man-150-2judges.txt`; WER %, master -> variant):

| cell | A1 | W2 | S0 | U1 | U1S |
|---|---|---|---|---|---|
| Parakeet clean (7.2) | +0.9 +- 0.6 | +0.8 +- 0.5 | +0.1 +- 0.6 | +1.5 +- 0.6 * | +0.3 +- 0.6 |
| Parakeet tel (10.1) | +2.5 +- 1.1 * | +0.7 +- 0.8 | +1.5 +- 0.7 * | +2.3 +- 0.9 * | +2.1 +- 0.9 * |
| Moonshine clean (21.7) | +2.3 +- 1.1 * | +1.0 +- 1.2 | +0.7 +- 1.1 | +3.2 +- 1.0 * | +3.3 +- 1.3 * |
| Moonshine tel (27.8) | +1.2 +- 1.3 | +0.8 +- 1.4 | +0.6 +- 1.3 | +2.5 +- 1.3 | +2.0 +- 1.3 |
| mean | +1.73 +- 0.60 | +0.81 +- 0.55 | +0.73 +- 0.49 | +2.39 +- 0.54 | +1.92 +- 0.64 |

U1 -> U1S (the articulator speed at the same rate 1.15): mean -0.47 +- 0.53, Parakeet clean -1.3 +- 0.5.

Consonant articulators faster, at the old rate (man; C0 also Whisper small.en; HuBERT was stopped, the UTMOS22 drop
already decides):

| cell | C0 (artSpeedC 1.2) | C3 (artSpeedC 1.1) |
|---|---|---|
| Whisper clean (14.3) | -0.2 +- 0.7 | |
| Whisper tel (18.4) | +0.0 +- 0.9 | |
| Parakeet clean (7.2) | +0.3 +- 0.6 | -0.1 +- 0.4 |
| Parakeet tel (10.1) | +0.2 +- 0.7 | +0.9 +- 0.7 |
| Moonshine clean (21.7) | +0.3 +- 1.1 | +1.1 +- 1.0 |
| Moonshine tel (27.8) | +1.5 +- 1.4 | +0.2 +- 1.2 |
| mean | +0.36 +- 0.41 (6 cells) | +0.51 +- 0.48 (4 cells) |

The C0 gain on 50 sentences (-1.21, mostly Whisper) was gone on 150 (Whisper -0.2 and 0.0).

C3 (artSpeedC 1.1) for the other voices (`woman-150-C3-2judges.txt`, `bg-150-C3-4judges.txt`):

| cell | woman | boy | girl |
|---|---|---|---|
| Whisper clean | | +1.9 +- 0.9 * (20.1) | +1.0 +- 0.9 (20.1) |
| Whisper tel | | -0.7 +- 1.1 | -1.8 +- 1.2 |
| Parakeet clean | +0.8 +- 0.6 (9.9) | -0.2 +- 0.7 | -0.6 +- 0.7 |
| Parakeet tel | -0.1 +- 0.9 | +0.1 +- 1.0 | -1.5 +- 1.1 |
| Moonshine clean | -1.2 +- 1.2 | +0.3 +- 1.3 | -0.4 +- 1.4 |
| Moonshine tel | +0.6 +- 1.2 | -2.2 +- 1.3 | -1.3 +- 1.5 |
| HuBERT clean | | +0.9 +- 0.7 | +0.4 +- 0.8 |
| HuBERT tel | | +1.5 +- 0.9 | +0.2 +- 0.9 |
| mean | +0.02 +- 0.56 (4 cells) | +0.20 +- 0.37 (8) | -0.49 +- 0.46 (8) |

The girl passes the four-judge rule on paper (mean -0.49 +- 0.46, no cell worse by 2 SE, UTMOS22 -0.010 +- 0.010), but
it is NOT adopted: the gain is 1 SE, HuBERT (the judge with no language model) is worse in both conditions, the same
knob is flat or worse for the other three voices, and it does not move the rate, which was the aim. It is the one open
lead of this work: to adopt it, add `RATE_KNOBS: { artSpeedC: 1.1 }` to the girl's `plan` in `src/voices.js`.

Boy and girl, W2 (vWeak 0.8; UTMOS22 flat), Parakeet and Moonshine (`bg-150-W2-2judges.txt`): boy +1.64 +- 0.78
(Parakeet clean +2.0 +- 0.9, worse by more than 2 SE), girl +1.75 +- 0.80.

The 50-sentence results of A1 (+0.06), W1 and S0 (-0.06) and C0 (-1.21) did not hold on 150 sentences: all are worse
or flat there.

## 6. Did the intended effect occur? (aligned, ARCTIC texts, man; `meas/meas-man-aligned-variants.txt`)

| measure | bdl | master | A1 | U1 | U1S | S0 |
|---|---|---|---|---|---|---|
| articulation rate, syllables/s | 4.52 | 3.45 | 3.79 | 3.94 | 3.94 | 3.45 |
| stressed medial vowel ms (ratio) | 100 | 200 (1.69) | 190 (1.58) | | 170 (1.43) | 200 (1.67) |
| unstressed medial vowel ms (ratio) | 50 | 70 (1.33) | 60 (1.00) | | 60 (1.10) | 70 (1.33) |
| function-word vowel ms (ratio) | 60 | 80 (1.50) | 70 (1.20) | | 70 (1.25) | 80 (1.50) |
| consonants ms (ratio) | 80 | 100 (1.14) | 90 (1.00) | | 90 (1.00) | 100 (1.14) |
| final lengthening | 1.90 | 1.75 | 1.84 | 1.76 | 1.76 | 1.75 |
| weak / stressed vowel | 0.60 | 0.40 | 0.32 | 0.41 | 0.41 | 0.40 |
| gaps over 30 ms in phrases | 18 | 42 | 19 | 20 | 18 | 43 |

Yes: the rate and the per-class ratios moved towards ARCTIC as planned (A1: weak vowels and consonants now at bdl's
values). The judges got worse all the same. S0 does not change the aligned durations: faster gestures do not move the
aligner's boundaries.

## 7. Pitch (task item d; noted, not changed)

The accent fall time is a fixed 200 ms (`VOICE_KNOBS.accentFall`) and the accent peak sits at 0.6 of the stressed
vowel (`accentAlign`; bdl/slt 0.15 to 0.19, prosody 2). At the engine's rate a 200 ms fall ends near the next syllable;
at 4.5 syllables/s (220 ms per syllable) it runs into the next accent, and with shorter stressed vowels the late peak
gets closer to the consonant after it. So a faster rate will need the accent timing in syllable terms, not in seconds.
This can be part of the "odd pitch" the owner heard, and part of the cost of a faster rate; it was not tested here.

## 8. Decision

Nothing adopted, for any voice. Man: every candidate failed the four-judge rule on 150 sentences (mean worse; A1, S0,
U1, U1S also have cells worse by more than 2 SE). Woman: every candidate tried dropped UTMOS22 by more than 2 SE (S0,
W2, U1S). Boy and girl: U1S dropped UTMOS22; W2 kept UTMOS22 but the mean WER rose (+1.6, +1.75). Consonant articulator speed:
1.2 dropped UTMOS22 for man and woman on 150 sentences, 1.1 kept it for the man but the mean WER did not improve
(+0.51), woman +0.02, boy +0.20 (Whisper clean worse by more than 2 SE); the girl passes the rule on paper (-0.49 +-
0.46) and is not adopted (section 5). The knobs stay in the engine for later work, all off.

## 9. Lessons

- The duration gap to ARCTIC is in the vowels and mostly in the stressed ones; consonants, pauses and (woman) final
  lengthening are near ARCTIC. Measure with the same aligner on both sides: the planner times are exact multiples of
  the bdl medians and show no class pattern.
- The current judges reward slow speech. The task's own warning ("rate is a reward hack", skill "Harness run 2") holds:
  at the same voice, every 10 % of rate costs about 1.5 to 2.5 WER points on the four-judge mean, and the 50-sentence
  screen did not show it for three candidates (A1, W1, S0) that 150 sentences then failed.
- Faster articulators belong with a faster rate (they took back a fifth of the cost and all of Parakeet clean), but
  alone they cost UTMOS22. The consonant articulators alone took back more at rate 1.15 (50 sentences) and cost less
  UTMOS22, but at 1.2 they still cost it on 150 sentences. The copy-synthesis lesson ("at bdl's rate gestures undershoot") is right, and it is not the
  whole cost: at rate 1.15 with faster gestures the judges were still worse.
- A natural rate will need a different judge or a listening test; with these four judges and UTMOS22, a faster engine
  is a worse engine. Do not try more rate values on these judges without a new idea (accent timing in syllables, a
  rate-dependent gesture plan, or human ratings).

## 10. Clips (64 kbit/s MP3, before = master, after = the variant)

- U1S (rate 1.15, artSpeed 1.15), "Cars and busses stalled in snow drifts." and "A wisp of cloud hung in the blue air.":
  man: before https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/man-015-before.mp3 , after https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/man-015-after.mp3 ;
  before https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/man-041-before.mp3 , after https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/man-041-after.mp3 .
  woman: before https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/woman-015-before.mp3 , after https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/woman-015-after.mp3 ;
  before https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/woman-041-before.mp3 , after https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/U1S/woman-041-after.mp3 .
- A1 (weak vowels x 0.8, consonants x 0.9, stressed vowels x 0.95), man, sentence 15: before
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/A1/man-015-before.mp3 , after https://danbri.github.io/glitchcan-minigam/geckopeach/research/rate-20261221/clips/A1/man-015-after.mp3 .
- The owner has not heard these. A listening test of U1S against master is the open question this work cannot answer:
  the judges say slower is better, and real speech says faster.
