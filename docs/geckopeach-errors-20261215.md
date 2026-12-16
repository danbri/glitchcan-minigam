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

## Stops (2026-12-15, second pass)

Engine before: master `a729fa7d` (affricate fix in). Same 50 sentences, judges, conditions and scoring as above.
Tools: `tools/errors/stops.py` (`classes`: the stop rows of `errors.json` by stop, position, cluster, stress,
confusion; `measure`: per stop x onset/coda x stress on recordings and renders; `bars`: /b d g/ closure spectrum;
`bursts`: burst spectra from `tools/obstruents.py measure`, by context). Reference: CMU ARCTIC bdl, all 250
sentences (`tools/ceiling-ref.py`, PocketSphinx phone times), the engine man on the same text (`tools/obstruents.mjs`);
CMU ARCTIC slt (78 sentences) for the woman's voice bar.

### Stop errors before (both judges, 70 of 964)

| stop | n | both | | position | n | both |
|---|---|---|---|---|---|---|
| D | 212 | 22 | | D coda | 172 | 20 |
| P | 136 | 14 | | P onset | 80 | 9 |
| K | 184 | 12 | | T coda | 152 | 8 |
| T | 288 | 9 | | K coda | 92 | 7 |
| G | 48 | 7 | | G onset | 36 | 7 |
| B | 96 | 6 | | B onset | 96 | 6 |

Coda clusters 25 (of 292), onset singles 17 (328), coda singles 15 (192), onset clusters 13 (152); word-final codas
36 of 392. Stressed codas 37, stressed onsets 28, all unstressed 5. Confusions: place 17, voicing 14, types differ 11,
deletion 9, deletion by one judge 9, manner 5. Heard as (Parakeet): P>T 8, D>T 5, K>P 5, P>K 4, T>D 4, K>G 4, D>N 4.
Words: wide > white/light, gnawed > not, reared and > ridden, oiled/failed/hailed/rained (/ld nd/ codas), spot > stop
(4), punch > tunch/kunch, kick and keeps > p-, books > w-, glue > blue, colt and coat > cold/code.

The worst sub-class is the coda /d/ (20 of 172): voicing, deletion and manner (D>N).

### Measured against bdl (medians; engine before > after; "voice bar" = 60-400 Hz in the middle of the closure re the
vowel's same band; "voiced" = share of 20 ms closure frames that are periodic)

| | bdl | engine before | engine after |
|---|---|---|---|
| /d/ coda stressed (179): voice bar dB, voiced, release rise dB | -5.4, 1.00, 17.6 | -17.8, 1.00, 27.6 | -8.5, 1.00, 18.3 |
| /d/ onset stressed (59): silent closure ms, voice bar, voiced | 20, -11.9, 0.75 | 55, -21.6, 0.46 | 8, -12.2, 1.00 |
| /g/ onset stressed (66) | 18, -13.0, 0.83 | 51, -18.8, 0.44 | 4, -8.0, 1.00 |
| /g/ coda stressed (20) | 7, -4.6, 1.00 | 54, -20.7, 0.43 | 8, -10.8, 1.00 |
| /b/ onset stressed (95) | 28, -15.6, 0.69 | 14, -17.5, 0.69 | 3, -8.3, 1.00 |

Voice bar spectrum, /d/ closures (dB re the vowel; 0-200, 200-400, 400-700, 700-1000, 1000-1500 Hz): bdl -15, -14,
-34, -52, -57; before -23, -28, -38, -46, -51; after -13, -22, -40, -58, -61. slt /d/: -11, -16, -31, -44, -48;
woman after -13, -14, -31, -54, -60.

Two faults: (1) the closure sealed the tract, oral pressure rose to lung pressure in 45 ms (`fillTau`) and voicing
stopped: half of a stressed /d g/ closure was silent, a /t k/ cue. Speakers keep voicing by enlarging the cavity.
(2) The voice bar (glottal source through the walls, one pole at 250 Hz) was 8-12 dB weak below 400 Hz and 6-15 dB
strong at 0.7-1.5 kHz. Raising its level alone (wall gain 0.4, `A` below) put a murmur in the closure that both
judges heard as a nasal (D>N 9 and 12, B>M 5 and 5). The tissue low-pass is steep: six poles at 450 Hz fit bdl.

Voiceless bursts (500 Hz bins re the vowel, `stops.py bursts`): /p/ 1-7 kHz 4-12 dB over bdl in every context; /t/
2.5-7 kHz 6-12 dB over (through the /s/ peak); front /k/ 2.5-5 kHz 8-15 dB under, back /k/ 2.5-4 kHz 8-18 under and
4.5-5.5 kHz 6-9 over. VOT (onset, stressed): /p/ 42 ms (bdl 29), /t/ 32 (42), /k/ 50 (52).

### Fix (`src/phonemes.js` CONS_KNOBS, `src/planner.js`, `src/tract-core.js`, `src/formant.js`, `src/engine.js`,
`src/voices.js`)

- `vStopExpand` 0 > 0.6: in a /b d g/ closure the oral pressure is capped at 0.4 of lung pressure (a new source
  control `expand`, set at the closure and cleared at the release; both backends).
- `wallPoles` 1 > 6, `wallHz` 250 > 450, `wallGain` 0.1 > 0.25: the voice bar low-pass. Woman `wall` 4 > 1.6 (slt).
- `pGain` 1 > 0.4: /p/ release noise and transient (bdl /p/ bursts; the spectrum shape already matched).
- Knobs added at their old values (tried, not taken): `alvStopPkDb` 12, `alvStopLp` 20000 (/t d/ release noise),
  `velFrontPk/PkDb/Lp` 2800/3/4500 (/k g/ next to a front vowel).

The old values give byte-identical renders (checked on all 100 clips).

### Variants (B - A in WER points against the engine before, paired bootstrap SE; stop errors both judges)

| variant | W man clean | W man tel | W woman clean | W woman tel | P man clean | P man tel | P woman clean | P woman tel | stops |
|---|---|---|---|---|---|---|---|---|---|
| A: expand 0.6, wall 0.4 (1 pole) | +2.8 +- 1.8 | +0.0 +- 1.8 | -2.0 +- 2.4 | +7.1 +- 1.9 | +4.1 +- 1.2 | +3.8 +- 2.1 | +4.8 +- 2.4 | +8.1 +- 2.6 | 100 |
| S: bursts only (pGain 0.4, /t/ 5 dB 4 kHz, /k/ 3.2 kHz) | +2.3 +- 1.8 | +0.8 +- 0.5 | +1.3 +- 1.8 | -0.5 +- 1.7 | +0.5 +- 1.5 | -0.3 +- 1.4 | +1.5 +- 1.1 | +0.3 +- 1.5 | 77 |
| C: B + S | +0.3 +- 1.9 | +0.0 +- 1.2 | +0.0 +- 2.4 | +0.0 +- 2.4 | -0.8 +- 1.0 | -2.0 +- 1.5 | -1.5 +- 1.8 | -2.5 +- 2.1 | 59 |
| B: expand 0.6, voice bar 6 poles 450 Hz 0.25 | +0.0 +- 1.8 | -0.5 +- 1.5 | -0.8 +- 2.4 | +1.5 +- 1.6 | -1.3 +- 1.2 | -2.5 +- 0.9 | +0.3 +- 1.7 | -3.6 +- 1.8 | 51 |
| D: B + pGain 0.4 | -0.8 +- 1.8 | -1.5 +- 1.8 | +0.0 +- 2.4 | +1.0 +- 1.9 | -0.8 +- 1.3 | -2.3 +- 0.9 | -1.0 +- 1.7 | -2.3 +- 2.0 | 51 |
| E: D + woman wall 1.6 (taken) | -0.8 +- 1.8 | -1.5 +- 1.8 | +0.8 +- 2.3 | -2.8 +- 2.4 | -0.8 +- 1.3 | -2.3 +- 0.9 | +0.0 +- 1.7 | -3.8 +- 2.5 | 48 |

The /k/ burst change (in S and C) moved front /k/ towards bdl's spectrum but made it heard as /p/ more often (K onset
5 > 10 in C): not taken. E against D, woman: Whisper tel -3.8 +- 1.8, clean +0.8 +- 1.0; Parakeet tel -1.5 +- 2.2,
clean +1.0 +- 1.1.

### Result (taken defaults; corpus WER %)

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 19.8 > 19.1 | 25.7 > 24.2 | 24.9 > 25.7 | 30.8 > 28.0 |
| Parakeet-TDT | 8.4 > 7.6 | 18.1 > 15.8 | 15.8 > 15.8 | 23.4 > 19.6 |

Stop errors (both judges) 70 > 48: D 22 > 15, P 14 > 12, K 12 > 9, T 9 > 6, G 7 > 4, B 6 > 2; D coda 20 > 14, G onset
7 > 4, B onset 6 > 2, P onset 9 > 6; onset singles 17 > 6, coda clusters 25 > 16; woman tel 28 > 15, man tel 18 > 11.
Confusions: voicing 14 > 9, types differ 11 > 4, manner 5 > 1, place 17 > 15, deletion 9 > 11. Other classes (both):
stressed vowels 61 > 58, fricatives 23 > 27, glides 18 > 18, liquids 14 > 12, unstressed vowels 14 > 11, affricates
7 > 7, nasals 4 > 3. `tools/check.mjs` passes.

### Other voices (old knobs against the new defaults; corpus WER %, B - A +- SE)

| judge | boy clean | boy tel | girl clean | girl tel |
|---|---|---|---|---|
| Whisper small.en | 23.9 > 26.2 (+2.3 +- 1.7) | 35.1 > 37.2 (+2.0 +- 1.8) | 26.7 > 25.4 (-1.3 +- 1.7) | 45.3 > 42.2 (-3.1 +- 2.6) |
| Parakeet-TDT | 20.6 > 18.3 (-2.3 +- 1.4) | 34.4 > 31.6 (-2.8 +- 2.3) | 19.8 > 18.6 (-1.3 +- 1.2) | 41.7 > 36.4 (-5.3 +- 1.9) |

Boy on Whisper is 2 points worse in both conditions (1.1-1.4 SE: inside noise, but both cells the same way), better on
Parakeet. The boy and girl voice bars (`wall` 1, no recordings) are unmeasured.

### Combined with the stressed-vowel fix (`caaaffec`, landed in parallel)

The stop fix was judged on `a729fa7d`; master `00770818` has both. Vowel fix alone (`caaaffec`) > both (corpus WER %,
B - A +- SE): Whisper man clean 19.8 > 17.8 (-2.0 +- 1.9), man tel 24.4 > 25.4 (+1.0 +- 1.4), woman clean 22.4 > 25.2
(+2.8 +- 1.4), woman tel 28.2 > 30.5 (+2.3 +- 1.7); Parakeet man 7.9 > 7.1 (-0.8 +- 1.4), 16.8 > 15.8 (-1.0 +- 1.4),
woman 14.8 > 14.0 (-0.8 +- 1.8), 22.9 > 19.6 (-3.3 +- 1.9). Stop errors (both) 67 > 46, stressed vowels 37 > 36.
Against `a729fa7d` both fixes together: Whisper -2.0, -0.3, +0.3, -0.3; Parakeet -1.3, -2.3, -1.8, -3.8. The woman's
Whisper cells (2 SE on clean) lose what the vowel fix gained there: changed words are spread ("bent hook" > "bend took",
"punch" > "corn", "smooth" > "small"); not traced. Open.

### Still open

Place: P>T (spot 4, punch) and K>P (kick, keeps, catch) remain (place 15). /t d/ bursts are still 6-12 dB too
bright at 4-7 kHz (the measured fix was neutral to worse for the judges); /p/ VOT 42 ms against bdl's 29 (VOT_PLACE
labial 0.7); /d/ coda deletions in /nd ld/ ("and", "rained", "oiled") are partly word-level errors. The engine's
stop segments are longer than bdl's (/t/ onset 127 ms against 70; the vowels are 1.75 times longer too: rate).

### Bisecting the stop fix on top of the vowel fix (2026-12-15, partial)

The renders were made with old stop knobs plus woman `wall` 4. They are byte-identical to `caaaffec` (150 clips: woman, boy, girl). Folder `A` is caaaffec and folder `M` is master. Corpus WER, B - A ± paired SE, clean / tel:

| judge | woman | boy | girl |
|---|---|---|---|
| Whisper small.en | +2.8 ±1.4 / +2.3 ±1.7 | -2.0 ±2.4 / -1.5 ±1.6 | -0.8 ±1.2 / +0.0 ±2.6 |
| Parakeet-TDT | -0.8 ±1.8 / -3.3 ±1.9 | -2.0 ±1.8 / -0.8 ±2.0 | +0.3 ±1.7 / -4.8 ±2.1 |

The boy's "+2.3 on Whisper" was measured against `a729fa7d`. It does not occur against caaaffec. The woman's Whisper loss occurs again.

Parakeet, master with one part set back to its old value (woman clean / tel; boy clean / tel):

| change | woman | boy |
|---|---|---|
| old voice bar (1 pole, 250 Hz, 0.1, woman wall 4) | +4.1 ±2.1 / +7.6 ±2.8 | +0.3 / +2.3 ±1.5 |
| woman wall 4 | +2.0 ±1.6 / +0.5 | – |
| pGain 1 | +1.0 / +1.3 | +0.5 / +2.0 |
| vStopExpand 0 | +0.3 / +0.3 | +0.8 / -0.8 |
| woman wall 1.0, boy 0.6 | +0.5 / +1.8 | +1.0 / +0.5 |
| woman wall 2.4, boy 1.6 | +1.5 / +0.5 | -1.3 ±1.2 / -1.8 ±1.3 |

All parts of the stop fix help Parakeet. The woman's Whisper words that changed are spread across sentences:
- "on the bent hook" became "and the bend took" (clean and tel).
- "punch" became "corn" or "turn".
- "drug store" became "drugstore" (a scoring artefact, 2 errors).

The Whisper bisection (folders Rwall, Rbar, Rexp, Rp, Wlo, Whi) was not finished, so no fix was taken. Open.

## Woman voice bar: four-judge tie-break (2026-12-15)

After the stop fix (00770818), Whisper small.en scored the woman worse and Parakeet scored her better. The cause is her
voice-bar level `wall` (bisect record above). The judges pull in opposite directions, so the decision used all four
harness judges: the setting with the best mean change, with no judge-condition worse by more than 2 SE. Woman, 50
Harvard sentences, change in WER points against master (wall 1.6), ± paired bootstrap SE:

| setting | Whisper clean/tel | Parakeet clean/tel | Moonshine clean/tel | HuBERT clean/tel | mean | rule |
|---|---|---|---|---|---|---|
| wall 4, new filter | −3.3±1.7 / −2.0±1.3 | +2.0±1.6 / +0.5±1.5 | −1.0±1.2 / +1.5±1.7 | −2.3±1.6 / +3.6±1.5 | −0.13 | fail (HuBERT tel) |
| wall 2.4 (boy 1.6) | −0.5±0.3 / −3.3±1.7 | +1.5±0.9 / +0.5±1.4 | +0.8±1.1 / 0.0±1.4 | −2.8±0.9 / −0.5±1.2 | −0.54 | pass |
| old one-pole voice bar | −5.3±2.2 / −4.6±1.4 | +4.1±2.1 / +7.6±2.8 | +2.3±1.7 / +5.9±2.6 | +4.8±1.7 / +2.0±1.6 | +2.10 | fail |

Boy with wall 1.6 (previously the default): Parakeet −1.3±1.2 / −1.8±1.3, Whisper +0.5±0.5 / +0.8±1.5.
Taken: woman `wall` 2.4, boy `wall` 1.6. The gain is small (about half a point on the four-judge mean); its value is that
no judge now prefers the old setting by more than noise. Scorer: `scratchpad/stopbis/score4.py` (not committed; the
same paired SE as `tools/errors/wer.py`, extended to Moonshine and HuBERT).

## Fricatives and glides (2026-12-15/16)

Engine before: master `8ae7cfb2` (stop and stressed-vowel fixes in). Same 50 sentences, judges, conditions and
scoring as above. Reference: CMU ARCTIC bdl and slt (60 sentences each, https://huggingface.co/datasets/MikhailT/cmu-arctic),
the engine on the same text rendered at 48 kHz (`tools/errors/vowel-render.mjs`).

`tools/errors/classes.py` lexicon fault (fixed): the CMUdict entry `u's Y UW1 Z` was loaded under "us" (the
apostrophe was dropped before the real entry `us AH1 S` was read), so every "us" was counted as a /y/ error. Exact
entries now load first. With the fix the base counts are glides 14 (W 10, Y 4) and fricatives 34, not 20 and 32.

### Errors before (both judges)

| class | both | words (heard as) |
|---|---|---|
| Z coda | 11 | breeze came > bridge (Z>JH), maze failed > make/mage, leaves, was, stockings, fires, rosebush (mostly tel) |
| HH onset | 8 | kept him > kept in, bent hook > bend took, next hill > till |
| F onset | 5 | fudge > budge, fall > ball, faced > paced (new after the vowel fix `caaaffec`) |
| S, V, DH | 3, 3, 3 | |
| W | 10 | wide, wire, wheels, well heard with /l/ (W>L) |
| Y | 4 | young, view |

### Causes found (measured)

1. Flash at a fricative-to-obstruent boundary. "breeze came": the /k/ closure came 10-20 ms after the /z/ tip
   release, so the tract opened and a voiced palatal transient (0 dB re the vowel at 2-3.4 kHz) sat between them:
   heard as /dZ/. "maze failed": the /f/ lip-jet noise was injected at the narrowest area of the whole tract (the
   tongue tip during the /z/ release) with the gain set for radiation outside, 20 dB over the steady /f/ at
   1-3.4 kHz: heard as /k/. Metric (scratch `flash.py`): share of fricative > obstruent boundaries with a flash over
   10 dB in 1-3.4 kHz re the following steady consonant: man 0.37, woman 0.34; bdl 0.13, slt 0.07; with both fixes
   (`lipJet` 1, `contactAfterC` 1) man 0.08, woman 0.08.
2. /y/ too open and short: mid-glide F1 man 396 Hz (bdl 287), woman 486 (slt 370), F2 low; glide length 53-57 ms
   (bdl 70-90). `yBodyDeg` 0.65, `yBodyPlace` 0.76, `glideDur` 1.3, `glideLead` 0.04 give F1/F2 man 294/2182,
   woman 386/2550.
3. /w/: bdl's mid-glide F2 is about 900 Hz, the engine's about 1300. Moved to bdl's value (variants C2, D1, with a
   lower body and rounder lips), /w/ was heard as /l/ everywhere (W errors 10 > 37-39; 22 with a gradual release).
   The engine's /l/ F2 is about 1370 (bdl 905): the judges separate /w/ from /l/ by F2 in this engine, so /w/ cannot
   move until /l/ does. Not changed.
4. Spectra (engine minus real, steady part): man /f/ +5 to +11 dB at 1-5.5 kHz; /v/ +6 to +12 above 2.5 kHz; man
   /s z/ +5 to +7 at 4.5-6 kHz; woman /s z/ +6 to +13 at 1-5 kHz (also `fricLevel` 1.8 in voices.js, not touched);
   man /dh/ noise 10 dB weak; /sh ch/ centroid low. Fit k1 (`shLipLen` 0.14, `paPkDb` -13): man /ch/ centroid
   3952-4145 Hz (bdl 3933-4222), woman 3992-4081 (slt 4071-4412). Fitted spectra (variants C1, D3) were not better
   for the judges: not taken. /h/ length 53 ms (bdl 70): `hDur` 1.3 (E3) gave no clear gain.

### Knobs added (`src/phonemes.js` CONS_KNOBS, `src/planner.js` GESTURE_KNOBS, `src/tract-core.js`)

`lipJet` (lip jet taken at the lips: two orifices in series, pressure share a1^2/(a1^2+a2^2), radiated outside),
`contactAfterC` (a stop or nasal after a fricative of another articulator leads by this times its time to contact,
within `contactShare` of the fricative), `wLipAp wLipLen wBodyPlace wBodyDeg yBodyPlace yBodyDeg glideLead glideDur
glideRelease glideVowelLead`, `fCornerHz fPk fPkDb fLp` (/f/ only), `sibExp`, `shLipLen`, `hDur`, `fGain vGain sGain
zGain`, `alvStopPk` (the /t d/ release peak, was shared with /s z/ through `alvPk`). At their old values the renders
are byte-identical (checked on all 100 clips).

### Variants on `8ae7cfb2` (B - A in WER points, paired bootstrap SE)

| variant | P man clean | P man tel | P woman clean | P woman tel | W man clean | W man tel | W woman clean | W woman tel | fric | glide |
|---|---|---|---|---|---|---|---|---|---|---|
| base | 7.1 | 15.8 | 14.0 | 19.6 | 17.8 | 25.4 | 25.2 | 30.5 | 34 | 14 |
| E1: lipJet, contactAfterC (all places) | +1.0 +- 1.4 | +1.0 +- 1.5 | -1.0 +- 1.3 | -0.5 +- 1.6 | +1.8 +- 1.9 | +1.3 +- 1.8 | -1.5 +- 0.8 | -0.3 +- 1.4 | 29 | 17 |
| E2: E1 + /y/ and glide length | +0.8 +- 1.4 | -0.8 +- 2.0 | -0.3 +- 1.6 | -1.5 +- 2.3 | +3.3 +- 2.8 | +0.5 +- 1.8 | -3.8 +- 1.4 | -2.0 +- 2.1 | 23 | 9 |
| E3: E2 + hDur 1.3 | +1.0 +- 1.5 | -0.8 +- 1.9 | -0.3 +- 1.6 | -1.5 +- 2.4 | +4.1 +- 2.8 | +1.8 +- 1.5 | -4.1 +- 1.5 | -1.5 +- 2.1 | 26 | 8 |
| E4: /y/ and glide length only | +0.8 +- 0.8 | -0.3 +- 1.6 | -0.3 +- 1.4 | -0.3 +- 1.7 | +0.8 +- 1.9 | -0.5 +- 1.5 | -1.5 +- 1.2 | -1.8 +- 1.7 | 28 | 7 |
| E5: E4 + lipJet | -1.0 +- 1.5 | +1.3 +- 1.8 | +1.0 +- 1.8 | -0.5 +- 2.0 | +2.0 +- 1.9 | +0.5 +- 1.3 | -2.0 +- 1.3 | -5.3 +- 1.8 | 23 | 9 |

Also tried and not taken: C1, D3 (fitted /f v s z sh/ spectra), C2, D1 (/w/ at bdl's F2), D2 (`contactAfterC` on all
consonants: liquid errors 7 > 19). The man's Whisper loss in E2 came mostly from sentence 42 ("fast leaves us":
S>T, the /t/ closure made under the /s/ by the same articulator); E6 limits `contactAfterC` to a fricative made by a
different articulator.

E4 classes (both judges): stop 50, stressed vowels 34, fric 28, unstressed vowels 12, liquid 9, affr 8, glide 7
(all W), nasal 5; total 153 against base 162.

Master moved to `ecb614bb` during this work (16 man knobs tuned by the harness, among them `closureLead` 0.02 > 0.04,
which `contactAfterC` competes with). The final choice is judged again on that master (next section).

### On master `7937b9e1` (with `ecb614bb`'s harness knobs; B - A against that master)

| variant | P man clean | P man tel | P woman clean | P woman tel | W man clean | W man tel | W woman clean | W woman tel |
|---|---|---|---|---|---|---|---|---|
| base | 7.6 | 13.7 | 15.3 | 19.8 | 16.8 | 22.6 | 17.3 | 22.9 |
| E6: lipJet 1, contactAfterC 1 (other articulator), /y/ and glide length | -1.0 +- 0.9 | -1.5 +- 1.3 | -3.1 +- 1.7 | -0.8 +- 1.3 | +0.0 +- 1.6 | +0.5 +- 2.4 | +2.0 +- 2.0 | +0.5 +- 1.2 |

Classes (both judges) base > E6: stop 51 > 43, stressed vowels 32 > 29, fric 21 > 21, unstressed vowels 11 > 8, affr
11 > 10, liquid 11 > 10, glide 9 > 8, nasal 8 > 7; total 154 > 136. Whisper's own fricative errors 68 > 86.
The harness knobs alone took the fricatives (both) from 34 to 21.

Boy and girl, E6 against that master (B - A +- SE): Parakeet boy -0.5 +- 1.6 clean, +0.8 +- 1.5 tel, girl +0.5 +- 1.2,
-2.3 +- 1.5; Whisper boy +0.3 +- 1.2, +0.3 +- 1.7, girl +0.8 +- 1.9, -2.3 +- 2.2. No change beyond noise.

Whisper's added fricative misses with E6 are /s z/ codas (woman Z 8 > 13, S 6 > 11; man Z 6 > 10) spread over words
("was" 5 > 10, "makes", "helps", "pass"), and man onset /f/ 2 > 5 (fudge, faced, failed).

E4 (/y/ and glide length only: `yBodyDeg` 0.65, `yBodyPlace` 0.76, `glideDur` 1.3, `glideLead` 0.04) on the same
master, B - A against base: Parakeet man +0.0 +- 1.0 clean, -1.8 +- 1.0 tel, woman -1.8 +- 1.5, -2.8 +- 1.6; Whisper
man +1.5 +- 1.4, -0.3 +- 1.8, woman +1.0 +- 1.7, -1.0 +- 0.9. E6 against E4: Parakeet -1.0, +0.3, -1.3, +2.0 +- 1.3;
Whisper -1.5, +0.8, +1.0, +1.5 +- 1.3 (woman tel worse on both judges).

Glide and fricative errors (both judges): base W 9, Y 0; fric 21 (Z coda 5, HH onset 5, V coda 3). E4: W 10, Y 0;
fric 23 (Z coda 7, HH 6). E6: W 8; fric 21 (F onset 4). On this master the harness knobs already took /y/ to 0 errors.

### Result (taken: E4 as defaults in `src/planner.js` GESTURE_KNOBS; corpus WER %, on master `7937b9e1`)

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Parakeet-TDT | 7.6 > 7.6 (+0.0 +- 1.0) | 13.7 > 12.0 (-1.8 +- 1.0) | 15.3 > 13.5 (-1.8 +- 1.5) | 19.8 > 17.0 (-2.8 +- 1.6) |
| Whisper small.en | 16.8 > 18.3 (+1.5 +- 1.4) | 22.6 > 22.4 (-0.3 +- 1.8) | 17.3 > 18.3 (+1.0 +- 1.7) | 22.9 > 21.9 (-1.0 +- 0.9) |

| judge | boy clean | boy tel | girl clean | girl tel |
|---|---|---|---|---|
| Parakeet-TDT | 16.3 > 16.0 (-0.3 +- 1.6) | 28.5 > 26.7 (-1.8 +- 1.3) | 17.8 > 17.6 (-0.3 +- 1.1) | 31.6 > 32.8 (+1.3 +- 1.3) |
| Whisper small.en | 22.4 > 21.6 (-0.8 +- 0.8) | 33.6 > 33.6 (+0.0 +- 1.6) | 25.4 > 27.2 (+1.8 +- 2.0) | 42.2 > 39.2 (-3.1 +- 2.1) |

Classes (both judges, man and woman) base > taken: stop 51 > 44, stressed vowels 32 > 28, fric 21 > 23, unstressed
vowels 11 > 10, affr 11 > 10, glide 9 > 10 (all /w/), nasal 8 > 8, liquid 11 > 8; total 154 > 141. The new defaults
give renders byte-identical to the E4 renders (100 clips). `lipJet` and `contactAfterC` stay at 0 (E6 above).

### Still open

/w/ heard as /l/ (W 10): needs /l/ F2 lowered towards bdl's 905 Hz first. /z/ codas (7) and /h/ onsets (6, "kept
him" > "kept in"). The flash at fricative > obstruent boundaries (man 37% against bdl 13%) is fixed by `lipJet` and
`contactAfterC` but those cost Whisper /s z/ codas; a narrower rule is untried. /ch/ centroid: `shLipLen` 0.14 with
`paPkDb` -13 matches bdl and slt but was not judged alone on this master.

## Consonants after the plateau: voiced stops, /l/, source position (2026-12-16)

Engine before: master `9f9cc3cf` (E4 of the section above, renders byte-identical to it). Man history on the 30
held-out sentences (Parakeet / Whisper small.en, clean): 9.0 / 19.2 (`dcbfb533`), 9.8 / 19.7 (`ecb614bb`), 9.4 / 21.4
(`8c2faeed`). Method: the 50 Harvard sentences of `tools/errors/` rendered at 48 kHz, four judges (Whisper small.en,
Parakeet-TDT, Moonshine base, HuBERT large) x clean and telephone, UTMOS22; corpus WER per judge-condition, paired
bootstrap SE over sentences (2000 draws), the four-judge rule (best mean change, no cell worse than 2 SE, UTMOS22 not
down by 2 SE). Scripts, knob files, tables and class lists:
`geckopeach/research/consonants-20261216/` (`run.sh`, `runm.sh` man only, `cmp4.py`, `mos.py`, `mscreen.sh`).
Recordings: CMU ARCTIC bdl and slt (the same scratch sets as "Fricatives and glides").

### Causes found (measured)

1. Word-initial /b d g/ had a closure as loud as a nasal murmur and no release. bdl stressed onset /b/: silent part of
   the closure 28 ms, voice bar -15.6 dB re the vowel's 60-400 Hz band, voiced share 0.69, rise at the release 27.6 dB
   in 15 ms; engine 3 ms, -10.3 dB, 1.00, 19.8 dB (`tools/errors/stops.py measure`, 60 ARCTIC sentences). A slow,
   small rise into the vowel is the cue of a sonorant: "books" heard as "rooks", "works", "whips".
2. The voiced release had no burst. The harness's `vStopExpand` 0.8 caps the oral pressure in a /b d g/ closure at
   0.2 of lung pressure, and the transient scales with that pressure (`min(1.5, 1.4 Po)`): in "bind" the 2-8 kHz rise
   at the release was 12 dB under the vowel's own high band. bdl /d/ bursts are -2 to -4 dB re the vowel at 2-6 kHz;
   the engine's -9 to -14.
3. Bursts and release noise were injected at the section next to the narrowest one (`at + 1`). Behind a wide closure
   (the tongue body, bump half-width 0.11 of the tract) that section is still inside the constriction: a velar
   transient came out 10-30 dB under a real one ("A cut.": -53 dB re the loudest frame at the release, -24 dB with the
   source moved forward). ARCTIC /k/ onsets, level re vowel: bdl -16.8 (front) and -15.6 (back), engine -21.9 and
   -20.5, with `srcFront` 0.3 -16.1 and -13.4. Coda /k/ now 8 dB over bdl (-13.2 against -21.4); /g/ hardly moved.
4. /l/ was clear, not dark. Mid-/l/ F2: bdl 926 (V_V), 890 (coda), 966 Hz (onset); engine 1258, 1250, 1398. slt
   1187, 1206, 1251; woman 1460, 1464, 1648. Static target (closed form) F2 1134 Hz, but the tongue modes (OMEGA 32)
   need about 90 ms to reach 80% and the /l/ lasted 57-70 ms (bdl 80-110). A body constriction at 0.5 of the tract
   (`lBodyDeg` 0.8) with lDur 1.4 and lLead 0.04: man 967 / 970 / 997 Hz, F3 2716-2751 (bdl 2739-2864); woman 1154 /
   1161 / 1187.
5. /w/ (lead 2 of the task). With /l/ at bdl's F2, /w/ moved to bdl's mid-glide F1/F2/F3 (lips 0.4 cm, lipLen 0.06,
   body 0.45/0.7, `glideRelease` 0.3; man 791/905 Hz F2, F3 2495-2702) is still heard as /l/ ("swam", "swan", "week",
   "wide" > "light"). First try (F3 2715-2969, higher than bdl's 2512-2645) was worse (W both-judge errors 10 > 22). The
   judges separate this /w/ from this /l/ by more than F1-F3: open.

### Knobs added (defaults that keep the old renders in brackets)

`CONS_KNOBS`: `vBurst` [1] (transient and release noise of /b d g/), `vRel` [0.6], `vRelDur` [0.015],
`vOnsetVoicing` [1] (voicing in a word-initial /b d g/ closure), `vExpandEnd` [0] (end of the cavity expansion before a
voiced release; tried in screening only), `gBurst` [1], `srcFront` [0] (cm^2: a burst or release noise goes to the
first section in front of the closure at least this wide), `srcFrontMax` 12. `GESTURE_KNOBS`: `lBodyDeg` [0],
`lBodyPlace` 0.45, `lLead` [0.01], `lDur` [1], `glideBodyWait` [0] (after /k g/ the body of /l w y/ waits for the
release; the /l/ body always waits when `lBodyDeg` > 0). Per-voice planner knobs: `voices.js` `plan:
{GESTURE_KNOBS: {...}, CONS_KNOBS: {...}}`, set for one `plan()` call and restored (only knobs read by the planner;
`srcFront` is read in tract-core.js at render time and stays global). A knob file applied with Object.assign is
overridden for that voice by its `plan` entry.

### Variants (B - A in WER points against base, 50 sentences; mean over 4 judges x 2 conditions)

| variant | knobs | man mean | woman mean | rule | UTMOS22 man / woman |
|---|---|---|---|---|---|
| LW | /l/ (l3) + first /w/ | +0.95 | +2.45 | fail (HuBERT tel +5.1 man; woman 2 cells) | -0.011 / -0.032 |
| B | vOnsetVoicing 0.5, vBurst 4 | -0.80 | +0.22 | pass; woman UTMOS fail | -0.024 ± 0.013 / -0.043 ± 0.013 |
| L | lBodyDeg 0.8, lBodyPlace 0.5, lDur 1.4, lLead 0.04 | -0.25 | +0.10 | pass; woman UTMOS fail (-0.033 ± 0.016) | +0.001 / -0.033 |
| LW3 | L + /w/ at bdl F1-F3, glideRelease 0.3, glideBodyWait 1 | -0.10 | +1.18 | fail (HuBERT tel +5.1 man) | -0.004 / -0.040 |
| S | srcFront 0.3 | +0.22 | -0.29 | fail (woman Whisper tel +2.3 ± 1.1) | +0.013 ± 0.004 / +0.007 ± 0.004 |
| B5 | srcFront 0.3, vBurst 2 | -0.03 | -0.57 | pass | +0.021 ± 0.008 / +0.016 ± 0.008 |
| M1 (man) | B + L | -0.86 | - | pass | -0.022 ± 0.015 |
| M2 (man) | B + LW3 | +0.16 | - | pass, worse than M1 by +1.0 | -0.028 |
| M3 (man) | B + L + srcFront 0.3 | -0.67 | - | pass | -0.015 ± 0.015 |

UTMOS22 screening only (render + MOS, no judges), mean change man / woman: vBurst 4 -0.015 / -0.032 (± 0.011-0.013);
vOnsetVoicing 0.5 -0.010 / -0.013 (± 0.004); vBurst 2 +0.007 / +0.007; srcFront 0.6 +0.018 / +0.010; vExpandEnd 0.025
+0.008 / +0.006; /l/ without lDur -0.015 woman. So the stronger voiced release and the half-voiced closure cost the woman
naturalness; the /l/ length does too. Measured, not judged: `vBurst` up to 12 and `gBurst` 3 did not raise the ARCTIC
/g/ burst spectrum (the voice bar covers it); `vExpandEnd` 0.02-0.03 raised the /g/ release pressure from 0.43 to 0.71
of lung pressure but not the burst level.

### Taken (defaults now)

Global: `srcFront` 0.3, `vBurst` 2 (B5). Man only (`voices.js` man `plan`): `vOnsetVoicing` 0.5, `vBurst` 4, `lBodyDeg`
0.8, `lBodyPlace` 0.5, `lDur` 1.4, `lLead` 0.04 (with the global srcFront this is M3). The woman, boy and girl render with
B5. Renders are byte-identical to the M3 (man) and B5 (woman) renders that were judged (100 clips). /w/ unchanged.

Four judges, corpus WER %, base > taken (± paired SE of the difference):

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 18.3 > 14.8 (-3.6 ± 1.5) | 22.4 > 19.8 (-2.5 ± 1.9) | 18.3 > 19.3 (+1.0 ± 1.6) | 21.9 > 23.2 (+1.3 ± 1.0) |
| Parakeet-TDT | 7.6 > 6.6 (-1.0 ± 0.8) | 12.0 > 9.4 (-2.5 ± 1.6) | 13.5 > 12.5 (-1.0 ± 1.8) | 17.0 > 15.0 (-2.0 ± 1.7) |
| Moonshine base | 23.2 > 24.2 (+1.0 ± 2.6) | 30.8 > 29.5 (-1.3 ± 2.2) | 28.8 > 26.2 (-2.5 ± 1.8) | 33.8 > 33.3 (-0.5 ± 1.2) |
| HuBERT large | 24.9 > 27.5 (+2.5 ± 1.9) | 26.2 > 28.2 (+2.0 ± 2.1) | 27.2 > 28.0 (+0.8 ± 0.9) | 29.8 > 28.2 (-1.5 ± 1.4) |
| mean | -0.67 | | -0.57 | |
| UTMOS22 | 3.429 > 3.414 (-0.015 ± 0.015) | | 2.995 > 3.011 (+0.016 ± 0.008) | |

The 30 held-out sentences alone (the WER-history set): man Parakeet 9.4 > 8.5, Whisper 21.4 > 16.7 (clean; -4.7 ± 1.3),
tel 13.2 > 9.8 and 24.4 > 23.5; HuBERT clean 26.1 > 29.1 (+3.0 ± 2.7), tel 26.9 > 31.2 (+4.3 ± 2.9). Woman: mean 0.00.
HuBERT (no language model) is the one judge that moves against the man on every variant with the /l/ or /b d g/ change
(within 2 SE each time); its changed words are spread ("cow" > "pow", "cool" > "pool" in one sentence; no single word class).

Error classes (both judges, man + woman, clean + tel), base > taken: stop 44 > 33, stressed vowels 28 > 25, fric 23 >
18, affr 10 > 9, glide 10 > 7, unstressed vowels 10 > 6, nasal 8 > 6, liquid 8 > 7; total 141 > 111. Man alone: stop
17 > 12, fric 12 > 6, stressed vowels 11 > 8, glide 6 > 4, unstressed vowels 4 > 1, affr 4 > 3, liquid 3 > 2, nasal 2
> 1; total 59 > 37.

Boy and girl (they take the global part, B5), Parakeet and Whisper only, old defaults > taken (± SE): Parakeet boy
16.0 > 16.3 (+0.3 ± 2.0) clean, 26.7 > 25.7 (-1.0 ± 1.6) tel, girl 17.6 > 16.0 (-1.5 ± 1.4), 32.8 > 32.3 (-0.5 ± 1.8);
Whisper boy 21.6 > 25.2 (+3.6 ± 1.4) clean, 33.6 > 33.6 tel, girl 27.2 > 23.4 (-3.8 ± 2.4), 39.2 > 39.9 (+0.8 ± 2.0).
The boy's Whisper clean cell is worse by 2.6 SE (not traced; Moonshine and HuBERT not run for the children).

### Combined with the voice source and spectrum work (master `cffbff89`)

The source (`120232ef`) and the spectrum (tract losses, vowels retrained, `b1880c0f`) work landed on master while this was
judged against `9f9cc3cf`. This change was rebased on `cffbff89` and the combined engine judged against it (same 50
sentences, 4 judges, UTMOS22; `research/consonants-20261216/combined-vs-cffbff89*.txt`):

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 16.0 > 15.0 (-1.0 ± 1.7) | 22.9 > 19.8 (-3.1 ± 2.4) | 20.1 > 18.1 (-2.0 ± 1.0) | 23.2 > 23.2 (0.0 ± 1.3) |
| Parakeet-TDT | 7.9 > 6.4 (-1.5 ± 0.9) | 10.4 > 10.9 (+0.5 ± 1.4) | 13.7 > 11.5 (-2.3 ± 1.6) | 15.5 > 15.8 (+0.3 ± 1.5) |
| Moonshine base | 23.9 > 22.4 (-1.5 ± 2.3) | 28.0 > 29.8 (+1.8 ± 1.6) | 25.2 > 26.0 (+0.8 ± 1.1) | 33.3 > 33.6 (+0.3 ± 1.7) |
| HuBERT large | 25.7 > 27.2 (+1.5 ± 1.6) | 26.5 > 28.8 (+2.3 ± 1.4) | 30.5 > 28.8 (-1.8 ± 1.1) | 30.0 > 28.8 (-1.3 ± 1.3) |
| mean, rule | -0.13, pass | | -0.76, pass | |
| UTMOS22 | 3.580 > 3.565 (-0.015 ± 0.014) | | 3.351 > 3.354 (+0.003 ± 0.007) | |

30 held-out sentences: man Parakeet 9.8 > 7.7 clean, 11.1 > 10.7 tel; Whisper 18.4 > 16.2, 26.1 > 20.9; four-judge mean
-0.64; HuBERT tel +3.8 ± 2.0. Woman mean -0.27, Moonshine clean +2.1 ± 1.1 (over 2 SE on this subset only).
On the combined master the man's gain is smaller than on `9f9cc3cf` (-0.13 against -0.67 on 50 sentences); the man's
history numbers on the held-out set (Parakeet / Whisper clean) go 9.8 / 18.4 > 7.7 / 16.2.
Classes (both judges, man + woman), `cffbff89` > combined: stop 44 > 37, stressed vowels 28 > 26, fric 22 > 21, liquid 11
> 7, nasal 9 > 8, glide 9 > 8, unstressed vowels 8 > 4, affr 6 > 9; total 137 > 120.

### Still open

/w/ heard as /l/ once /w/ has bdl's formants (cause not found; not F2 alone, not F3 alone). /g/: "glue" G>B and "hogs"
G>D stay; the velar burst does not rise above the voice bar. /k/ codas are now 8 dB over bdl. The stronger /b d g/
release costs the woman UTMOS22 (so it is the man's only). Boy Whisper clean +3.6 ± 1.4 with B5 (not on the committed
engine: see "/w/ against /l/" below). Next largest classes: stops 33, stressed vowels 25.

## Large-set check of the night's engine commits (2026-12-16)

Record, tables and transcripts: `geckopeach/research/largeset-20261216/README.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/largeset-20261216/README.md); tool
`geckopeach/tools/largeset-eval.py`. 150 Harvard sentences never used for tuning (list 4, lists 7-20), engines
8c2faeed > 86eff23a (voice source) > cffbff89 (tube losses) > 0c86691e (consonants), voices man and woman, judges
Parakeet-TDT, Whisper small.en, Moonshine base, HuBERT large, clean and telephone; corpus WER, paired bootstrap over
sentences (2000 draws).

| voice | change | mean diff, 8 cells (WER points) | worst cell | cells worse > 2 SE | cells better > 2 SE |
|---|---|---|---|---|---|
| man | voice source | +0.00 | Whisper clean +0.77 +- 0.84 | 0 | 0 |
| man | tube losses | -1.27 | Parakeet tel -0.43 +- 0.76 | 0 | 3 |
| man | consonants | -0.08 | Moonshine clean +1.45 +- 1.41 | 0 | 0 |
| woman | voice source | +0.77 | HuBERT clean +2.82 +- 0.87 | 2 | 0 |
| woman | tube losses | -1.53 | Parakeet clean -0.60 +- 0.69 | 0 | 2 |
| woman | consonants | +0.03 | HuBERT tel +0.85 +- 0.78 | 0 | 0 |

- Voice source: no cost for the man (the 30-sentence Parakeet 9.4 > 11.1% is 9.7 > 9.7% here). For the woman a cost
  on clean speech that only the judges with no or a weak language model hear: HuBERT +2.82 +- 0.87, Moonshine
  +3.50 +- 1.28 points (Parakeet +0.68, Whisper +0.09). It fails the four-judge rule. Open: which part of the woman
  change (Rd 2.3, openR 0.2) costs the segments.
- Tube losses: no cost; better by more than 2 SE in 5 cells. It gives back most of the woman's cost (net 8c2faeed >
  master: woman mean -0.72, worst HuBERT clean +1.11 +- 0.85).
- Consonants (1481c400): no cell beyond 1.1 SE on either voice.
- `harness/sentences.py` says HELDOUT2 is lists 4-5; its sentences are list 5 and nine of list 6. List 4 was unused.

## /w/ against /l/: the release, not the formants (2026-12-16)

Engine before: master `d75fae66` (consonants after the plateau, yielding walls). Same method as "Consonants after the plateau": the 50
Harvard sentences at 48 kHz, four judges (Whisper small.en, Parakeet-TDT, Moonshine base, HuBERT large) x clean and
telephone, UTMOS22, paired bootstrap SE over sentences, the four-judge rule. Scripts, knob files, tables and word lists:
`geckopeach/research/w-20261216/` (`wl.py`: the /w l/ trajectory measure; `harv-ann.mjs`: planner phone times for the
Harvard renders; `wwords.py`: each judge's text of the /w/ sentences; `cmp4.py`: the four-judge rule; `scripts/`).

### What the judges heard

On `d75fae66` the /w/ errors were not mostly /l/. Both judges (man + woman, clean + tel): W 7 of 96, with Whisper
alone 21 and Parakeet alone 11. The words: "was" > "must" (sentences 10, 23, 31, 43: W > M), "swan dive" > "small
knife", "wire" > "liar" / "layer" / "mire", "well" > "rail", "week" > "league", "wide" > "light".

### Measured: /w/ and /l/ before a vowel, CMU ARCTIC against the engine

`wl.py` on 150 ARCTIC sentences, the same texts rendered by the engine (bdl: man, slt: woman). Time axis u = 0 at the
middle of the glide, u = 1 at the middle of the next vowel, so the alignment conventions (PocketSphinx on the recordings,
planner times on renders) cancel. Levels in dB re the middle of the vowel; median over tokens common to both sides.

| /w/ before a vowel, after a consonant (n = 75) | u = 0 | 0.2 | 0.4 | 0.6 | 0.8 |
|---|---|---|---|---|---|
| bdl level (dB) | -6.4 | -2.6 | -1.0 | -0.5 | 0.0 |
| engine level, before | -3.5 | -4.0 | -3.3 | -1.6 | -0.3 |
| engine level, ramp | -3.5 | -3.2 | -2.0 | -0.9 | -0.1 |
| bdl 1-3 kHz band | -16.8 | -11.3 | -4.7 | -1.6 | 0.0 |
| engine 1-3 kHz, before | -13.2 | -13.9 | -10.8 | -5.2 | -1.1 |
| engine 1-3 kHz, ramp | -13.1 | -11.8 | -6.8 | -3.2 | -0.8 |
| bdl F1 (Hz) | 357 | 378 | 401 | 426 | 432 |
| engine F1, before | 337 | 318 | 318 | 446 | 523 |
| engine F1, ramp | 338 | 357 | 456 | 493 | 526 |

1. The cause: the old /w/ HELD its constriction to the end of the glide and then released it in one step (lips and body
   at `t1`; the vowel's lip event at the same time). Level, the 1-3 kHz band and F1 stayed at their minimum to u = 0.4
   and then jumped: in "was" F1 308 Hz at u = 0.4, 647 at u = 0.8; 1-3 kHz -20.6 dB to -1.8. A held, closed-sounding
   labial and a fast release is the cue of a nasal (/m/: "was" > "must") or of a lateral release (/l/: "wire" > "liar").
   bdl's /w/ is at its minimum at the glide middle and rises from there (F1 357 > 378 > 401; level -6.4 > -2.6 dB). slt
   the same (level -8.6 > -3.8; F1 394 > 402 > 452); the woman's old /w/ held -4.3 / -3.5 dB and F1 374 / 369 Hz to
   u = 0.4.
2. Formants were not the cue. bdl's /w/ and /l/ have the same F2 at the glide middle (909 and 923 Hz after a consonant);
   F3 (2644 against 2860) and F1 (357 against 403) separate them. The engine had that contrast already (F3 2504 against
   2820, F1 337 against 457). The engine's /w/ F2 is high (1118 Hz; 1145 in "was", bdl 910) because the tongue body is the
   trained UW shape (static F2 992 Hz), so F2 hardly rises into AA/AY ("wire": 1169 to 1248 Hz).
3. Level: the engine's /w/ dip at the glide middle is shallower than the speakers' (man -3.5 dB against -6.4; woman -4.2
   against -8.6). Narrower, longer lips (`wLipAp` 0.25, `wLipLen` 0.16) deepen it to -5.7 dB (1-3 kHz -18.4, bdl -16.8),
   but the judges did not like it (w2 below).
4. Timing in ms: the engine's glide-middle-to-vowel-middle span is 87 ms (bdl 55, slt 45), because its vowels are
   longer (durScale). The speakers' transitions are fast in ms but continuous; the engine's was slow overall and abrupt
   inside.

### Change (physical: the lip and tongue-body release gesture)

`GESTURE_KNOBS.wRamp` 0.07 and `wRelease` 0.5 (`src/planner.js`, `wRampOf`): before a vowel, /w/'s lips and body open in
10 ms steps over 70 ms, starting at the middle of the glide; the following vowel's lip event waits for the end of the
ramp. The articulators (critically damped, OMEGA) smooth the steps. Static /w/ targets unchanged. wRamp 0 gives the old
renders byte for byte. Renders with the new defaults are byte-identical to the judged w1 renders.

### Variants (B - A in WER points against `d75fae66`, 50 sentences)

| variant | knobs | man mean (4 judges x 2) | woman | UTMOS22 man / woman |
|---|---|---|---|---|
| w1 (taken) | wRamp 0.07, wRelease 0.5 | -0.92, pass | -1.40, pass | +0.002 ± 0.004 / +0.005 ± 0.006 |
| w2 | w1 + wLipAp 0.25, wLipLen 0.16 (deeper dip) | +0.38 (Whisper, Parakeet only) | - | +0.004 ± 0.004 |
| w6 | wRamp 0.1, wRelease 0.6 (slower, earlier) | +0.19 (Whisper, Parakeet); against w1 +0.64 | - | -0.001 ± 0.003 |
| w5 | w1 + bdl's F1-F3 (wLipAp 0.35, wLipLen 0.10, wBodyPlace 0.53, wBodyDeg 0.7; static 336/865/2626 Hz) | -0.38 (Whisper, Parakeet); against w1 +0.06 | - | +0.006 ± 0.004 |

With the ramp, /w/ at bdl's formants (w5) is no longer heard as /l/ ("wire" right for Whisper and Parakeet, clean and tel; "well" > "whale", not "rail"), the opposite of
the static-formant test in the section above (W errors 10 > 37 there). It is not better than w1 (Whisper tel +0.5 ±
1.1), so the static targets stay. The tongue-body constriction of the earlier try (place 0.45) raised F3 to 3150 Hz in
context, which is an /l/ cue; place 0.53 keeps F3 at 2680.

### Result: w1 against `d75fae66`

Corpus WER %, 50 sentences, base > taken (± paired SE of the difference):

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 14.5 > 13.7 (-0.8 ± 0.4) | 18.3 > 17.8 (-0.5 ± 0.8) | 19.1 > 18.8 (-0.3 ± 1.0) | 24.2 > 22.9 (-1.3 ± 0.8) |
| Parakeet-TDT | 6.1 > 5.6 (-0.5 ± 0.5) | 8.1 > 8.1 (0.0 ± 0.9) | 12.5 > 10.9 (-1.5 ± 0.9) | 15.8 > 15.3 (-0.5 ± 0.7) |
| Moonshine base | 21.9 > 19.8 (-2.0 ± 1.4) | 26.7 > 25.4 (-1.3 ± 0.8) | 26.2 > 22.4 (-3.8 ± 1.3) | 31.6 > 30.3 (-1.3 ± 1.5) |
| HuBERT large | 26.0 > 24.2 (-1.8 ± 0.9) | 28.0 > 27.5 (-0.5 ± 1.2) | 26.5 > 23.9 (-2.5 ± 1.3) | 27.0 > 27.0 (0.0 ± 0.9) |
| mean, rule | -0.92, pass | | -1.40, pass | |
| UTMOS22 | 3.573 > 3.575 (+0.002 ± 0.004) | | 3.441 > 3.446 (+0.005 ± 0.006) | |

No cell is worse. HuBERT (no language model), which went against every /l/ and /b d g/ change of the section above,
gains here. 30 held-out sentences (the WER-history set): man mean -1.60 (Parakeet clean 8.5 > 7.3, Whisper clean 15.8 >
14.5; HuBERT tel +0.4 ± 1.8 the only cell above 0), woman mean -2.19 (no cell above 0); UTMOS22 -0.001 ± 0.006 and
+0.010 ± 0.007.

Error classes (both judges, man + woman, clean + tel), base > taken: glide 7 > 0 (W 7 > 0; Whisper alone W 21 > 5,
Parakeet 11 > 3), stops 39 > 37, stressed vowels 23 > 20, fric 12 > 11, nasal 11 > 7, liquid 9 > 9, affr 7 > 7,
unstressed vowels 3 > 2; total 111 > 93. Words over all four judges x 2 voices x 2 conditions: "must" for "was" 17 of
64 > 0; "wire" heard as "wire" 1 of 16 > 10 (before: liar 4, mire 3, lier 2, layer 1); "swan dive" is now "this one
knife" (the /s w/ is heard; "dive" > "knife" stays). Still: "well" > "rail" 8 of 16 before and after (W > R).

Boy and girl (Parakeet and Whisper only; no recordings), `d75fae66` > w1: boy Whisper 24.2 > 22.9 (-1.3 ± 0.7) clean,
31.6 > 30.8 (-0.8 ± 0.8) tel, Parakeet 14.2 > 15.5 (+1.3 ± 1.0), 26.0 > 24.4 (-1.5 ± 1.2); girl Whisper 26.5 > 25.2
(-1.3 ± 1.0), 31.6 > 29.3 (-2.3 ± 1.3), Parakeet 15.3 > 15.0 (-0.3 ± 0.4), 25.7 > 26.5 (+0.8 ± 0.7). Mean -0.6 (boy),
-0.8 (girl); no cell worse by 2 SE.

### The boy's Whisper loss of the consonant change (1481c400)

Above: boy Whisper clean 21.6 > 25.2 (+3.6 ± 1.4) with B5 (`srcFront` 0.3, `vBurst` 2), measured on the `9f9cc3cf`
engine. Rendered again with each knob undone (`research/w-20261216/boy-*.txt`; old = srcFront 0, vBurst 1):

| engine | change | Whisper clean | Whisper tel | Parakeet clean | Parakeet tel |
|---|---|---|---|---|---|
| `1481c400` (before the walls) | old > both | 24.2 > 24.4 (+0.3 ± 1.0) | 33.3 > 32.8 (-0.5 ± 0.9) | 15.5 > 13.5 (-2.0 ± 1.5) | 24.2 > 22.9 (-1.3 ± 1.8) |
| `d75fae66` (master) | old > both | 24.4 > 24.2 (-0.3 ± 0.9) | 32.1 > 31.6 (-0.5 ± 1.3) | 15.3 > 14.2 (-1.0 ± 0.9) | 24.2 > 26.0 (+1.8 ± 1.2) |
| `d75fae66` | old > vBurst 2 only | 24.4 > 24.2 (-0.3 ± 0.9) | 32.1 > 31.8 (-0.3 ± 1.2) | 15.3 > 14.2 (-1.0 ± 0.8) | 24.2 > 26.2 (+2.0 ± 1.4) |
| `d75fae66` | old > srcFront 0.3 only | 24.4 > 24.7 (+0.3 ± 0.8) | 32.1 > 31.0 (-1.0 ± 0.6) | 15.3 > 15.0 (-0.3 ± 0.8) | 24.2 > 26.5 (+2.3 ± 1.0, over 2 SE) |

The Whisper clean loss does not occur on the engine that was committed (`1481c400`, with the source and spectrum work)
nor on master: it belonged to the `9f9cc3cf` engine, or it was one cell of about 40 at 2.6 SE by chance. No knob caused
it on the shipped engine, so no boy override was made. On master the boy's Parakeet tel cell is +1.8 ± 1.2 with the
shipped pair (1.5 SE; each knob alone +2.0 and +2.3, so the two are not additive), and the man and woman were not
changed. `srcFront` is read in tract-core.js at render time, so a voices.js `plan` entry cannot undo it for one voice.

## Weak forms of function words (2026-12-16)

Engine before: master `828ef3af` (weak forms off). Same method as "/w/ against /l/": the 50 Harvard sentences at
48 kHz, four judges (Whisper small.en, Parakeet-TDT, Moonshine base, HuBERT large) x clean and telephone, UTMOS22,
paired bootstrap SE over sentences, the four-judge rule (`cmp4.py`); boy and girl with Whisper and Parakeet. Scripts,
knob files, tables and word lists: `geckopeach/research/weak-20261216/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/weak-20261216).

### What the front end did

- CMUdict's first entry is the strong (citation) form: "was" W AA1 Z, "of" AH1 V, "to" T UW1, "for" F AO1 R, "at"
  AE1 T, "them" DH EH1 M. The planner already treats every FUNCTION_WORDS word as unaccented, quieter (`promFunc`) and
  short (`VOWEL_MS` function column), but with stress 1 it does not reduce the vowel (`reduceFuncStressed` 0). So "was"
  had an open AA: F1 701 Hz in the man's renders (woman 827; real bdl about 410).
- A weak-form switch existed (`WEAK` in g2p.js, `{ weakForms: true }`), OFF since 2026-12-15: it cost +5 points of
  telephone WER then (skill, "Front end"), and after the prominence work it was neutral on Whisper alone. Its table
  had no source per entry and included words with no weak form (on AA0 N, by AY0, my AY0, in, it, is, will, would).
  That old table, on the current engine: Parakeet man +1.8 ± 0.9 clean, +3.6 ± 1.4 tel (both worse by more than 2 SE),
  woman +2.5, +3.1 (`wold-vs-base.txt`).

### The table and its source

`WEAK_FORMS.en` in `src/g2p.js` (per language: a table and named conditions; the rule code reads only the fields).
Source: P. Roach, English Phonetics and Phonology, 4th ed. (2009), ch. 12, the list of words with weak forms and the
rules for strong forms; vowels as in Cruttenden, Gimson's Pronunciation of English, 8th ed. (2014), 10.6.3, and Wells,
Longman Pronunciation Dictionary, 3rd ed. (2008). In CMUdict (General American) symbols:

| words | weak form |
|---|---|
| a, an, the | AH0; AH0 N; DH AH0 (DH IY0 before a vowel) |
| and, but, that, than | AH0 N (AH0 N D before a vowel); B AH0 T; DH AH0 T; DH AH0 N |
| his, her, your, him, them, us | HH IH0 Z; HH ER0; Y ER0; HH IH0 M; DH AH0 M; AH0 S |
| at, for, from, of, to, as | AH0 T; F ER0; F R AH0 M; AH0 V; T AH0 (T UW0 before a vowel); AH0 Z |
| some, there | S AH0 M; DH ER0 |
| can, could, have, has, had | K AH0 N; K AH0 D; HH AH0 V; HH AH0 Z; HH AH0 D |
| shall, should, must, do, does | SH AH0 L; SH AH0 D; M AH0 S (M AH0 S T before a vowel); D AH0 (D UW0); D AH0 Z |
| am, are, was, were | AH0 M; ER0; W AH0 Z; W ER0 |

Left out on purpose: he she we you me (Roach's weak forms only shorten /i: u:/; the planner would centralise them, and
bdl does not); h is kept (Roach drops it only inside a phrase, and not always).

### The context rule

A table word takes its weak form unless:
1. it is the last word of its phrase (stranded preposition "what was it for", phrase-final auxiliary "yes it was");
2. it is written in capitals ("it WAS"): contrastive stress;
3. it follows a/an/the ("a can of") or comes before and/or ("to and from");
4. its condition fails (Roach): "that" only as a conjunction or relative (a subject follows), "there" only existential
   (a form of be or a modal follows), "some" not before "of"/"one"/"more"/"other" and not phrase-initial, have/has/had
   only before a past participle or a few adverbs, do/does only before a subject pronoun or "not";
5. it is in `FRONT_KNOBS.weakOff` (measured exclusions, below).

### Variants (B - A in WER points against `828ef3af`, 50 sentences; mean over 4 judges x 2 conditions)

| variant | weakOff | man | woman | UTMOS22 man / woman |
|---|---|---|---|---|
| w1 | (none) | +1.24, FAIL (Moonshine tel +6.1 ± 2.2) | +1.30, FAIL (Parakeet tel +3.1 ± 1.4) | +0.016 ± 0.010 / +0.036 ± 0.016 |
| w2 | to | +0.64, FAIL (Moonshine tel +5.1 ± 2.0) | +0.00 | +0.014 ± 0.009 / +0.039 ± 0.016 |
| w3 | to and | +0.67, FAIL (Moonshine tel +4.1 ± 1.7) | +0.03 | +0.018 ± 0.007 / +0.045 ± 0.014 |
| **w4 (taken)** | to and her for were are your | +0.10, pass | -0.95, pass | +0.019 ± 0.007 / +0.043 ± 0.014 |
| w5 | to and + `VOWEL_KNOBS.erReduce` 0 | +0.25, pass | -0.95, pass | +0.016 ± 0.007 / +0.046 ± 0.014 |
| er0 | weak forms off, `erReduce` 0 | -0.32, pass | -0.10, pass | -0.005 ± 0.003 (drop > 2 SE) / +0.000 ± 0.003 |

Why each exclusion (`w1-funcwords.txt`, `w2-funcwords.txt`, `w4-funcwords.txt`: each judge's errors on each table word):
- "to": weak T AH0 was lost or heard as "the"/"as" ("sheet to the dark" > "sheet as a dark", "helps to pass" > "helps
  the pass"): Parakeet 0 > 7 errors of 28, Whisper 2 > 7 (w1). With "to" strong (T UW1, still unaccented and short; w2), all four
  judges 2 > 1 of 112.
- "and": the source's weak form before a consonant is AH0 N, which drops the /d/ that CMUdict's AH0 N D keeps.
- her, for, were (and are, your): the planner's reduction (`reduceFunc` 0.6 towards the schwa shape) takes the r-colour
  out of a reduced ER: F3 of "her/were/for" 1722-1756 Hz strong, 2315-2399 weak (man; woman 1994-2015 > 2677-2744).
  So the weak forms came out non-rhotic ([hə], [fə], [wə]) in a General American voice; errors 0 > 14 of 80 (all
  judges). `erReduce` 0 keeps the r-colour (w5) but was not better than leaving them strong (w4), and alone (er0) it
  lowers the man's UTMOS22 a little. The knob stays at 1 (unchanged).

### Result: w4 against `828ef3af`

Corpus WER %, 50 sentences, base > taken (± paired SE of the difference):

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 13.7 > 13.7 (0.0 ± 0.5) | 17.8 > 18.6 (+0.8 ± 0.8) | 18.8 > 17.0 (-1.8 ± 0.9) | 22.9 > 22.4 (-0.5 ± 1.1) |
| Parakeet-TDT | 5.6 > 5.6 (0.0 ± 0.4) | 8.1 > 8.4 (+0.3 ± 1.0) | 10.9 > 9.9 (-1.0 ± 0.7) | 15.3 > 15.8 (+0.5 ± 0.8) |
| Moonshine base | 19.8 > 19.1 (-0.8 ± 0.9) | 25.4 > 27.0 (+1.5 ± 1.0) | 22.4 > 19.1 (-3.3 ± 2.1) | 30.3 > 30.3 (0.0 ± 1.4) |
| HuBERT large | 24.2 > 23.2 (-1.0 ± 1.1) | 27.5 > 27.5 (0.0 ± 1.1) | 23.9 > 21.9 (-2.0 ± 1.1) | 27.0 > 27.5 (+0.5 ± 0.8) |
| mean, rule | +0.10, pass | | -0.95, pass | |
| UTMOS22 | 3.575 > 3.594 (+0.019 ± 0.007) | | 3.446 > 3.489 (+0.043 ± 0.014) | |

30 held-out sentences: man -0.37, woman -1.01 (no cell worse by 2 SE); UTMOS22 +0.016 ± 0.007, +0.037 ± 0.018.
Boy and girl (Whisper, Parakeet; `w4-vs-base-boygirl.txt`): boy +0.8 ± 1.1, +2.0 ± 1.7, +1.3 ± 1.5, +1.0 ± 1.7 (mean
+1.27), girl +0.5 ± 1.1, +1.8 ± 1.1, +0.5 ± 1.2, +0.5 ± 1.5 (mean +0.83), no cell worse by 2 SE; UTMOS22 boy 3.158 >
3.206 (+0.048 ± 0.016), girl 3.109 > 3.159 (+0.050 ± 0.013).

Decision: taken, on the mean over man and woman (-0.43; held-out -0.69), no judge-condition cell of any voice worse by
2 SE, and UTMOS22 higher by more than 2 SE for all four voices. The man alone is flat (+0.10), and the children lose
about 1 point on Whisper and Parakeet (not significant); weak forms are taken for the phonetics and the naturalness
score, not for WER. To undo: `FRONT_KNOBS.weakForms` 0 (g2p.js), which renders byte for byte as before.

The woman voice source changed on master while this ran (`d6aa7cb4`: Rd 1.3, openR 0.5). Re-checked on that engine
(Parakeet and Moonshine, `w4-vs-base-woman-d6aa7cb4.txt`): woman -0.5 ± 1.0, +0.3 ± 1.0, -0.8 ± 0.7, -0.5 ± 1.1 (mean
-0.38), UTMOS22 3.473 > 3.514 (+0.041 ± 0.016). Same direction.

Measured effect on the vowels (`fw-vowels.txt`, Praat Burg at 40-60% of the vowel): "was" F1 701 > 542 Hz (man), 827 >
625 (woman); "of" F2 1190 > 1531 (man). Weak vowels are 0.5-1.5 dB quieter than the strong ones. Durations do not change:
the planner's function-word duration column (bdl medians) already had them short.

Error classes (both judges, man + woman, clean + tel), base > taken: stops 37 > 38, stressed vowels 20 > 17, fric 11 >
13, nasal 7 > 8, liquid 9 > 8, affr 7 > 4, unstressed vowels 2 > 2, glide 0 > 0; total 93 > 90. (classes.py takes the
reference phones from CMUdict, so a function word counts as a stressed vowel there.) Table words over all four judges x
2 voices x 2 conditions: "was" 8 > 3 errors of 96, "us" 17 > 14, "the" 15 > 21 and "a" 83 > 88 (mostly a sentence-
initial "A" heard as "The"; the phones of "a" and "the" did not change, so this is context).

### The open "well" > "rail" error

Not caused by function words. Sentence 2 ("...the depth of a well."): "rail" 8 of 16 before and after (w4), `well-sentence2.txt`.
"well" is phrase-final; its /w/ has F2 1063-1160 Hz at its minimum (man; woman 1203-1246), against bdl's /w/ F2 910,
and F3 2400 Hz (no /r/ F3 dip). The high /w/ F2 (the trained UW tongue body, see "/w/ against /l/") is the likely cue;
w5 of that section (bdl's /w/ F1-F3) turned "well" into "whale", not "rail". Open.

## Word-final stops and /l/ (2026-12-16)

Open faults: word-final /k/ (and /t p/) bursts about 8 dB too loud against CMU ARCTIC; "glue" and "hogs" misheard;
"well" heard as "rail". Tools, tables and knob files: `geckopeach/research/coda-20261216/` (README:
https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/coda-20261216/README.md); lesson: the
geckopeach skill, "Word-final stops". Source knobs, losses, walls and the front end were not changed.

### Causes measured (150 ARCTIC sentences per speaker, engine renders of the same texts)

| word-final stop | bdl | engine man | slt | engine woman |
|---|---|---|---|---|
| /t/ before a pause: released, level re vowel | 0 % | 100 %, -6 dB | 36 %, -26 dB | 100 %, -8 dB |
| /d/ before a pause | 5 %, -21 dB | 100 %, -1 dB | 65 %, -15 dB | 100 %, -10 dB |
| /k/ before a pause | 50 %, -30 dB | 100 %, -9 dB | 0 % | 100 %, -16 dB |
| /t/ all: level, 4-8 kHz band re vowel | -16, -4 | -7, +20 | -14, -3 | -7, +17 |
| /p/ all: level | -18 | -27 | -16 | -28 |

1. The excess is phrase-final /t d k/ (15-25 dB) and the alveolar 4-8 kHz band; /p/ is already too weak. The release
   transient and the release jet each carry part of it. A glottalised coda (`CONS_KNOBS.codaGlottal`,
   `codaGlottalEnd`: the glottis closes with the oral closure, the oral pressure reaches only 1 - value of lung
   pressure, held `codaHold` 30 ms past the release command) and a final /b d g/ cavity expansion (`codaExpand`) reach
   ARCTIC's levels (man /t/ before a pause -26 dB, /k/ -28 dB). Not taken (below).
2. A second fault: the release transient fired when the VELUM opened during an oral closure (/d n/ "closed now", /t
   n/): the closure test counted the nasal port. 4-8 kHz 20-35 dB over bdl. `CONS_KNOBS.velumBurst` 0: only the oral
   closure counts (tract-core.js and formant.js).
3. "glue": after /k g/ the dark /l/ took the tongue body at once; the closure slid to the /l/ place and opened 40-60
   ms late with no burst (engine G+L 0.5-2 kHz -35 to -38 dB re vowel, bdl -16). `GESTURE_KNOBS.lVelarGap` 0.02 s:
   release 24 ms after the segment end, G+L -13/-11 dB at 1-3 kHz. The woman's "glue" ("Move", "Blue") is another
   fault: her /g/ voice bar is at the vowel level at 0-0.5 kHz (slt -13.5 dB). Not changed.
4. "well": the judges hear EY (rail, whale, WALE). bdl EH before /l/ in the word has F2 1421 Hz mid-vowel (EH
   elsewhere 1630); the engine had 1751 (bdl's EY before /l/), woman 2022 (slt 1657). `VOWEL_KNOBS.preL` 0.5: IH EH AE
   before /l/ in the same word move half way to the UH shape, tongue body only. Man EH+L F2 1526, F3 2581 (bdl 2752);
   woman 1757, 3038 (slt 3124). With UH's lips as well F3 fell to 2497/2886 and "help" became "earths", "well"
   "whirl". The /w/ before it (F2 1117 Hz against bdl 762) is unchanged.

### Variants (B - A in WER points, 50 Harvard sentences, against master 4521ffca)

| variant | knobs | man mean | woman mean | UTMOS22 man / woman |
|---|---|---|---|---|
| g4 | codaGlottal 0.6, codaGlottalEnd 0.9, codaExpand 0.95, velumBurst 0, codaLabial 0, lVelarGap 0.02 | +0.89 (Whisper, Parakeet) | +0.64 | -0.006 ± 0.004 / -0.012 ± 0.005 (drop > 2 SE) |
| g5 | codaGlottalEnd 0.6, velumBurst 0, codaLabial 0, lVelarGap 0.02, preL 0.5 | +0.25 | -0.03 | -0.002 / +0.000 |
| g6 | g5 without preL | +0.32 | +0.29 | +0.001 / -0.001 |
| g7 | velumBurst 0, lVelarGap 0.02 | -0.06 | -0.00 | +0.003 / -0.000 |
| g8 (taken) | velumBurst 0, lVelarGap 0.02, preL 0.5 | -0.13, pass | -0.32, pass | -0.000 ± 0.003 / +0.001 ± 0.002 |
| g9 | preL 0.5 only | -0.06 (Whisper, Parakeet) | -0.45 | -0.003 / +0.001 |

UTMOS22 ablation of g4 (woman): without codaExpand -0.005, without codaGlottal -0.006, with velumBurst 1 -0.010. The
glottalised codas cost the judges: HuBERT hears "tank" as "tang", "start" as "star", "heat" as "deed"; Whisper "week"
as "league", "parked truck" as "power truck". ARCTIC's weak final stops are real, but the judges (and the context
cues of a 1D tube) need the burst. The knobs stay in the code at 0.

### Result: g8 against master 4521ffca

| judge | man clean | man tel | woman clean | woman tel |
|---|---|---|---|---|
| Whisper small.en | 13.7 > 13.5 (-0.3 ± 0.4) | 17.8 > 17.8 (0.0 ± 0.5) | 19.1 > 18.1 (-1.0 ± 0.8) | 23.2 > 22.1 (-1.0 ± 0.9) |
| Parakeet-TDT | 5.6 > 4.3 (-1.3 ± 1.1) | 8.1 > 8.9 (+0.8 ± 0.8) | 12.2 > 12.0 (-0.3 ± 0.4) | 15.3 > 14.8 (-0.5 ± 0.9) |
| Moonshine base | 19.8 > 19.3 (-0.5 ± 0.5) | 25.4 > 25.7 (+0.3 ± 1.2) | 23.4 > 22.9 (-0.5 ± 0.7) | 30.0 > 30.3 (+0.3 ± 0.6) |
| HuBERT large | 24.2 > 24.4 (+0.3 ± 0.8) | 27.5 > 27.2 (-0.3 ± 0.8) | 23.4 > 24.2 (+0.8 ± 0.7) | 26.2 > 26.0 (-0.3 ± 0.6) |
| mean, rule | -0.13, pass | | -0.32, pass | |
| UTMOS22 | 3.575 > 3.575 (-0.000 ± 0.003) | | 3.473 > 3.474 (+0.001 ± 0.002) | |

30 held-out sentences: man -0.32, woman -0.21, pass; UTMOS22 +0.004 ± 0.003, -0.001 ± 0.003. Boy and girl (Whisper,
Parakeet): boy Whisper 22.9 > 22.9 (0.0 ± 0.6) clean, 30.8 > 29.5 (-1.3 ± 0.7) tel, Parakeet 15.5 > 15.3 (-0.3 ±
0.4), 24.4 > 24.9 (+0.5 ± 0.7); girl Whisper 25.2 > 23.9 (-1.3 ± 0.7), 29.3 > 30.5 (+1.3 ± 1.0), Parakeet 15.0 > 15.0
(0.0 ± 0.4), 26.5 > 27.2 (+0.8 ± 1.2). Mean -0.3 (boy), +0.2 (girl); no cell worse by 2 SE.

Words over 4 judges x 2 voices x 2 conditions, before > after: "well" (sentence 2) rail 9 > 2, well 5 > 5, and now
world/whirl/werl 8 (the vowel is heard as ER: still 2x too long, 160 ms against 60-90 ms in ARCTIC); "glue" 0 > 1
of 16 (blew/blue 13 > 12, move 3 > 3); "hogs" 6 > 6 (odds, hards: no coda knob changed it). Error classes (both
judges, man + woman, clean + tel), before > after: word substitutions Whisper 290 > 281, Parakeet 162 > 157; phones
wrong for both judges: stops 36 > 40 (K 6 > 8, B 3 > 5), liquid 8 > 10, stressed vowels 20 > 20 (EH 1 > 0), fric 14 >
15, glide 2 > 1, nasal 6 > 6, affr 7 > 7; total 96 > 102 (the phone alignment moves errors between classes; the word
counts fell).

Re-check on master 32c27d09 (weak forms on, new woman source), the same three knobs off > on, Whisper and Parakeet:
man -0.19 (Parakeet clean 5.6 > 4.3, -1.3 ± 1.0; Whisper clean +0.3 ± 0.7), woman -0.64 (Whisper clean 17.6 > 15.5,
-2.0 ± 1.3; Parakeet clean +0.3 ± 0.2, the largest loss, 1.5 SE); UTMOS22 +0.002 ± 0.003, +0.001 ± 0.003. Pass.
