# Geckopeach prosody 2: timing and pitch rules against CMU ARCTIC (2026-12-16)

Owner: the voice is "comprehensible but computery". Intelligibility is near eSpeak NG; naturalness (UTMOS22) is not
(man 3.59, woman 3.52 on the 50 Harvard sentences; Kokoro 4.2, real speech about 4.35). This work measured the
prosody and timing gap between the engine and two real speakers, changed the planner rules where the gap was large,
and kept only what raised UTMOS22 with no four-judge WER cost.

Data and scripts: `geckopeach/research/prosody2-20261216/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/prosody2-20261216).
Skill section: "Prosody 2" in `geckopeach/skills/geckopeach/SKILL.md`.
Before/after clips (64 kbps MP3, Harvard sentences 22, 31, 44, man and woman):
https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody2-20261216/clips/man-22-before.mp3 (and
`man-22-after.mp3`, `man-31-*`, `man-44-*`, `woman-22-*`, `woman-31-*`, `woman-44-*`). "before" is master adb61d86,
"after" the candidate N1 (section 5; not adopted, kept for listening).

## 1. Method

- References: CMU ARCTIC bdl (man) and slt (woman), the first 120 sentences of each whose words are all in our
  lexicon (Hub `MikhailT/cmu-arctic`, MIT). Phone times by PocketSphinx forced alignment with OUR phones
  (`tools/ceiling-ref.py` with rows up to 500 and alignment failures skipped: `scripts/ceiling-ref-500.py`). Annotation (stress, function word, phrase-final) by `tools/errors/vowel-render.mjs --annotate`.
- Engine: the same 120 texts, rendered by `vowel-render.mjs` (planner segment times, so no aligner error on the engine
  side).
- Measures (`meas.py`, the same code on both sides): F0 by Praat autocorrelation (parselmouth, 10 ms; 60-250 Hz man,
  100-450 Hz woman) in semitones re the speaker's median; vowel level = RMS dB over the middle 60% of the vowel at
  16 kHz. Per phrase: F0 slope (st/s), p5-p95 range, SD, first and last 10% of voiced frames re the phrase median,
  accent peak (max F0 in a stressed content-word vowel) re the phrase median, its time in the vowel, peak-to-peak
  step, reset between phrases, onset/offset F0 re the vowel middle by neighbouring consonant (micro-prosody), level
  slope (dB/s) and first/last vowel level re the utterance median. Durations by class (stress, function word,
  phrase-final, next consonant, onset/coda, cluster).
- Fitting: `scripts/fit.py` renders 60 ARCTIC texts with a knob set and prints the engine's measures next to the
  speaker's (analysis by synthesis). No number was invented: each target is a bdl or slt measure.
- Screening on Harvard (50 sentences, `scripts/rv.sh`, 16 kHz FLAC): UTMOS22 and DNSMOS (`scripts/mos2.py`,
  `mostab.py`: paired difference ± bootstrap SE over sentences). Then the four-judge rule (`cmp4.py`, Whisper small.en,
  Parakeet-TDT, Moonshine base, HuBERT large; clean and telephone).

## 2. The gap (engine before this work, 120 sentences per speaker)

Full table: `research/prosody2-20261216/gap0-arctic120.txt`.

| measure | bdl | engine man | slt | engine woman |
|---|---|---|---|---|
| rate, syllables/s (pauses out) | 4.56 | 3.54 | 4.87 | 3.57 |
| stressed vowel, not final (ms) | 100 | 220 | 95 | 220 |
| unstressed / stressed vowel | 0.50 | 0.45 | 0.53 | 0.45 |
| function-word / stressed vowel | 0.60 | 0.41 | 0.53 | 0.41 |
| phrase-final / non-final vowel (stressed, per vowel) | 1.58 | 1.65 | 1.57 | 1.65 |
| vowel before voiced / voiceless obstruent | 1.00 | 1.11 | 1.04 | 1.11 |
| consonant in cluster / singleton (per phone) | 0.83 | 0.82 | 0.87 | 0.82 |
| consonant after the last vowel of a phrase (ms) | 120 | 94 | 150 | 91 |
| pause between phrases (ms, 7 and 14 pauses) | 130 | 200 | 140 | 200 |
| F0 slope in a phrase (st/s) | -1.89 | -0.63 | -1.41 | -0.63 |
| F0 first - last 10% of a phrase (st) | 5.40 | 2.53 | 3.38 | 2.50 |
| F0 phrase start re phrase median (st) | +1.89 | +0.20 | +1.65 | +0.18 |
| F0 phrase end re phrase median (st) | -3.68 | -2.14 | -1.63 | -1.91 |
| F0 range p5-p95 (st) | 7.3 | 5.6 | 5.1 | 5.6 |
| accent peak re phrase median (st) | 1.32 | 2.84 | 1.16 | 3.19 |
| accent peak-to-peak step (st) | -0.80 | -0.35 | -0.66 | -0.37 |
| accent peak position in the vowel (share) | 0.19 | 0.61 | 0.15 | 0.62 |
| onset - middle F0, after voiceless minus after voiced obstruent (st) | 0.18 | -0.05 | 0.63 | -0.38 |
| vowel level slope in a phrase (dB/s) | -2.34 | -0.05 | -2.18 | +0.05 |
| first vowel re utterance median (dB) | +1.91 | -0.01 | +1.52 | 0.00 |
| last vowel re utterance median (dB) | -4.14 | 0.00 | -2.13 | +0.63 |

Readings:
1. **No intensity declination at all.** Real vowels fall 2.2-2.3 dB/s in a phrase; the first vowel is 1.5-1.9 dB over
   the median, the last 2.1-4.1 dB under. The engine was flat.
2. **F0 declination half of the real one**, a flat baseline with tall accents: the real contour is a strong downtrend
   with smaller accents above it (peak 1.2-1.3 st over the phrase median, engine 2.8-3.2).
3. **Accent peaks late**: real maximum F0 at 0.15-0.19 of the stressed vowel, engine 0.61 (`accentAlign` 0.6).
4. **Rate**: the engine is 22-27% slower; its vowels are twice bdl's (`durScale` 2, chosen for the ASR judges) while
   its consonants are bdl's length, so the vowel/consonant balance and the stressed/function-word contrast are
   exaggerated.
5. Phrase-final consonants 20-40% short; phrase-final vowel lengthening, cluster compression and the pre-voiceless
   rule already match (the pre-voiceless effect in connected read speech is about 0, as the engine's 0.9 nearly is).
6. ARCTIC readers almost never pause at commas (7 of 50 commas in bdl's 120 sentences had a pause of 100 ms or
   more): the Harvard sentences have almost no commas, so pauses were not tested.
7. Micro-prosody: the measured engine values are confounded by tracker effects at the engine's transitions (planned
   vs measured F0 differs by up to 12 Hz in the first 30 ms of a vowel after a consonant, `pf.mjs` check). Not changed.

## 3. Rules added (all in `src/planner.js`, knobs in `src/voices.js`; defaults keep the old behaviour, section 5)

- **Effort declination** (new): `VOICE_KNOBS.effortStart`, `effortEnd`, `effortFinal`: dB added to each syllable's
  vocal effort, linear in time from the phrase's first syllable onset to its last vowel, plus extra on the last vowel.
  Physical basis: subglottal pressure and vocal intensity fall over a breath group (Lieberman 1967, *Intonation,
  perception and language*; Ladefoged 1967, *Three areas of experimental phonetics*). Values fitted to bdl (man:
  +2.35, -2.35, -2.75 dB; measured on the engine +1.8 / -3.6 dB first/last vowel against bdl's +1.9 / -4.1) and to slt
  (woman, boy, girl: +1.4, -1.4, -0.6; engine +1.4 / -1.8 against +1.5 / -2.1).
  `declLung` (share of the dB made by lung pressure) and `declRd` (Rd follows it): set to 0. With the prominence
  split (lung 0.3, Rd 1) the woman lost UTMOS22 and HuBERT; with the declination carried by the vocal-fold gain only
  (consonants and voice quality unchanged), UTMOS22 rose most (G2: man +0.140, woman +0.080).
- **F0 declination, man** (`voices.js` `VOICES.man.plan.VOICE_KNOBS`): baseline from +3 st (`pitchTop`, was 1) falling
  at most 5.5 st (`declination`, was 2.1) to a final low of -5 st (`finalLow`, was -3). Fitted to bdl's phrase
  start/end and range (engine now +1.3 / -4.3 st re median, range 8.1 st; bdl +1.9 / -3.7, 7.3). The model is
  't Hart, Collier and Cohen 1990 (*A perceptual study of intonation*: declining baseline with accent movements over
  it) and Pierrehumbert 1980 (downstepped H* over a declining reference line); the numbers are bdl's.
- **Accent alignment, man**: `accentAlign` 0.6 to 0.45 (peak earlier in the stressed vowel; bdl peaks at 0.19, the
  engine with 0.45 and the new declination measures 0.45).
- New knobs kept at the old behaviour: `accentFall` (0.2 s, the fall time after a non-final accent peak) and
  `VOWEL_KNOBS.finalLenC` (1.3, consonants after the phrase's last vowel; Klatt 1979 lengthens them as the vowel).
  `voice.plan.VOICE_KNOBS` is new: a voice can now set prosody knobs for itself (only knobs the planner reads).

## 4. Variants (UTMOS22 on 50 Harvard sentences, paired difference ± SE re master 1884bd2f; * = over 2 SE)

| variant | what | man | woman |
|---|---|---|---|
| E | effort declination (prominence split) | +0.007 ± 0.013 | +0.044 ± 0.014 * |
| F | all F0 measures fitted to bdl / slt (declination, smaller accents, early peak, longer fall, downstep) | -0.074 ± 0.011 * | -0.232 ± 0.020 * |
| F1 | F0 declination fitted per speaker | +0.023 ± 0.009 * | -0.102 ± 0.016 * |
| F2 | accents as small as bdl's / slt's | -0.059 ± 0.012 * | -0.074 ± 0.017 * |
| F3 | early accent peak | +0.038 ± 0.010 * | -0.002 ± 0.016 |
| F4 | accent fall 0.35 s | -0.009 ± 0.011 | -0.068 ± 0.013 * |
| F5 | downstep 0.88 | -0.008 ± 0.009 | -0.017 ± 0.014 |
| L | phrase-final consonants as bdl / slt (finalLenC 1.65 / 2) | -0.013 ± 0.008 | -0.038 ± 0.010 * |
| R1 | 15% faster vowels (durScale 1.7) | +0.001 ± 0.012 | -0.045 ± 0.017 * |
| D1 | declination +2.5 > -4 st, both voices | +0.023 ± 0.009 * | -0.006 ± 0.014 |
| D2 | declination +3 > -5 st, both voices | +0.033 ± 0.008 * | -0.011 ± 0.015 |
| ED1 | E + D1 | +0.031 ± 0.013 * | +0.061 ± 0.018 * |
| C1 | E + D2 + accentAlign 0.45 | +0.097 ± 0.011 * | +0.060 ± 0.015 * |
| C2 | C1 without the man's E | +0.065 ± 0.009 * | +0.071 ± 0.014 * |
| G1 | C1 without the woman's E | (= C1) | +0.010 ± 0.015 |
| G2 | C1 with the declination on the fold gain only | +0.140 ± 0.012 * | +0.080 ± 0.016 * |
| G3 | C1 with the declination on lung pressure only | +0.118 ± 0.014 * | +0.052 ± 0.016 * |

Readings: UTMOS22 rewards big accents and penalises the smaller accents and the shallow final fall that slt has.
Matching every real F0 measure at once (F) cost most. Declination of F0 and of effort, and an earlier peak, helped.
Rate and final consonant length (the duration rules) did not help.

Four judges on C1 (master 1884bd2f): man passed the cell rule (mean +0.35 WER points, worst Moonshine tel +2.0 ± 2.0)
but not the mean rule; woman failed (HuBERT clean +3.1 ± 1.3, tel +7.1 ± 1.8). HuBERT tel for the woman rose with
every F0 change (F3 alone +6.1 ± 1.5, D2 +4.3 ± 1.4, G1 +6.4 ± 1.5) and with the effort declination (E +3.3 ± 1.5;
fold-gain form +2.0 ± 0.9). So the candidate kept the woman's F0 rules and gave her the effort declination only.

## 5. Result on master adb61d86 (rebased; N0 = master, N1 = this work)

N1 = the candidate: man with F0 declination (+3 > -5 st, 5.5 st), `accentAlign` 0.45 and effort declination (bdl fit);
woman, boy, girl with effort declination only (slt fit); declination on the fold gain (`declLung` 0, `declRd` 0).
Renders: N0 from a worktree of adb61d86, N1 from this branch; all 50 Harvard sentences (20 train + 30 held-out).

**Decision: NOT adopted.** UTMOS22 rose in all four voices by far more than 2 SE, but the four-judge rule failed: the
WER mean got worse by 0.8 points (man and woman, 50 sentences), and on the 150 unused Harvard sentences one cell per
voice was worse by more than 2 SE (man Moonshine tel +2.5 ± 1.1, woman Parakeet clean +1.3 ± 0.6). The knobs are in
the code with the old behaviour as default (renders byte-identical to adb61d86 for all four voices, checked on the
50 sentences). The candidate values are in comments in `src/voices.js` (man) and at `effortStart` (woman).

Naturalness (50 sentences, paired difference ± bootstrap SE):

| voice | UTMOS22 N0 > N1 | DNSMOS SIG | DNSMOS OVRL | DNSMOS P.808 |
|---|---|---|---|---|
| man | 3.596 > 3.731 (+0.135 ± 0.012) | +0.017 ± 0.006 | +0.028 ± 0.007 | -0.029 ± 0.013 |
| woman | 3.515 > 3.577 (+0.061 ± 0.005) | +0.013 ± 0.002 | +0.016 ± 0.003 | +0.003 ± 0.003 |
| boy | 3.211 > 3.258 (+0.048 ± 0.005) | +0.009 ± 0.002 | +0.008 ± 0.003 | -0.011 ± 0.006 |
| girl | 3.170 > 3.226 (+0.056 ± 0.005) | +0.006 ± 0.002 | +0.006 ± 0.002 | -0.011 ± 0.005 |

Held-out 30 only: man UTMOS22 +0.140 ± 0.015, woman +0.061 ± 0.007; WER mean man +1.34, woman +0.80
(`N1-vs-N0-heldout.txt`).

Four judges, WER % (50 sentences; N0 > N1, difference ± paired-bootstrap SE):

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 14.5 > 15.0 (+0.5 ± 1.5) | 18.3 > 19.8 (+1.5 ± 2.0) | 16.5 > 17.3 (+0.8 ± 0.7) | 21.4 > 23.2 (+1.8 ± 0.9) |
| Parakeet-TDT | 5.6 > 5.6 (0.0 ± 0.9) | 8.7 > 11.2 (+2.5 ± 1.5) | 10.4 > 11.2 (+0.8 ± 0.4) | 15.0 > 16.0 (+1.0 ± 0.8) |
| Moonshine base | 19.1 > 22.1 (+3.1 ± 2.0) | 26.7 > 27.2 (+0.5 ± 1.6) | 22.1 > 23.7 (+1.5 ± 0.9) | 30.5 > 29.5 (-1.0 ± 1.6) |
| HuBERT large | 24.2 > 23.7 (-0.5 ± 1.6) | 27.7 > 26.7 (-1.0 ± 2.0) | 22.1 > 21.9 (-0.3 ± 0.8) | 24.2 > 26.0 (+1.8 ± 0.7) * |
| mean | +0.83 | | +0.80 | |

150 unused Harvard sentences (`LG1-vs-LG0-150.txt`; Parakeet, Moonshine, HuBERT; Whisper not run, too slow on the
shared cores):

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Parakeet-TDT | 8.2 > 8.5 (+0.3 ± 0.5) | 10.8 > 10.7 (-0.2 ± 0.7) | 12.1 > 13.4 (+1.3 ± 0.6) * | 17.9 > 17.8 (-0.2 ± 0.7) |
| Moonshine base | 23.7 > 24.3 (+0.6 ± 1.3) | 30.1 > 32.5 (+2.5 ± 1.1) * | 28.0 > 27.8 (-0.2 ± 0.7) | 35.1 > 35.4 (+0.3 ± 1.0) |
| HuBERT large | 22.9 > 24.3 (+1.5 ± 1.0) | 26.3 > 26.0 (-0.3 ± 1.1) | 23.2 > 23.5 (+0.3 ± 0.4) | 30.3 > 28.1 (-2.2 ± 0.5) |

The woman's HuBERT telephone loss on 50 sentences (+1.8 ± 0.7) is a gain on 150 (-2.2 ± 0.5): the 50-sentence cell
was not a stable signal. But the 150 set found other cells.

Boy and girl (50 sentences, `N1bg-vs-N0bg.txt`): boy Whisper clean +0.3 ± 0.8, tel +2.3 ± 1.1 (over 2 SE),
Parakeet +0.8 ± 1.1, 0.0 ± 1.6; girl Whisper +1.0 ± 0.9, -0.8 ± 1.6, Parakeet 0.0 ± 0.6, +1.5 ± 1.5.

Reading: the prosody that UTMOS22 likes (louder phrase starts, quieter phrase ends, a deeper final fall) costs the
recognisers about 0.5-1 WER point, most at the ends of phrases and in the telephone band. A next try should keep the
last word's level (`effortFinal` 0, a smaller `effortEnd`) and test the man's F0 part (variant C2: UTMOS22 +0.065)
without the effort declination; both need the 150-sentence set, as this run showed.


## Prosody 3 (follow-up, same day)

The next step of section 5 was done on the 150-sentence set with all four judges:
docs/geckopeach-prosody3-20261216.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-prosody3-20261216.md). Adopted: woman onset-only
effort (1.4/0/0), girl effort declination 1.4/-1.4/0. Not adopted: man (every variant), boy.

## 6. Not done / open

- Rate and the vowel/consonant balance are the largest timing gap (engine 3.5 syllables/s, bdl 4.6). The ASR judges
  chose slow vowels; UTMOS22 did not reward 15% faster vowels. A rhythm change needs consonants and vowels together.
- The woman's F0: slt's own contour (high start, small final fall, small accents) lost 0.10-0.23 UTMOS22.
- Micro-prosody: measure on the planned contour or with a tracker robust to synthetic transitions before changing it.
- Pauses at punctuation: needs a test set with commas (ARCTIC readers did not pause; Harvard sentences have none).
