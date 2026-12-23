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

**Changes at 15:28 UTC, still before any score of our voices** (seen: only recordings and damaged recordings):
1. `spread` was the mean over the sentences of all voiced frames. With it `slt` failed G2 (z = -2.7). It is now the median over the sentences, and voiced pieces 7 semitones or more from the middle of the sentence do not count (creak, octave errors).
   I tried 16 forms and took the one with the best distance between real speakers and half pitch movement. So G1 and G2 on the same sentences are no longer an independent test of `spread`.
2. A check on 20 more sentences of nine speakers: `slt` had -2.9. She really has little pitch movement. The lower limit for `spread` and `slope` is now z = -3.0, not -2.6.
3. `awb` (Scottish) has too many sentences that the aligner cannot do. When there are no phones, `len` and `level` now give NOT SURE, not FAIL.
4. New independent check of all limits: 40 more sentences of `bdl`, `rms`, `clb`, `slt` that nothing used before (`fresh.py`).

## 4. The gate is accepted (15:33 UTC) [measured]

**G1, damaged recordings of `bdl`, T20, n = 20:**

| recording | `ear` | old gate | new gate | what fails |
|---|---|---|---|---|
| not changed | -1 | PASS | PASS | |
| PSOLA, pitch not changed (control) | 6 | PASS | PASS | |
| WORLD, not changed | 45 | PASS | PASS | |
| **constant pitch, PSOLA** | 35 | **PASS** | **FAIL** | `spread`, `slope`; ratio to the person 0.01 and 0.07 |
| constant pitch, WORLD | 66 | FAIL | FAIL | fault7, UTMOS22, `spread`, `slope`, `jitter` too low |
| **half pitch movement, PSOLA** | 17 | **PASS** | **FAIL** | `spread`, `slope`; ratio 0.52 and 0.55 |
| **half pitch movement, WORLD** | 51 | NOT SURE | **FAIL** | `spread`; ratio 0.57 |
| 30 Hz ring modulator, 25 % | 44 | FAIL | FAIL | UTMOS22, `am`, `line` (two new parts see it, so it does not hang on UTMOS22 alone) |
| 50 %, 100 % | 164, 64 | FAIL | FAIL | many |
| robot (one fixed period) | 101 | FAIL | FAIL | many; `reg3` too high |
| comb filter; formants 20 % lower | 48; 53 | FAIL | FAIL | only UTMOS22. The direct measures do not hear the tone colour |

**G2, real people.** All 18 speakers pass the direct measures with limits from the other 17.
Fixed limits of part 1 (no recording of the same text): 16 of 18 PASS. The two others have an Indian accent (`axb` FAIL by fault7, +0.43 for 0.42; `ksp` NOT SURE by near6 and near9). All US and Canadian speakers pass. So the fixed limits are for a US voice.

**Independent check** (`fresh.py`: new sentences, limits fixed before): eight sets of 20 sentences (`bdl`, `rms`, `clb`, `slt`): the recordings are inside all limits in 8 of 8 sets, half pitch movement (PSOLA) is outside in 8 of 8.

**Does each measure see its own fault, and only this one?** (`dose.py`, four speakers, 10 sentences each, z of all in `dose.json`.) Change of z, mean of the four; **bold** = the fault that the measure must see:

| damage | spread | slope | reg1 | reg2 | reg3 | jitter | am | line | len | level |
|---|---|---|---|---|---|---|---|---|---|---|
| pitch movement 75 % / 50 % / 0 % | **-1.8 / -3.9 / -25** | **-1.8 / -3.9 / -18** | -1 | 0 | 0 | +1 to -1 | 0 | 0 | 0 | 0 |
| noise in the shape of the speech, 20 / 15 / 10 dB under the voice | 0 | 0 | **-2.7 / -4.0 / -5.4** | **-0.8 / -1.6 / -2.3** | **-0.5 / -1.1 / -1.8** | +1.5 / 2.6 / 4.1 | 0 / 1 / 2.5 | 0 | 0 | 0 |
| periods made equal, 50 / 75 / 100 % | 0 | 0 | **+1.7 / 3.0 / 4.6** | **+1.8 / 3.4 / 5.9** | **+2.0 / 3.8 / 6.7** | 0 | 0 | 1 to 2 | 0 | 0 |
| 30 Hz ring modulator, 10 / 25 % | 0 | 0 | 0 / -1.2 | 0 | 0 | 0 | **+1.3 / 5.3** | **+4.7 / 9.0** | 0 | 0 |
| random level changes 15 to 70 Hz, 1 / 2 / 4 dB | 0 | 0 | -2.0 / -3.5 / -5.0 | -1 / -2 / -3 | -1 / -1 / -2 | 0 / 0 / 1 | **+2.3 / 5.0 / 8.4** | +12 / 11 / 14 | 0 | 0 |
| pulses moved at random, 0.5 / 1 / 2 % | 0 | 0 | 0 / -1 / -1.4 | 0 / 0 / -1 | 0 / 0 / -1 | **+2.2 / 4.1 / 6.4** | 0 | 0 | 0 | 0 |
| phone lengths nearer to the table, 75 / 50 / 0 % of the spread stays | 0 | 0 | -1 | 0 | 0 | +1 | +1 | 0 | **-1.6 / -3.4 / -6.0** | 0 |
| vowel levels nearer to the table, 50 / 0 % | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | **-3.3 / -8.7** |

- Clean, with three exceptions: strong noise also moves `jitter`; random level changes also lower `reg1`; `line` answers to each kind of 15 to 70 Hz roughness, not only to one frequency.
- **Smallest step that is outside the limits:** half of the pitch movement (4 of 4 speakers); noise 15 dB under the voice (4 of 4); all periods equal to their neighbours (4 of 4; 75 %: 2 of 4); ring modulator at 10 % and roughness of 1 dB (4 of 4, by `line`); pulses moved by 1 % (3 of 4) or 2 % (4 of 4);
  half of the spread of the lengths (2 of 4; one quarter: 4 of 4); no spread of the levels (4 of 4; half: 2 of 4). Smaller faults are not seen.

## 5. A judge of another family: none passes (15:28 UTC) [measured]

`judges.py`, written again without torch from the public weights (I could not compare it with the original program: the torch package is not reachable here; the values look correct for recordings and eSpeak NG). A higher value = more natural. T20 texts, n = 20.

| | DNSMOS Pro (BVCC), MIT | DistillMOS, MIT | LAION CLAP with text pairs, Apache-2.0 |
|---|---|---|---|
| recording `bdl` | 3.17 +- 0.08 | 4.33 +- 0.04 | -3.3 +- 0.8 |
| other real speakers (rms, slt, clb, jmk) | 3.42, 3.42, 2.95, 2.35 | 4.39, 4.22, 4.06, 3.78 | -5.8, -5.4, -6.4, -6.1 |
| Kokoro (three voices) | 3.53, 3.59, 2.77 | 4.20, 4.09, 4.34 | -5.6, -11.2, -4.5 |
| WORLD | 2.96 | 4.08 | +0.1 |
| **old live man** | **3.58** | **4.13** | -6.0 |
| eSpeak NG (man, woman) | 2.55, 2.93 | 2.40, 2.64 | -15.5, -20.9 |
| ring modulator 25 % / 100 % | 2.15 / 1.73 | 3.81 / 2.73 | -6.0 / -3.5 |
| constant pitch, PSOLA / WORLD | 2.54 / 2.85 | 3.95 / 3.33 | -3.2 / -0.9 |
| half pitch movement, PSOLA | 2.63 | 4.13 | -3.3 |

- **DNSMOS Pro: rejected.** The old live man is over the recording.
- **DistillMOS: rejected.** It hears eSpeak NG, strong noise and the full ring modulator, but the old live man is equal to WORLD, equal to Kokoro, and over two real speakers.
- **CLAP: rejected.** WORLD is over the recording. It only hears eSpeak NG.
- Looked at, not tested: UTMOSv2 (MIT, but half of it is wav2vec 2.0, the family of UTMOS22, and it needs torch); NISQA-TTS (weights are not for commercial use).
- So there is **no second opinion from a machine**. Only a person can give it.
