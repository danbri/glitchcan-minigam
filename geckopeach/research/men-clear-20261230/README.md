# Clearer men (started 30 December 2026, 02:35 UTC)

Branch `wip/geckospeach-men2`, from `wip/geckospeach-readers` (79d4a8b37). The independent check in `../real-readers-20261229/README.md` (section 14) found the faults. M measured, R read, I inferred, N not tested. **No person has judged the new forms. Computer scores do not prove a good voice.** No training. I cannot hear.

Sections 1 to 4 and the test texts were written and pushed before the first number of this work. I had read all of the record before.

## 1. The questions
1. The man (`presentreal2`) has a hole at 4 to 5.5 kHz: vowels 4 (VCTK) and 9 dB (LibriTTS) too weak, L M N NG W G 8 to 12 dB. What makes it? How can the pulses of the folds or the resonances of the tube fill it, without more noise?
2. Single sounds: N, NG and the last K too weak, the last T too loud, S too strong at 3 to 4 kHz.
3. The lower and the higher man still have the old hiss. The same repair for them. The lower man gets the size of a large but usual man (tube 18 to 19 cm in place of 20.4).
4. Each step also with less regular folds (`presentfolds`). Is the hole a part of the too regular sound?

## 2. How I find the cause (each source alone)
- Each part of the way alone, as curves: the pulse (the model of the folds, the five learned curves, the sharp corner of the closing), the tube (its answer in each vowel: places and widths of the resonances to 8 kHz), the filter of the microphone and the colour of the hiss, the filters that the last repair added (`source`, `colour`).
- Then the same in the voice: the pulses alone, the noises alone, level in the vowels and in L M N NG W G in bands (`../real-readers-20261229/scripts/parts.mjs`).
- A cause is accepted only if a change of this part alone moves the hole.

## 3. Readers and texts
| | choice | test, one time |
|---|---|---|
| VCTK, microphone 2 | the 10 men of half A | the men that no step has used: p251, p347, p364, p376 |
| LibriTTS (24 kHz, CC BY 4.0) | men of dev.clean and test.clean (used by the check, so they are no new test) | up to 16 men of dev.other and test.other, new for all steps |
| texts | the 80 choice sentences; the texts of the check (`q`, `u`), which are used up | 40 new texts, `scripts/new-texts.json`; the sentences of the new readers |

The sex of the LibriTTS readers comes from the pitch (middle under 155 Hz), because the copy has no list of speakers. Borders: `../real-readers-20261229/scripts/check/lay.py`. Levels: `check/levels.py`, dB against the own vowels. The goal is the mean of the middle reader of VCTK and the middle reader of LibriTTS: one kind of microphone must not decide. Over 11 kHz only VCTK counts.

## 4. Limits and forecasts (I), before any number
Old form: `presentreal2` for the man, `lower` and `higher` for the two others. Folds `breath`.
| on the test | forecast | good enough | stop |
|---|---|---|---|
| vowels at 4 to 5.5 kHz against the goal | -6 now; -1 after | within 3 dB, or inside the range of both kinds | further than now |
| L M N NG W G at 4 to 5.5 kHz | -10 now; -3 after | within 4 dB of the goal, or inside the range | further than now |
| noise alone in the vowels at 4 to 11 kHz, against the old form | the same | not over by more than 1 dB | over by 2 dB |
| vowels at 5.5 to 7.5 kHz, all sound (buzz) | +1 more than now | not over the 90 % reader of VCTK by more than 1 dB | over it by 3 dB |
| S at 3 to 4 kHz | 4 dB less than now | inside the range, or within 4 dB | S louder or weaker than the range |
| SH less S (`check/sh.py`) | as now, 12 | 8 or more | under 4 |
| weakest 5 % of N, NG, last K against the 5 % value of all readers | N, K in the limit; NG not sure | not under it by more than 3 dB | weaker than now |
| loudest 5 % of the last T | in the limit | not over it by more than 3 dB | louder than now |
| wrong words, clear, small.en and Parakeet | the same | not more than 4 over the old form, each | 8 more |
| wrong words in noise, Parakeet, 6 noises, equal loudness, paired | fewer than `presentreal2`, between it and `presenthigh` | fewer than `presentreal2`, and against `presenthigh` not over by 3 % of the words | more than `presentreal2` by 2 standard errors |
| UTMOS22 | the same | not under the old form by more than 0.1 | |
| peak of the cepstrum; change of the period (folds forms) | 12; 2.7 % | 9 to 12.3 dB; 2.3 to 3.4 % | |
| likeness to the readers, highest of three models | as now, 0.45 | not over the old form by more than 0.05, and under 0.56 (what a usual real reader has to the nearest other reader) | 0.6 |
| likeness of the three men to each other, highest pair, each model | 0.7 in TitaNet, as before | under 0.80 (the same real person has 0.89 or more) | 0.85 |
| the three men: pitch; formants (mean of F1 to F4 over the vowels) | | 2 semitones or more between neighbours; 4 % or more | |
| lower man: formants against low real men | tube 18.5 cm | inside the range (10 to 90 %) of the men with a low voice | outside |
| clicks; not finite; largest sample | 0; 0; as before | 0; 0; not over the old form by 10 % | any |
| work of the audio thread | +2 % | +15 % | |
| persons without a new option | the same samples | sha256 equal | one different |

**Forecast of the cause (I):** the pulses. The five learned curves end at harmonic 24 (2.7 kHz); over this only the corner of the closing makes regular sound, and its sizes were fitted to am_michael with a filter of a 16 kHz microphone path. The tube alone should have resonances at 4 to 5.5 kHz as in a person. Second: the filter `source` at 6500 Hz (-14 dB) takes away about 3 dB at 5 kHz too.
**Forecast for the folds:** less regular folds do not fill the hole: a change of the period spreads the lines but keeps the power in a band of 1.5 kHz.
