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

**The repair** (as in the first clips; the present numbers are in `scripts/forms.json`): (a) `filters` in a form (`../woman-picture-20261229/scripts/make.py`): the fixed filters come from the two real women only, 0.45 slt and 0.55 clb. (b) `hiss` of a person in `new-voice.js`: two numbers in dB for a sound, [beside the tube, through the tube]. S and Z need +6 beside and -5 through, T +5 and +3; SH needs no number after (a) and with a larynx of 1.35. One number for both made S dirty at 1 to 2.5 kHz.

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
M, one time, the form frozen in commit 556d18438. No five words in a row of these texts stand in her training (492 sentences) or in ARCTIC (3528 file texts). In the 50,562 sentences of the start network there is one common phrase ("in the middle of the").

| | af_heart | `body` | **`repaired`** | limit | kept |
|---|---|---|---|---|---|
| SH, dB against the vowels | -7.9 | -0.0 | **-7.9** | -13 to -5 | yes |
| S | -14.0 | -14.8 | -13.4 | -15.5 to -9.5 | yes |
| CH, JH, ZH | -6.4 -9.0 -5.9 | 1.2 -1.8 -3.2 | -6.7 -8.2 -11.8 | range of the three women, 2 dB wider | yes |
| colour | 1.7 dB | 3.2 | **1.75** | 2.5 | yes |
| F2, error | 4.3 % | 7.1 | 5.1 | 9.5 | yes |
| F1 F2 F3 F4, ratio to slt and clb | 1.14 0.99 0.98 1.03 | 1.08 1.06 1.10 1.10 | 1.15 1.01 0.98 1.12 | | |
| size (mean of the first three) | 1.036 | 1.078 | **1.044** | 1.07 | yes |
| nearest reader, ResNet34 | 0.27 ljm | 0.21 ljm | 0.25 clb (0.23 to 0.26) | 0.35 | yes, sure |
| nearest reader, TitaNet | 0.47 ljm | 0.32 slt | **0.346 clb (0.333 to 0.357)** | 0.35 | yes, **not sure** |
| nearest reader, ERes2Net | 0.27 slt | 0.14 ljm | 0.22 clb (0.20 to 0.23) | 0.35 | yes, sure |
| likeness to af_heart | 1 | 0.01 0.47 -0.07 | 0.16 0.48 0.15 | 0.53 0.52 0.45 | yes |
| women less men | 0.13 0.10 0.03 | 0.17 0.10 0.18 | 0.12 0.10 0.07 | 0.08 0.06 0.03 | yes |
| wrong words of 262, small.en | 2 | 2 | **7** | 4 over `body` | **NO: 5 over** |
| wrong words of 262, Parakeet | 2 | 2 | 3 | 4 over `body` | yes |
| median pitch | 196 Hz | 186 | 175 | | |

Two "wrong" words in each voice are spellings (harbour, colour), so small.en has 0 real faults for `body` and 5 for `repaired` (o11, o18, o19).

**The verdict: one limit is missed, by one word. So `repaired` is not a Person on the page. I did not move the limit.**

**More data on the words; it does not change the verdict.** The same frozen form in the texts of the first test and in the dev sentences (M, small.en / Parakeet):
| | texts | `body` | `repaired` | af_heart |
|---|---|---|---|---|
| first 30 new texts | 307 words | 4 / 5 | 3 / 6 | 3 / 3 |
| second 30 new texts (**the test**) | 262 | 2 / 2 | 7 / 3 | 2 / 2 |
| dev | 319 | 6 / 2 | 8 / 1 | 2 / 1 |

So the loss is small and not steady (I). With a wider search (beam 5) small.en writes o11 and o18 correctly and only "kettle" as "cattle". I looked at this after the result, so it is an explanation and not a new score.

**Both sets together (60 texts), M:** likeness 0.25, 0.343 (0.334 to 0.352), 0.22; size 1.059 (`body` 1.088); colour 1.7 (3.2). UTMOS22 3.75 (`body` 3.47, af_heart 4.49; error 0.03). Harmonics to noise 11.5 dB (11.4). Clicks 0, all values finite, steps of the pitch 1 (`body` 8). These 60 texts are now used.

## 9. The page
- **No new Person.** `PEOPLE` in `new-voice.js` and the data files are unchanged. To hear the form, the coordinator can publish a snapshot like `woman-5`, or decide on the word limit.
- `new-voice.js` has one more possible number of a person, `hiss`. No person of the page uses it. All persons (present, lower, higher, woman) are the same, sample for sample: 216 renders (9 texts, 6 settings, 4 persons), sha256, against `wip/geckospeach-woman2` (M). `?v=20261229woman3` in all seven files.
- Page checks: `new-voice-page-check.mjs` passes for `new-voice-people` and `new-voice-live` (M). `repaired` itself was **not tested** on a page: neither its first sound nor an iPhone. Its files are as large as those of `body` (1.8 MB, 1.5 MB with gzip).

To make her a Person later: `make.py scripts/forms.json <folder> repaired` gives the two data files; `PEOPLE` gets `{ rhythm: '<name>', ...person }` from `scripts/forms.json`.

## 10. Clips
| | commit | what |
|---|---|---|
| `clips-first/` | e6858b542 | `body`, and the first repair (hisses and colour only) |
| `clips/` | d1a4a1df1 | `body`, and `repaired` (final) |

k1 to k6, t1, t6, p1; folds `breath`; -23.5 to -23.4 LUFS (goal -23, limit 0.5); mp3, 96 kbit/s. The clips `clips/*-repaired.mp3` in commit 33bcc4391 are the first choice, which missed the size; they were replaced.

## 11. Open
1. **No person has listened.** Listen first: SH in k and t clips, and whether she sounds grown up and still like a person.
2. **She is larger in F2 and F3, not in all.** F1 is still 15 to 19 % high (af_heart 14 to 17 %) and F4 12 % (`body` 10 %). 0.35 in TitaNet stops more size: one more section of the tube gave 0.38 on dev.
3. TitaNet can go over 0.35 in other texts (upper end 0.357). The nearest reader is now clb, not slt.
4. The movements go past all speakers that the network heard (28 sections in a tube of 35). This is the likely cause of the lost words (I). A training that hears a person of this size would remove the need for it.
5. Colour: one band near 4 to 5 kHz is still 5 dB over slt and clb (`body` 11).
6. She is lower: 175 Hz (`body` 186). I lowered the pitch to bring TitaNet under 0.35.

## 12. Independent check of this work and of `../woman-mouth-20261229/` (started 29 December 2026, 20:45 UTC)
Another agent, own scripts where the result matters. I had read all numbers of both records before. No training. This plan was pushed before the first number of the check. The results of both works stand here; the other record points to this place.

**Voices:** `body`, `repaired` (this work); `mouth`, `away` (the other work); af_heart; the real readers slt and clb from their recordings. **Texts:** 40 new texts, 410 words, `scripts/check-texts.json`, folds `breath`, one time. All voices say the same texts, so the forms can be compared for the first time.

| question | measure | limit, or forecast (I) |
|---|---|---|
| Test text in the training? | own program: training speech of the picture network and of the mouth network (the file that `voice.py` read) against dev, listening, the old test sets and my 40 texts: equal texts, five words in a row | none equal, none of five words |
| Clips and data from the committed code and weights? | code of each branch in a new folder; data files and all clips made again; `hear-heart.npz` packed again from the end state of the one run | equal byte for byte |
| Limits changed after numbers? | sections 1 to 4 of both records against their first commit; times of the first files | equal |
| SH, S, CH, JH, ZH | level against the vowels as `hisses.py`, and an own second measure: loudness of each sound with the ITU K filter, all bands up to 12 kHz, against the vowels next to it | each within 3 dB of af_heart, or inside the range of slt, clb and af_heart; forecast: `repaired` and `mouth` keep it, `away` too strong in SH and CH by 3 to 4 dB |
| All other consonants (T K P B D G F TH V DH HH M N NG L R W Y) | the same second measure | within 4 dB of af_heart; forecast: T K P 3 to 5 dB too weak in `mouth` and `away` |
| Is S still an S, and SH an SH? | middle of the energy over 1 kHz of S less that of SH | at least 60 % of af_heart's difference |
| Too small? | F1 to F4 as before; length of the tract from F3 and F4 of all vowels (own calculation), against five real women of ARCTIC; age and "child / woman / man" of a public recogniser (audeering, wav2vec 2.0; licence CC BY-NC-SA, only for this check; no file of it goes into the repository). It must first pass a test: the ten real readers get the right sex | length not under the shortest of the five women; "child" not over 0.2; forecast: `away` smallest |
| Buzz | harmonics to noise in four bands, change of the period, strength of the pitch peak in the cepstrum (Praat CPPS), against slt, clb and af_heart | not more regular than the most regular of the three by 2 dB; forecast: all forms miss it, `mouth` and `away` by more than `repaired` |
| Weak? | level of the weak vowels against the strong ones; level of the last sound of a sentence; loudness before `gain` | within 3 dB of af_heart |
| Natural (second opinion, no ear) | UTMOS22, with standard error | forecast: `mouth` 3.9, `away` 3.7, `repaired` 3.7, `body` 3.4 |
| Likeness | three models, ten readers, 200 random choices of the texts | 0.35 with the upper end of the range, else "not sure"; forecast: `repaired` 0.34 in TitaNet, not sure; `away` 0.31, sure; `mouth` missed |
| The same limit for af_heart in both works? | this work: likeness to af_heart not over two different real women (0.53 0.52 0.45). The other work had no limit. I use this one for all forms | forecast: `away` misses it in TitaNet (0.64 there) |
| Wrong words | small.en and Parakeet, 410 words | not more than 1.6 % of the words over `body`, sum of both recognisers under 2.4 % over it; forecast: `repaired` +3, `mouth` 0, `away` +1 |
| Distance of `mouth` and `away` to her own sound | `chain.py` again, from the committed files | 1.84, 2.92, 3.29 dB within 0.05 |
| Engine | sha256 of the other persons; `hiss` with pieces of other sizes; clicks and finite values at the ends of the sliders for the three new forms | all equal; 0 |
| Page | `new-voice-page-check.mjs` on each branch, and with each of the three forms as "Woman" in a copy; first sound | pass; under 300 ms |

**How I choose the best candidate (written before the numbers):** a form must first keep: no real reader (0.35), words, no hiss or stop more than 6 dB wrong, no click. Between those that do: nearest to the real women in size, then UTMOS22, then colour. The ear of the owner is over all of this.

### Results of the check (M if not marked)
**Kept:**
- *Test texts:* the 492 sentences of the picture network and of the mouth network are the same set. No equal text and no five words in a row with any of 237 test, dev and listening texts. In ARCTIC (3528 file texts) only the 20 dev sentences are there, which are ARCTIC sentences by origin, and one common phrase of a text of mine ("what do you want to").
- *Clips and data:* data files of `body`, `repaired`, `mouth`, `away`, `picture` and of the first clips made again from the committed code and weights: equal byte for byte, but for the sentence `about` in one file. All 54 clips: equal byte for byte. `nets/hear-heart.npz` packed again from the end state of the one run and from part 3 of `ml/geckospeach-results`: equal, number by number.
- *Limits:* sections 1 to 4 of both records are equal to their first commits. The first files with numbers are later than those commits. The form `repaired` was pushed at 20:24:45, its first test sound is from 20:25.
- *Distance to her own sound:* 1.84, 2.92 (`mouth`), 3.29 dB (`away`): equal to the record.
- *Engine:* 216 sha256 sums of the other persons equal on both branches and equal to `wip/geckospeach-woman2`. `hiss` gives the same samples with pieces of 1, 7, 10 and 50 steps. 48 sounds of each form at the ends of the sliders and with all four values of `folds`: 0 clicks by two methods, all finite.

The five words more of `repaired` in section 8 (small.en) do not come again: 13 against 12 of 415. So the missed word is a matter of the texts, not a clear fault of the voice.

**Wrong or incomplete:**
1. **SH and CH of `mouth` and `away` are too strong. The record of the mouth says "kept".** It had 15 SH and no CH. With 100 texts, each sound against the same sound of af_heart (`scripts/check/pair.py`, loudness with the K filter, dB, standard error 0.3 to 0.5):

| | `body` | `repaired` | `mouth` | `away` | number |
|---|---|---|---|---|---|
| SH | +8.6 | **+0.5** | **+3.7** | **+5.1** | 55 |
| CH | +7.2 | -0.5 | +3.1 | +4.9 | 45 |
| S, all bands | -6.5 | -5.6 | -4.6 | -4.3 | 118 |
| S, under 7.4 kHz only | -1.3 | -0.2 | -0.5 | -0.5 | 118 |
| F | -1.9 | -6.7 | -5.3 | -5.2 | 60 |
| T | -4.3 | -5.8 | -5.1 | -4.6 | 189 |
| P | -2.2 | -3.9 | -5.2 | -5.2 | 61 |
| K | -1.3 | -3.1 | -3.7 | -3.8 | 101 |
| DH | +4.6 | +4.1 | +4.6 | +4.6 | 125 |

   L, R, W, M, N, NG, V, D, G, JH, ZH are within 3 dB (`repaired` ZH -3.9). F, T, P, TH and DH miss my limit of 4 dB in most forms. So the repair of SH and CH is real in `repaired`.
   F of the real readers is as weak as ours (recordings to 8 kHz), so F is a difference from af_heart and not a sure fault.
2. **All forms are dull over 7.5 kHz. No record says it.** Level of S against the vowels, dB (118 sounds):

| band | af_heart | `body` | `repaired` | `mouth` | `away` |
|---|---|---|---|---|---|
| 5.5 to 7.5 kHz | -14.9 | -14.8 | -12.3 | -12.4 | -12.7 |
| 7.5 to 9.5 kHz | **-9.7** | -36.1 | **-34.4** | -17.7 | -16.8 |
| 9.5 to 11.8 kHz | **-8.6** | -51.9 | **-47.3** | -29.4 | -29.0 |

   Most of the S of af_heart is over 7.5 kHz. `repaired` and `body` have almost nothing there, as a recording at 16 kHz; `mouth` and `away` are half to two thirds of the way from `repaired` to af_heart (in dB). Cause (I): the networks learned at 16 kHz, and no reader has a sound over 8 kHz. All measures of S up to now ended at 7.5 kHz, also mine of the check before, so they could not see it.
   The place of the fault (M): the filter `microphone` in the data file falls by 18 (`mouth`) to 40 dB (`body`; `repaired` 34) from 6 to 7 kHz and stays low up to 24 kHz, because `colours()` in `geckospeach.js` holds the value of 8 kHz for all higher frequencies. The present voice of the page falls only to -12 dB, and its filter `hiss` goes up.
3. **`repaired` does not surely keep its limit for the size.** On my 40 texts the mean of the ratios of F1, F2, F3 is 1.076 (limit 1.07); in the two earlier tests together it was 1.059. F1 is 22 % high there (af_heart 12 %). So the value moves by 0.03 with the texts.
4. **`away` is as small as `body`.** The record of the mouth says "a little smaller". Same measure: `body` 1.098, `away` **1.093**, `repaired` 1.076, `mouth` 1.050, af_heart 1.042. Length of the tract from F3 and F4 of all loud voiced sounds, no labels: `body` 13.8, `away` **14.1**, `repaired` 14.6, `mouth` 14.9, af_heart 15.0 cm; five real women 14.9, 15.3, 15.7, 15.7, 16.5. Only `mouth` is as long as the shortest real woman.
5. **"Still too regular" is true only against af_heart.** Regular part against irregular part at 2 to 4 kHz: `repaired` 5.9, `mouth` 6.5, `away` 6.0 dB; clb 4.9, slt 1.7, af_heart 2.7. Pitch peak in the cepstrum: 13.1, 13.5, 13.5; clb 13.3, slt 12.7, af_heart 9.9. So the voices are about as regular as the real reader clb. My limit is kept and my forecast was wrong. I would not work on the folds first.
6. **The likeness limit is harder than the difference between real persons.** One real reader against herself: 0.96 to 0.98 in all models. Two different real women: up to 0.53 0.52 0.45. `mouth` has 0.35 0.46 0.26 to ljm, and af_heart herself has 0.31 0.49 0.27. So `mouth` misses the limit, but no model takes her for ljm. I do not move the limit; it is a decision of the owner.
   To af_heart `mouth` has 0.57 0.75 0.56. Another woman of Kokoro, af_bella, has 0.72 0.72 0.68. So she is as near to af_heart as a sister voice, not equal to her. `away` has 0.31 **0.65** 0.27: over the 0.52 that this work allows. So she is not a clearly different person from af_heart.

**The four forms on the same 40 new texts (folds `breath`):**

| | af_heart | `body` | `repaired` | `mouth` | `away` | limit |
|---|---|---|---|---|---|---|
| nearest reader, TitaNet (90 % range) | 0.49 ljm | 0.33 (0.31 to 0.34) | 0.345 clb (0.33 to 0.35): not sure | **0.46 ljm: missed** | 0.33 clb (0.32 to 0.34): sure | 0.35 |
| the same, other 60 texts | | | 0.34 (0.33 to 0.35) | 0.45 | 0.32 (0.31 to 0.32) | 0.35 |
| nearest reader, ResNet34 / ERes2Net | 0.31 / 0.27 | 0.21 / 0.13 | 0.25 / 0.22 | 0.35 / 0.26 | 0.23 / 0.11 | 0.35 |
| women less men | 0.15 0.10 0.06 | 0.16 0.10 0.17 | 0.12 0.10 0.08 | 0.13 0.15 0.06 | 0.05 0.09 0.03 | 0.08 0.06 0.03 |
| wrong words of 415, small.en / Parakeet | 9 / 3 | 12 / 9 | 13 / 9 | **8 / 8** | 10 / 10 | 18 / 15 |
| the same, 60 texts of sections 7 and 8, 569 words, small.en | | 6 (record) | 10 (record) | **5** | | |
| **UTMOS22** (error 0.03 to 0.05; no ear) | 4.48 | 3.23 | 3.58 | **4.26** | **4.23** | |
| colour against slt and clb, dB | 1.6 | 2.9 | **1.7** | 1.95 | 2.1 | 2.5 |
| age, public recogniser; part "child" | 28; 0.02 | 28; **0.12** | 31; 0.01 | 31; 0.02 | 31; 0.03 | 0.2 |
| median pitch, Hz | 196 | 186 | 175 | 193 | 193 | |
| middle of S less middle of SH, Hz, all bands | 4090 | 1310 | 1740 | 2200 | 2190 | 2450: all miss it (point 2) |
| weak vowels / last vowel, dB | -7.3 / -8.4 | -5.7 / -7.3 | -6.3 / -7.8 | -6.7 / -8.6 | -6.8 / -8.7 | 3 dB: kept |

The recogniser of the age passed its test: right sex for all ten real readers (part 0.85 or more). It hears a grown woman in all four, but `body` was a "child" with more than 0.2 in 23 % of the texts.

**Pages:** `new-voice-page-check.mjs` for the people page with `repaired`, `mouth` and `away` as "Woman" in a copy: all checks of function pass (load, choice, stop, faults of the network, screen reader). **First sound: not decided.** Text there before the press: 59 to 83 ms, as today. Press at once: 181 to 947 ms in two runs of each page; but the voice of today also had 208 to 962 ms in the same runs, because another work used all processors. The files have the same size as those of `body`, which had 131 to 145 ms on a quiet machine.

### Which form for Ana?
- **My rule from before the numbers gives `repaired`:** `mouth` goes out at 0.35, and `repaired` is nearer in size than `away`.
- **I do not think that this is the best voice (I).** The rule put size before UTMOS22, and I did not expect a difference of 0.65. `repaired` is worse than `mouth` in UTMOS22, F1, size and the sound over 7.5 kHz.
- **The best sound by the numbers is `mouth`:** size of a grown woman, fewest wrong words, highest UTMOS22, nearest colour to af_heart. It needs one decision of the owner: may Ana be near to the synthetic voice af_heart (allowed by its licence), and is 0.46 to ljm in one model acceptable, when af_heart herself has 0.49?
- If the limit 0.35 must stay, the choice is `away` (better UTMOS22, surely under the limit, small, SH too strong) or `repaired` (larger, SH right, lower UTMOS22, not surely under the limit). Only an ear can decide that.

**What a listener will hear first (I, from the numbers):** in `mouth` and `away` too strong SH and CH ("she", "shop", "chair") beside a dull S; in `repaired` a less natural and dull voice: almost nothing over 7.5 kHz.

### The smallest next step (trial on the 32 dev sentences only, no test, no clips)
`mouth` with the number `hiss` of this work (`data/check/trial-forms.json`, no training):

| dev, against af_heart, dB | `mouth` | SH -4, CH -3.5 | and P +5, K +4, T +5/+3, F +4 |
|---|---|---|---|
| SH / CH | +4.4 / +2.5 | **+0.6 / -0.8** | the same |
| P / T / K / F | -7.4 / -5.6 / -5.3 / -4.7 | the same | -5.1 / -3.7 / -3.0 / -1.8 |
| UTMOS22 | 4.26 | 4.26 | 4.26 |

And the filter `hiss` 10 dB stronger over 7.2 kHz (`scripts/check/high.py`) brings S at 7.5 to 9.5 kHz from -19.4 to -9.0 dB (af_heart -10.5); SH then needs about 6 dB less there. Likeness with the new SH and CH: 0.36 0.45 0.27, no change.
So: one hour, no training, choose these numbers on dev, then new texts. **My 40 texts are now used too.**

**Repaired by the check:** `make.py` and `clips.py` were changed in two ways on the two branches (a conflict at the merge). Both branches now have one version with `filters`, `MOUTH` and `FORMS`; the data of all four forms are still equal byte for byte. The sentences about SH and about the size of `away` in the record of the mouth (section 13 there) and in the skill, which is now equal on both branches. `git merge-tree` finds no conflict now. No voice changed.
**Not tested:** a person's ear; Safari; an iPhone; readers other than the ten; other seeds of the training; first sound on a quiet machine.
