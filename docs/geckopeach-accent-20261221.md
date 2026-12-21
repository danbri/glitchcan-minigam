# Geckopeach: accent timing in syllables (2026-12-21)

Question: the owner said the pitch sounds odd. The rate study (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-rate-20261221.md,
item (d)) found that the accent fall is a fixed 200 ms (`VOICE_KNOBS.accentFall`) and the accent peak is at 0.6 of the
stressed vowel (`accentAlign`). Is the accent timing wrong against CMU ARCTIC, does a timing in syllables or segments
help the judges (intelligibility first) or UTMOS22, and does it remove the cost of a faster rate?

Data, scripts, transcripts, tables and clips: `geckopeach/research/accent-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/accent-20261221).
Skill: "Accent timing" in `geckopeach/skills/geckopeach/SKILL.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md).

RESULT_SUMMARY

## 1. Method

- References: the 150 CMU ARCTIC sentences of the duration and rate work (bdl, slt; 16 kHz recordings), with the
  PocketSphinx phone times in OUR phones (`research/duration-20261216`, `ann.json`).
- Engine: the same texts. Two views: (a) the planner's own f0 contour (10 ms targets) with the planner's segment times
  (`scripts/aplan.mjs`, a copy of `dur-plan.mjs` that also writes the contour); (b) renders at 48 kHz, placed by the SAME
  aligner (`duration-20261216/scripts/align.py`), f0 by the SAME Praat tracker as the recordings.
- Measures: `scripts/ameas.py` (new). f0 by Praat autocorrelation (parselmouth, 10 ms; man 60-250 Hz, woman 100-450
  Hz), in semitones (st) re the speaker's median; octave jumps out; gaps up to 250 ms bridged; 5-frame Hann smooth. An
  accent is a primary-stress vowel of a content word. Peak = the f0 maximum from the syllable onset to the vowel end +
  120 ms (not past the next accent's syllable onset). Valleys = the minima between peaks. A syllable clock puts the
  phrase's vowel onsets at 0, 1, 2 ... (linear between), so a time can be given in syllables.
- Judging: as the rate work. Screen on the 50 Harvard sentences (UTMOS22, then Parakeet-TDT and Whisper small.en, clean
  and telephone band), then the 150 large-set sentences (UTMOS22 first, then Parakeet-TDT, Moonshine base, Whisper
  small.en, HuBERT-large). Paired bootstrap SE over sentences (`research/prosody3-20261216/scripts/cmp5.py`,
  `scripts/mosd.py`). Bases: master 47bf60af. Its renders equal those of the rate base 92b40fbf (the md5 check below), so
  the master transcripts of the rate work (man) and of the function-word work H1 / H1bg (woman, boy, girl) are used again.

## 2. Master against CMU ARCTIC (150 sentences)

Medians (n). "aligned" = Praat on the render, aligner times; "planned" = the planner's contour and times.
Full table: `meas/master-vs-arctic.md`.

| measure | bdl | man aligned | man planned | slt | woman aligned | woman planned |
|---|---|---|---|---|---|---|
| accent peak re vowel onset, ms | 8 | 127 | 134 | 8 | 109 | 114 |
| accent peak, share of the vowel (not the last accent) | 0.15 | 0.64 | 0.59 | 0.11 | 0.66 | 0.59 |
| accent peak, share of the vowel (last accent) | 0.05 | 0.40 | 0.37 | 0.04 | 0.43 | 0.38 |
| accent peak re syllable onset, ms | 138 | 227 | 222 | 118 | 208 | 202 |
| accent peak on the syllable clock | 0.05 | 0.34 | 0.36 | 0.04 | 0.34 | 0.34 |
| stressed vowel (accents), ms | 110 | 200 | 234 | 100 | 180 | 199 |
| rise, ms / syllables | 180 / 0.78 | 270 / 0.91 | 230 / 0.77 | 140 / 0.60 | 250 / 0.93 | 220 / 0.83 |
| rise, st | 3.1 | 4.3 | 4.0 | 2.7 | 4.4 | 4.4 |
| fall to the next valley, ms / syllables | 250 / 1.14 | 350 / 1.15 | 400 / 1.28 | 240 / 1.23 | 330 / 1.12 | 370 / 1.24 |
| fall half-time, ms / syllables | 110 / 0.48 | 120 / 0.34 | 110 / 0.33 | 80 / 0.37 | 120 / 0.37 | 110 / 0.37 |
| fall, st | 3.7 | 4.7 | 4.4 | 3.2 | 4.8 | 4.8 |
| inter-accent interval, ms (syllables) | 500 (2) | 650 (2) | 656 (2) | 450 (2) | 620 (2) | 624 (2) |
| first accent peak re median, st | 3.4 | 3.7 | 4.1 | 3.4 | 4.1 | 4.4 |
| last accent peak re median, st | 0.6 | 2.2 | 2.5 | 0.4 | 2.6 | 2.8 |
| phrase f0 range p95-p5, st | 7.3 | 5.7 | 5.5 | 5.1 | 5.8 | 5.8 |
| phrase slope, st/s | -1.84 | -0.64 | -0.62 | -1.40 | -0.68 | -0.68 |
| top line through the peaks, st/s | -1.49 | -0.57 | -0.60 | -1.57 | -0.63 | -0.63 |
| final fall (last peak to end of voicing), st / ms | 4.8 / 305 | 6.4 / 380 | 6.3 / 375 | 2.5 / 340 | 6.4 / 370 | 6.6 / 350 |
| final low re median, st | -4.7 | -4.1 | -3.8 | -2.2 | -3.8 | -3.9 |
| microprosody (onset - middle, st) after a voiceless obstruent | 0.35 | (0.90) | 0.31 | 0.70 | (0.14) | 0.32 |
| after a voiced obstruent | 0.32 | (0.47) | 0.03 | 0.30 | (0.24) | 0.03 |
| after a sonorant | 0.20 | (0.18) | 0.03 | 0.10 | (0.20) | 0.04 |

Readings:
1. The peak is late. In ARCTIC the median accent peak is at the start of the stressed vowel (8 ms after its onset;
   0.05 syllables on the syllable clock; 118-138 ms after the syllable's first consonant). In the engine it is 110-134
   ms into the vowel (0.34-0.36 syllables, about 90 ms later re the syllable onset). The real peaks are spread widely
   (bdl quartiles -0.10 to 0.86 of the vowel; a second group after the vowel); the engine's are all at 0.58-0.69.
2. The fall is NOT the main fault at this rate. In syllables, the engine's fall to the next valley equals ARCTIC
   (1.1-1.3 syllables); its half-time is 110-120 ms as bdl's (110), and in syllables it is a little faster (0.33-0.37
   against 0.37-0.48), because the engine's syllables are longer. At a faster rate a fixed 200 ms fall gets LONGER in
   syllables (rate 1.15: 0.38), so it moves towards ARCTIC by itself.
3. The rise is 50-90 ms longer than ARCTIC in ms, about equal in syllables (planned).
4. Accents are 1 to 1.7 st taller than ARCTIC, the declination is a third of ARCTIC (top line -0.6 against -1.5 st/s;
   the last accent is 2.2-2.8 st over the median, ARCTIC 0.4-0.6; `accentStep` is 1, so there is no downstep), and the
   final fall is larger (6.3-6.6 st against 4.8 bdl, 2.5 slt). These are not timing; Prosody 2 and 3 tried them (UTMOS22
   rewards tall accents; the man's F0 declination cost Whisper clean).
5. Microprosody: the planned rise after a voiceless obstruent (0.31 st) equals bdl's (0.35) and is half of slt's (0.70);
   real speech also starts 0.1-0.3 st high after voiced consonants, the plan does not. Praat on the renders reads the
   synthetic vowel onsets wrongly (values in brackets; the skill, "Prosody 2"): use the planned contour for this.

## 3. Knobs (`VOICE_KNOBS`, `src/voices.js`, read by `src/planner.js`; 0 = off)

| knob | what it does |
|---|---|
| `accentPeakSyl` | the peak is this many syllables (on the phrase's syllable clock) after the stressed vowel's onset; replaces `accentAlign`. On the last vowel of a phrase at most 0.35 (as the old tonal crowding) |
| `accentRiseSyl` | the rise starts this many syllables before the peak (old: syllable onset - 30 ms, at most 220 ms) |
| `accentFallSyl` | the fall lasts this many syllables after the peak; replaces `accentFall` (200 ms) |
| `accentFallShare` | (with `accentFallSyl` 0) the fall lasts this share of the time from the peak to the next accent's vowel onset |

Syllable clock: vowel onsets of the phrase at 0, 1, 2 ...; linear between; before the first and after the last onset,
one syllable is that vowel's time to the next onset (or its own duration). So the timing scales with the rate and with
the segments of each syllable (a coda consonant makes the syllable longer, and the peak later in ms).
With all four at 0 the planner takes the old path: 12 large-set sentences x 4 voices give the same md5 as master
47bf60af (`de03f1ea...`), and check.mjs has 0 FAIL (CHECK_SPEED).

## 4. Screen: man, 50 sentences (`screen50-man.txt`, `runs50/`)

Planned peak on the syllable clock (master 0.36, bdl 0.05) and fall half-time in syllables (master 0.33, bdl 0.48).
WER: mean change over 4 cells (Parakeet, Whisper x clean, tel), master -> variant.

| name | knobs | peak (syl) | half-fall (syl) | UTMOS22 | WER mean | worst cell |
|---|---|---|---|---|---|---|
| F1 | accentFallSyl 1.0 | 0.36 | 0.46 | +0.002 +- 0.010 | +0.06 +- 0.66 | Parakeet tel +3.1 +- 1.4 (fail) |
| F2 | accentFallSyl 0.7 | 0.36 | 0.37 | +0.005 +- 0.009 | not judged | |
| P1 | accentPeakSyl 0.15, accentRiseSyl 0.7 | 0.14 | 0.33 | **+0.060 +- 0.011** | -0.13 +- 0.90 | Whisper tel +0.8 |
| P2 | accentPeakSyl 0.25 | 0.24 | 0.32 | **+0.054 +- 0.008** | -0.50 (approx.) | Parakeet tel +0.8 |
| FP | F1 + P1 | 0.15 | 0.50 | +0.023 +- 0.011 | +0.70 +- 0.80 | Parakeet tel +1.3 |
| U1S | rate 1.15, artSpeed 1.15 (rate record) | 0.36 | 0.38 | +0.002 +- 0.015 | +1.34 +- 0.80 | Whisper +2.0 |
| UF1 | U1S + F1 | | | -0.008 +- 0.015 | not judged | |
| UP1 | U1S + P1 | 0.14 | | +0.028 +- 0.014 | +1.91 +- 1.00 | Parakeet tel +2.3 |
| UFP | U1S + FP | 0.15 | 0.50 | +0.017 +- 0.013 | +1.59 +- 1.08 | Parakeet tel +2.8 |

Against U1S (the same rate): UP1 +0.57 +- 0.82, UFP +0.25 +- 0.79 (Parakeet tel +1.8 and +2.3). So the accent timing
in syllables does not take back the cost of the faster rate; an earlier peak raises UTMOS22 at both rates.

## 5. 150 sentences

RESULTS_150

## 6. Did the intended effect occur? (man, ARCTIC texts; Praat on the renders, aligner times)

EFFECT

## 7. Decision

DECISION

## 8. Lessons

LESSONS

## 9. Clips (64 kbit/s MP3, before = master, after = the adopted setting)

CLIPS
