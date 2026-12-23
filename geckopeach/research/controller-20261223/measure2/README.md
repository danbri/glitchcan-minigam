# Measure 2: a gate that also hears a monotone and a rough voice (started 14:36 UTC, 2026-12-23)

Branch `wip/geckopeach-measure`. Reason: `../attack2/verdict.md` shows that `ear` and the gate do not hear a constant pitch. No person listened to anything here.

## 1. Plan (14:40 UTC, before any score of our voices)

1. `direct.py`: direct measures of the sound (no model). Material for the range of people: 18 speakers of CMU ARCTIC (`get.py`). Set M (limits): 20 sentences of the ear set A. Set T (test): T20 where the speaker has it, else 20 other sentences of set A. No sentence after b0148.
2. Each measure must see its own fault in steps, on recordings that I damage, and must stay inside its limits for the other faults.
3. At most three judges of another family. A judge is kept only if it has the known order (recording > Kokoro > WORLD > old live man > eSpeak NG) and hears the damaged recordings.
4. The rules of the new gate come here before any score of our voices (man 2, `w574`, live man, eSpeak NG) with the new measures.

## 2. What the direct measures are

All sounds: 16 kHz, one level. One value for a set of 20 sentences.

| name | what it says | fault that it must see |
|---|---|---|
| `spread` | width of the pitch in a sentence (10 to 90 % points, given as an SD, semitones) | monotone voice |
| `slope` | mean speed of the pitch in voiced sound (semitones/s, steps of 50 ms) | monotone voice; slow straight lines |
| `reg1`, `reg2`, `reg3` | regular part over irregular part of the voice, dB, in 70-700, 700-2500, 2500-7000 Hz: five neighbouring periods, each stretched to one length and with the same level. The irregular part is the noise between the harmonics | low: noise, hoarse. high: a buzzer |
| `jitter` | change of the length from period to period, % | shaky pulses; also too even pulses |
| `am` | level changes between 15 and 80 Hz in voiced sound, dB. The pitch itself is removed (mean over exactly one period) | roughness |
| `line` | the strongest single frequency in these changes over its neighbours, dB | ring modulator |
| `len` | spread of the phone lengths after the mean length of each phone is removed (ln; PocketSphinx, the same for all voices) | all phones have their table length |
| `level` | the same for the level of the vowels, dB | all vowels have the same level |

- "Regular against irregular" and "noise between the harmonics" (measured with a long window) are one thing: their correlation over 18 speakers is 0.99. So the gate has only the first one.
- The first five and `jitter` change with the pitch of the speaker (a high voice is more regular). So each limit is a line over ln(pitch), not one number.
- A measure that cannot be taken (no regular voice found) = FAIL.

## 3. Rules of the new gate (15:12 UTC, before any score of man 2, `w574`, the live man or eSpeak NG with the direct measures; made with real and damaged recordings only)

**Part 1, the four old parts.** T20: value minus the recording of the same sentence, old limits (near6 0.41, near9 0.41, fault7 0.86, UTMOS22 1.36), not changed.
Other texts: fixed limits = the mean of the recordings of T20 + the old limits: near6 0.68, near9 0.85, fault7 0.42, UTMOS22 1.03. PASS, NOT SURE and FAIL as before (1.73 SE).

**Part 2, the direct limits.** For each measure a straight line of ln(pitch) over the 18 speakers (set M); z = distance from this line in SD of prediction.
- Limits: z = -3.4 and +3.4 (for `line` only +3.4). With 10 measures and 16 degrees of freedom a real speaker then has about 5 % risk of a false FAIL.
- Too little pitch movement (`spread`, `slope`): the lower limit is z = -2.6, because this is the hole that was found. The price is about 1 % risk for each.
- Outside a limit = FAIL.

**Part 3, only when the same person said the same sentence:** `spread` and `slope` must be 0.70 or more of the recording (mean ratio over the sentences); under 0.70 = FAIL; less than 1.73 SE over it = NOT SURE.

**FAIL** when one part fails; else NOT SURE when one part is not sure; else PASS. n = 20 or more.

**The gate is accepted** when
- G1: these fail on `bdl` (T20): constant pitch by PSOLA, constant pitch by WORLD, half pitch movement by PSOLA and by WORLD, 30 Hz ring modulator at 25 %; and the same on `rms`, `clb` and `slt` by the direct measures alone;
- G2: each of the 18 real speakers passes the direct measures on set T, with the limits made from the other 17; and the US and Canadian speakers pass part 1 with the fixed limits. (The reference of near6 and near9 has only US speakers, so another accent can fail there. That is reported, not repaired.)
- G3: WORLD unchanged is not FAIL.
If one of them is not reached, the record says so. The limits do not change after the scores of our voices.

**Changes at 15:32 UTC, still before any score of our voices** (seen: only recordings and damaged recordings):
1. `spread` was the mean over the sentences of all voiced frames. With it `slt` failed G2 (z = -2.7). It is now the median over the sentences, and voiced pieces 7 semitones or more from the middle of the sentence do not count (creak, octave errors).
   I tried 16 forms and took the one with the best distance between real speakers and half pitch movement. So G1 and G2 on the same sentences are no longer an independent test of `spread`.
2. A check on 20 more sentences of nine speakers: `slt` had -2.9. She really has little pitch movement. The lower limit for `spread` and `slope` is now z = -3.0, not -2.6.
3. `awb` (Scottish) has too many sentences that the aligner cannot do. When there are no phones, `len` and `level` now give NOT SURE, not FAIL.
4. New independent check of all limits: 40 more sentences of `bdl`, `rms`, `clb`, `slt` that nothing used before (`fresh.py`).
