# Measure 2: a gate that also hears a monotone and a rough voice (14:36 to 15:40 UTC, 2026-12-23)

Branch `wip/geckopeach-measure`. Reason: `../attack2/verdict.md` shows that `ear` and the gate do not hear a constant pitch. **No person listened to anything here.**

## Summary [measured, T20, n = 20, one man, if the text does not say another thing]

1. **The hole is closed.** Constant pitch, half pitch movement (PSOLA and WORLD) and a 30 Hz ring modulator at 25 % now get FAIL on `bdl`. Recordings, WORLD, and 18 of 18 real speakers (direct measures) are inside the limits. **One hole stays:** half pitch movement by WORLD on the lively speaker `rms` is inside the direct limits. Only the comparison with the recording of the same sentence finds it. So for texts with no recording, the gate can miss half pitch movement; it does not miss constant pitch.
2. **No judge of another family passes** (three tested). There is no second opinion from a machine.
3. **Man 2 gets FAIL, by one part only:** fault7 +0.88 +- 0.05 (limit 0.86). That is only 0.4 SE over the limit, so it is a FAIL by the rule, not a sure difference from the limit; on other texts it is again over (0.47 +- 0.07, limit 0.42, 0.7 SE). In all ten direct measures it is inside the range of people. The old live man fails by seven parts, and they agree with the owner's words (inferred): pulses too even, all vowels at almost one level, slow pitch.
4. **What is still different in man 2, largest first:** the fine sound of the voice (fault7, UTMOS22); vowels too equal in level; phone lengths too near to the table; the voice too clean by 2 to 4 dB; the pitch moves 15 % too slowly. Section 7.
5. **Not proven:** that a person hears man 2 as more natural. A PASS of this gate is necessary, not sufficient.

One command: `nice -n 10 python3 score2.py <folder> [--texts texts.json]`. `ear.py` and `gate/score.py` are not changed.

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

## 4. Is the gate accepted? Yes, with one exception (15:33 UTC, corrected 15:40 UTC) [measured]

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

**G1 on `rms`, `clb`, `slt`, direct measures alone (10 sentences each): 14 of 15 FAIL, as they must. One is missed:** half pitch movement by WORLD on `rms` (`spread` z = -2.7, `slope` z = -1.8). So G1 is not completely reached.
- Found after the scores of our voices (15:40 UTC). The text of 15:33 said "accepted" without this exception; that was wrong. The limits are not changed.
- Reason: `rms` moves the pitch much (z = +1.2), so half of it is still in the range of people; and I moved the limit from -2.6 to -3.0. With -2.6 this one was a FAIL, but the real speaker `slt` was also a FAIL.
- Part 3 finds it (ratio 0.51, limit 0.70), but only when there is a recording of the same sentence.

**G2, real people.** All 18 speakers pass the direct measures with limits from the other 17.
Fixed limits of part 1 (no recording of the same text): 16 of 18 PASS. The two others have an Indian accent (`axb` FAIL by fault7, +0.43 for 0.42; `ksp` NOT SURE by near6 and near9). All US and Canadian speakers pass. So the fixed limits are for a US voice.

**Independent check** (`fresh.py`: new sentences, limits fixed before; but the speakers are four of the 18 that made the limits): eight sets of 20 sentences (`bdl`, `rms`, `clb`, `slt`): the recordings are inside all limits in 8 of 8 sets, half pitch movement (PSOLA) is outside in 8 of 8.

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
- **Smallest step that is outside the limits:** half of the pitch movement (PSOLA 4 of 4 speakers, WORLD 3 of 4); noise 15 dB under the voice (4 of 4); all periods equal to their neighbours (4 of 4; 75 %: 2 of 4); ring modulator at 10 % and roughness of 1 dB (4 of 4, by `line`); pulses moved by 1 % (3 of 4) or 2 % (4 of 4);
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

## 6. Our voices, scored one time (15:33 UTC, after the commit of the limits) [measured, T20, n = 20]

Old parts: value minus the recording of the same sentence. Direct measures: z against people; * = outside the limits.

| | recording | WORLD | Kokoro, two men | **man 2** (`y574`, from text, page code) | `w574` (recorded pitch and times) | old live man | eSpeak NG |
|---|---|---|---|---|---|---|---|
| **result** | PASS | PASS | PASS, PASS | **FAIL** | NOT SURE | FAIL | FAIL |
| `ear` x 100 | -1 | 45 | 2, -21 | 42 +- 4 | 53 +- 4 | 105 +- 4 | 196 +- 3 |
| near6 (limit 0.41) | 0 | 0.03 | -0.03, -0.14 | 0.07 | 0.08 | 0.79* | 1.05* |
| near9 (0.41) | 0 | 0.01 | 0.04, -0.02 | 0.02 | 0.07 | 0.81* | 1.09* |
| fault7 (0.86) | 0 | 0.66 | 0.11, -0.37 | **0.88* +- 0.05** | 0.80 +- 0.05 | 1.28* | 1.72* |
| UTMOS22 (1.36) | 0 | 1.14 | 0.00, -0.24 | 0.76 +- 0.06 | 1.24 +- 0.09 | 1.37* | 4.04* |
| `spread` | +0.2 | +0.4 | +1.5, +3.1 | +0.6 | +0.2 | -1.6 | -1.8 |
| `slope` | +0.1 | +0.9 | +2.1, +1.6 | -0.8 | -0.8 | -2.1 | -4.0* |
| `reg1` | -1.0 | -0.2 | -1.9, -0.8 | +0.1 | -0.1 | +1.5 | -1.0 |
| `reg2` | -0.3 | +0.6 | -1.4, -0.4 | +0.4 | +0.7 | +3.2 | +2.4 |
| `reg3` | -0.3 | -0.2 | -1.5, -0.2 | +0.4 | +0.9 | +3.1 | +6.6* |
| `jitter` | +0.8 | +1.1 | +2.0, -0.7 | -0.2 | +1.4 | -3.9* | -2.8 |
| `am` | 0.0 | +0.4 | +0.3, +0.8 | +0.9 | +0.3 | -0.2 | +3.0 |
| `line` | +0.3 | +1.3 | +1.2, -0.6 | +0.5 | +0.4 | +0.3 | +0.8 |
| `len` | -0.5 | -0.2 | +1.2, +0.7 | -2.3 | -0.5 | -0.7 | -0.5 |
| `level` | +0.5 | +0.4 | +1.2, +2.0 | -2.1 | -1.9 | -3.8* | -2.1 |
| pitch against the person: spread, slope (0.70) | 1, 1 | 1.05, 1.14 | 1.25, 1.41; 1.57, 1.25 | 1.07, 0.85 | 1.01, 0.86 | 0.76, 0.69* | 0.67*, 0.52* |

**Texts without a recording** (`join/texts-n.json`, 20 texts, used before): man 2 FAIL, again only by fault7 (0.47 +- 0.07, fixed limit 0.42), `ear` 50 +- 3, `len` -1.9, `level` -1.7. Old live man FAIL by near6, near9, fault7, UTMOS22, `jitter`, `level`; `ear` 110 +- 3.
All values: `voices.json`.

## 7. In what man 2 still differs from a person, in order of size

`compare.py`: man 2 against the recordings of the same man and sentences. "Left" = the part of the distance of the old live man that is still there.

| | what | man 2 | the person | left | who can repair it |
|---|---|---|---|---|---|
| 1 | **The fine sound of the voice.** fault7 calls it damaged speech, mostly in voiced sounds (from the `r3net` record) | fault7 +0.88 +- 0.05, UTMOS22 +0.76 +- 0.06 | 0 | 69 %, 55 % | partly the engine. WORLD, which has a perfect spectrum but a source of only pulses and noise, already has +0.66. So a large part of it is a limit of a simple source (inferred) |
| 2 | **All vowels have almost the same loudness** | spread 2.9 dB | 4.9 dB (-2.7 +- 0.5 SD of people) | 61 % | the network, not the tube: the engine can play each level. It is there also with recorded times (`w574`, 3.1 dB): the network gives the mean level |
| 3 | **Phone lengths too near to their table value** | 0.33 | 0.39 (-1.8 +- 0.4 SD) | the old man does not have this fault | the timing model only. `w574` with recorded times has 0.39 |
| 4 | **The voice is too clean:** too little breath and change between the pulses | 4.4, 2.9 and 2.1 dB more regular (low, middle, high band; +1.4, +1.0, +0.9 SD, each +- 0.1) | 26.1, 6.9, -0.5 dB | 54, 28, 26 % | first the engine and its training: the engine has breath and hiss, but this network does not use them (`asp`, `hf`, `fr` never move, ../../../../docs/geckopeach-netvoice-20261223.md). But `w574` does move its breath bands and is also too clean (+0.9 to +1.1 SD), so more outputs alone are not enough |
| 5 | Too even periods | 0.52 % | 0.69 % (-1.4 +- 0.2 SD) | 29 % | the pitch rule of the page |
| 6 | **The pitch is wide enough but moves too slowly** | 18.6 semitones/s, spread 2.7 | 22.1, spread 2.6 (-1.0 +- 0.3 SD) | 43 % | the pitch model |
| 7 | Place of the sounds in the mouth (near6, near9) | +0.07, +0.02 | 0 | 9 %, 2 % | almost closed |

- The order puts part 1 first because it is the only one outside a limit. The units of part 1 and of the others are not the same, so its place is a judgement.
- **Not found in man 2:** a ring or roughness between 15 and 80 Hz (`am` +0.9 +- 0.8 SD, `line` +0.1), too much noise between the harmonics, or noise in the pauses (quietest frames 39.9 dB under the voice, the recording 40.4).
  So the low DNSMOS of man 2 does not come from one of these. What DNSMOS hears is not known.
- **What the engine can repair:** 4, and a part of 1 (inferred; the attempt `k12` of `r3net` made too much noise and was worse). **What the control must repair:** 2, 3, 5, 6. The tube is not the reason for any of them. The gain for a listener of each repair is not tested.
- **Do not put these measures into a loss or tune a voice until it just passes.** Then they stop to be a test.

## 8. Limits of this work

- For a text with no recording, half pitch movement can pass (section 4).
- 18 speakers who READ sentences. The limits are wide (3 to 3.4 SD), so a voice that is a little too flat in all measures at the same time can pass. Look at the z values, not only at the word.
- `spread` was chosen from 16 forms on the same recordings; the independent check has four speakers.
- The direct measures do not hear: tone colour, wrong words, wrong melody with the right quantity of movement, bad stops and hiss sounds. Yes/no questions are not in the test.
- `len` and `level` need the PocketSphinx aligner; it fails for some sentences and often for a Scottish speaker.
- T20 was scored many times by many agents. The final proof needs the sealed sentences and a person.

## 9. Files

`score2.py` the gate. `direct.py` the measures. `limits.py`, `limits.json` limits from the 18 speakers; `speakers.json` z of each speaker. `damage.py`, `dose.py`, `dose.json` faults in steps. `fresh.py` independent check. `compare.py` one voice against one person.
`judges.py`, `judges.json` the three rejected judges. `get.py` recordings of the 18 speakers, `others.py` Kokoro and eSpeak NG. `controls.json`, `real18.json`, `voices.json` all results of the gate.
