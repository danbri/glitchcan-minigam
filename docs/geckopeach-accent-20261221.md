# Geckopeach: accent timing in syllables (2026-12-21)

Question: the owner said the pitch sounds odd. The rate study (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-rate-20261221.md,
item (d)) found that the accent fall is a fixed 200 ms (`VOICE_KNOBS.accentFall`) and the accent peak is at 0.6 of the
stressed vowel (`accentAlign`). Is the accent timing wrong against CMU ARCTIC, does a timing in syllables or segments
help the judges (intelligibility first) or UTMOS22, and does it remove the cost of a faster rate?

Data, scripts, transcripts, tables and clips: `geckopeach/research/accent-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/accent-20261221).
Skill: "Accent timing" in `geckopeach/skills/geckopeach/SKILL.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md).

Result: **ADOPTED for the man and the girl: `accentPeakSyl` 0.25** (the accent peak a quarter syllable after the
stressed vowel's onset, not at 0.6 of the vowel), **and for the woman: `accentPeakSyl` 0.3**, in each voice's `plan`
(`src/voices.js`). Not adopted for the boy. The new knobs are off by default; with them off all voices render byte-identical to master.

Main findings:
1. Against CMU ARCTIC the accent PEAK is late: real peaks sit at the start of the stressed vowel (bdl/slt 0.05
   syllables after the vowel onset), the engine's at 0.34-0.36 syllables (110-134 ms into the vowel).
2. The fixed 200 ms fall is NOT the fault at this rate: in syllables the engine's fall equals ARCTIC's (1.1-1.3
   syllables to the next valley; half-time 110-120 ms, bdl 110 ms).
3. An earlier peak raises UTMOS22 for every voice (150 sentences: man +0.039, woman +0.014, boy +0.036, girl +0.035,
   all at least 2 SE). The judges: man four-judge mean -0.50 +- 0.37 (passes the rule), girl -0.05 +- 0.49 (flat,
   passes on paper), woman +0.04, boy +0.25. A smaller move (0.3 syllables): woman -0.39 +- 0.31 (passes; adopted),
   boy +0.05 with Whisper clean +1.6 +- 0.8 (fails; not adopted).
4. Going all the way to ARCTIC's peak (0.15 syllables with the rise in syllables) cost the man Moonshine tel +2.2; a fall
   in syllables cost Parakeet tel +3.1 (50 sentences). Half way was the best trade.
5. Syllable accents do not remove the cost of a faster rate: on 150 sentences the rate 1.15 variant costs +1.92 on the
   old accents and +1.30 on the new ones (man, Parakeet + Moonshine). The rest of the rate cost is elsewhere.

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
47bf60af (`de03f1ea...`), and check.mjs has 0 FAIL (speed 9.7-10.2 % of a core per voice with the adopted settings).

## 4. Screen: man, 50 sentences (`screen50-man.txt`, `runs50/`)

Planned peak on the syllable clock (master 0.36, bdl 0.05) and fall half-time in syllables (master 0.33, bdl 0.48).
WER: mean change over 4 cells (Parakeet, Whisper x clean, tel), master -> variant.

| name | knobs | peak (syl) | half-fall (syl) | UTMOS22 | WER mean | worst cell |
|---|---|---|---|---|---|---|
| F1 | accentFallSyl 1.0 | 0.36 | 0.46 | +0.002 +- 0.010 | +0.06 +- 0.66 | Parakeet tel +3.1 +- 1.4 (fail) |
| F2 | accentFallSyl 0.7 | 0.36 | 0.37 | +0.005 +- 0.009 | not judged | |
| P1 | accentPeakSyl 0.15, accentRiseSyl 0.7 | 0.14 | 0.33 | **+0.060 +- 0.011** | -0.13 +- 0.90 | Whisper tel +0.8 |
| P2 | accentPeakSyl 0.25 | 0.24 | 0.32 | **+0.054 +- 0.008** | -0.50 | Parakeet tel +0.8 |
| FP | F1 + P1 | 0.15 | 0.50 | +0.023 +- 0.011 | +0.70 +- 0.80 | Parakeet tel +1.3 |
| U1S | rate 1.15, artSpeed 1.15 (rate record) | 0.36 | 0.38 | +0.002 +- 0.015 | +1.34 +- 0.80 | Whisper +2.0 |
| UF1 | U1S + F1 | | | -0.008 +- 0.015 | not judged | |
| UP1 | U1S + P1 | 0.14 | | +0.028 +- 0.014 | +1.91 +- 1.00 | Parakeet tel +2.3 |
| UFP | U1S + FP | 0.15 | 0.50 | +0.017 +- 0.013 | +1.59 +- 1.08 | Parakeet tel +2.8 |

Against U1S (the same rate): UP1 +0.57 +- 0.82, UFP +0.25 +- 0.79 (Parakeet tel +1.8 and +2.3). So the accent timing
in syllables does not take back the cost of the faster rate; an earlier peak raises UTMOS22 at both rates.

## 5. 150 sentences

UTMOS22 (`*` = more than 2 SE; base = master):

| name | man | woman | boy | girl |
|---|---|---|---|---|
| P1 (accentPeakSyl 0.15, accentRiseSyl 0.7) | +0.046 +- 0.006 * | -0.004 +- 0.009 | +0.023 +- 0.012 | +0.024 +- 0.013 |
| P2 (accentPeakSyl 0.25) | +0.039 +- 0.005 * | +0.014 +- 0.007 * | +0.036 +- 0.011 * | +0.035 +- 0.011 * |
| P3 (accentPeakSyl 0.3) | | +0.013 +- 0.007 | +0.024 +- 0.011 * | |
| A4 (accentAlign 0.4: the same median share, in shares of the vowel) | +0.025 +- 0.006 * | | | |
| UP2 (P2 + rate 1.15 + artSpeed 1.15) | +0.015 +- 0.008 | | | |
| U1S (rate record) | -0.009 +- 0.008 | | | |

P2 against A4 (man): +0.014 +- 0.004. With the same median peak share (0.40 of the vowel), the syllable clock puts the
peak later in the vowel of a closed syllable and earlier in the nuclear accent (last-accent share 0.27 against 0.36),
and UTMOS22 prefers it.

WER %, master -> variant, paired bootstrap SE (`*` = worse by more than 2 SE). Transcripts: `runs150/`.

| cell | man P1 | man P2 | woman P2 | boy P2 | girl P2 |
|---|---|---|---|---|---|
| Whisper clean | stopped | -0.9 +- 0.7 (14.3) | -0.2 +- 0.9 (15.4) | +0.3 +- 0.9 (20.1) | +1.5 +- 1.1 (20.1) |
| Whisper tel | stopped | +0.0 +- 0.7 (18.4) | +1.0 +- 1.0 (21.3) | +0.3 +- 1.1 (30.6) | +0.3 +- 1.3 (32.8) |
| Parakeet clean | +0.7 +- 0.6 (7.2) | -0.7 +- 0.6 | +0.3 +- 0.6 (9.9) | -1.4 +- 0.8 (15.1) | -1.3 +- 0.7 (14.9) |
| Parakeet tel | -0.2 +- 0.9 (10.1) | -0.2 +- 0.7 | -0.7 +- 1.0 (14.9) | -0.2 +- 0.9 (22.6) | -0.7 +- 1.3 (25.9) |
| Moonshine clean | +0.4 +- 1.0 (21.7) | +0.7 +- 1.0 | +0.4 +- 1.2 (24.4) | -0.2 +- 1.2 (30.2) | -0.3 +- 1.3 (29.4) |
| Moonshine tel | +2.2 +- 1.2 (27.8) | -1.1 +- 1.1 | +0.2 +- 1.2 (32.5) | +1.4 +- 1.5 (41.6) | +0.5 +- 1.6 (42.9) |
| HuBERT clean | stopped | -0.9 +- 0.9 (21.6) | -0.2 +- 0.7 (20.2) | +0.0 +- 0.9 (27.2) | -0.6 +- 0.8 (27.9) |
| HuBERT tel | stopped | -1.0 +- 1.0 (23.8) | -0.6 +- 0.8 (25.2) | +1.6 +- 1.1 (32.1) | +0.1 +- 1.1 (34.7) |
| mean | +0.79 +- 0.51 (4 cells) | **-0.50 +- 0.37** | +0.04 +- 0.36 | +0.25 +- 0.39 | -0.05 +- 0.49 |

P3 (accentPeakSyl 0.3), woman: Whisper -0.9 +- 0.6 / +0.2 +- 1.1, Parakeet +0.3 +- 0.6 / -0.3 +- 1.0, Moonshine
-1.4 +- 1.2 / -1.0 +- 1.2, HuBERT +0.1 +- 0.7 / -0.3 +- 0.7 (clean / tel): mean -0.39 +- 0.31. Boy: Whisper +1.6 +- 0.8
(worse by 2 SE) / -0.2 +- 1.2, Parakeet -0.3 +- 0.8 / +0.3 +- 0.8, Moonshine -2.2 +- 1.1 / -0.3 +- 1.5, HuBERT -0.4 +-
0.7 / +2.0 +- 1.0: mean +0.05 +- 0.41.

P1 was stopped after two judges (mean +0.79, 1.5 SE worse; Moonshine tel +2.2, 1.8 SE), and the other voices were
judged with P2, the better of the two for the man.

Rate (man, Parakeet + Moonshine, 4 cells; `runs150/UP2-man`):

| comparison | mean | worst cell | UTMOS22 |
|---|---|---|---|
| U1S re master (rate record) | +1.92 +- 0.64 | Moonshine clean +3.3 +- 1.3 *, Parakeet tel +2.1 +- 0.9 * | -0.009 +- 0.008 |
| UP2 re master | +0.98 +- 0.63 | Moonshine clean +2.0 +- 1.2 | +0.015 +- 0.008 |
| UP2 re U1S (the accent change at rate 1.15) | -0.94 +- 0.53 | none worse | +0.024 +- 0.006 |
| UP2 re P2 (the rate cost on the P2 base) | +1.30 +- 0.67 | Moonshine tel +2.3 +- 1.4 | -0.024 +- 0.007 (drop) |

So the earlier peak helps at both rates (re master -0.33 on these 4 cells at rate 1, -0.94 at rate 1.15), and the
cost of the faster rate falls from +1.92 to +1.30: a third, not all. A faster rate is still worse on these judges.

## 6. Did the intended effect occur? (man, ARCTIC texts; Praat on the renders, aligner times)

Full table: `meas/man-aligned-P1-P2.md`; planned contours of all variants: `meas/man-variants-planned.md`, `meas/planned-P2.md`.

| measure | bdl | master | P2 | P1 |
|---|---|---|---|---|
| accent peak re vowel onset, ms | 8 | 127 | 68 | 18 |
| accent peak, share of the vowel (not last) | 0.15 | 0.64 | 0.36 | 0.10 |
| accent peak, share of the vowel (last accent) | 0.05 | 0.40 | 0.27 | 0.12 |
| accent peak re syllable onset, ms | 138 | 227 | 167 | 130 |
| accent peak on the syllable clock | 0.05 | 0.34 | 0.20 | 0.05 |
| rise, ms / syllables | 180 / 0.78 | 270 / 0.91 | 240 / 0.82 | 210 / 0.75 |
| fall half-time, ms / syllables | 110 / 0.48 | 120 / 0.34 | 130 / 0.38 | 130 / 0.40 |
| rise, st | 3.1 | 4.3 | 4.4 | 4.6 |

Yes: the peak moved as planned (P2 about half way to bdl, P1 onto bdl's median). The rise and the half-fall also moved
towards bdl. The accents got a little taller as Praat reads them (the peak now sits near the vowel onset, where the
microprosody after a voiceless consonant adds 0.73 st); the planned height did not change (4.0 st).

## 7. Decision

| voice | knobs | four-judge mean (150) | worst cell | UTMOS22 | decision |
|---|---|---|---|---|---|
| man | accentPeakSyl 0.25 | -0.50 +- 0.37 | Moonshine clean +0.7 +- 1.0 | +0.039 +- 0.005 | ADOPTED (man `plan`) |
| woman | accentPeakSyl 0.25 | +0.04 +- 0.36 | Whisper tel +1.0 +- 1.0 | +0.014 +- 0.007 | not adopted (mean not better) |
| boy | accentPeakSyl 0.25 | +0.25 +- 0.39 | HuBERT tel +1.6 +- 1.1 | +0.036 +- 0.011 | not adopted (mean worse) |
| girl | accentPeakSyl 0.25 | -0.05 +- 0.49 | Whisper clean +1.5 +- 1.1 | +0.035 +- 0.011 | ADOPTED (girl `plan`) |
| woman | accentPeakSyl 0.3 | -0.39 +- 0.31 | Whisper tel +0.2 +- 1.1 | +0.013 +- 0.007 | ADOPTED (woman `plan`) |
| boy | accentPeakSyl 0.3 | +0.05 +- 0.41 | Whisper clean +1.6 +- 0.8 (fail) | +0.024 +- 0.011 | not adopted |

The girl passes the four-judge rule only on paper: her WER is flat (0.1 SE). She is adopted for the naturalness gain
(UTMOS22 3 SE), as the woman's onset effort was in Prosody 3 (mean -0.16 +- 0.20, UTMOS22 +0.033). If the owner prefers
the strict reading ("intelligibility must improve"), remove `accentPeakSyl` from the girl's `plan`. The rate variants
stay off (UP2 is still worse than master on WER).

Checks with the adopted settings: 16 renders (4 sentences x 4 voices) of man and girl equal the P2 knob renders of the
pre-adoption tree (md5), the woman equals the P3 knob render, the boy equals master; check.mjs 0 FAIL (9.5 % of a
core per voice).

Caution for the woman: two values were judged on the same 150 sentences and the better one was taken (0.25: +0.04;
0.3: -0.39 +- 0.31). Her gain is 1.3 SE; a little of it can be that choice.

Chart point 3746839c (`tools/wer-history.py`, 30 held-out sentences, clean; Parakeet / Whisper small.en; one point for
this work, with all three adoptions): man 6.4 / 12.8 % (was 5.6 / 14.1 at 4df6126e), woman 9.4 / 11.5 % (was 9.8 /
16.7). Showcase (`tools/showcase.py`): man 11 of 30 sentences fully right on both judges, woman 10 of 30 (was 8). These
30 sentences cannot resolve a change under about 2 points; the 150-sentence results above decide.

## 8. Lessons

- Measure where the f0 peak IS before changing how the pitch moves. The rate study's guess (the fixed fall runs into
  the next accent) was not the fault at this rate; the late peak was. Measure timing on a syllable clock and in ms: the
  fall was equal to ARCTIC in ms and in syllables, the peak was 0.3 syllables late.
- Real accent peaks spread widely (bdl quartiles -0.10 to 0.86 of the vowel, a second group after the vowel); the
  engine puts every peak at the same share. Only the median was fitted here; a spread was not tried.
- UTMOS22 rewards an earlier peak for all four voices; the judges are flat or better with the half-way setting and
  worse with the full ARCTIC setting (man Moonshine tel +2.2). Fit half way first.
- The syllable clock matters: the same median share in shares of the vowel (`accentAlign` 0.4) gave less UTMOS22
  (+0.025 against +0.039, difference +0.014 +- 0.004).
- A 50-sentence screen (4 cells, SE 0.9) could not rank P1 against P2; on 150 sentences P1 failed and P2 passed.
- Syllable accents took back a third of the rate cost. Do not expect pitch timing to make a faster rate free.

## 9. Clips (64 kbit/s MP3, before = master, after = the adopted setting)

- Man, accentPeakSyl 0.25, "Cars and busses stalled in snow drifts." (large set 15): before
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/man-015-before.mp3 , after
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/man-015-after.mp3 .
- Man, "A wisp of cloud hung in the blue air." (41): before
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/man-041-before.mp3 , after
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/man-041-after.mp3 .
- Girl, the same two sentences: before
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/girl-015-before.mp3 , after
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/girl-015-after.mp3 ; before
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/girl-041-before.mp3 , after
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P2/girl-041-after.mp3 .
- Woman, accentPeakSyl 0.3, the same two sentences: before
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P3/woman-015-before.mp3 , after
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P3/woman-015-after.mp3 ; before
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P3/woman-041-before.mp3 , after
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/accent-20261221/clips/P3/woman-041-after.mp3 .
- The owner has not heard these. The change is small to the ear: the pitch peak of each stressed word comes about 60
  ms earlier.
