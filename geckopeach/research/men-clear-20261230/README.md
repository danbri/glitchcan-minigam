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

## 5. The cause of the hole (M, half A and the choice sentences; `scripts/way.mjs`)
Each part of the way as a curve, dB, in the vowels of the man (each curve against its own level at 0.3 to 3 kHz; pulse: against 2.7 kHz):

| kHz | 3 | 3.5 | 4 | 4.5 | 5 | 5.5 | 6 | 6.5 | 6.75 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pulse of the folds | -3 | -7 | -8 | -10 | -12 | -13 | -15 | -17 | -17 | -18 | -20 |
| **tube** | 0 | -3 | **-45** | **-25** | -21 | -19 | -19 | -22 | -19 | -18 | -17 |
| **filter of the microphone** | -1 | +2 | +3 | **-9** | **-9** | **-10** | -1 | **+17** | **+21** | **+17** | -12 |

**My forecast was wrong: the pulse is innocent. It falls without a hole. Two other parts make it:**
1. **The small pocket beside the larynx** (piriform fossa). In our tube it is 2.2 cm deep, and a closed pocket takes away the tones round 35000 / (4 x depth) = 4.0 kHz. It is as wide as the larynx tube, so the dip goes from 3.7 to 5.8 kHz. With a depth of 1.46 cm the same vowels have +5.7 dB at 4 to 5.5 kHz, N +6, L +6, W +5, and 9 dB **less** at 5.5 to 7.5 kHz: the dip moves to the place of the buzz.
2. **The filter of the microphone, learned from am_michael.** It has a hole of 10 dB at 4.5 to 5.75 kHz and a hump of 21 dB at 6.75 kHz. The hump is the buzz near 6 kHz of the old record. (That record said "the pulses have a hump": it is this filter.) The learned noise had covered the hole; the last repair took the noise away, and the hole came out.

**Each alone in the voice (40 choice sentences), vowels at 4 to 5.5 kHz against the goal:** `presentreal2` -8; only the filter repaired -5; only the pocket -0; both +2. The noise is not changed by the pocket.

**The repair, first numbers:** `pocket` [1.5 cm, 0.6 cm2]; `source` 5000 Hz +9 and 6750 Hz -14 with sharper peaks (Q 2.5 and 4), only for the folds and their breath, not for S, F, T.

**Single sounds (`ctx.py`, by what follows).** N is right before a vowel and before D, but 10 dB too weak before a pause (-40, readers -30) and 5 dB before a sound without voice (-23, readers -18); M and NG the same. T and K before a pause 7 dB too weak. The T that is too loud stands before H, S or SH ("meet her", "its"). So a number for a letter hides it. New keys of `hiss`: `'N_'` before a pause, `'N.'` before a sound without voice; the third number makes the pulses louder.

## 6. First clips (30 December, 03:00 UTC): not final
`clips-first/` (commit 8eef4d276), forms `scripts/forms-first.json`. Chosen on the choice set only, no test yet. `presentreal2` is there for comparison.
- `presentclear` against `presentreal2`: more light in the vowels and in L, M, N; the ends of words with N, T, K are easier to hear.
- `presentclearfolds`: the same with less regular folds.
- `lowerclear`: much less hiss than the lower man before (vowels at 5.5 to 7.5 kHz +20 -> +2 dB against the goal), tube 18.6 cm in place of 20.4.
- `higherclear`: the same repair (+10 -> -1 dB).

## 7. From the first clips to the frozen forms (M, choice sentences only)
**The first clips did not repair the words in noise.** On 40 choice sentences `presentclear` had 503 wrong words in six noises, `presentreal2` 512, `presenthigh` 421 (Parakeet). The hole at 4 to 5.5 kHz was filled, but it was not the reason. His vowels were also 3 to 4 dB under the goal at 0.8 to 2 kHz. A broad +3.5 dB of the folds at 1.5 kHz (`source` [1500, 3.5, 1]) puts this back:

| wrong words in six noises, equal loudness | presenthigh | presentreal2 | first clips | with 1.5 kHz |
|---|---|---|---|---|
| choice sentences 1 to 40 | 421 | 512 | 503 | **399** |
| choice sentences 41 to 80 | 444 | 558 | - | **418** |

So the loss of clearness of `presentreal2` came from 0.8 to 2 kHz, not from the hole at 4 to 5.5 kHz.

**Other changes after the first clips:** Y, G, K a little stronger; P weaker (small mistakes "clay" for "play", "cocket" for "pocket"); the noise beside the tube in vowels 2 dB less, so that it is not over `presentreal2`; period change of `presentclearfolds` 0.8 -> 1.05 (peak of the cepstrum was 12.7).

**Each source alone, vowels (`parts.mjs`, 12 texts):** pulses at 4 to 5.5 kHz -47.9 -> -34.1 dB, at 5.5 to 7.5 kHz -47.1 -> -49.3. So the hole is filled by the pulses, and the buzz is a little smaller.

**The size of the lower man at the first freeze; for the final one see section 13** (`size.py`; middle of F1 to F4 over the vowels against 48 real men; 21 of them have a pitch under 105 Hz: lowest 0.920, 10 % 0.955, middle 0.99, 90 % 1.04; F3 and F4 alone 0.887, 0.937, 1.01, 1.04):

| | tube | pitch | F1 to F4 | F3 and F4 |
|---|---|---|---|---|
| man, frozen | 17.5 cm | 115 Hz | 0.984 | 1.026 |
| lower man, old | 20.4 | 98 | 0.931 | 0.951 |
| lower man, frozen | 18.2 | 88 to 90 | 0.92 | 0.96 to 0.97 |
| higher man, frozen | 14.9 | 135 | 1.07 | 1.035 |

- F3 and F4, the better sign of the length, are inside the range of low men. The mean of all four is at the lowest real man and under my 10 % limit: **this limit is missed already here.** The reason: F1 is low (0.83), because our middle man is low too (0.95).
- A shorter tube brought the two men too near to each other (likeness in TitaNet 0.85 for the first clips, limit 0.80). A pocket beside the larynx of 1.75 cm and a narrow larynx (0.6) keep them apart (0.80 to 0.81) with a tube of usual size.

**Less regular folds.** `presentfolds` has the same hole as `presentreal2`: the hole was no part of the too regular sound (I from the numbers of both forms on the choice sentences; the test says it again). The repair makes the voice a little **more** regular in the measure (peak of the cepstrum 14.1 -> 14.6, 12.3 -> 12.7), because there are now more pulses between 1 and 5.5 kHz.

## 8. Frozen: `scripts/forms.json` (made by `make-forms.py`)
`presentclear`, `presentclearfolds`, `lowerclear`, `higherclear`. Frozen and pushed before the test. After this I change no number, or I say so.

## 9. The test, one time (M, 40 new texts `m`, 427 words)
**Words, Parakeet, equal loudness, the same noise.** Sum of six noises; standard error of the paired difference over the texts.

| | clear | in noise | difference, clear and noise | share of the words | 74 words right: clear / noise 5 dB / 0 dB |
|---|---|---|---|---|---|
| `presentreal2` -> `presentclear` | 2 -> 3 | 702 -> 578 | **-123** (21.6) | -4.8 % | 69 -> 66 / 40 -> 43 / 28 -> 31 |
| `presenthigh` -> `presentclear` | 3 -> 3 | 558 -> 578 | +20 (28.6) | +0.8 % | 70 -> 66 / 44 -> 43 / 36 -> 31 |
| `presentfolds` -> `presentclearfolds` | 2 -> 1 | 701 -> 585 | **-117** (23.0) | -4.6 % | 66 -> 67 / 39 -> 41 / 23 -> 26 |
| `higher` -> `higherclear` | 6 -> 6 | 559 -> 547 | -12 (24.7) | -0.5 % | 66 -> 61 / 45 -> 45 / 31 -> 31 |
| `lower` -> `lowerclear` | 4 -> 7 | 748 -> 948 | **+203** (44.1) | **+7.9 %** | 67 -> 66 / 41 -> 38 / 27 -> 19 |

- The man, with and without less regular folds, and the higher man keep the limit.
- **The lower man fails (stop limit).** My mistake: after the last words test on the choice sentences (641 against 636, equal) I changed his tube again for the likeness (larynx 0.7 -> 0.6, `reach` 1.15 -> 1.0, pocket deeper, shorter tube) and froze him without a new words test.
- He gets a repair on the choice sentences and then a second test with **new** texts. The texts `m` are used up for him.

## 10. The repair of the lower man (M, choice sentences), frozen again
Wrong words in six noises, choice sentences 1 to 40 / 41 to 80; the old lower man has 660 / 636:

| change | words in noise | formants F1 to F4 / F3 and F4 | likeness to the middle man (TitaNet) |
|---|---|---|---|
| `lowerclear` of the first test | 712 / - | 0.92 / 0.96 | 0.80 |
| larynx 0.7, `reach` 1.15, pocket 1.65 cm | 636 / - | 0.94 / 0.96 | 0.82 |
| the same with more 2.1 kHz | 592 / - | - | 0.80 |
| the same with `reach` 1.3 | 704 / - | 0.95 / 0.97 | 0.79 |
| throat 1.2, larynx 0.85 (the form of the old lower man) | 560 / - | 0.94 / 0.97 | 0.81 |
| **this with 1.5 kHz +2, 2.3 kHz +3, pocket 1.7 cm (frozen)** | **518 / 516** | 0.93 / 0.96 | 0.80 |

So the narrow larynx and the small movements of the tongue (`reach` 1.0) made him unclear. Tube 18.2 cm as before. In `forms.json` the first form is kept as `lowerclear-test1`.
Forecast for the second test (I), with `scripts/new-texts-2.json` (40 new texts, no measure has used them): 5 % fewer wrong words in noise than the old lower man. Limits as in section 4.

**Second test, lower man alone (M, 40 new texts `n`, 386 words):** in noise 673 -> 613 wrong words, clear 3 -> 5; difference -58, standard error 49.8 (-2.5 %). 74 words right 67 -> 69 clear, 41 -> 38 and 27 -> 27 in noise. **The limit is kept** (not worse than the old form). The gain is smaller than on the choice sentences and is not sure.

## 11. Final clips
`clips/<text>-<form>.mp3`, texts k1 to k6, t1, t6, p1; -23 LUFS, mp3 128 kbit/s; `clips/loudness.json`.
`presentreal2` (before), `presentclear` (the man), `presentclearfolds` (less regular folds), `lowerclear`, `higherclear`. They replace `clips-first/`.

## 12. A change after the test: the T before a pause
**small.en, clear (M):** wrong words of the sentences the same for all four men (2 -> 2, 3 -> 2, 4 -> 4, lower man on `n` 8 -> 8). But of the 74 words the higher man lost 6 (64 -> 58; Parakeet 66 -> 61): **over the limit of 5.** Both judges heard a last T before a pause as K ("seat" as "seek", "bat" as "back"), in all four men. The cause: the noise that goes through the tube; with the zero at 4 kHz gone, the tube gives it more sound at 2 to 5 kHz, like a K.
**Repair:** only the entry `'T_'` of `hiss`: 3 dB more beside the tube, 6 dB less through it. On 34 words with a last T in two sentences (Parakeet, wrong of 68): higher man 19 -> 13, lower man 13 -> 10, man 16 -> 16. The 74 words again, Parakeet, clear: man 66 -> 68, less regular folds 67 -> 68, higher man 61 -> 63, lower man 69 (old forms 69, 66, 66, 67): **inside the limit.** I made this choice with the same 74 words, so it is no independent test. Nothing else in the voices changed: only T before a pause. All numbers after this line are from the forms with this change.

## 13. The test: levels, voice, likeness, engine (M; 40 new texts `m`; 20 new readers: 4 VCTK, 16 LibriTTS men)
Final forms (with section 12). dB against the goal of the **test** readers; the range of these readers is wide, because the LibriTTS books have many microphones.

| | man, before -> now | folds, before -> now | lower, before -> now | higher, before -> now |
|---|---|---|---|---|
| vowels at 4 to 5.5 kHz | **-7 -> +2** | -6 -> +2 | +4 -> -2 | +7 -> +3 |
| vowels at 5.5 to 7.5 kHz (hiss and buzz) | 0 -> -2 | 0 -> -2 | **+20 -> -2** | **+10 -> -3** |
| vowels at 7.5 to 9.5 kHz | +2 -> +1 | +2 -> +1 | +15 -> +1 | +7 -> -1 |
| L at 4 to 5.5 kHz | -11 -> -7 | -11 -> -5 | +4 -> -8 | +4 -> -4 |
| N | -11 -> -6 | -11 -> -6 | +4 -> -4 | -1 -> -5 |
| M | -11 -> -8 | -12 -> -8 | +5 -> -3 | -3 -> -4 |
| NG | -9 -> +1 | -9 -> +3 | +4 -> +1 | +2 -> -2 |
| W | -9 -> -5 | -9 -> -5 | +6 -> -5 | +5 -> +2 |
| G | -10 -> -4 | -11 -> -4 | +4 -> -4 | +2 -> -3 |
| S at 3 to 4 kHz | +8 -> +7 | +7 -> +6 | +24 -> +7 | +12 -> +2 |
| SH less S (8 or more) | 12.4 -> 13.6 | 11.7 -> 12.9 | 0.2 -> 15.3 | 7.4 -> 13.5 |
| weakest 5 % of N against all readers | -9.8 -> -3.3 | -10.1 -> -2.5 | -4.6 -> -1.5 | -8.6 -> -2.5 |
| of NG | -4.6 -> +3.1 | -4.8 -> +3.1 | +0.4 -> +5.9 | -4.3 -> +3.3 |
| of the last K | -8.9 -> -7.6 | -9.5 -> -7.6 | -4.8 -> -6.2 | -8.5 -> -7.6 |
| loudest 5 % of the last T | -8.1 -> -4.6 | -8.4 -> -5.1 | -3.5 -> -3.8 | -6.0 -> -6.2 |
| UTMOS22 (error 0.03) | 3.94 -> 3.92 | 3.81 -> 3.78 | 3.43 -> **3.71** | 3.76 -> 3.71 |
| peak of the cepstrum, dB | 14.5 -> 15.0 | 12.4 -> 12.7 | 12.7 -> 13.7 | 14.9 -> 15.8 |
| change of the period, % | 1.6 -> 1.7 | 2.5 -> 2.7 | 1.8 -> 1.9 | 1.5 -> 1.4 |
| highest likeness to one of 68 readers, three models | 0.43 -> 0.41 | 0.40 -> 0.39 | 0.30 -> 0.33 | 0.38 -> 0.41 |
| largest sample | 0.80 -> 0.81 | 0.80 -> 0.84 | 0.86 -> 0.86 | 0.86 -> 0.85 |
| audio thread, ms for 1 s, least of 9 | 188 -> 184 | 184 -> 184 | 188 -> 191 | 172 -> 171 |
| clicks; not finite | 0; 0 | 0; 0 | 0; 0 | 0; 0 |

A usual real reader has a likeness of 0.40 to 0.51 to the nearest other reader (middle value, three models; `like-test.py`), so our men are not nearer to a real person than people are to each other.

**The three men against each other:**

| | ResNet / TitaNet / ERes2Net | before | pitch, half tones | formants F1 to F4 |
|---|---|---|---|---|
| man, lower man | 0.75 / **0.82** / 0.71 | 0.46 / 0.60 / 0.50 | 4.3 | 4 % |
| man, higher man | 0.57 / 0.75 / 0.46 | 0.54 / 0.73 / 0.45 | 2.7 | 9 % |
| lower, higher man | 0.48 / 0.54 / 0.32 | 0.40 / 0.46 / 0.33 | 7.0 | 14 % |

Lower man: 89.6 Hz, F1 to F4 0.927, F3 and F4 0.963 of the mean man (old: 97.8 Hz, 0.905, 0.942). The low real men: 10 % at 0.955 and 0.937, lowest 0.920 and 0.887.

**Engine.** All persons without a new option (present, lower, higher, woman, airreal, presentreal, presentreal2, presentfolds, presenthigh) give the same samples as the engine of 79d4a8b37: 216 of 216 sha256 equal (3 texts, 2 sample rates, 4 kinds of folds with other speeds and pitches; `same.mjs`). The first run showed 6 differences: the woman with even folds; repaired. Pieces of 1, 7, 10 and 50 steps give the same sound. At extreme settings the new men reach 1.4 to 1.85 before the limiter of the page (old ones 1.06 to 1.5).

**The noise alone** (`parts.mjs`, vowels, 12 of the new texts, power of the pulses taken away): man at 5.5 to 7.5 kHz -44.0 -> -43.5 dB, at 7.5 to 9.5 kHz -43.9 -> -45.0. So it is not over the old form by more than 1 dB. The pulses at 4 to 5.5 kHz: -49.2 -> -35.1 dB; at 5.5 to 7.5 kHz (the buzz) -47.3 -> -49.7. Lower man, noise at 5.5 to 9.5 kHz: about 14 to 17 dB less than before.

## 14. Limits kept and missed
**Kept:** vowels at 4 to 5.5 kHz (all four men); noise and buzz; SH; NG; last T not too loud; words clear; words in noise (man, folds, higher man at once; lower man after a repair and a second set of texts); UTMOS22; likeness to readers; change of the period; clicks; largest sample; work; old persons the same.

**Missed:**
1. **The last K** is still too weak in its weakest 5 % (-7.6 dB, limit -3). These are K before a sound with voice ("back door").
2. **N, weakest 5 %** of the man: -3.3 dB, limit -3 (a little).
3. **L of the lower man** at 4 to 5.5 kHz: -8 dB, outside the range. L and M of the man (-7, -8) are over 4 dB from the goal but inside the range.
4. **S at 3 to 4 kHz** of the man hardly changed (+8 -> +7; forecast 4 dB less). It is inside the range of the readers.
5. **Man and lower man are nearer to each other** than the limit: 0.82 in TitaNet (limit 0.80; stop 0.85; one real person with himself 0.89 or more). A lower man of usual size with the same mouth movements and the same rhythm is a near relative. Pitch and formants keep their limits.
6. **The size of the lower man:** the mean of F1 to F4 (0.927) is under the 10 % value of low real men (0.955), but over the lowest. F3 and F4 are inside. He is now less large than the old one.
7. **The peak of the cepstrum** of `presentclearfolds`: 12.7 dB (limit 12.3). The even men are 13.7 to 15.8: more regular than real men (8 to 12). This is the largest known difference to real voices.
8. The 74 words: kept only after the repair of section 12, chosen with the same words.

**The questions of the task:**
- *What made the hole?* The zero of the pocket beside the larynx at 4.0 kHz, and the learned filter of the microphone. My forecast (the pulses) was wrong.
- *What made him unclear in noise?* Not the hole: the vowels were 3 to 4 dB too weak at 0.8 to 2 kHz.
- *Was the hole a part of the too regular sound?* No. `presentfolds` had the same hole (-6 against -7 dB) and the same loss of words, and the same repair fills both. The repair makes the voice a little more regular in the measure (+0.3 to +1.0 dB), because there is more sound of pulses.
- *Less regular folds:* in noise the same as the even man on the new texts (585 against 578 wrong words), UTMOS22 0.15 lower.

**Not tested:** listeners; a real iPhone; small.en with noise; other choices of the folds for the words; long texts.

## 15. The page
`node scripts/page.mjs <folder of snapshots/people-live-7 of master> <new folder>`: a copy with the engine of this branch, four new entries of persons, no new data file, and one new `?v=` tag in all four places. Persons: Woman (no change), Man, Man less regular folds, Man lower, Man higher. Test with `../high-sounds-20261229/scripts/page-check.mjs <new folder>` in Chromium, 390 px wide (M): all passed; first sound after 58 to 77 ms; Stop; all choices of the folds; no errors; no scroll to the side.
Put it beside `people-live-7`, for example as `geckopeach/snapshots/people-live-8` (it links to `../people-live-7/` and `../rhythm-1/`).

## 16. Independent check (started 30 December 2026, 07:15 UTC)
Another agent. I had read all of this record, `scripts/`, the changes of the engine and the check before (`../real-readers-20261229/README.md`, section 14). I cannot hear. No training. **This plan was pushed before the first number of the check.** Scripts: `scripts/check/`; results: `data/check/`.

**Texts:** 40 new ones, `scripts/check/texts.json` (`v`), written now, and the 74 words that differ in one sound. **Readers:** men of LibriTTS train.clean.100 (new for all steps, up to 14, pitch under 155 Hz) and, because all men of VCTK are used up, the VCTK men of half D (used in the check before, not for a choice here). Folds `breath`.

| question | measure | limit (the limits of section 4 count again), or forecast (I) |
|---|---|---|
| texts or readers of the test used for the choice? | own program: equal texts and five equal words in a row between the choice sentences and `m`, `n`, `v`; lists of readers | none |
| limits changed after numbers? | sections 1 to 4 and `forms.json` against their commits | equal, or named |
| clips from the committed code? | all 45 made again | equal byte for byte |
| hiss or buzz back? | bands of the vowels, L, M, N on `v`; noise alone | 5.5 to 11 kHz not over the 90 % reader of both kinds |
| narrow resonances (hollow, nasal, metallic) | (a) ripple: long-term spectrum of the vowels in steps of 1/12 octave less the same with 1 octave of smoothing, 300 to 8000 Hz: standard deviation and largest peak, for readers and ours; (b) the same for each vowel sound | standard deviation and largest peak not over the 90 % reader; forecast: the peaks at 1.5 and 5 kHz (Q 1 and 2.5) are inside, the lower man (+14 dB at 4.9 kHz) is at risk |
| single sounds too loud or missing | 5 and 95 % of each sound, by the next sound (pause, without voice, with voice, open), against single sounds of the readers | 3 dB outside is a fault. At risk: N, M, NG before a pause (pulses +10 to +11 dB), L, last K |
| does the voice jump at the start of a last N, M, NG? | loudness of N less loudness of the vowel before it, and the change of loudness in 20 ms at the border | inside 5 to 95 % of the readers |
| words, clear and in noise | Parakeet, `v` and the 74 words, other noise than before (other seed); small.en in noise at 0 dB (speech and street) for the man and the lower man | as section 4; forecast: man -80 to -120 wrong words, lower man no sure difference |
| the men | pitch, formants, likeness to each other on `v`; in addition the likeness of one real man to the nearest other man, and of a man to himself with other texts | under 0.80; F1 to F4 inside 10 to 90 % of men |
| too regular | peak of the cepstrum and change of the period against the readers | named |
| other persons | sha256 against the engine of 79d4a8b37, own texts, folds, rates, 24 kHz too | equal |
| cost | least of 9 runs | not over the old form by 15 % |
| page | `scripts/page.mjs` and `page-check.mjs` at 390 px | passes |

If I repair a small fault, the number is chosen on the 80 choice sentences and readers of the choice, and tested on `v`; I name it here.

### First results of the check, and a plan for a repair (30 December, 07:40 UTC, before any number of the repair)
Readers: 16 men of LibriTTS train.clean.100 and 14 of VCTK half D. (M)
- **Limits, forms, texts:** sections 1 to 4 are equal to their first commit (cc4fd6e17). The forms changed after e7153363e only as sections 10 and 12 say. No equal text and no five equal words in a row between the choice sentences and `m`; `n` has "half an hour to reach the" in common with one of them. My `v` and `n` both have "the river rose quickly after the storm": found after I wrote it.
- **The hiss and the buzz are not back:** vowels at 5.5 to 11 kHz -1, 0, +3 dB (man), -2, 0, -1 (lower), -3, -1, 0 (higher) against the goal, all inside the range.
- **A narrow tone at 3.8 kHz (new measure `ripple.py`).** The long-term spectrum of the man's vowels has a peak of 9.4 dB at 3.8 kHz over its surroundings; the readers have a peak of 5.5 (90 %: 9.0). `presentreal2` had 8.4 at 3.4 kHz. At this place his vowels are 12 dB over the goal (before +1). The table of section 13 does not show it: it has no row for 3 to 4 kHz (there: +4 dB on `m`, +7 on `v`), and the band 4 to 5.5 kHz is a mean of this peak and of a small rest of the hole at 5.4 kHz (-4 dB). A listener can hear such a fixed tone as metallic (I).
- **The hole went to the lower man:** his vowels have a dip of 12.9 dB at 5.1 kHz (readers 90 %: not deeper than 10.8; the old lower man 8.3).
- **Too regular:** peak of the cepstrum of 31 real men 7.8 to 11.0 dB; our men 14.8, 13.6, 15.5, with less regular folds 12.7. No real man is so high. This confirms point 7 of section 14 on other readers.

**Repair, numbers only:** the filters `source` of the man (both forms) near 3.8 kHz, and of the lower man near 5 kHz. **Choice:** the texts `m` (they are used up) and the VCTK readers. **Test, one time:** 24 new texts, `scripts/check/texts-2.json` (`y`), the LibriTTS readers; words also on `v`.
| limit (against the form before the repair) | |
|---|---|
| peak and dip of `ripple.py` | peak 9.0 or less, dip not deeper than 10.8 |
| vowels at 4 to 5.5 kHz and at 5.5 to 11 kHz | still within 3 dB of the goal, or inside the range |
| wrong words in six noises, Parakeet, `v` and `y` | not more by 2 standard errors, and not by 3 % of the words |
| wrong words, clear, and the 74 words clear | not more by 4; not under by 5 |
| UTMOS22 | not under by 0.1 |
| sounds without the folds (S, F, T) | the same |

**Choice (M, 20 texts of `m`; 07:45 UTC, frozen before the test): `presentclear2` and `presentclearfolds2`** (`scripts/forms.json`). Only `source` is different: [3500, -4, 2] and [5000, 9, 2.5] became [3800, -7, 3] and [5000, 10, 2.5]. Peak at 3.8 kHz 9.1 -> 6.9 dB, vowels at 3 to 4 kHz +7 -> +5 dB, at 4 to 5.5 kHz +2 -> 0. L, M, N lose 1 dB at 4 to 5.5 kHz.
**Lower man: no repair.** Three trials of the filters moved his dip only from 13.5 to 12.1 dB. The cause is his pocket: 1.7 cm takes away the sound round 35000 / (4 x 1.7) = 5.1 kHz. Another pocket is another tube, and the lesson of section 9 is that each change of the tube needs all tests again. The level there (-6 and -8 dB against the goal) is inside the range of the readers.

**A second small fault, found in the words (M; 08:20 UTC): a T before a sound without voice is too weak.** Parakeet writes "black boots" as "black boobs" for the man (also for `presentreal2`), the man with less regular folds and the higher man, but not for the old `lower` and `higher`. The entry `'T.'` made this T 5 to 7 dB weaker ("boots" -18 -> -25 dB in the loudness, "wrote seven" -21 -> -27); the readers have -15 to -16 dB for a T before S. `'T.'` was made for a T that was too loud ("meet her", "its"). Its fifth number holds a loud T down already.
**Plan, before the numbers:** `'T.'` gets both first numbers higher in all four men, the fifth stays. Choice on 25 texts (`scripts/check/texts-t.json`, `choice`), test one time on 25 others (`test`), Parakeet and small.en, clear. Limits: the middle T before S within 3 dB of the readers; the loudest T before a sound without voice not over the 95 % value of the readers (-9.5 and 0 dB) by more than 3 dB for the higher of the two kinds; wrong words on the test not more than with the present forms in each judge, and "boots" right.
**Choice (M, 25 texts, frozen before the test):** both first numbers of `'T.'` 7 dB higher in all four men: `presentclear2`, `presentclearfolds2` (these two were frozen in 61c78a1cd and get this change on top), `lowerclear2`, `higherclear2`. T before S, middle value: man -19.9 -> -16.7 dB (`presentreal2` -15.7), lower -20.5 -> -17.0, higher -21.8 -> -17.9; readers -16.1 and -15.2. Loudest T before other sounds: -4.6 -> -0.1, -3.9 -> 0.4, -5.7 -> -1.5 (readers -8.7 and -1.9; `presentreal2` 1.5). Parakeet hears the choice words the same with each number (1, 0 and 1 wrong), so only the level decides.

**Test of the T change (M): the limit is missed, so it is taken back.** On the 25 test texts the middle T before S is -13.6 dB with the present form (man) and -10.0 with the change; the readers have -16.1 and -15.2. So the change makes this T 5 dB too loud there, and Parakeet hears the same number of words (1, 1, 2, 4 wrong before and after). The level of this T changes by 6 dB from text to text (-19.9 on the choice texts, -13.6 on the test texts); my first sign came from too few sounds. `forms.json` is again the one of 61c78a1cd: `presentclear2` and `presentclearfolds2` without the T change; `lowerclear2` and `higherclear2` do not exist.

### Results of the check (M unless another letter is given; no person has listened)
**What is right in the report.**
| check | result |
|---|---|
| limits, forecasts, forms, texts, readers | as in the first results above: nothing changed after a number, but for the changes that sections 10 and 12 name |
| clips | all 45 made again from the committed code: equal byte for byte |
| other persons | 216 sounds of nine persons (other texts, rates, pitches, all folds, 48 and 24 kHz) equal to the engine of 79d4a8b37 |
| hiss and buzz | not back: 5.5 to 11 kHz inside the range of 30 new readers in all four men |
| words clear | 40 texts, Parakeet: man 2 -> 3, folds 1, lower 1 -> 2, higher 2 -> 2 wrong. 74 words: man 68, folds 68, lower 67 -> 69, higher 66 -> 63 |
| size of the lower man | F1 to F4 0.943, F3 and F4 0.968. The 14 men under 105 Hz here: lowest 0.913 and 0.928. So he is large, but not strange |
| likeness | highest to one of 50 readers 0.40 (man), 0.35 (higher); a usual reader has 0.39 to 0.43 to the nearest other |
| UTMOS22 | man 3.96 -> 3.95, folds 3.81, lower 3.55 -> 3.72, higher 3.79 -> 3.71 |
| audio thread, least of 9, busy machine | man 233 -> 192, lower 216 -> 209, higher 184 -> 181 ms for 1 s: no real change |
| page | `page.mjs` and `page-check.mjs`: all passed, first sound 62 to 80 ms |
| the live page | https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-8/ has the same four forms (compared number by number) |

**Words in noise on `v`, other noise than in the test, Parakeet, four conditions (0 and -5 dB, speech and street), 40 texts:**
| | wrong words | difference, share of the words (standard error) |
|---|---|---|
| `presentreal2` -> `presentclear` | 531 -> 393 | **-9.2 % (1.3)** |
| `presenthigh` -> `presentclear` | 395 -> 393 | -0.1 % (1.3) |
| `lower` -> `lowerclear` | 637 -> 511 | **-8.4 % (2.2)**: the gain that was not sure in section 10 is sure here |
| `higher` -> `higherclear` | 380 -> 401 | +1.4 % (1.2): no gain, no sure loss |
| `presentclear` -> `presentclearfolds` | 393 -> 405 | +0.8 % (1.3) |

A second judge, small.en, on `v` in two noises (speech 0 dB, street -5 dB): `presentreal2` -> `presentclear` 288 -> 210 wrong words (-10.4 %, standard error 2.4). So the gain of the man does not come from one judge.

**Repair on the branch: `presentclear2` and `presentclearfolds2`.** Test on 24 new texts `y`:
| | man, before -> repaired | folds, before -> repaired | limit |
|---|---|---|---|
| peak at 3.8 kHz over its surroundings (readers 5.5, 90 % 9.0) | 9.5 -> **7.4** | 9.1 -> **7.0** | kept |
| the vowels there against the goal | +11 -> +8 | +11 -> +8 | |
| vowels at 4 to 5.5 kHz | 0 -> -2 | +1 -> -1 | kept |
| wrong words in six noises, `y` | 259 -> 265 (+0.5 %, 0.6) | 279 -> 280 (+0.1 %, 0.6) | kept |
| the same, `v`, four noises | 393 -> 388 (-0.3 %, 0.8) | 405 -> 414 (+0.6 %, 0.7) | kept |
| wrong words clear, `y`; `v`; 74 words right | 1 -> 1; 3 -> 3; 68 -> 68 | 1 -> 2; 1 -> 1; 68 -> 69 | kept |
| UTMOS22 | 3.95 -> 3.95 | 3.81 -> 3.81 | kept |

Clips: `clips-check/<text>-presentclear2.mp3` and `-presentclearfolds2.mp3`. The live page does not have this repair.

**What is wrong or still open, in the order of what a listener probably hears first (I).**
1. **All: too regular, a buzz.** Peak of the cepstrum 14.8 (man), 13.6 (lower), 15.5 dB (higher), 12.7 with less regular folds; 31 real men 7.8 to 11.0. No real man is near. The clearer forms are 0.5 to 1 dB more regular than the old ones.
2. **The lower man is almost the same person as the man:** likeness 0.81 in TitaNet. The man before and after this repair, thus one person with another colour, has 0.89; 95 % of the readers have 0.60 or less to their nearest other reader. The limit (0.80) is missed here too.
3. **The man had the narrow tone at 3.8 kHz** (repaired). **The lower man has a dip of 12.9 dB at 5.1 kHz**, from his pocket of 1.7 cm (not repaired).
4. **N before a pause** is still weak, although its pulses are 11 dB stronger: middle -33.8 dB in the man, readers -31.0 and -28.8; before -41.3. The step from the vowel to this N (-14 dB) is large, but inside the range of the readers (middle -5 and -7, lowest 5 % -26 and -24). Weakest 5 % of all N on `v`: -5.6 dB, limit -3 (section 13: -3.3).
5. **The higher man lost single words:** 63 of 74 right (old form 66); a last P, K and T are mixed ("cap" as "tap", "wipe" as "white", "bat" as "bath"). Inside the limit of 5.
6. The table of section 13 has no row for vowels at 3 to 4 kHz: +4 dB there on `m`, +7 on `v`. A tone inside a band and a hole beside it give a good mean. `ripple.py` shows both.

**Smallest next step.** The ear first: `presentclear2` beside `presentclearfolds2`. If the folds form sounds less like a machine, make it the man, and give the lower man the same less regular folds with other numbers. This makes him less regular and may also make him another person (I, not tried; `pulses` and `leak` are only numbers). The tube alone cannot do it: section 10 shows that each larger step cost words.

**Not tested:** listeners; Safari and a real iPhone; `presentclear2` with the melody of real readers of people-live-8; long texts; words with other choices of the folds; the noise alone (R: section 13).

My own mistakes in this check: `ripple.py` first took the mean over the vowels; wrong borders put parts of S into the readers and the numbers were false (repaired before any was written here). The T change was chosen from too few sounds.

