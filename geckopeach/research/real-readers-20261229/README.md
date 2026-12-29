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
`clips-first/`, forms `scripts/forms-first.json`, 128 kbit/s. Chosen on half A only, no test yet. Commit: see the line below.
- `presentreal` against `presenthigh`: much less hiss over the whole voice, softer S, SH, CH, F.
- `airreal` against `airhigh`: softer S, SH, CH, J, T; S ends slowly to 16 kHz and not like a wall at 11 kHz.
