# Real readers as the goal (started 29 December 2026, 23:33 UTC)

Branch `wip/geckospeach-readers`, from `wip/geckospeach-high` (2250a3e2a). The independent check in `../high-sounds-20261229/README.md` (section 12) found the fault. M measured, R read, I inferred, N not tested. **No person has judged the new forms. Computer scores do not prove a good voice.** No training.

Sections 1 to 5 were written and pushed before any number of this work. But I had read section 12 of that record, so I knew the middle levels of its ten readers.

## 1. The question
Until now the goal of all levels was a synthetic teacher (Kokoro af_heart and am_michael). Which differences between our two voices and real readers are larger than the differences between the readers? What causes them, and can small changes repair them?

The goal is the range and the middle of many readers, never one reader.

## 2. The readers, and the split (before any number)
| corpus | licence | rate | who |
|---|---|---|---|
| VCTK 0.92 (copy `sanchit-gandhi/vctk` on huggingface.co) | CC BY 4.0 (R) | 48 kHz, FLAC, studio | 20 women, 20 men: first all from the USA and Canada, then from England, in the order of their numbers |
| HiFi-TTS (`MikhailT/hifi-tts`) | CC BY 4.0 (R) | 44.1 kHz, home recordings of LibriVox | 6 women: 92, 8051, 9136, 11614, 11697, 12787; 4 men: 6097, 6670, 6671, 9017 |

- **Half A (choice) and half B (test):** the readers of each corpus and sex in the order of their numbers, one to A, the next to B, and so on. HiFi-TTS A: 92, 9136, 11697, 6097, 6671; B: 8051, 11614, 12787, 6670, 9017.
- **Sentences:** the 24 sentences that all VCTK readers say: A gets those with odd numbers, B those with even numbers. In addition from each VCTK reader up to 8 own sentences with SH, CH, JH or ZH, and up to 30 sentences of each HiFi-TTS reader. A sentence that is in A does not go to B.
- **Microphone:** VCTK has two for each reader. I take mic2 (a condenser microphone with a flat range far over 20 kHz). mic1 is only a test of how much the microphone changes the result. HiFi-TTS recordings are partly from mp3, so I trust them only up to 12 kHz.
- Only numbers go into the repository, no sound of the readers.

## 3. Measures
Our voice says the same sentences. The borders of our sounds go over to the reader by laying both sounds on each other (`real.py` of the check; error 8 ms). Power of one spectrum each 2 ms.
1. **Level of each sound in 14 bands** from 80 Hz to 16 kHz, and the loudness with the K filter (0.6 to 11 kHz), against the mean power of the own vowels of the same person. For each reader the middle value over his or her sounds (3 examples or more); then the middle and the range (10 % to 90 %) over the readers. The mean noise of the pauses is taken away from the power of the readers (else the noise of a room counts as breath).
2. **Long-term mean spectrum** in thirds of an octave, 80 Hz to 16 kHz, against the total power, and its slope (dB for each octave, 500 Hz to 8 kHz).
3. **Loudest single sounds:** the 95 % value of the loudness of each kind of sound.
4. The spectrum of the vowels alone, in the same bands.

**A difference is a fault only if** our middle value is outside the range (10 to 90 %) of the readers of half A **and** 3 dB or more from their middle.
**Order:** dB outside the range, times the part of the time that the sound has, times how well an ear hears that band (A curve, and how much is there against the vowels). The largest first. Buzz and hiss in vowels count before single consonants.

## 4. Forecasts (I) and limits, before any number
| on 30 new texts and on half B | forecast | good enough | stop |
|---|---|---|---|
| sounds and bands (3 kHz and more) outside the range of the readers, man | half of them now; a quarter after | fewer than before; vowels, S, SH, F inside | more than before |
| the same, woman | few now (SH, CH, JH, over 11 kHz) | fewer than before; SH, CH inside or within 3 dB of the middle | more than before |
| loudness of S, SH, CH, JH, F, T, K against the middle reader | man S +4, F +8 | each within 3 dB, or inside the range | one worse by 2 |
| 95 % value of the loudness of a kind, against the 95 % value of all readers together | T, K over it | not over it by more than 2 dB, or not over the old form | over the old form by 2 |
| long-term spectrum, thirds from 100 Hz to 12.5 kHz, mean difference to the middle reader | 4 dB now, 3 after | not more than before | +0.5 dB |
| its slope | man too flat, 1 to 2 dB for each octave | inside the range | |
| woman, S from 11 to 16 kHz | 15 dB too weak now | within 6 dB of the middle or inside the range | over the 90 % value |
| wrong words, small.en and Parakeet | the same | not more than 4 over the old form, each | 8 more |
| UTMOS22 (16 kHz, no ear) | the same | not under the old form by more than 0.1 | |
| likeness of the woman to each of ten ARCTIC readers; of both voices to each reader of the goal; three models; range over texts | under 0.35 | value 0.35 or less; the upper end is named | value over 0.35, if the old form is under it |
| beat of the hiss with the pulses, 7.5 to 11 kHz | 0.6 to 1.1 as in the readers | 0.5 to 1.2 | |
| clicks; not finite; largest sample | 0; 0; as before | 0; 0; not over the old form by 10 % | any |
| work of the audio thread | +3 % | +15 % | |
| persons that do not use the change | the same samples | sha256 equal | one different |
| page: first sound; Stop; errors | under 200 ms | under 300 ms; silence; 0 | |

**What I expect as the cause of the man's hiss (I):** the breath bands of his networks learned the noise of am_michael at 6 to 8 kHz, and the filters hold this value for all higher frequencies. So the cause is a filter without a fall over 8 kHz plus a teacher with too much noise, not the folds.

## 5. Plan
Choose on half A and the 80 choice sentences; write the numbers into `scripts/forms.json` and push; then test one time on half B and on 30 new texts (`scripts/new-texts.json`, written before any sound). Forms: `airhigh`, `airreal`, `presenthigh`, `presentreal`. Folds `breath`. Clips k1 to k6, t1, t6, p1, -23 LUFS, mp3 128 kbit/s; the first ones early, from numbers that are not final.

## 6. First clips (29 December, 23:57 UTC): not final
`clips-first/`, forms `scripts/forms-first.json`, 128 kbit/s, commit ca5243338. Chosen on half A only, no test yet.
- `presentreal` against `presenthigh`: much less hiss over the whole voice, softer S, SH, CH, F.
- `airreal` against `airhigh`: softer S, SH, CH, J, T; S ends slowly to 16 kHz and not like a wall at 11 kHz.

## 7. What half A says (M; 13 women, 12 men)
Tables of all sounds and bands: `data/choice-woman.json`, `data/choice-man.json` (`goal` = middle, 10 %, 90 % of the readers; `ours` = our voice less the middle, and the list of faults). 6 of 1028 readings could not be laid on our sound; they are left out.

**The recording changes the high part as much as the person.** Middle readers of half A, dB against the own vowels:

| | men, vowels 5.5-7.5 / 7.5-9.5 / 9.5-11 kHz | men, S loud | women, vowels, the same bands | women, S loud | slope of the long-term spectrum, men / women |
|---|---|---|---|---|---|
| VCTK, microphone 2 | -48 / -48 / -52 | -5 | -46 / -51 / -52 | -10 | -4.8 / -6.1 dB for each octave |
| VCTK, microphone 1, the same readings | -47 / -45 / -50 | -2 | -42 / -44 / -45 | -6 | -3.6 / -4.8 |
| HiFi-TTS (near microphones, often made brighter) | -35 / -44 / -50 | +3 | -31 / -30 / -41 | -1 | -2.2 / -3.4 |
| ours before (`presenthigh`, `airhigh`) | **-29 / -36 / -38** | **+6** | -37 / -41 / -41 | 0 | -2.0 / -2.8 |

So one corpus is not enough for a goal. **Decision after I saw half A, before any test: the size of a repair goes to the mean of the three rows** (`scripts/goal.py`, `data/goalA.json`); the rule for a fault (outside the range of all readers) stays as in section 3.

**Faults of the man, largest first** (dB over the middle reader; in brackets: over the 90 % reader). 206 of 420 values are faults, 135 of them at 3 kHz and more.
1. **The vowels: +18 (7) at 5.5 to 7.5 kHz, +11 (6) at 7.5 to 9.5, +13 (9) at 9.5 to 11, +9 to 12 (4 to 8) over it.** The same in L, R, W, M, N (+14 to +21 at 5.5 to 7.5 kHz). This is the hiss and the buzz over the whole voice. The largest part is lower than the check of the last record looked: 5.5 to 7.5 kHz.
2. **S: +10 (4) in the loudness**, most at 3 to 5.5 kHz; also too wide at the low end (+7 at 1 to 2 kHz). SH, CH +7 and F +9 too.
3. K, P, G, B, V, DH: +10 to +18 at 5.5 to 11 kHz.

**Faults of the woman** (162 values, 83 at 3 kHz and more; most only 1 to 5 dB outside):
1. Vowels: +4 (3) at 1 to 1.5 kHz, +3 (1.5) at 80 to 250 Hz, +4 (1) at 2 to 3 kHz; +9 (1) at 9.5 to 11 kHz.
2. **S and Z: +8 to +12 (3 to 5) at 7.5 to 11 kHz, and 3 dB under the lowest reader over 14 kHz:** too bright, then a wall.
3. **SH, CH, JH: +11 to +15 (6 to 10) at 4 to 11 kHz**; K, T, G, HH +12 to +18 there.

**The teachers are the origin (M).** Against the same goal: am_michael has +14 to +16 dB at 5.5 to 11 kHz in vowels, L, N, V, K; af_heart +12 at 9.5 to 11 kHz in all sounds. Both end over 12 kHz.

## 8. The cause of the man's hiss (M: `scripts/parts.mjs`, `parts.py`)
Each source of the voice alone, the others off; the parts add up to the voice. Level in the vowels, dB against all of the vowels, 12 texts:

| kHz | 4-5.5 | 5.5-7.5 | 7.5-9.5 | 9.5-11 | 11-12.5 | 14-16 |
|---|---|---|---|---|---|---|
| all | -37 | -28 | -35 | -36 | -42 | -43 |
| the pulses of the folds alone | -47 | **-35** | -56 | -59 | -69 | -71 |
| with the noise of S, F, T beside the tube (`fout`) | **-37** | **-31** | **-37** | -43 | -48 | -59 |
| with the breath of the folds (`hf`) | -46 | -34 | **-38** | **-37** | **-44** | **-43** |
| middle reader | -39 | -47 | -48 | -51 | -55 | -59 |

(In N the noise beside the tube makes all of the sound over 4 kHz: -27 dB, without it -56.) Three causes, each one from the noise of the teacher that the networks copied:
1. **The network keeps the noise source of the lips and the tongue on in vowels and nasal sounds.** A person has no such noise there. It is the largest part at 4 to 9 kHz in L, M, N.
2. **The breath through the folds is white noise up to 24 kHz.** The networks knew only the part to 8 kHz. Real breath falls.
3. **The pulses have a hump at 5.5 to 7.5 kHz**, 12 dB over the middle reader: the colour of am_michael's microphone, learned as a part of the folds. This is a buzz, not a hiss. My forecast had only cause 2.

**The wall of both voices (M from the code, then from the sound):** the noise for S, F, T goes through two low-pass filters at 8.3 kHz (24 dB for each octave), because the networks learned at 16 kHz. The addition of the last record ended at 11.2 kHz.

## 9. The repairs (JavaScript; `scripts/forms.json`; no new data file)
Five small options of a person; without them there is no new step in the engine.
| option | what | man | woman |
|---|---|---|---|
| `hiss.vowel`, `hiss.open`, `hiss.N` ... | the noise of the lips and the tongue in vowels and in M N L R W Y, dB | -9; -11 to -15 | not used |
| `air` [Hz, dB] | the breath of the folds is weaker over this frequency | 7500, -13 | not used |
| `source` [[Hz, dB]] | peaks and dips of the folds and their breath, not of S, F, T | 4600 +12, 6500 -14 | not used |
| `hissTop` Hz | the two low-pass filters of S, F, T | 10000 | 9600 |
| `high.over` [dB, dB] | the noise over 7 kHz goes on to 13.4 and 16.5 kHz, weaker | not used | -5, -4 |

- The man does not need the addition `high` of the last record any more.
- A fifth number in `hiss`: the noise over a level grows only 0.3 times (T and P of the man), because single T ("two") were 15 dB over the middle: more than the 95 % value of the readers.
- Levels of single sounds: the man S -7.5, SH -10, CH -11, F -9, K -8 dB; the woman S -6, SH -6, CH -5, Z -5, T -6 dB.
- A dip in the woman's vowels at 200 Hz and 1250 Hz did not help (the other bands went up): not used.

## 10. First test on half B (M), and what it changed (30 December, 00:15 UTC)
Numbers frozen in b654d66cb before. `data/testB-*.json` holds this first test.
| half B | `presenthigh` | `presentreal` | `airhigh` | `airreal` |
|---|---|---|---|---|
| faults (of 420), at 3 kHz and more | 228, 153 | **138, 82** | 166, 113 | **132, 84** |
| largest fault (weight of section 3) | vowels 5.5-7.5 kHz, 415 | vowels 3-4 kHz, 59 | vowels 9.5-11 kHz, 173 | vowels 4-5.5 kHz, 79 |
| long-term spectrum, mean difference | 3.5 dB | 2.4 | 3.1 | 2.1 |
| slope (readers -5.0; men -6.4 to -3.6, women -7.3 to -4.7) | -2.0 | -3.9 | -2.8 | -4.3 |

**Two stop values were reached:** (1) S of the woman at 14 to 16 kHz is now +7 dB, over the 90 % reader, and her vowels there +15 dB: the soft end over 11 kHz is too strong. (2) T before a vowel of the man is +6 dB in the loudness, before +4: 2 dB worse. In addition the vowels of the man at 3 to 4 kHz went from +8 to +10 dB, because of the peak at 4600 Hz.

**So I change these three things, choose again on half A only, and test on new people, half C:** 8 women and 8 men of VCTK that no step used: women from England, the next ones in the order of their numbers (p225, p228, p229, p230, p231, p233, p236, p239), men from Scotland and Ireland (p237, p241, p245, p246, p247, p252, p255, p260), microphone 2, the 24 shared sentences. Half B is for this second form not a new test any more. Limits as in section 4. Written before any sound of half C was loaded.

## 11. The second form (frozen in e1d8cc451 before half C) and its test (M)
Changes against section 9: man `source` 3300 -3, 4700 +9, 6500 -14 dB, T +2 in place of +5; woman `over` -9, -8 in place of -5, -4, T 1 dB less, HH 2 to 3 dB less. Data: `data/testC-*.json`, `words.json`, `quality.json`, `likeness.json`, `checks.txt`. Half C: 8 women, 8 men, new for all steps.

| half C, 24 sentences | `presenthigh` | `presentreal` | `airhigh` | `airreal` |
|---|---|---|---|---|
| faults of 420 (all bands) | 240 | **160** | 240 | **164** |
| faults at 3 kHz and more | 161 | **92** | 155 | **85** |
| vowels at 4 / 5.5 / 7.5 / 9.5 / 11 / 12.5 / 14 kHz, dB over the middle | -1 +15 +11 +14 +11 +10 +12 | **-7 +2 +2 +6 +5 +4 +1** | +8 +10 +6 +8 +1 -3 -7 | +8 +10 +5 +4 0 +2 +4 |
| S, loudness; at 12.5 and 14 kHz | +12; +3, 0 | **+5** (inside); +4, +1 | +8; -7, -11 | **+2** (inside); 0, +3 |
| SH, CH, JH, F loudness | +10 +6 +6 +8 | **+1 -3 0 +1** (inside) | +7 +6 +7 +4 | **+1 +1 +2 +1** (inside) |
| T before a vowel; last T | +2; -4 | +3; -1 | +8; -3 | +5 (outside); -6 (outside) |
| slope of the long-term spectrum (readers: men -4.8 [-6.0, -3.7], women -5.5 [-6.8, -4.4]) | -2.0 | **-4.3** | -2.8 | **-4.4** (at the edge) |
| long-term spectrum, mean difference | 3.4 dB | **2.1** | 3.3 | **2.2** |

Half C has only one microphone kind, and its range is narrow (8 readers), so more values are "faults" than in half A. The comparison old to new is fair; the number alone is not.

| 30 new texts | `presenthigh` | `presentreal` | `airhigh` | `airreal` | limit |
|---|---|---|---|---|---|
| wrong words of 369, small.en; Parakeet | 1; 1 | 1; 1 | 1; 1 | 1; 1 | kept (the one word is "neighbour", spelled "neighbor") |
| UTMOS22 (error 0.03 to 0.04) | 4.02 | 3.97 | 4.18 | 4.13 | kept (0.05 less) |
| beat of the hiss with the pulses, 7.5 to 11 kHz | 0.86 | 0.90 | 0.91 | 0.91 | kept |
| clicks; not finite; largest sample | 0; 0; 0.79 | 0; 0; 0.78 | 0; 0; 0.73 | 0; 0; 0.73 | kept |
| 7.5 to 11 kHz in all vowels and L R W Y M N, middle and 95 % | -38, -28 dB | **-48, -37** | -44, -28 | -47, -31 | |
| loudest single S, SH, CH, F, T, dB over the goal | 10 9 11 15 11 | **3 0 2 12 11** | 13 9 13 22 13 | **7 3 8 18 7** | not over the old form: kept |
| likeness to the ten ARCTIC readers, highest: resnet, TitaNet, eres2net | .19 .35 .18 | .22 **.36** (.34 to .37) .21 | .23 .31 .10 | .23 .33 (.31 to .35) .11 | man **missed by 0.01** |
| likeness to the 66 readers of the goal (same three), highest | .36 .34 .31 | .36 **.41** (.37 to .43) .31 | .38 .44 .28 | **.40** (.36 to .42) **.43** (.38 to .46) .29 | **missed by both** |

Pieces of 1, 7, 10 and 50 steps: the same samples. Rates 48, 44.1 and 24 kHz: finite. With other pitch, speed or folds the largest sample of the man is 1.09 (old form 1.14); the output has a limiter at -3 dB (R: `geckospeach.js`). Eight persons without the new options: 216 sounds equal to the engine of 2250a3e2a; the voice of today (without `new-voice.js`): equal in two texts. Audio thread for one second of sound: `airhigh` 173, `airreal` 172, `presenthigh` 190, `presentreal` 182 ms (least of 9 runs).

**The likeness limit is not kept.** One stop value of section 4 is reached: the man was under 0.35 for TitaNet (0.34) and is now 0.41, to VCTK p226. What this means:
- Real readers in the same set are nearer to each other than our voices are to them: the nearest other reader has 0.39 to 0.56 (middle value), and 22 to 31 of 32 to 34 readers have another reader over 0.35. With 66 readers in place of ten, 0.35 is a very strict limit for the highest value.
- The man came nearer to most men at the same time (mean TitaNet 0.17 to 0.21; four men over 0.35, before none). That is the effect of a more usual spectrum, not a step to one man. The mean of real men to each other is 0.28. No number was chosen with p226 as a goal.
- The woman's values are almost the same as before (0.38, 0.44, 0.28).
- I do not change the limit after the number. The coordinator and the owner decide.

**Other limits:** man, vowels inside the range: only in part (4 kHz: 2 dB too weak; 9.5 kHz: 2 dB too strong). T of the woman: outside, but 3 dB better before a vowel; the last T is 3 dB worse (-6; sixteen sounds in half C; +2 in half B; so not sure).

## 12. What is still different from real readers, in order
1. Man: vowels at 4 to 5.5 kHz 7 to 9 dB too weak, S too strong at 3 to 4 kHz (+11; his S is too low in frequency: this is the place of the narrow part, not a level).
2. Woman: vowels, M, N at 3 to 5.5 kHz 4 to 10 dB too strong (this can be heard as thin or nasal: I), and SH too weak at 1.5 to 3 kHz (its low resonance is missing).
3. Woman: one F ("from" in r28) is 18 dB over the middle (old form 22): a whistle at 4 kHz. Single faults of the picture network remain.
4. Both: too much under 100 to 160 Hz in vowels, M, N, Z (+2 to +8).
5. **The lower and the higher man still have the old hiss.** They use the networks of the man, so the same `source`, `air`, `hiss.vowel`, `hiss.open` should repair them (N: not tested).
6. Nobody has listened yet. All of this is levels; nothing here measures melody or life in the voice.

## 13. Clips and page
- Clips, final: `clips/` (commit ca5f34d17), 36 mp3, all -23.5 LUFS. First clips: `clips-first/` (ca5243338).
- `scripts/page.mjs` makes the page with four persons from `snapshots/people-live-6`; test: `../high-sounds-20261229/scripts/page-check.mjs`. In Chromium at phone size: first sound 62 to 75 ms, Stop silent, all choices of the folds, 0 errors, no scroll to the side. Because a limit is not kept, the folder is **not** in the repository; the coordinator decides.

## 14. Independent check (started 30 December 2026, 00:33 UTC)
Another agent. I had read sections 1 to 13, the scripts, the code of the engine, and section 12 of the record of the high sounds before. No training. **This plan was pushed before the first number of the check.** Own scripts: `scripts/check/`, results: `data/check/`. I cannot hear.

**Texts:** 40 new ones, `scripts/check/texts.json` (many S, SH, F, TH, H and stops, and sentences with almost only voice), and 74 words that differ in one sound (`scripts/check/pairs.json`), each in the same short sentence. Folds `breath`.

**Readers, new for all steps (half D):** VCTK, microphone 2, women p361 p362 p234 p240 p244 p249 p250 p257 p262 p267 p276 p282 p293 p313, men p263 p271 p272 p275 p281 p284 p285 p286 p287 p292 p298 p304 p326 p374; the shared sentences and up to 12 own sentences of each, which no step used. And a third kind of recording: LibriTTS (24 kHz, CC BY 4.0, read), dev.clean and test.clean, the 20 readers with the most sentences, up to 12 sentences with 5 to 18 words of each; over 11 kHz it is not used. For rhythm and melody also the readers from the USA and Canada of halves A and B: nobody measured these two on them.

| question | measure | limit, or forecast (I) |
|---|---|---|
| Readers or sentences of the test used for the choice? | own program: lists of the halves, sentences of A, B, C, the 80 choice sentences, the 30 texts, my 40 | no reader in two halves; equal sentences are named |
| Limits changed after numbers? | sections 1 to 5 and `forms.json` against their commits | equal |
| Clips from the committed code? | all 36 made again | equal byte for byte |
| Levels against new readers | own program (not `measure.py`): bands and loudness of each sound on half D, old and new form | fewer values outside the range than the old form at 3 kHz and more; S, SH, F, CH, vowels at 5.5 to 11 kHz inside the range; forecast: kept |
| Single sounds that are too loud | loudest 5 % of each kind on my 40 texts, against the 95 % value of all readers | not over it by more than 3 dB |
| Sounds that are now missing | weakest 5 % of S, SH, CH, F, TH, HH, T, K, P against the 5 % value of all readers; and against the noise and the voice beside them | not under it by more than 3 dB; forecast: K, P, F of the man are at risk (8 to 11 dB less) |
| Words, clear | small.en and Parakeet, my 40 texts | not over the old form by more than 4 in each |
| Words, with noise | the same with noise of the shape of speech and with the noise of a street (more low sound), 5, 0 and -5 dB; the same noise for old and new, equal loudness of the voice | in the sum over the noises not over the old form by more than 2 standard errors of the paired difference (over the texts), and not by more than 3 % of the words |
| Words that differ in one sound | the 74 words, clear and with noise at 5 dB; share that small.en and Parakeet write right | not under the old form by more than 5 of 100 |
| Dull or closed? | part of the power over 2, 4 and 8 kHz in the whole speech; slope; vowels alone at 2 to 4 and 4 to 5.5 kHz | inside 10 to 90 % of the readers |
| Hiss between the sounds | level in pauses, in closures of T, K, P; noise against pulses in vowels at 2 to 4, 4 to 8 kHz, in readers and ours | not over the old form; not over the 90 % value of the readers |
| Likeness | three models; the 66 readers, my 48 new ones and ten of ARCTIC; my texts; a second set of sentences of the nearest reader. What a real "same person" gives in the same models, and how often a random reader is as near | value 0.35 or less, as before; named: how far from "the same person". Forecast: over 0.35 for one or more of 124 readers, far under the same person |
| Other persons | sha256 against `people-live-6`, with other rates, pitches and folds than `same.mjs` | equal |
| Work of the audio thread | least of 9 runs | not over the old form by 15 % |
| **All kinds of faults** (rhythm, melody, voice, single sounds, transitions) | the shared VCTK sentences: for each reader and for our voices one value for each measure: speed, pauses, length of each sound against the mean reader, long to short vowels, last vowel; width of the melody, its likeness to the mean melody of the readers, fall at the end, change from sentence to sentence; harmonics to noise in bands, change of period and loudness, peak of the cepstrum; speed of the change of the spectrum at borders and inside sounds, variation of one sound from place to place; UTMOS22 | place of our value in the readers; outside 5 to 95 % is a fault; order by distance in standard deviations of the readers |

**Forecast (I) of the first fault:** woman and man: not a level any more, but the melody or the rhythm: too little change from sentence to sentence, and sounds with too equal length and spectrum.

If I find a small fault and repair it, I choose the number on half A and the 80 choice sentences, test it on half D and on 24 more texts, and name both. The table of section 11 stays.

### First results of the check, and a plan for repairs (30 December, 01:09 UTC, before any number of the repairs)
**The borders of the VCTK readers were wrong in 28 to 47 % of the places (M).** `measure.py` lays the whole file on our sound, and the path may stretch only 3 times. But a VCTK file has 0.4 to 0.9 s of rumble before the first word. So the first words landed in the rumble. Test with known borders (our man as the "reader", 0.7 s of rumble before him): 19 % of the borders are more than 50 ms wrong, without the rumble 4 %. `scripts/check/lay.py` cuts the quiet parts first (3 %) and leaves out a reading if more than one of ten vowels is almost silent. The middle values of the readers move by only 0 to 3 dB (S +2 to +3 dB over 3 kHz), because a middle value forgives wrong places. So the choice stays usable; the ranges of the test tables were too wide. My first run had the same fault; the tables in `data/check/` are the repaired ones.

**Two faults for a repair, from the levels on half D and LibriTTS:**
1. **"sh" of the man is too much like his "s".** Power at 2 to 4 kHz less power at 5.5 to 9.5 kHz, SH less S: 21 men of VCTK 19 dB (lowest 11), 6 of LibriTTS 11 (lowest 4); `presenthigh` 5.2, **`presentreal` 2.4**. The repair of section 9 made it worse. Cause (each path alone): all of his SH over 4 kHz comes from the noise beside the tube, which has the colour of S.
2. **"sh" of the woman has too little body:** at 2 to 3 kHz -11 dB (VCTK) and -15 dB (LibriTTS), at 3 to 4 kHz -3 and -11; `airhigh` had -5 and -9, +3 and -5. The same in CH.

**Repair (numbers only):** the two paths of SH, CH, ZH, JH, chosen on half A with the right borders and the texts with SH or CH of the 80 choice sentences. **Test:** 24 new texts (`scripts/check/texts-2.json`, written now) and half D and LibriTTS.
| limit | |
|---|---|
| SH less S, man | 8 dB or more (the lowest VCTK reader has 11, LibriTTS 4) |
| SH and CH loudness against the middle reader | within 3 dB, or inside the range |
| SH, woman, 2 to 4 kHz | nearer to the middle than `airreal`, in both corpora |
| words with SH, CH, S; all words | not fewer right than before |
| all other sounds | the same samples outside these sounds (but for the filters' tails) |

**Trial, not a repair:** the man's folds are too regular (peak of the cepstrum 14.4 dB; 11 real men of ARCTIC and LibriTTS 8.5 to 12.3; change of the period 1.7 %; the men 2.3 to 3.4 %). The woman has rules for this (`pulses`, `leak`), the man does not. I try them on him, chosen on the choice sentences, and give the result as a trial form with clips. Limits: peak of the cepstrum 9 to 12.3; change of the period 2.3 to 3.4 %; not one of ten vowels without pitch; wrong words not over the old form by 4; clicks 0; UTMOS22 not under by 0.1.

**Choice (M, half A and 26 choice sentences; 01:20 UTC, before the test):** man, form `presentreal2`: SH [-18, -8], CH [-16, -8.5], ZH [-14, -6], JH [-11, -5] in place of [-10, -10], [-11, -11], [-7, -7], [-6, -6]: SH less S 2.3 -> 11.6 dB, loudness of SH +1 -> -1 dB. Trial `presentfolds`: the same and `pulses` { weaker 18, period 0.8, slow 0.8, grows 1, strength 0.3, most 3, edge 6, full 400 } and `leak` [6, 9, 6, 0]: peak of the cepstrum 14.0 -> 12.3 dB, change of the period 1.7 -> 2.7 %. **Woman: no change.** More body in SH made it 3 dB louder than before (+5 over the middle), and against half A (right borders) the gap at 2 to 3 kHz went only from -9 to -7 dB: this is not a repair by these numbers.

### Results of the check (M unless another letter is given; no person has listened)

**What is right in the report of sections 1 to 13.**
| check | result |
|---|---|
| limits and forecasts | sections 1 to 5 are equal to their first commit; `forms.json` was frozen (00:12:31) before the data of half C (00:15:17) |
| readers | no reader is in two halves. **But half C has new readers, not new sentences:** its 24 shared sentences are also in A and B |
| texts | no equal texts between the 30 texts, my 40 and the VCTK sentences |
| clips | all 36 made again: equal byte for byte |
| other persons | 256 sounds of 8 persons (other rates, pitches, folds, 44.1 and 48 kHz) equal to `people-live-6` |
| levels, 47 new readers | values outside the range at 3 kHz and more, old -> new: woman 121 -> 63 (VCTK), 8 -> 4 (LibriTTS); man 156 -> 97 and 41 -> 28. The repair is real on a third kind of recording too |
| hiss between the sounds | quietest 5 to 30 % of the speech at 4 to 11 kHz: inside the readers or under them for both; man 9 to 11 dB less than before at 30 % |
| audio thread, least of 9 runs, ms for 1 s of sound | man 200 -> 191 (`presentreal2` 189, `presentfolds` 190), woman 178 -> 179; pages 107 to 114: no real change |

**What is wrong or missing in it.**
1. The borders of the VCTK readers (above). The middle values stay usable; the "error 8 ms" of the record is true only for a file without a quiet start. `measure.py` still has this fault: use `scripts/check/lay.py` for new work.
2. **The man's SH came too near to his S** (5.2 -> 2.4 dB; every reader has more). No measure of the plan could see it, because each sound was compared alone. Repaired, see below.
3. **A hole at 4 to 5.5 kHz in the man, new from the repair:** vowels -4 (VCTK) and -9 dB (LibriTTS), L -9 and -12, M, N, NG -10, W -8 and -9, G -9 and -12; before it was near 0. Named in section 12 for vowels only. Not repaired.
4. The man is a little dull against LibriTTS: power over 1 kHz -11.5 dB (readers -10.9 to -6.4), over 2 kHz -16.0 (-13.8 to -10.5). Against VCTK he is inside the range. The woman is inside for both.
5. The woman's SH and CH have less body at 2 to 4 kHz than before: SH -11 / -15 dB at 2 to 3 kHz (VCTK / LibriTTS), before -5 / -9; CH -8 / -19, before -3 / -14. Not repaired: my trial made SH too loud.
6. Single sounds, my 40 texts, limit 3 dB: too loud: the last T of the man (+6.9 and +3.8 dB over the 95 % value; not changed by the repair), his T before a vowel (+4.7 and +3.0; before +6.8 and +5.1), the last T of the woman (+4.4, LibriTTS only). Too weak: N of the man (-10.5 and -9.0; before -8.2 and -6.8), his NG (-8.3, VCTK), his last K (-11.1; before -8.8). **The limit is missed;** S, SH, F, TH are not missing.

**Repair on the branch: `presentreal2`** (`scripts/forms.json`). Only the four `hiss` numbers of SH, CH, ZH, JH are different from `presentreal`. Test on 24 new texts and my 40: SH less S 3.5 -> 13.0 and 2.4 -> 11.9 dB (VCTK lowest 11, LibriTTS lowest 4): limit kept. Loudness of SH -1.6 and -3.9 dB: inside the VCTK range, on my 40 texts 1.7 dB under the LibriTTS range (before 0.4 under). CH -2.3 and -5.8: inside VCTK, under LibriTTS (before the same). Outside these four sounds the samples are equal to 3 millionths of full scale. Words: no difference clear (5 and 9 wrong of 449 before and after), none in noise (-2, standard error 10); of the 74 words one less is right clear ("sheet"), none less in noise at 5 dB. Clips: `clips-check/<text>-presentreal2.mp3`. **The published https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-7/ has `presentreal`, not this form.**

**Words.** Clear: kept. My 40 texts (449 words), wrong in Parakeet / small.en: man 6 -> 5 and 8 -> 9, woman 3 -> 2 and 9 -> 8. The 74 words that differ in one sound: man 70 -> 70 and 69 -> 69, woman 69 -> 68 and 69 -> 69.
**In noise the new man is less clear than the old one: limit missed.** Parakeet, equal loudness, the same noise:
| noise of the shape of speech / of a street; dB of voice over noise | 5 | 0 | -5 | street 5 | 0 | -5 | sum |
|---|---|---|---|---|---|---|---|
| man, wrong of 449, `presenthigh` -> `presentreal` | 11 -> 23 | 51 -> 71 | 269 -> 316 | 10 -> 15 | 27 -> 35 | 144 -> 190 | **+137, standard error 20; 5.1 % of the words** |
| woman, `airhigh` -> `airreal` | 6 -> 6 | 34 -> 30 | 212 -> 235 | 8 -> 6 | 13 -> 17 | 77 -> 73 | +16, standard error 14; 0.6 % |

The 74 words at 5 dB: man 44 -> 40 (lost: sip, three, tip, leaf, bat, van, ear), woman 51 -> 53. A brighter voice is easier to hear in a noise that falls to high frequencies, so a part of this is the price of a natural slope. Therefore I also gave the same noise to twelve real readers of VCTK (24 shared sentences, `noisereal.py`; not in the plan): wrong at 0 dB in noise of the shape of speech: man 4.8 -> 5.3 %, seven real men 6 to 41 %; at -5 dB in street noise 17.5 -> 25.8 %, real men 18 to 70 %; woman 4.0 -> 4.5 %, five real women 12 to 21 %. **So he lost clearness, but he is still clearer than at least six of the seven real men in each noise.** The hole at 4 to 5.5 kHz is a probable part of the cause (I).

**Likeness.** Limit 0.35 not kept, as the report says. Against 103 readers (55 women, 48 men; VCTK and LibriTTS), my 40 texts, highest value of the three models: man 0.39 -> 0.45 (p298, TitaNet; `presentreal2` 0.46; the two other models 0.34 and 0.30), woman 0.46 -> 0.45 (p236, TitaNet). To the ten ARCTIC readers: man 0.35, `presentreal2` 0.36, woman 0.33. What the values mean: two sets of sentences of the same reader give 0.89 or more in each model (middle 0.92 to 0.96); a real reader has 0.40 to 0.56 (middle) to the nearest other reader. **So neither voice is a copy of a reader; both are nearer to one reader than the old limit, and less near than most real people are to somebody.** The nearest reader is not the same in the three models. The repair moved the man nearer to p298 in one model (+0.06). The ten HiFi-TTS readers were not in my test.

**UTMOS22.** My 40 texts: man 3.95 -> 3.91 (`presentreal2` 3.91), woman 4.10 -> 4.04 (standard error 0.04): inside the limit of 0.1. Five of six LibriTTS readers have 4.19 to 4.42 on their own texts.

### All kinds of faults: what a listener would hear first
The same 24 VCTK sentences by 34 women and 21 men (22 and 7 from the USA or Canada), and the recordings of ten ARCTIC and twelve LibriTTS readers as a control for the voice and the end of the melody. Tables: `data/check/all.json`, `all-us.json`, `melody.json`, `tune.json`, `voice.json`. **Two numbers of my first table were false:** "our lengths are not like those of the readers" and "our speed is too equal" come from the borders, which are exact for us and laid for the readers. Lengths from the score against the mean reader: r 0.92 for the woman and 0.83 for the man, as good as a reader; the total length of a sentence also varies as in readers (`lengths.py`, `speed.py`).

**Woman: the melody.** (M for the numbers; that it is the first thing heard is I.)
| measure, no borders needed | ours | readers 5 %, middle, 95 % |
|---|---|---|
| likeness of the tune of one sentence to that of the next (r) | **0.57** | 0.14, 0.35, 0.56 |
| end of the sentence under the middle, semitones | **-5.9** | -2.8, -1.8, -0.6 |
| how much the width of the melody differs between sentences | **0.10** | 0.11, 0.18, 0.35 |
| start over the middle, semitones | 7.1 | 4.1, 5.8, 7.3 |

So she starts high, falls deep, and does this again in each sentence. The seven women of LibriTTS on their own texts end at +1.1 to -3.7, she at -3.3 to -5.8 on the same texts; the five women of ARCTIC at -1.7 to -3.3.

**Man: the voice is too regular, a buzz.** Peak of the cepstrum 14.4 dB (the repair made it higher: 13.6 before); the eleven men of ARCTIC and LibriTTS 8.5 to 12.3, the 21 men of VCTK 7.7 to 9.9 (5 to 95 %). Change of the period from pulse to pulse 1.7 %; those men 2.3 to 3.4 %. The woman has rules for uneven pulses and for breath in a weak voice (`pulses`, `leak`), the man has none. His second fault is the same end of each sentence: -4.9 semitones (VCTK -3.5 to -1.0; the best comparison, five men of LibriTTS on the same texts, -0.8 to -5.3 and he -4.4 to -5.2), and the width of the melody is more equal than in any reader (0.06; readers 0.10 to 0.23).

**Smallest next step.**
- Man: listen to `clips-check/<text>-presentfolds.mp3` beside `presentreal2`. This trial gives him the rules of the woman's folds with own numbers: peak of the cepstrum 14.0 -> 12.3 dB, change of the period 1.7 -> 2.7 % (choice texts). Test on my 40 texts: words clear 5 -> 6 (Parakeet) and 9 -> 9 (small.en), in noise +10 (standard error 25), but 3 of the 74 words less in each judge (fake, pack, bat; fin, thin, bat), and UTMOS22 3.91 -> 3.81: **0.11 less, so one of its limits is just missed.** Therefore it is a trial for the ear, not a repair. If it sounds less like a buzz, take it. It is only numbers, no new code.
- Woman (and man): make the fall at the end less deep (about half, -3 semitones) in statements inside a text, and let the width change from sentence to sentence. One number for each sentence in the plan of the melody. Not tried here. A branch about the rhythm and melody of real readers (`real-rhythm-20261230`) was already in work on this machine during my check.

**Not tested:** Safari, a real iPhone, listeners, the ten HiFi-TTS readers with right borders, long texts, `lower` and `higher` with these options, small.en with noise (too slow on the shared machine).
