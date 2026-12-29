# Repair of the woman's form "body" (started 29 December 2026, 19:10 UTC)

Branch `wip/geckospeach-woman3`, from `wip/geckospeach-woman2` (ba5fa7bc5). M measured, R read, I inferred, N not tested. **No person has judged the repaired voice. Computer scores do not prove a good voice.** No training in this work.

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
`body` is text to speech of the woman with her own picture network (`../woman-picture-20261229/README.md`). It is live as "Woman, new" in `snapshots/people-live-3`. The check there found three faults (R):
1. SH is 1.0 dB *over* the vowels (af_heart -5.6, slt -12.0, clb -9.1). The check gives no cause.
2. The sound is too bright: colour 3.0 dB from slt and clb, limit 2.5.
3. The formants are 8 to 15 % high. So she can sound too small for a woman of 33.

Can the numbers of the person repair this without a training, and is she still a new person?

## 2. Plan
1. **Cause of the strong SH, CH, ZH, JH.** Change one thing at a time in the same text and read the tracks that the mouth network gives (loudness of the hiss inside and outside the tube, corner, peak) and the sound. Then one repair at the place of the cause.
2. **Colour and size.** Start: trial `r` (0.25 in place of 0.4 of the difference bdl minus rms). Then the number of sections, the length, the throat and the larynx, one at a time.
3. **Choice:** only on dev sentences: the 20 of `../text-20261229/scripts/dev.json`, and 12 new ones, `scripts/hiss-dev.json`, because the 20 hold only one SH. The nine listening texts choose nothing.
4. **Test, one time:** 30 new texts, `scripts/new-texts.json`, written before any sound was made. Folds `breath`, as on the page.

## 3. Forms
`body`: as live now. `repaired`: the result of this work.

## 4. Measures, forecasts and limits (before any number)
Scripts of the earlier records; the new one is only for the hisses (all of S, Z, SH, ZH, CH, JH, one by one; level against the vowels, 1 to 7.5 kHz, middle value).

| on the 30 new texts | `body` (R, other texts) | forecast for `repaired` (I) | good enough | stop: not for the page |
|---|---|---|---|---|
| SH against the vowels | +1.0 dB | -7 | -13 to -5 | over -3 |
| S | -13.5 dB | -11 | -15.5 to -9.5 | over -7 |
| CH, JH, ZH | N | as af_heart within 3 dB | inside the range of slt, clb and af_heart, 2 dB wider on each side | over af_heart by 5 |
| colour, 14 bands, from slt and clb | 3.0 dB | 2.1 | 2.5 or less | not better than `body` |
| F2: error against slt and clb | 9.2 % | 8 | 9.5 or less (af_heart 9.1) | over 13 |
| mean of the ratios of F1, F2, F3 (size) | 1.105 | 1.06 | 1.07 or less | not lower than `body` |
| **likeness to each of ten ARCTIC readers, three models** | 0.21 0.30 0.16; in other texts 0.20 0.34 0.14 | 0.25 0.35 0.20 | the value 0.35 or less in each; "sure" only if the upper end of its 90 % range is also 0.35 or less | value over 0.35 |
| likeness to af_heart | 0.04 0.45 -0.05 | 0.10 0.47 0.03 | not over two different women (0.53 0.52 0.45) | over it in two models |
| women less men | 0.17 0.09 0.17 | 0.17 0.10 0.17 | 0.08 0.06 0.03 or more | |
| wrong words, Whisper small.en / Parakeet | 18 / 14 of 430 | as `body` | not more than 4 over `body` | 13 more |
| median pitch | 186 Hz | 180 to 190 | | |
| clicks; values not finite | 0; 0 | 0; 0 | 0; 0 | any |
| loudness of the clips | -23 LUFS | | within 0.5 | |
| other persons of the page | | equal | all sha256 equal | one is different |
| page checks; first sound | pass; 59 to 75 ms | pass | pass; under 300 ms | |

The 90 % range: 200 random choices of the 30 texts, as in the check.
**The risk (I):** a larger body is nearer to slt and clb, because their tubes are longer. In the earlier work one section of the tube changed the highest likeness from 0.31 to 0.42 (TitaNet). So "larger" and "a new person" pull against each other, and I expect only 3 to 5 % more size. If both cannot be had, the likeness wins.
**Forecast for the cause of SH (I):** the length 0.93 moves the peak of the hiss up, on a resonance of the tube, and the mix goes past its speakers (bdl +0.35, rms -0.40), so the loudness of the hiss is outside the range of all speakers.

## 5. The cause of the strong SH and of the bright sound (M, 32 dev sentences, folds `breath`)
**S and SH are made in two different ways.** The mouth network makes S beside the tube (`fout`), so the tube does not change it. But it makes SH, ZH, CH and JH mostly as very strong breath at the folds over 2.4 kHz (`n3`, `n4`: -10 to 0 dB; in S -45 to -30 dB). This noise goes through the whole tube. So each change of the body changes SH, and not S.

One change at a time (start: 0.25 of bdl minus rms, 37 sections), level against the vowels, dB (`scripts/hisses.py`):

| | S | SH | CH | JH | ZH |
|---|---|---|---|---|---|
| slt / clb (recordings, a quarter of all sentences) | -12.6 / -14.3 | -13.1 / -9.4 | -9.5 / -6.2 | -12.3 / -10.0 | -16.7 / -12.6 |
| af_heart | -14.9 | -10.7 | -6.9 | -8.3 | -9.6 |
| **`body`** | -14.9 | **+0.2** | **+1.6** | -2.7 | -4.3 |
| `body`, filters only from slt and clb | -18.3 | **-3.4** | -1.7 | -7.1 | -9.0 |
| start | -9.7 | -4.0 | -2.1 | -6.0 | -7.9 |
| start, length 0.93 | -10.2 | **-0.2** | +1.5 | -2.3 | -4.0 |
| start, larynx 1.7 | -18.9 | -10.0 | -8.8 | -11.9 | -13.4 |
| start, soft 3 | -9.1 | -2.9 | -1.0 | -4.8 | -6.6 |

So there are three causes:
1. **The mix also mixed the microphones (3.5 dB).** `body` has 0.4 of the difference "bdl minus rms". Their fixed microphone filters are 14 dB apart at 3.2 to 4 kHz (their recordings, not their mouths). The filter of the mix has +7.5 dB there; slt has +2.8, clb +0.2. SH has its peak there. The vowels get the same error: this is also the largest part of "too bright" (colour 3.5 -> 2.6 dB with the filters of slt and clb).
2. **The short tube (4 dB)**: its resonances over 2.4 kHz make the breath of SH stronger, but not S.
3. **`soft` (1 dB)**: it makes all breath stronger, also in sounds with no voice.
The wide larynx makes the *vowels* louder: all hisses get weaker by the same amount. It hides a part of the fault in S.

*Wrong idea on the way:* I thought that the rule "S and SH move with the tube" (peak divided by the length) was the cause. A test with no move changed S by 0.6 and SH by 0.2 dB. Not the cause; the rule stays.

The likeness did not change with the filters (TitaNet 0.33 -> 0.35, the others 0.00). In the earlier record the test `w2W` changed the filters only over 7 kHz; this test is the complete one, and the answer is the same.

**The repair:** (a) `filters` in a form (`../woman-picture-20261229/scripts/make.py`): the fixed filters come from the two real women only, 0.45 slt and 0.55 clb. (b) `hiss` of a person in `new-voice.js`: dB for single sounds, because S and SH need different corrections in each body.

## 6. A larger body: choice on the dev sentences (M; 70 trials, `data/sweeps.json`)
| step | nearest reader, TitaNet | F1 F2 F3 F4, ratio to slt and clb | mean of the first three | colour, dB | UTMOS22 |
|---|---|---|---|---|---|
| `body` | 0.33 slt | 1.09 1.09 1.09 1.09 | 1.088 | 3.5 | 3.30 |
| trial `r` with the new filters (`r1`) | 0.35 slt | 1.17 1.09 1.05 1.12 | 1.101 | 2.0 | N |
| the same, one section more (`c2`) | **0.44 slt** | 1.14 1.06 1.03 1.08 | 1.075 | 1.6 | N |
| no part of the men (`v3`) | **0.39 slt** | 1.20 1.01 1.00 1.08 | 1.070 | 1.7 | 3.95 |
| both men with plus (`z2`) | 0.34 clb | 1.19 1.00 1.00 1.05 | 1.065 | 1.6 | 3.91 |
| much of bdl minus rms (`y1b`) | 0.32 clb | 1.09 1.00 1.02 1.08 | 1.035 | 2.2 | **3.03** |
| first choice (`first-final`) | 0.34 slt | 1.18 1.01 1.02 1.09 | 1.067 | 1.5 | 3.75 |
| **`repaired`** | 0.34 clb | 1.16 1.02 0.96 1.12 | 1.045 | 1.7 | 3.70 |

1. **What made her larger without a longer tube:** the learned direction of the size. The mouth network also knows four of the readers played slower and faster (`b50`, `r51`, `r44`, `s33`, `s39`, `c35`); the difference of those pairs is "the same movements for a tube of n sections". Now the movements are those for 28 sections, but the tube has 35 (33 slices with the length 0.95). Then F2 and F3 go down by 6 to 12 %, while the tube stays as short as before; and the short tube is what keeps her away from slt and clb. This goes past all that the network heard (I: a risk; so I looked at UTMOS22 and the words).
2. **bdl minus rms costs naturalness, if UTMOS22 is right:** 3.0 to 3.4 in all forms with 0.35 or more of it, 3.7 to 4.0 in all others; `picture` has 3.75. `body` has 0.4 of it. UTMOS22 is no ear. But it is a second reason, besides the microphones, to take less: now bdl 0.46, rms -0.18.
3. **"Women less men"** falls to 0.05 0.06 0.00 with both men at plus. So rms stays a little under zero.
4. Lower pitch (1.62 in place of 1.72: 176 Hz) and less reach of the tongue: each 0.01 to 0.02 less likeness. But a reach of 0.88 opens the closed vowels (F1 of IY 476 Hz, slt and clb 356): so 0.94 now, and a longer throat (1.07), which makes IY closer (438).

**First clips: `clips-first/`, commit e6858b542** (`scripts/forms-first.json`): `body` (as live, byte for byte) and a first repair: hisses and colour (S -15, SH -8, colour 1.8 dB), size as `body`, TitaNet 0.34. It was a step on the way.

## 7. First test, 30 new texts (`scripts/new-texts.json`): the first choice misses the size
Chosen on the dev sentences, pushed (33bcc4391) and then measured one time (M): TitaNet 0.33 (0.32 to 0.34), colour 1.4 dB, S -11.8, SH -8.6, wrong words 5 / 6 of 307 (`body` 4 / 5, af_heart 3 / 3). **But the mean of the ratios was 1.077, limit 1.07** (`body` there: 1.083), because F1 was 21 % high: the closed vowels were too open. So this form did not keep the limits, and it is not the result.
I looked for the cause on the dev sentences (reach and throat, point 4 above) and made a second choice. **These 30 texts are now used. The second choice gets 30 other new texts, `scripts/new-texts-2.json`, written and pushed before its first number. The limits stay as in section 4.** Two tests are two chances; the reader must know this.

## 8. Second test, 30 other new texts (`scripts/new-texts-2.json`): one limit is missed
M, one time, the form frozen in commit 556d18438. Wrong words, small.en: `repaired` 7 of 262, `body` 2, af_heart 2. **The limit was "not more than 4 over `body`"; it is 5 over. So the repaired form does not keep all limits.** Parakeet: 3 against 2. The other numbers follow below.
