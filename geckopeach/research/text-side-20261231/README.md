# The text side: lengths, melody, levels and picture (started 31 December 2026, 00:10 UTC)

Branch `wip/geckospeach-text-side`, from `wip/geckospeach-correction-woman`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

## 1. Question
A sentence goes through this chain: text -> lengths of the sounds and pauses -> melody (pitch) and levels of the vowels -> picture of the sound (network T) -> mouth network -> physical engine. For the woman about 60 % of the loss from text is lost before the engine (R, [record](../correction-woman-20261230/README.md), 22:12 UTC: UTMOS22 0.088 of 0.145, NISQA 0.256 of 0.433). **Which part loses it, and which repair gives a clear part back for new texts, in real time?**

The owner wrote "Ana - pity we dont have a goid female voice yet" and, about the voice, "The intonation/rhythm is good but not so natural yet".

**Know this first (R):** the lengths and the melody of the page come from networks that learned from about 245 real readers (LibriTTS). That was a choice, because the older networks that learned from Kokoro had pauses at places where no reader makes one. The scores here compare with Kokoro. So a lower score can mean "other than Kokoro" and not "less natural". The controls of section 3 test this.

## 2. Persons and texts
- **Woman:** the plain form `body` (no repairs by hand, no correction). Teacher: Kokoro `af_heart`.
- **Man:** `{ reading: 'man', lengths: 'man', chance: 'man', lastValve: true }` with the correction of today. Teacher: Kokoro `am_michael`.
- Kokoro: Apache-2.0, synthetic. No recording of a person.
- **Choice texts:** `v01` to `v24` (`v07` has no plan and is left out). They find the reason and choose the repair.
- **New texts:** 24 sentences, `data/texts-new.json` (`n01` to `n24`), written now, in no other list of the project. A program checks this. One test, at the end.

## 3. The reason: exchange one part at a time
Parts: **L** lengths and pauses, **M** melody, **B** where the voice is on and off, **V** levels of the vowels, **P** picture, **S** the times of the closings of the folds and of the stops (from the teacher's sound, or by rule).
Source of each part: `t` teacher, `o` ours, `x` another good Kokoro voice (woman: `af_bella`, man: `am_fenrir`) moved to the middle and the spread of the teacher's pitch, `r` another reading of the same teacher (Kokoro takes its manner from the length of the text; I give it the manner of a text that is 40 symbols longer), `h` the older networks that learned from this teacher (woman only).

A part is always the answer of its source for the lengths that are in use. Example: our melody with the teacher's lengths is what our melody network says when it sees the teacher's lengths.

**New here: the teacher can speak with our lengths and melody.** Kokoro is cut into its parts, so its sound part can take lengths (steps of 25 ms), pitch and level from us. This gives two things:
1. a natural sound with only our prosody changed, with no tool such as PSOLA that harms the sound (that was the problem of the record [where-lost](../where-lost-20261230/README.md), section 23);
2. a **true picture** for our lengths and melody.

**A. In our engine** (four noises): all `t` with the true picture; from there one part to `o`; all `o` (= the page from text); from there one part to `t`. The same with network T in place of the true picture.
**B. In the teacher's own sound** (no engine): all `t`; L `o`; M `o`; V `o`; all `o`.
**C. Controls,** in both: all `x`; only M `x`; all `r`; for the woman all `h`.

**How I read it.** A part is lost if both ways round (from the teacher to ours and back) show it, in the mean of the four judges, with more than 2 standard errors. If `x` or `r` loses as much as `o`, the judges prefer "this teacher's own reading", and I do not call our part less natural.

## 4. Measures
- UTMOS22 and NISQA-TTS (mean of four noises), SCOREQ and DistillMOS (the program `judges2.py` of the man's check). All sounds go through `ear/scripts/norm.py` first. The error is the standard error of the paired difference over the sentences.
- Levels in bands up to 14 kHz at 48 kHz for the repair, because the judges stop at 7.2 kHz.
- For the repair also: wrong words (Whisper small.en), clear and at 0 dB with four noises; likeness to the ten CMU ARCTIC readers in three models, from text.

## 5. The repair and its rule (I keep it)
At most two repairs, chosen by the reason, each with a forecast before its number. No repair by hand for single texts. At most 60 minutes of learning in sum.

Loss of the text side = (engine with all parts of the teacher, with S) minus (engine from text). Share = (repair minus from text) / loss, mean of the shares of UTMOS22 and NISQA-TTS.

**Good** if on the 24 new texts:
1. the share is 1/3 or more, and neither UTMOS22 nor NISQA-TTS has a lower mean than now;
2. SCOREQ and DistillMOS are not worse (not lower by more than 2 standard errors);
3. wrong words are not more by over 1 point, clear and at 0 dB;
4. the likeness from text is 0.35 or less to all ten readers in all three models.

Then: an option in JavaScript, off by default; other persons the same samples; finite samples at all speeds, pitches and rates; a script for a live page, tested in Chromium. If not good: I say why.

## 6. Forecasts (I, before any number)

| loss against all parts from the teacher | woman: UTMOS22 / NISQA | man |
|---|---|---|
| S by rule | 0.01 / 0.03 | 0.01 / 0.02 |
| picture of network T | 0.01 / 0.03 | 0.00 / 0.00 |
| our lengths | 0.03 / 0.07 | 0.03 / 0.00 |
| our melody | 0.06 / 0.14 | 0.08 / 0.03 |
| our voice on and off | 0.01 / 0.02 | 0.01 / 0.01 |
| our levels | 0.00 / 0.02 | 0.00 / 0.01 |
| in the teacher's own sound, all ours | 0.12 / 0.20 | 0.12 / 0.10 |
| control `x` in our engine | 0.04 / 0.10 | 0.04 / 0.05 |
| control `r` in our engine | 0.01 / 0.02 | 0.01 / 0.02 |

I expect the melody to be the largest part, and that about half of its loss is only "other than this teacher". The largest single trap (I): the picture network and the mouth heard only this teacher's melody, so a melody of another kind goes to places that they do not know.

**Limits before the start:** two teachers of one family (Kokoro), short read sentences, computer judges that learned from ratings of whole sentences and not of melody alone. A tiring melody over minutes is not measured.

## 7. Log
- 00:00 UTC, plan pushed (commit `c21f1dc81`), before any number. One new text (`n23`) changed before any number, because it shared six words with an older text.
- **Clips for the owner,** `clips/`, commit `3d38d2901`: `k1` to `k6` and `p1`, five forms. The form with our lengths and the teacher's melody has 0.351 to the ARCTIC reader clb in one model with these texts. That is over the limit of 0.35, so I did not publish its clips.
- 00:26 UTC, **our lengths, melody and levels in the teacher's own natural sound** (M, woman, 23 choice texts, Kokoro's own sound part, one noise; second minus first, standard error of the paired difference in brackets):

| from all of the teacher to | UTMOS22 | NISQA-TTS | SCOREQ | DistillMOS |
|---|---|---|---|---|
| our lengths | -0.006 (0.006) | -0.024 (0.059) | -0.040 (0.023) | -0.027 (0.044) |
| our melody | -0.021 (0.004) | -0.087 (0.035) | -0.065 (0.019) | -0.060 (0.031) |
| our levels | -0.002 (0.002) | +0.008 (0.021) | -0.020 (0.008) | +0.027 (0.010) |
| **all ours** | **-0.022 (0.005)** | **-0.072 (0.065)** | **-0.100 (0.030)** | **-0.126 (0.039)** |
| control: lengths, melody and levels of `af_bella` | -0.017 (0.007) | -0.133 (0.046) | -0.069 (0.013) | +0.013 (0.055) |
| control: only the melody of `af_bella` | -0.063 (0.021) | -0.154 (0.047) | -0.087 (0.014) | -0.018 (0.047) |
| control: another reading of the same teacher | +0.017 (0.003) | -0.035 (0.062) | +0.002 (0.019) | -0.003 (0.022) |
| the older networks that learned from this teacher | -0.007 (0.003) | -0.058 (0.042) | -0.030 (0.019) | -0.074 (0.045) |

  Read: in a natural sound our lengths and melody lose much less than the 0.088 and 0.256 of the text side in our engine, and in three of the four judges about as much as those of another good voice (DistillMOS puts ours lower). My forecast (0.12 / 0.20) was wrong. So the largest part of the loss must come from what our picture and our engine do with these lengths and this melody. A limit: the teacher's sound part can correct a melody that does not fit, and the sounds have the steps of 25 ms.
- 00:42 UTC, **the first exchanges in our engine** (M, woman, 23 choice texts, four noises, UTMOS22 / NISQA-TTS; the two other judges wait for the machine). Start: all of the teacher with her true picture, her closings and her stops: 4.401 / 3.636. From text: 4.313 / 3.381.

| change | UTMOS22 | NISQA-TTS |
|---|---|---|
| closings of the folds by rule | -0.010 | -0.005 |
| **stops by rule** (when P T K B D G CH JH open, and how hard they shut) | **-0.062 (0.027), 21 of 23 lower** | -0.005 (0.027) |
| both | -0.072 (0.031) | -0.019 (0.026) |
| then network T in place of the true picture | +0.011 (0.026) | +0.049 (0.036) |
| then our lengths | +0.035 (0.018) | -0.089 (0.038) |
| then our melody with our times of voice on and off (teacher's lengths) | -0.059 (0.022) | -0.204 (0.057) |

  Read: this is not what I expected. **The picture network loses nothing.** Two parts lose: the stops (UTMOS22) and the melody with the voice on and off (both, mostly NISQA-TTS). The melody loses about three times as much in our engine as in the teacher's natural sound (-0.021 / -0.087). The table of the stops (R, code) is the same for the woman and the man: it came from readers of CMU ARCTIC, not from the teacher whose picture the network learned. Against her sound (M, 143 stops) its middle time error is 6.0 ms, and 33 % are wrong by more than 10 ms.

- 00:43 UTC, **repair 1, plan and forecast, before its first number.** The stops get a table, or a small regression with the picture of network T as input, made from the teacher's own sound with our lengths. No network of the engine learns again. *Forecast (I):* middle time error 6.0 -> 4 ms with a table, 3 ms with the picture; from text UTMOS22 +0.03 and NISQA-TTS 0.00 (I expect less than the 0.062 of her true stops).
- 01:00 UTC, **the reason for the woman** (M, as in the table before; UTMOS22 / NISQA-TTS; network T makes the picture in all lines; the start is all of the teacher with stops by rule, 4.340 / 3.666):

| lengths, melody, levels | UTMOS22 | NISQA-TTS |
|---|---|---|
| our lengths, the teacher's melody for them | +0.035 (0.018) | -0.089 (0.038) |
| our melody | -0.059 (0.022) | -0.204 (0.057) |
| our melody, but the voice goes on and off as in the teacher's sound | -0.069 (0.017) | -0.256 (0.043) |
| only our times of voice on and off | -0.002 (0.013) | +0.019 (0.030) |
| all ours (= the page) | -0.027 (0.023) | -0.285 (0.043) |
| **control `x`: all from af_bella** | -0.051 (0.024) | -0.226 (0.052) |
| control: only the melody of af_bella | -0.214 (0.041) | -0.276 (0.056) |
| **control `r`: another reading of the same teacher** | +0.054 (0.013) | -0.005 (0.043) |
| the older networks that learned from this teacher | -0.057 (0.028) | -0.087 (0.037) |

  The other way round, from the page to the teacher (M): the teacher's melody gives back +0.061 (0.014) and +0.219 (0.038), 21 and 22 of 23 sentences. Her true picture in place of T: -0.061 and +0.043.

  **Said plainly:** the melody is the part that loses most in NISQA-TTS, both ways round. But by the rule of section 3 this does not show that our melody is less natural: a complete reading of another good Kokoro voice loses as much, and another reading of the same teacher loses nothing. So these judges, on this engine, hear "other than this teacher". Our lengths and our levels do not lose a clear part. The stops by rule are a true fault of the engine side, and they do not depend on whose reading it is.
- 01:00 UTC, **repair 2, plan and forecast.** The melody of the older network that learned from this teacher (31.6 hours of speech), for our lengths and our pauses. So the pauses at wrong places of the older networks do not come back. I saw its number already as a part of the search for the reason (+0.011 (0.013) / +0.144 (0.035)); our own melody made 26 % wider gives only +0.001 / +0.051, so I do not use it. *Forecast (I) for repairs 1 and 2 together, choice texts:* +0.04 / +0.15, share 0.5; on the new texts 0.4.
- 01:03 UTC, repairs 1 and 2 together, choice texts (M, against the page from text, four noises): only the stops +0.020 (0.008) / -0.006 (0.016); both +0.006 (0.020) / +0.159 (0.034), share 0.35. The older melody is 0.50 (0.06) semitones lower than the teacher (M, 57 learning texts, not the choice texts). This is one mean error, so repair 2 now moves it up by 0.5. *Forecast (I):* UTMOS22 +0.01 more, NISQA-TTS no change.
- 01:10 UTC, the melody moved up by 0.5 (M): -0.010 (0.006) / +0.021 (0.017) against repairs 1 and 2 without it. Forecast wrong, so the move is out. Three sentences (`v05`, `v08`, `v10`) make most of the loss of the stops by rule (UTMOS22 -0.36 to -0.55 each): a stop at a wrong time makes a single bad place, not a small loss everywhere. In `v17` and `v11` the older melody is worse than ours. *Next trial in repair 2, forecast (I):* the middle of the two melodies, in semitones, because the two networks make different errors: +0.02 / +0.12 with the stops.
- 01:12 UTC, the middle of the two melodies with the learned stops (M, form `half`, against the page): **+0.036 (0.009), 20 of 23 / +0.084 (0.029), 16 of 23**, share 0.37. Against the older melody alone: +0.031 (0.019) / -0.075 (0.024). A middle of two melodies is flatter than each of them. *Last trial, forecast (I):* the spread goes back to the mean of the spreads of the two networks (one number from 250 learning texts): +0.035 / +0.12.
- 01:15 UTC, the spread put back (M): against `half` -0.014 (0.006) / +0.031 (0.015), share 0.35. No clear gain, so it is out. I made four trials of the melody on the same 23 sentences, so the numbers of the best one are a little too good (I).
- **Frozen for the woman: `half`** = the plain form + `stops: 'woman'` (`stops.js`, `data/new-voice-stops-woman.json`, made from 320 learning texts) + `melody: 0.5`. Nothing changes after this line. *Forecast for the 24 new texts (I):* +0.025 / +0.07 against the page, share 0.30: about an even chance to miss the limit of 1/3. SCOREQ and DistillMOS not worse, wrong words equal, likeness 0.33.
- 01:30 UTC, **the one test for the woman** (M, 23 of the 24 new texts: `n11` has no plan for the teacher's side; four noises, all four judges):

| | UTMOS22 | NISQA-TTS | SCOREQ | DistillMOS |
|---|---|---|---|---|
| engine with all parts of the teacher | 4.373 | 3.489 | 4.683 | 3.918 |
| the page from text (`now`) | 4.310 | 3.284 | 4.453 | 3.463 |
| with the two repairs (`half`) | 4.358 | 3.383 | 4.537 | 3.620 |
| repair minus page | **+0.048 (0.012), 22 of 23** | **+0.099 (0.033), 18 of 23** | **+0.084 (0.017), 19 of 23** | **+0.156 (0.091), 13 of 23** |
| share of the loss that comes back | 0.76 | 0.48 | 0.36 | 0.34 |

  Share of the rule (mean of the first two): **0.62**, range 0.44 to 1.13 (5 to 95 %, sentences drawn again). Points 1 and 2 of the rule are met. Forecast was 0.30: too low.
  Likeness from text, the highest of the ten readers in the three models: 0.241, 0.319, 0.138 (before 0.258, 0.323, 0.166). Point 4 is met. The words (point 3) are still to come.
- 01:31 UTC, **the reason for the man** (M, today's correction, 23 choice texts, four noises, UTMOS22 / NISQA-TTS). All of the teacher am_michael 4.205 / 3.545, from text 4.020 / 3.386: loss 0.185 / 0.159.

| lengths, melody, levels (network T, stops by rule) | UTMOS22 | NISQA-TTS |
|---|---|---|
| all of the teacher | 4.192 | 3.489 |
| our lengths | 4.148 | 3.477 |
| our melody | 3.953 | 3.350 |
| all ours, but the teacher's melody | 4.151 | 3.478 |
| all ours | 4.020 | 3.386 |
| control: all from am_fenrir | 4.047 | 3.477 |
| control: another reading of the same teacher | 4.223 | 3.444 |

  With the true picture: stops by rule 4.147 / 3.529, the teacher's stops 4.211 / 3.563. So he has the same two losses: the melody (the largest) and the stops (0.064 in UTMOS22). In UTMOS22 am_fenrir's reading loses as much as ours; in NISQA-TTS it loses nothing, so for the man the fault of our melody is a little more sure than for the woman.
- 01:31 UTC, **the same repairs for the man, forecast (I), choice texts:** stops from his picture network; the middle of our melody and that of his older network: +0.05 / +0.05 against today, share 0.3. If the share is 1/3 or more on the choice texts, one test on the 24 new texts.
- 01:35 UTC, **the two other judges for the reason, woman** (M, 23 choice texts, two of the four noises; from the first form to the second):

| from -> to | UTMOS22 | NISQA-TTS | SCOREQ | DistillMOS |
|---|---|---|---|---|
| all of the teacher -> the page (the whole loss) | -0.088 (0.018) | -0.256 (0.034) | -0.253 (0.055) | -0.335 (0.119) |
| closings and stops by rule | -0.072 (0.031) | -0.019 (0.026) | -0.062 (0.013) | -0.093 (0.049) |
| network T in place of the true picture | +0.011 (0.026) | +0.049 (0.036) | -0.015 (0.023) | +0.012 (0.051) |
| our lengths | +0.035 (0.018) | -0.089 (0.038) | +0.023 (0.040) | -0.057 (0.086) |
| **our melody** | -0.059 (0.022) | -0.204 (0.057) | -0.228 (0.038) | -0.313 (0.085) |
| back from the page: the teacher's melody | +0.061 (0.014) | +0.219 (0.038) | +0.201 (0.036) | +0.186 (0.074) |
| all ours | -0.027 (0.023) | -0.285 (0.043) | -0.176 (0.042) | -0.254 (0.099) |
| control: all from af_bella | -0.051 (0.024) | -0.226 (0.052) | -0.107 (0.025) | +0.082 (0.068) |
| control: another reading of the same teacher | +0.054 (0.013) | -0.005 (0.043) | +0.028 (0.022) | -0.020 (0.057) |

  **Answer.** Sure (four judges, both ways round): the melody is the largest part, the stops by rule are the second. Network T, our lengths and our levels lose no clear part. Not sure: if our melody is less natural, or only other than this teacher. UTMOS22 and NISQA-TTS put a complete reading of af_bella as low as ours; SCOREQ and DistillMOS put ours lower than hers. So this corrects my text of 01:00: "other than this teacher" explains all of the loss for two judges, and only a part for the two others.
- 01:35 UTC, **the man, the same repairs, choice texts** (M): 4.022 / 3.386 -> 4.101 / 3.421: +0.079 (0.023), 21 of 23 / +0.035 (0.020), 14 of 23. Share 0.33 (0.43 and 0.22; exactly 0.326). My limit for a test on the new texts was 1/3, so I did not make that test and he is not on the page. SCOREQ, DistillMOS, words and likeness: not tested for him.
- 01:35 UTC, bands at 48 kHz (M, 24 new texts, one noise, dB against the whole sound, page -> repair): 7.3 to 9.3 kHz -24.91 -> -24.93, 9.3 to 11.2 kHz -35.76 -> -35.81, 11.2 to 14 kHz -41.63 -> -41.68; no band from 70 Hz to 14 kHz changes by more than 0.14 dB. Time to make the sound in Node: 0.27 of real time with and without the repairs.
- 01:38 UTC, **live page and code** (M). `scripts/page.sh <empty folder>` builds the page from people-live-14 of master: woman new, woman before, woman9. `page-check.mjs` in Chromium at phone size: all passed, first sound after 61 to 72 ms on this machine, no errors, the file of the stops loaded one time (4 kB). The page gives the same samples as the tested form (one text). The option is off by default: `stops: 'woman'` and `melody: 0.5` of a person. The code of the option for new-voice.js is `scripts/hooks.py`, because the new-voice.js of this branch is older than the one of the live page; `stops.js` and its data are in the main folders.
- Clips of the repair: `k1` to `k6` and `p1`, commit `c7e8d17ce`. Likeness with these texts: 0.220, 0.332, 0.125.
- 01:48 UTC, **other persons and odd cases** (M, `same.mjs`): all 30 other persons and folds give the same samples with the new code (60 comparisons). 135 sounds of the repaired woman are finite: five sample rates from 16 to 96 kHz, speed 0.7 to 1.3, pitch 0.8 to 1.3, also very short and odd texts.
- 02:11 UTC, **the words** (M, Whisper small.en, 23 new texts, 237 words). Clear: page 1 wrong (0.4 %), repair 2 wrong (0.8 %), Kokoro 2 wrong. At 0 dB, two noises of the engine with two loud noises each (948 words): page 111 wrong (11.7 %), **repair 86 wrong (9.1 %)**; Kokoro 43 of 474 (9.1 %, two loud noises). So not over 1 point more. Point 3 is met.

## 8. Result
**The repair for the woman is good by the rule of section 5:** all four points are met on new texts. This says only that programs prefer it. Whether she sounds more natural, only the owner's ear can say.

- **Which part loses:** the melody first, the stops by rule second. Not the picture network, not our lengths, not our levels.
- **What gives a part back:** the middle of our melody and the older melody from Kokoro, and stops from the picture of the sentence. No network of the engine learned again: 0 of the 60 minutes of learning were used.
- **What stays open:**
  1. The melody part makes her more like Kokoro. The judges can prefer that because it is Kokoro. SCOREQ and DistillMOS put our own melody lower than another good voice, the two others do not.
  2. I did not separate the share of the stops and of the melody on the new texts. On the choice texts the stops alone gave UTMOS22 +0.020 (0.008) and NISQA-TTS -0.006 (0.016).
  3. The man: +0.079 / +0.035 on the choice texts, share 0.326, just under my limit for a test. The largest part of his loss is the melody too. On new texts: not tested.
  4. One teacher for each person, read sentences of 2 to 5 seconds. Long texts, and the repair together with her learned correction: not tested.
