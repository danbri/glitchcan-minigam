# Geckopeach: which phones the judges miss, and the affricate fix (2026-12-15)

Engine before: master `1dacc7d7`. Record of the engine: `docs/geckopeach-20261215.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-20261215.md); skill: `geckopeach`,
"Error classes" and "Affricates".

## Method

- Text: the 50 Harvard sentences of `geckopeach/harness/sentences.py` (lists 1-5: train, heldout, heldout2).
- Render: man and woman, 48 kHz, `tools/render-batch.mjs` (`tools/errors/render.py`, default knobs).
- Judges: Whisper small.en and Parakeet-TDT 0.6B v2 (`harness/judges.py`, `whisper-small`, `parakeet-tdt`);
  conditions `clean` and `tel` (`harness/augment.py`: 8 kHz, 300-3400 Hz, 8-bit mu-law; seeded per sentence)
  (`tools/errors/judge.py`).
- Score: corpus WER after `harness/text.normalise` (`tools/errors/wer.py`; paired bootstrap SE over the 50
  sentences, 2000 resamples).
- Classes (`tools/errors/classes.py`): word alignment per judge (Levenshtein); each run of non-matching words is
  aligned phone by phone (CMUdict `data/cmudict.txt`, engine letter-to-sound for unknown words; substitution cost
  0.1 + 0.3 per differing feature of place, manner, voicing; vowel-vowel 0.4; C-V 1.2; insertion or deletion 0.7).
  Each reference phone is then correct, substituted or deleted. Syllable position: maximal onset with two-consonant
  onset clusters; stress of the syllable's vowel. "Both" = the same reference phone (sentence, word, phone, voice,
  condition) is wrong for both judges. Counts are over 2 voices x 2 conditions x 50 sentences = 4968 phone tokens.

## WER before (corpus, %)

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 22.1 | 28.2 | 25.2 | 33.1 |
| Parakeet-TDT | 11.2 | 20.6 | 18.6 | 26.5 |

Word errors are almost all substitutions (Whisper 426, Parakeet 297 of 1572 reference words x 4); deletions 0 / 5,
insertions 1 / 0.

## Errors by phone class (both judges)

| class | phones | Whisper err | Parakeet err | both | both % of class | man | woman |
|---|---|---|---|---|---|---|---|
| stop | 964 | 161 | 119 | 77 | 8.0 | 24 | 53 |
| vowel, stressed | 1196 | 168 | 119 | 71 | 5.9 | 29 | 42 |
| affricate | 64 | 45 | 40 | 35 | 54.7 | 18 | 17 |
| fricative | 1124 | 99 | 73 | 29 | 2.6 | 7 | 22 |
| glide | 132 | 37 | 33 | 20 | 15.2 | 8 | 12 |
| liquid | 492 | 45 | 31 | 16 | 3.3 | 5 | 11 |
| vowel, unstressed | 576 | 39 | 23 | 15 | 2.6 | 5 | 10 |
| nasal | 420 | 22 | 23 | 7 | 1.7 | 3 | 4 |

By voice and condition (both): man clean 34, man tel 65, woman clean 62, woman tel 109. Content words 239 of 3728
phones (6.4%), function words 31 of 1240 (2.5%).

### Consonants by class and syllable position (both)

| class, position | phones | both | % |
|---|---|---|---|
| stop coda | 484 | 40 | 8.3 |
| stop onset | 480 | 37 | 7.7 |
| affricate coda | 40 | 27 | 67.5 |
| affricate onset | 24 | 8 | 33.3 |
| glide onset | 132 | 20 | 15.2 |
| fricative onset | 720 | 15 | 2.1 |
| fricative coda | 404 | 14 | 3.5 |
| liquid coda | 236 | 13 | 5.5 |
| nasal coda | 320 | 7 | 2.2 |
| liquid onset | 256 | 3 | 1.2 |
| nasal onset | 100 | 0 | 0 |

Consonants by position and stress (both): coda stressed 94 / 1276 (7.4%), onset stressed 78 / 1276 (6.1%), coda
unstressed 7 / 208 (3.4%), onset unstressed 5 / 436 (1.1%). Errors sit in stressed syllables of content words.

### Confusion type (both judges, same type from both)

| type | n | main classes |
|---|---|---|
| vowel for vowel | 76 | stressed 65, unstressed 11 |
| deletion by one, substitution by the other | 48 | stop 14, fricative 12, affricate 6 |
| deletion | 33 | liquid 9, stop 9, fricative 8 |
| place + manner | 29 | affricate 19, glide 6 |
| substitution, judges disagree on the type | 27 | stop 12, affricate 5 |
| place | 24 | stop 19, nasal 5 |
| voicing | 19 | stop 14, fricative 5 |
| manner | 6 | stop 5 |
| place + manner + voicing | 5 | affricate 5 |

Top substitutions (both; heard as, by Whisper): AA>AE 12 (sock, flop, bonds), W>L 8, P>T 8, CH>T 7, AO>AA 7,
CH>D 6, JH>D 6, AH>AE 6, D>T 5, K>P 5, OY>AY 4, B>W 4, IY>EY 4, T>D 4, K>G 4. Worst phones (both / tokens):
CH 24/32 (75%), JH 11/32, OY 5/12, Y 9/36, G 8/48, AO 13/92, P 18/136, HH 8/64, AA 16/144, W 11/96, D 22/212.

Reading. The largest class by count is the stops (77), but their errors split across place (19), voicing (14),
deletion and mixed (23) and judge disagreement (12): no single cause. Stressed vowels (71) are mostly AA heard as
AE and AO as AA. The affricates are the largest single fault: 35 errors on 64 tokens, nearly all heard as a stop
at the same or the alveolar place (birch > bird, punch > punt, march > mart, porch > port, catch > cat, huge > hued,
fudge > fun, plunge > plunged), in codas 67.5%. That is one cause, so it was fixed first.

## Affricates against CMU ARCTIC bdl and slt

Measured by `tools/errors/affricates.py` on the 77 bdl sentences (of 250, `tools/ceiling-ref.py`, PocketSphinx
phone times) that contain CH or JH, and on the engine's renders of the same text (`tools/obstruents.mjs`, planner
times). Medians: frication = ms of the 2-8 kHz band within 10 dB of its peak; level = frication re the neighbouring
vowel (dB); cog = centre of gravity (Hz); rise = release to peak (ms).

| | bdl frication / level / cog / rise | engine before | engine after |
|---|---|---|---|
| CH onset (30) | 46 / -5.2 / 4120 / 34 | 22 / -10.9 / 3621 / 13 | 56 / -1.5 / 3619 / 44 |
| CH coda (17) | 59 / -9.7 / 4335 / 27 | 22 / -12.9 / 2944 / 14 | 44 / -6.3 / 3531 / 34 |
| JH onset (27) | 21 / -0.5 / 2964 / 30 | 17 / -7.7 / 3685 / 12 | 47 / -5.6 / 3590 / 42 |
| JH coda (9) | 29 / -8.8 / 3882 / 24 | 24 / -11.6 / 2885 / 14 | 43 / -10.0 / 3713 / 30 |

slt (woman, same sentences): CH 52-60 ms, -11 dB, 4.3-4.6 kHz; engine woman before 23 ms, -6 to -9 dB, 3.4-3.9 kHz.

Before: the closure took 55% of a 90 ms segment (closing gesture lead included: 76-83 ms of closure, bdl 26-36),
then 22 ms of weak, low noise: a /t/ with a short release. After the fix the noise lasts as long as bdl's and the
centroid of CH codas moved up 600 Hz; it is still 500-800 Hz under bdl's (the postalveolar source and front cavity
are shared with /sh/, whose centroid is also 600 Hz low: not changed, /sh/ has no errors).

## Fix (`src/phonemes.js` CONS_KNOBS, `src/planner.js`)

New knobs, old value > new: `affrRel` 0.55 > 0.25 (release point in the segment), `affrDur` 1 > 1.3 (duration
factor), `affrGain` 1 > 1.4 (frication gain factor), `affrTail` 0 > 0.02 s (before a vowel the frication runs on
into its onset, as a fricative's does), `affrDeg` 0.88 (unchanged). The old values reproduce the old renders
byte for byte.

Variants (paired against the engine before, 50 sentences, WER points +- bootstrap SE):

| variant | W man clean | W man tel | W woman clean | W woman tel | P man clean | P man tel | P woman clean | P woman tel |
|---|---|---|---|---|---|---|---|---|
| rel 0.25, dur 1.3, gain 1.4, tail 0.02 (taken) | -2.3 +- 1.5 | -2.5 +- 1.3 | -0.3 +- 1.2 | -2.3 +- 1.1 | -2.8 +- 1.1 | -2.5 +- 1.3 | -2.8 +- 1.3 | -3.1 +- 1.4 |
| same, gain 1.0 (level nearest bdl) | -2.3 +- 1.5 | -2.3 +- 1.3 | -0.3 +- 1.1 | -2.0 +- 1.0 | -2.8 +- 1.1 | -1.5 +- 1.1 | -2.3 +- 1.4 | -2.0 +- 1.4 |
| rel 0.2, dur 1.4, gain 1.6, tail 0.02 | -2.3 +- 1.5 | -2.3 +- 0.9 | -1.3 +- 1.3 | -2.5 +- 1.2 | -2.8 +- 0.9 | -2.3 +- 1.1 | -2.8 +- 1.4 | -3.6 +- 1.8 |

The three tie with each other (differences 0-1 point, SE 0.2-1.0); gain 1.4 was taken because it is better on
`tel` for both judges than gain 1.0 (Parakeet +1.0 +- 0.7 to +1.0 +- 1.0 worse at 1.0). It is 3-4 dB louder than
bdl's CH. Only the 13 sentences with an affricate change (26 of 100 clips).

### Result (taken defaults; corpus WER %)

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 22.1 > 19.8 | 28.2 > 25.7 | 25.2 > 24.9 | 33.1 > 30.8 |
| Parakeet-TDT | 11.2 > 8.4 | 20.6 > 18.1 | 18.6 > 15.8 | 26.5 > 23.4 |

Errors (both judges) after: affricates 35 > 7 (CH 6 of 32, JH 1 of 32); stops 77 > 70, stressed vowels 71 > 61
(errors in the same words). `tools/check.mjs` passes (all voices and backends).

### Other voices (old knobs against the new defaults, same method; corpus WER %, B - A +- SE)

| judge | boy clean | boy tel | girl clean | girl tel |
|---|---|---|---|---|
| Whisper small.en | 26.2 > 23.9 (-2.3 +- 0.9) | 36.4 > 35.1 (-1.3 +- 1.0) | 29.8 > 26.7 (-3.1 +- 1.3) | 46.8 > 45.3 (-1.5 +- 1.8) |
| Parakeet-TDT | 22.1 > 20.6 (-1.5 +- 0.9) | 34.1 > 34.4 (+0.3 +- 2.4) | 22.4 > 19.8 (-2.5 +- 1.0) | 44.5 > 41.7 (-2.8 +- 2.2) |

No regression beyond noise (one cell +0.3 +- 2.4).

## Next

Stops are now the largest class (70 both). Measured with `tools/obstruents.py compare` on 250 bdl sentences, the
engine's /t/ burst centroid is 4.8 kHz against 3.7 (tokens 535), /g/ burst 7 dB too loud, /d g/ closures 13-18 dB
quieter than bdl's voiced closures (voice bar), /t/ segments 91 ms against 60. Vowels next: AA heard as AE (12).
