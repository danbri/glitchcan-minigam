# Reference values from more real men (2026-12-22)

Status: **plan, written and pushed before any value was read.** The results are added below the plan when they exist.
Record at the end: docs/geckopeach-men-20261222.md. Nothing in `geckopeach/src` or `geckopeach/data` changes. No voice is adopted.

## 1. Questions

1. For which acoustic measures is the live man voice outside the range of all real men that we measure?
2. Are the "faults" of the earlier records (table in section 6) real faults, or only a difference to one man (bdl)?
3. Which physical targets, with their spread between men, can a later fit use?

## 2. Speakers

Codes are the corpus codes. No recording is committed. The reference group is seven US men:

| code | corpus | region in the corpus data | use |
|---|---|---|---|
| bdl, rms, aew | CMU ARCTIC (16 kHz, studio) | US | reference |
| p311, p334, p345, p360 | VCTK 0.92 (48 kHz, two microphones; mic2 is the main one) | US: Iowa, Illinois, Florida, New Jersey | reference |
| jmk | CMU ARCTIC | Canada | NOT in the reference: a held-out real man, to test the rule |

rxr of CMU ARCTIC is not used: his accent is not clear (one secondary source says Dutch). Licences: CMU ARCTIC has a free licence that permits
use, copy, change and distribution with the notice (Copyright 2003 Carnegie Mellon University; copy on the Hub: MikhailT/cmu-arctic, card says
MIT). VCTK is CC BY 4.0 (Yamagishi, Veaux, MacDonald, University of Edinburgh; copy: sanchit-gandhi/vctk).

100 sentences for each speaker: the first ones with 6 or more words, all in the engine's lexicon. ARCTIC speakers and the engine have the SAME
sentences. The VCTK speakers read newspaper sentences (their texts are different). No Harvard sentence is used.

## 3. Engine conditions

All: 48 kHz render, the engine's own timing and pitch, then the same path to 16 kHz as VCTK.

| name | what |
|---|---|
| man | live man voice, ARCTIC sentences (main condition) |
| man168 | the test voice with the longer tract, same sentences |
| old | the man of master 92546e23 (2026-12-20), same sentences; shows if the repairs moved a measure to or from real men |
| manV | live man, 100 sentences of the VCTK texts (text check) |
| manF | live man at rate 1.35, same ARCTIC sentences (rate check). Added after the alignment and before any value of section 4 was read: the engine's median phone is 110 ms, the men's 60 to 90 ms, and rate changes transitions |

## 4. The same code on both sides

- Phone times: PocketSphinx forced alignment with the engine's own pronunciations (as `tools/ceiling-ref.py`), ALSO for the engine. The planner's times are only a
  check of the aligner's bias.
- Burg formants (Praat, 5 formants to 5000 Hz, 25 ms); check with 4700 and 5300 Hz. Tract length from the formant spacing; the engine's known length (15.8 and 16.8 cm)
  calibrates this estimate.
- Releases, closures and voice onsets are found in the signal, not taken from the aligner.
- Change after the first look at one measure (14:25 UTC, closure durations of bdl, rms, aew and the engine only): the release detector of `tools/obstruents.py` finds
  pulses of the engine's loud voice bar in /b d g/ (closure "24 ms"). `measure.py stops()` uses the level at 1 to 4 kHz in its place, for all speakers and all stops.
- Fricatives: `tools/obstruents.py`; bursts: the same features at the release of `stops()`. Source measures: as `research/source2-20261221/scripts/srcmeasure.py`, plus the correction of H1, H2 and A3 for F1 and F2.

Measure groups: vowel band levels (500 Hz bands, 1 to 6 kHz, re the level below 1 kHz); F1 to F4 for each vowel; tract length; locus slopes and F2 transitions of /b d g p t k
n m/; closure, release, voice onset by place; voice bar; nasal murmur and nasality of the neighbouring vowels; durations; fricative and burst spectra; f0 and source; movement and level in the sentence.

## 5. Decision rule (fixed now)

For a measure: m and s are the mean and the SD (n - 1) over the seven men; e is the engine; d = (e - m) / s. SE of e and of each man: bootstrap
over sentences (300 draws, the same draws for all sets that have the same sentences).

- **Outside**: e is outside the range of all seven men.
- **Fault**: outside, AND |d| > 2.62 (the 95 % limit for ONE new man from the same population: t(6) = 2.447 times sqrt(1 + 1/7)), AND the distance to the nearest man
  is more than 2 SE of that difference.
- **Robust fault**: a fault that has the same sign and stays outside the range (a) in manV and (b), for level and spectrum measures, also when VCTK mic1 replaces mic2.
- **Difference to one man**: an earlier record calls it a fault against bdl, but the engine is inside the range of the seven men.
- **Not decided**: outside, but not a fault by the rule; or fewer than 5 tokens in the engine or in three or more men.

A real man is also sometimes outside: one new man is outside the range of seven others in 25 % of the measures by chance (2 of 8). So the count of flags means nothing alone.
The control: apply the same rule to each of the seven men against the other six (limit 2.78) and to jmk against the seven. The engine must have clearly more
flags than these men. The measures are correlated, so no single p value is given for the count.

A fault by this rule says "not like a real man". It does not say that listeners hear it or that a repair gains words. No judge runs in this task.

## 6. Earlier "faults" to test (fixed now)

| no. | named fault (value of the earlier record) | measure here |
|---|---|---|
| 1 | 3 to 3.5 kHz too weak (-22 dB re bdl; live man -19) | vowel band level 3-3.5 kHz |
| 2 | F4 too high (3.7 to 4.5 kHz, bdl 3.26 to 3.46) | F4 for each vowel, mean F4 |
| 3 | velar transitions small and short | F2 distance to the middle after /g/ and /k/ |
| 4 | no coronal locus (/n/ 0.93, /d/ 0.83; bdl 0.5) | locus slopes |
| 5 | voiced closures too loud (/b/ -26 dB, bdl -39) and closures too long | voice bar, closure level, closure duration |
| 6 | spectral tilt: H1-H2 +3.8 dB, bdl -3.5 | H1-H2, H1*-H2*, H1-A3, vowel slope |
| 7 | 2 to 5 kHz too periodic | HNR of the 2-5 kHz band |
| 8 | /s/ 12 dB too loud, /th/ too loud, /t/ burst too bright | level and centre of gravity |
| 9 | /k/ voice onset too short | voice onset time |
| 10 | velum shuts late after a nasal | nasality of the vowel after a nasal |
| 11 | /m/ and /n/ murmurs too alike at 1 to 1.3 kHz | /m/ minus /n/ |
| 12 | vowel levels too equal, no level fall in the sentence | SD of the vowel level, fall |
| 13 | formant contrast at 500 to 1000 Hz too small | spectral contrast |
| 14 | formants stand still in long vowels | F2 speed in vowels of 110 ms or more |
