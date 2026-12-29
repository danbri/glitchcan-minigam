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
