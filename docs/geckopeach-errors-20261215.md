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

## Stressed vowels: AA heard as AE, AO before /r/ heard as AA (2026-12-15)

Engine before: master `a729fa7d` (affricate fix in). Same method as above (50 Harvard sentences, man and woman, clean
and tel, both judges). Vowel confusions: `tools/errors/vowels.py <dir>` (after `classes.py`). Formants:
`tools/errors/vowel-render.mjs` (engine renders of the CMU ARCTIC texts at 48 kHz with planner phone times) and
`tools/errors/vowel-formants.py` (Praat Burg, 5 formants, ceiling 5000 Hz man / 5500 Hz woman, F1-F3 at 10-90% of
each vowel; medians of stressed content-word vowels). References: 250 bdl and 250 slt sentences
(`MikhailT/cmu-arctic`, PocketSphinx phone times with our phones, `ceiling-ref.py` reading 450 rows).

### Vowel confusions before (both judges, Whisper's phone; P: Parakeet's when different)

| ref | heard | stress | man | woman | words |
|---|---|---|---|---|---|
| AA | AE | stressed | 6 | 6 | bonds > bands, sock > sack, flop > flap (each in 3-4 of the 4 cells); sharp (wt) |
| IH | AH | unstressed | 3 | 3 | in |
| OY | AY | stressed | 1 | 4 | boy, oiled |
| AO | AA | stressed | 2 | 3 | boards > bars, gnawed > nod, porch |
| AH | AE | unstressed | 0 | 5 | canoe, wagon, crooked |
| IY | EY | stressed | 2 | 2 | well, leaves |
| UW | AO | stressed | 1 | 2 | canoe |
| AA | AH | stressed | 1 | 2 | on, swan, was |
| others | | | 1-2 each | | us (UW > ER), boards (AO > ER), stunned (AH > ER), saw (AO deleted), porch (AO > AH) |

Per vowel (both judges, man / woman): AA 7 / 8 of 144, AO 5 / 7 of 92, AH stressed 4 / 1, UW 2 / 4, IY 2 / 4,
OY 1 / 4 of 12, IH stressed 0 / 4, AE 1 / 2, UH 1 / 2, EH 0 / 1, OW 1 / 0.

### The AA, AE, AO targets against connected speech

The trained targets match Hillenbrand (man AA 753/1311/2541 Hz, AE 588/1919/2593, AO 654/1024/2526), but those are
h-V-d citation vowels. In connected speech (CMU ARCTIC, stressed content words, medians; F1 and F2 at 20/50/80%):

| | n | bdl (man) | engine man before | engine man after | slt (woman) | engine woman before | engine woman after |
|---|---|---|---|---|---|---|---|
| AA, not next to /r l w/: F1 | 41 | 659/721/700 | 715/735/708 | 708/720/724 | 808/898/862 | 851/874/862 | 844/856/870 |
| same: F2 | | 1273/1180/1208 | 1405/1326/1417 | 1363/1254/1244 | 1525/1479/1545 | 1635/1551/1701 | 1606/1474/1458 |
| AO before /r/: F1 | 50 | 448/477/517 | 622/649/654 | 581/574/501 | 503/546/591 | 786/820/830 | 631/624/561 |
| same: F2 | | 778/775/906 | 1122/1056/1207 | 1064/1014/920 | 1040/1065/1151 | 1344/1272/1512 | 1225/1100/1008 |
| AO elsewhere: F1 / F2 | 23 | 659 / 1069 | 644 / 1060 | 646 / 1038 | 784 / 1272 | 816 / 1258 | 796 / 1226 |
| AE: F1 / F2 at 50% | 87 | 677 / 1756 | 589 / 1900 | unchanged | 858 / 1874 | 669 / 2234 | unchanged |

("after" from the first 100 sentences; the "before" columns from all 250; on the same 100 the before values differ by
under 15 Hz.) Durations: the engine's stressed AA AE AO are 240-280 ms, bdl 120-160 (that is `durScale` 2, see
"Weak vowels and diphthongs" in the skill).

Readings:
- The engine's AA F2 was 150 Hz (man) and 70 Hz (woman) above the real speakers at mid-vowel and rose by 90-150 Hz to
  the end, where the real AA stays flat. The rise is the vowel-inherent spectral change (`visc` 1) from the h-V-d 80%
  shape, which holds the /d/ transition: Hillenbrand men AA F2 1304 > 1461 Hz, AO 1020 > 1265, AH 1181 > 1493.
  The planner already makes its own consonant transitions, so for these three vowels it was counted twice.
- AO before /r/ (boards, four, porch, torn, storm: 50 of bdl's 73 stressed AO) is a close, rounded vowel in both
  speakers (bdl 477/775 Hz, F3 falling to 2104), near OW (bdl 497/968), not the open AO of "hawed". The engine played
  the open AO (649/1056), which the judges took for AA (boards > bars).
- The AA tokens heard as AE (bonds, sock, flop) had the same formants as the AA tokens heard right (box, pot, spot,
  hot): the vowel was ambiguous everywhere and the language model chose. The fix is the AA quality, not those words.
- AE F1 is 90 Hz (man) and 190 Hz (woman) under the real speakers' (h-V-d AE is raised before /d/). It causes few
  errors (AE 1 / 2): not changed, open.

### Fix (`src/planner.js`, VOWEL_KNOBS)

- `viscOpen` 0: no 80% shape for AA AO AH (others keep `visc` 1).
- `aaBack` 0.3: a stressed or unstressed AA moves 0.3 of the way to the AO shape (F2 1326 > 1254 Hz man, 1551 > 1474
  woman; F1 changes under 20 Hz).
- `aoR` 1: AO before /r/ takes the OW shape (man F1/F2 at 50%: 649/1056 > 574/1014; woman 820/1272 > 624/1100).
- No retraining: data/vowels.json is unchanged (the targets are right for h-V-d; the error is in connected speech).
  `viscOpen` 1, `aaBack` 0, `aoR` 0 give the old renders byte for byte.

Variants (paired against the engine before, WER points +- bootstrap SE; W Whisper small.en, P Parakeet-TDT):

| variant | W man clean | W man tel | W woman clean | W woman tel | P man clean | P man tel | P woman clean | P woman tel |
|---|---|---|---|---|---|---|---|---|
| viscOpen 0 only | | | | | +1.0 +- 1.2 | -0.5 +- 1.3 | +1.0 +- 1.5 | +2.3 +- 2.0 |
| aaBack 0.5, aoR 1 (visc kept) | +0.3 +- 1.4 | -0.8 +- 1.4 | -2.0 +- 1.4 | -1.8 +- 2.6 | -0.3 +- 1.0 | -2.0 +- 1.7 | +1.0 +- 0.9 | +3.1 +- 1.6 |
| viscOpen 0, aaBack 0.5, aoR 1 | -0.3 +- 1.6 | -1.3 +- 2.1 | -4.1 +- 2.1 | -0.8 +- 2.5 | -0.3 +- 1.6 | -0.5 +- 1.4 | +1.8 +- 1.5 | +3.1 +- 2.0 |
| viscOpen 0, aaBack 0.5, aoR 0.6 | | | | | -0.8 +- 1.5 | -0.5 +- 1.4 | +2.5 +- 1.5 | +3.3 +- 2.0 |
| **viscOpen 0, aaBack 0.3, aoR 1 (taken)** | +0.0 +- 2.0 | -1.3 +- 1.8 | -2.5 +- 2.5 | -2.5 +- 2.6 | -0.5 +- 1.3 | -1.3 +- 1.5 | -1.0 +- 1.3 | -0.5 +- 2.0 |

aaBack 0.5 overshoots the woman (AA F2 1436 Hz against slt 1479) and Parakeet loses 2.5-3.3 points on her with it
("hogs" > "hards"); at 0.3 every cell of both judges is level or better. Each cell alone is within 2 SE: the gain is
the consistency over eight cells and the class counts below, not one significant number.

### Result (taken defaults; corpus WER %)

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 19.8 > 19.8 | 25.7 > 24.4 | 24.9 > 22.4 | 30.8 > 28.2 |
| Parakeet-TDT | 8.4 > 7.9 | 18.1 > 16.8 | 15.8 > 14.8 | 23.4 > 22.9 |

Errors (both judges) by class, before > after: stressed vowels 61 > 37, stops 70 > 67, fricatives 23 > 32, glides
18 > 22, liquids 14 > 17, unstressed vowels 14 > 11, affricates 7 > 9, nasals 4 > 7 (total 211 > 202; the consonant
rises are in other words of changed sentences: a changed word moves the judges' language model). By voice and
condition: man clean 20 > 26, man tel 54 > 45, woman clean 57 > 51, woman tel 80 > 80.

Vowel confusions after: AA > AE 12 > 1 (flop, woman clean), AO > AA 5 > 2; AA errors 7 / 8 > 0 / 5, AO 5 / 7 > 2 / 3
(man / woman); OY > AY 5 > 0 (no OY change: the word "boy" is now heard in its sentence). Left: IH > AH in unstressed
"in" (6), IY > EY (well, leaves: 4), AO > AH (porch, gnawed: 3), UW > AO and UW > ER (canoe, us: 6), AH > AE
unstressed (canoe, crooked: 3).

### Measure at 48 kHz

The same 60 sentences rendered at 16 kHz measure 7-12% low on every formant (AA 668/1148/2272 Hz at mid-vowel
against 720/1263/2555 at 48 kHz; AE F2 1677 against 1897; IY F2 2041 against 2327), as found in "Transitions" (the
16-section minimum makes the man's tract 17.5 cm at 16 kHz). The renders above are 48 kHz; Praat resamples to 16 kHz
for the analysis only, which does not move the formants.

### Other voices (old knobs against the new defaults; corpus WER %, B - A +- SE)

| judge | boy clean | boy tel | girl clean | girl tel |
|---|---|---|---|---|
| Whisper small.en | 23.9 > 25.4 (+1.5 +- 2.4) | 35.1 > 36.6 (+1.5 +- 2.2) | 26.7 > 26.0 (-0.8 +- 1.8) | 45.3 > 43.8 (-1.5 +- 1.7) |
| Parakeet-TDT | 20.6 > 19.8 (-0.8 +- 1.2) | 34.4 > 30.3 (-4.1 +- 2.5) | 19.8 > 20.9 (+1.0 +- 1.7) | 41.7 > 39.2 (-2.5 +- 2.9) |

No regression beyond noise (worst cell +1.5 +- 2.2; the boy's AA and AO were not measured against a child speaker).
`tools/check.mjs` passes.
