# Geckopeach: level of the hiss sounds and the bursts (2026-12-22)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/
Data, scripts, scores, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/hiss-20261222

## 1. Result

The joint steps of 2026-12-22 made the hiss sounds of all four voices louder than in any real speaker that we measured. New gains put them back.

| voice | setting on master | word errors, live before to new, % | difference, points | UTMOS22 |
|---|---|---|---|---|
| man | R (mean of 7 real men) | 12.1 to 12.7 | +0.68 +- 0.23 | -0.092 +- 0.006 |
| girl | R (mean of 4 real women) | 18.1 to 19.0 | +0.83 +- 0.32 | -0.085 +- 0.009 |
| boy | U (loudest of 4 real women) | 15.9 to 16.6 | +0.71 +- 0.35 | -0.108 +- 0.009 |
| woman | **not changed**: R and U both failed the rule | 13.1 to 14.8 (R), 14.2 (U) | +1.74 +- 0.34 (R), +1.11 +- 0.28 (U) | -0.109, -0.083 |

- **The woman still has the fault**: her hiss sounds and /t k/ bursts are 5 to 14 dB over the loudest real woman, and 9 of 70 sentences clip in the page.
- Each new voice loses some words: 0.7 to 0.8 points. All three losses are more than 2 SE. The rule allows this (less than 1.0 point), because real levels come before fitted levels.
- The loss is larger in telephone sound for the boy and the girl. In clean sound it is +0.3 to +0.9.
- UTMOS22 falls by about 0.1 in all voices: it gives a higher value to these voices with the loud hiss. (Inferred: this is a fault of the measure, because the new levels are those of
  real speakers.) So UTMOS22 cannot find this fault. No person listened to the new voices.

**UPDATE 2026-12-23: the woman is repaired too.** Her glottal pulse was repaired first; then setting U passed the rule on 240 new sentences and is on master. Record: docs/geckopeach-pulse-20261222.md. What this
file says about the woman is the state before that.

**Corrections after the independent check** (20:50 UTC; the full text: `research/hiss-20261222/independent-check.md`; repair: docs/geckopeach-pulse-20261222.md):

1. The /t/ burst is in the real range only as a MEDIAN over all contexts. /t/ before /r/ and /l/ made one pulse of about 1 ms that was 9 to 20 dB too loud, in all four voices.
2. "Largest raw peak 0.90, 0 clipped" (section 5) is for noise seed 7 only. The page uses a random seed for each sentence, so another play can clip.
3. The man has a second click, at /th/ before /r/ ("through"): over a raw peak of 0.957 in 1 of 20 seeds. Before the repair it was 5 of 20, before the joint step 18 of 20.
4. 47 of the 150 test sentences were texts of real recordings that earlier work used as acoustic references. No judge score was made on them before. Without them no verdict changes.
5. The woman's test of R and U was made on top of a cut glottal pulse (47 % of her voiced periods).
6. `tools/check.mjs` did not see the man's old /th/ gain (16 dB too loud) or his old /z/ gain. It does now.

The numbers of the checker (own code, other sentences), +- paired SE:

| what | this record | checker |
|---|---|---|
| man R, girl R, boy U, points | +0.68, +0.83, +0.71 | +0.69 +- 0.23, +0.81 +- 0.33, +0.73 +- 0.35 |
| boy R, woman R, woman U, points | +1.11, +1.74, +1.11 | +1.12 +- 0.38, +1.69 +- 0.34, +1.07 +- 0.29 |
| the same three without the 47 sentences | | +1.04 +- 0.47, +1.68 +- 0.37, +1.12 +- 0.35 |
| /t/ before /r l/, largest 1 ms re the vowels, dB: man, boy, girl | not measured | +5.0, +1.8, +1.1 (real men -9.3 to -6.1, real women -12.1 to -7.8) |
| clipped sentences of 70, random seed: man, boy, girl, woman | 0, 0, 0, 9 (seed 7) | 0, 0, 0, 7 |

## 2. The fault

The recognisers get sound with equal peaks. They do not lose words when /s/ is too loud, so the fits increased it. No check measured the level.

The level is the power of the sound against the neighbouring vowel, in dB (`tools/obstruents.py`; median over the tokens of 100 sentences; +- is the SE over sentences).
The affricates /ch jh/ are new in the tool: the loudest 30 ms.

**Correction to earlier values.** The table that started this work gave /s/ -3.6 dB for the man before the joint step. The voice directly before the joint step had +1.0 dB
(the voice before the change of 2026-12-21 had +0.2 dB). So a part of the fault is older than the joint step: the man's /s/, /ch/ and /th/, and the woman's /s/ and /ch/, were already
louder than all real speakers. The joint step added 3 to 6 dB to the man's /s z sh ch/ and 4 to 10 dB to those of
the woman, boy and girl.

Levels, dB against the vowel (all sounds with SE: `levels/table.md`). "New" is R for the man and the girl, U for the boy; for the woman it is U, which is NOT on master.

| sound | men: mean (range), n = 7 | man: live, new | women: mean (range), n = 4 | woman: live, U | boy: live, new | girl: live, new |
|---|---|---|---|---|---|---|
| s | -9.4 (-15.0 to -1.5) | 3.9, -9.6 | -12.0 (-13.3 to -10.8) | 3.1, -11.0 | 0.4, -10.9 | -3.1, -12.0 |
| z | -7.8 (-11.1 to -3.6) | -0.3, -7.8 | -10.0 (-11.7 to -7.9) | 1.3, -8.0 | -1.8, -8.1 | -7.1, -10.1 |
| sh | -7.8 (-11.9 to -2.9) | -2.9, -7.7 | -8.4 (-11.2 to -5.6) | -0.1, -5.6 | -3.5, -5.8 | -4.8, -8.6 |
| ch | -6.4 (-10.6 to -1.4) | 4.4, -6.3 | -7.0 (-9.4 to -5.4) | 8.5, -5.6 | 3.5, -5.3 | 2.0, -7.2 |
| jh | -4.5 (-7.0 to 0.1) | -0.2, 0.1 | -3.1 (-4.4 to -1.3) | 1.6, -1.2 | -1.3, -1.1 | -4.4, -3.9 |
| f | -21.1 (-29.0 to -16.9) | -21.4, -21.4 | -26.4 (-27.5 to -24.8) | -20.9, -25.0 | -27.4, -27.2 | -26.1, -26.3 |
| th | -22.1 (-26.4 to -17.0) | -5.9, -22.1 | -25.0 (-28.1 to -23.8) | -24.6, -24.6 | -33.7, -32.5 | -35.5, -35.4 |
| t burst (median of all contexts) | -10.5 (-12.9 to -7.9) | -8.3, -8.6 | -11.5 (-11.9 to -10.6) | -4.8, -10.6 | -8.3, -10.8 | -9.4, -11.7 |
| k burst | -14.8 (-17.9 to -11.8) | -12.7, -12.5 | -17.3 (-18.5 to -16.3) | -10.8, -16.1 | -13.4, -16.3 | -15.5, -17.1 |

- Real men: bdl, rms, aew (CMU ARCTIC), p311, p334, p345, p360 (VCTK, other sentences). Real women: slt, clb, lnh, ljm (CMU ARCTIC, the same prompts as the voices).
  One more woman (eey) is not used: her noise floor is only 24 dB under the vowels.
- Boy and girl: we have no child recordings. ASSUMPTION: the range of the four women.
- /zh/: one token for each speaker, so no decision; not changed.

**Where the excess comes from** (one value at a time put back to its value before the joint step; `attrib-man.json` 12 sentences, `attrib-woman.json` 8 sentences). No single value makes it.
Many small moves add up: the general hiss gain (`fricGain`, +1.3 dB on each sound), weaker vowels at the end of the sentence (`effortEnd`, +0.7 to +1.4 dB), the resonance of the front
cavity (`alvPk`, `alvPkDb`: +0.7 to +2.0 dB for /s z/), the area at the teeth (`teethArea`, +0.6 to +1.7 dB), `zGain` (+0.9 to +2.3 dB) and `affrGain` (+1.1 dB, /ch/ of the woman).
Most of these values also shape the spectrum. So the repair does not put them back: it changes only the gain of the sound.

## 3. The repair

Only gains, 5 to 7 values for each voice. Places, spectra, timing and vowel shapes of the joint steps stay. A sound inside the real range keeps its gain. The values were found from the
levels only, before any score.

| voice | values (`adopted.json`) |
|---|---|
| man, R | sGain 0.226, zGain 0.441, CONS.CH.gain 0.375, CONS.TH.gain 0.146, CONS.SH.gain 0.854 |
| girl, R | sGain 0.399, zGain 0.860, CONS.SH.gain 0.995, CONS.CH.gain 0.487, tGain 0.789, kGain 0.765 |
| boy, U | sGain 0.282, zGain 0.617, CONS.SH.gain 1.164, CONS.CH.gain 0.514, CONS.JH.gain 0.995, tGain 0.756, kGain 0.538 |

- The man's /sh/ (-2.9 dB) is at the edge of the range. R moves it to the mean too, because it made crest factors over 19 dB.
- The values are in `adopted.json`; the bake scripts read it. `sh research/hiss-20261222/scripts/bake.sh` (in `geckopeach/`) makes the same files again. Do not edit `src/voice-*.js`.
- 10 rendered sentences of each new voice are the same, sample for sample, as the clips that the judges heard.

## 4. Test

150 CMU ARCTIC prompts that no file of this repository used, four judges, clean and telephone, seed 7. The rule was pushed before the first score: adopt R when it is less than 1.0
point worse than the live voice; else U by the same limit; else nothing. Differences in points of word errors, +- paired SE. A minus sign is better.

| voice, setting | all | clean | telephone | verdict |
|---|---|---|---|---|
| man R | +0.68 +- 0.23 | +0.87 +- 0.31 | +0.49 +- 0.30 | adopted |
| girl R | +0.83 +- 0.32 | +0.41 +- 0.36 | +1.24 +- 0.50 | adopted |
| boy R | +1.11 +- 0.37 | +0.77 +- 0.61 | +1.46 +- 0.45 | failed |
| boy U | +0.71 +- 0.35 | +0.34 +- 0.56 | +1.08 +- 0.46 | adopted |
| woman R | +1.74 +- 0.34 | +0.73 +- 0.38 | +2.74 +- 0.50 | failed |
| woman U | +1.11 +- 0.28 | +0.75 +- 0.39 | +1.48 +- 0.45 | failed |

The verdicts of boy R (+1.11), woman U (+1.11), girl R (+0.83) and boy U (+0.71) are nearer to the limit than one SE. With other sentences each can change.

**Which sounds carry the woman's loss** (the same 150 sentences, U for one group of sounds only, minus live):

| group | all | clean | telephone | UTMOS22 |
|---|---|---|---|---|
| sibilants and affricates /s z sh ch jh/ | +0.82 +- 0.25 | +0.39 +- 0.28 | +1.24 +- 0.42 | -0.063 +- 0.008 |
| bursts /t k/ | +0.11 +- 0.24 | +0.37 +- 0.32 | -0.16 +- 0.33 | -0.020 +- 0.005 |
| /f/ and the interaction (U minus the two groups, not run) | +0.18 | -0.01 | +0.40 | |

The sibilants and affricates carry the loss, in telephone sound. (Inferred: the telephone filter stops at 3.4 kHz and removes most of an /s/. The loud /s/ gave the recognisers a part that
stays. A real voice does not have that part.) The first group alone is less than 1.0 point worse, but this is an ablation on the same sentences after two failed settings, so it is not adopted.
It also does not repair the peaks: 5 of 150 sentences stay over 19 dB, and 2 of 70 clip (/t/ before /r/), because the bursts stay loud (all five peaks over 19 dB are at /t/ before /r/).

**Equal loudness (for information, not in the rule).** Moonshine and UTMOS22 with equal power of the vowels in place of equal peaks, R minus live. (The other three judges normalise the level
themselves.) The losses do not go away, so they do not come from the peak normalisation of the clips.

| voice | Moonshine clean | Moonshine telephone | UTMOS22 |
|---|---|---|---|
| man | +0.63 +- 1.03 | +0.63 +- 0.70 | -0.090 +- 0.006 |
| woman | +2.52 +- 0.95 | +4.18 +- 1.17 | -0.108 +- 0.009 |
| boy | +0.32 +- 1.00 | +2.52 +- 1.33 | -0.142 +- 0.011 |
| girl | +1.18 +- 1.01 | +4.89 +- 1.49 | -0.084 +- 0.009 |

## 5. Peaks and clipping

All numbers of this section are for noise seed 7. The page uses a random seed (correction 2).

The page's own chain in Chromium (gain 1.2, limiter at -3 dB), the 70 sentences of `research/voices-20261222/sentences.json`. Safari was not tested.

| voice | live before: largest raw peak, clipped sentences | new: largest raw peak, clipped sentences | crest factor over 19 dB, of 100 other prompts: before, new |
|---|---|---|---|
| man | 1.03, 2 | 0.90, 0 | 10, 0 |
| girl | 0.94, 0 | 0.94, 0 | 0, 0 |
| boy | 0.83, 0 | 0.76, 0 | 0, 0 |
| woman | 1.80, **9** (not changed) | U, not on master: 0.87, 0 | 24, 0 |

More sentences, the 150 of the test, new voices in the page's chain: boy 0 clipped, girl 0 clipped, man **1 of 150** (8 samples, 0.17 ms). That is a different fault, and the live voice had it
too: one click of 0.5 ms, raw peak 1.23, where a /t/ goes into a /b/ ("first believe"). It depends on the noise seed (seed 7: click;
seeds 1, 2, 3: none). Not repaired. Over these 150 sentences the raw peak at /ch jh/ and /t/ before /r/ is 0.76 or lower in the three new voices (before: 1.20 in the man; the woman, not
changed: 1.61). Data: `peaks150.json`, `clip150.json`.

`tools/check.mjs` has a new check, "hiss" (ten sentences for each voice): the level of /s sh ch/ and of the /t k/ bursts inside the real range +- 3 dB, raw peak under 0.95, crest factor under
19 dB. The smallest raw peak that clipped in 840 sentences was 0.957. The voices of commit 28b6b0b30 fail it. The woman prints FAULT (known), not FAIL, until she gets new gains.

## 6. Clips

https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/hiss-20261222/clips : six sentences with /s sh ch/ for the man, boy and girl, `<voice>-<1..6>-before.mp3` and
`-after.mp3`. A pair has one common gain, so the vowels are equally loud. The woman has a pair too, but her "after" is setting U, which is NOT on master (`woman-U-...`).
Example: https://danbri.github.io/glitchcan-minigam/geckopeach/research/hiss-20261222/clips/man-1-before.mp3 and
https://danbri.github.io/glitchcan-minigam/geckopeach/research/hiss-20261222/clips/man-1-after.mp3

## 7. Open

1. **The woman.** DONE on 2026-12-23 (docs/geckopeach-pulse-20261222.md). The text of 2026-12-22: Setting U needs a decision: it costs 1.1 +- 0.3 points and removes all clipping and the loud hiss. To use it, put `U` of `set-woman.json` into `adopted.json` as `woman`, run
   `bake.sh`, and remove `woman` from KNOWN in `check.mjs`. The other way: fit her other consonant values again with the hiss levels fixed. Any new test needs new sentences
   (476 of the 626 prompts are still free).
2. Too weak and not changed: /v/ and /p/ in all voices (2 to 10 dB under the range), /dh/ of the woman, boy and girl, /th/ of the boy and girl.
3. Still too loud: the aspiration of /k/ (woman, boy, girl: 3 to 6 dB over the loudest woman), which shares its gain with /h/; the burst window of /g/ (all voices) and of /b/
   (woman, boy, girl), which the voicing fills.
4. The click at /t/ into /b/ (section 5).
5. Not done: a listening test, Safari, the voice `man168`, real children, other noise seeds in the score test.
