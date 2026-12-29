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

## 6. A larger body: choice on the dev sentences
The first trials (`data/sweeps.json`):
- 0.25 in place of 0.4 of bdl minus rms, new filters (start of the plan, trial `r`): colour 2.0 dB, size 1.10, TitaNet 0.35 to slt. One section more: size 1.07, but 0.44 to slt. Other parts of slt and clb do not help (0.43 to 0.44).
- **A better way: a part of the movements of the two men, both with plus** (bdl 0.3, rms 0.3, slt 0.3, clb 0.1). Then F2, F3 and F4 are lower in the same short tube: ratios 1.05, 1.00, 1.05 in place of 1.09, 1.05, 1.12, with TitaNet 0.38 and SH at -11 dB. The nearest reader changes between clb and slt; the best is in the middle.

**First clips: `clips-first/`** (`scripts/forms-first.json`): `body` (as live, byte for byte) and a first `repaired`: hisses and colour repaired (S -15, SH -8, colour 1.8 dB), size not yet (1.10 as `body`), TitaNet 0.34. **It is a step on the way; the final form will have its own clips in `clips/`.**
