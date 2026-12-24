# Speech of four speakers for the training (2026-12-23, 14:16 to 15:42 UTC)

Branch `wip/geckopeach-r3-speakers`. This is preparation of data. No network was trained. No person has listened. All numbers are measured, unless a line says other.

## Result

| | bdl (man) | rms (man) | slt (woman) | clb (woman) | all |
|---|---|---|---|---|---|
| **training speech, minutes** (with the silence at the ends) | **39.1** | **50.5** | **42.9** | **49.0** | **181.5** |
| training sentences | 826 | 834 | 833 | 833 | 3,326 |
| V / T20, sentences | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | |
| sentences in the released range (a0001 to b0450) | 1,042 | 1,043 | 1,043 | 1,043 | |
| thrown away | 16.9 % | 16.2 % | 16.3 % | 16.3 % | |
| - under 6 words | 114 | 114 | 114 | 114 | |
| - a word is not in our dictionary | 42 | 42 | 42 | 42 | |
| - no alignment, or it lost a word or a phone | 10 | 3 | 3 | 3 | |
| - our planner has other phones for it | 9 | 9 | 9 | 9 | |
| - numeral in the text, or wrong alignment | 1 | 1 | 2 | 2 | |
| pitch, median (5 % to 95 % of the periods), Hz | 126 (99 to 167) | 98 (75 to 134) | 177 (152 to 222) | 184 (155 to 226) | |
| pitch range of the search, Hz | 60 to 300 | 50 to 220 | 100 to 330 | 100 to 330 | |
| **tract length, start value**, times the 43-section tube | **1.047** | **1.116** | **0.829** | **0.872** | |
| the same in cm | 16.4 | 17.5 | 13.0 | 13.7 | |

bdl had 574 training sentences and 27.8 minutes before. The first two rules (6 words, dictionary) are those of `tools/ceiling-ref.py`; they are the largest loss.

## Closure instants, before and after the repair (`pros/jitter.py` refine)

| | bdl | rms | slt | clb |
|---|---|---|---|---|
| picking error: distance of two instants against the measured period, median | 0.64 -> 0.24 % | 0.62 -> 0.20 % | 0.88 -> 0.27 % | 0.56 -> 0.22 % |
| the same, 95 % point | 4.5 -> 1.9 % | 4.5 -> 2.1 % | 7.2 -> 4.0 % | 4.5 -> 2.9 % |
| periods with an error over 3 % | 9.2 -> 3.1 % | 10.5 -> 3.6 % | 19.0 -> 6.5 % | 7.6 -> 4.9 % |
| steps over 10 % between neighbouring periods, all | 14.0 -> 7.6 % | 15.2 -> 8.9 % | 19.0 -> 4.6 % | 13.1 -> 3.1 % |
| - inside a voiced run | 8.6 -> 4.4 % | 8.7 -> 4.5 % | 15.8 -> 3.8 % | 9.3 -> 2.2 % |
| - first and last 3 periods of a run | 31 -> 18 % | 30 -> 20 % | 43 -> 14 % | 44 -> 11 % |

The picking error is measured only where the measured period is certain (72 to 85 % of the voiced periods; `steps.py`, 150 sentences for each speaker). The steps count all voiced periods. In the men a part of the large steps that stay is creaky voice at the end of a phrase [inferred from the pictures].

## Split, the same for all speakers

- Never in the training: the texts of T20 and V (they are in the files with `split` = T20 or V, for tests), and all sentences after b0450.
- **Sealed: b0451 to b0539.** `prep.py` drops these rows by the file name before it reads text or sound. They were not extracted, aligned, heard or scored. The downloaded files of rms and clb, which contain them, are deleted.
- Released for the training: b0149 to b0450, all speakers. Reason (coordinator, `docs/geckopeach-naturalness-20261222.md`): the reserve was larger than a test needs, and more speech is the measured need (8.5 to 27.8 minutes: `ear` -10 +- 2).
- **Proof** (`check.py`, and again from the finished data files): 3,326 training sentences, 843 different texts; texts equal to one of T20, V, N, C, D, E, M or M2: **0 in each**. Equal = the same words without signs and capital letters. `texts-e.json` was read only by the program.
- Not equal, but with 4 words in a row that are also in a training text: T20 1 sentence (b0004 with b0092, which was in the old training too), E 2, M 1, others 0.
- Not checked: if a sealed text is equal to a training text, because the sealed texts were not read.

## Faults found

1. **slt has a turned microphone** (polarity -1 in 878 of 884 sentences; the program chose the other side in 6). Now each speaker has one polarity. The sound of slt in the data file is multiplied by -1, so the closure of the glottis has the same sign for all speakers.
   The spectral loss does not hear this; a critic on the wave would. In clb 2 sentences had the wrong side and were done again.
2. **Our front end reads numerals with other words than the readers**: "29th" = "twenty nine T H"; "1908" = "one thousand nine hundred and eight". So b0311 and b0391 are out for all speakers. This is also a fault of the live voice (not repaired here).
3. **Alignments, 10 for each speaker, looked at against spectrogram, energy and voicing** (`look.py`; for bdl only new sentences): the edges agree with the sound in almost all phones. Seen faults:
   - bdl: creaky vowels at the end of a phrase get no real instants (b0173, b0204, b0248), only even pseudo periods.
   - rms: none that I could see; digital silence before some sentences.
   - slt: a0301, last word: /l/ takes nearly all of the vowel. False voicing inside a whistling /s/ (a0174).
   - clb: a0174: the closure and the burst of /t/ after /s/ are in the next vowel (about 50 ms). A click before a0265 has false instants.
4. **Numbers over all sentences** (`quality.py`): vowels without voice 2.8 % (bdl), 1.2 % (rms), 0.3 % (slt), 0.1 % (clb). Phones at the shortest length that the aligner permits (15 ms): 8.6, 5.5, 8.9 and 6.5 %; there the real phone is often weak or not there.
   The two aligners differ by 5 to 10 ms in the median and 25 to 30 ms at 90 %.
5. The new sentences of bdl are like his old b sentences, not like the a sentences: 12.6 phones a second (a: 11.6), vowels voiced 0.79 to 0.82 of the time (a: 0.87 to 0.90).
6. The repair refused slt-a0029 and slt-a0320 (order of the instants); they keep the old instants.

## Start values of the voice constants (`fit.py`, `start/<speaker>.pkl`)

Method: the constants `g` move (length, Rp, bar, floor, equaliser, spectra of the noises, pulse shapes), and the network `s574`, trained on bdl, is frozen. For bdl the constants were learned together with the network (`ctrl.py`); this is the same loss and the same engine, but not the same procedure.
400 steps, about 2 minutes for a speaker. The pitch feature is moved to the median of bdl, because the frozen network knows only his range.

| | bdl | rms | slt | clb |
|---|---|---|---|---|
| length from start 1.05 | 1.0466 | 1.1157 | 0.8289 | 0.8719 |
| length from a second start (0.92, 0.92, 0.82, 0.82) | 1.0466 | 1.1158 | 0.8286 | 0.8712 |
| loss on V, before -> after | 4.66 -> 4.65 | 6.94 -> 5.75 | 6.20 -> 4.66 | 6.48 -> 4.42 |

- The length does not depend on the start. The control is correct: bdl comes back to his own value (`s574`: 1.052).
- **Both women are shorter than the limit of `synth.py` (0.88 to 1.24).** Set `synth.GL['length'] = (.7, 1.3, 1.)` before a training with women. A raw value at the old limit is a flat end of the curve and would not move.
- These are lengths that fit best with the mouth movements of bdl. They are start values, not anatomy [inferred].
- rms has the highest loss. The mouth and source of bdl fit him least, or his constants were not at the end: his loss still fell at step 400.

## Licence

- Copy used: https://huggingface.co/datasets/MikhailT/cmu-arctic (revision b88ad416e092c4dfdffc6071f4b8e2d057a160f9), card: MIT.
- Original: CMU ARCTIC (Kominek and Black, 2003 and 2004). The authors: "distributed as free software, without restriction on commercial or non-commercial use" (their report and the ISCA paper https://www.isca-archive.org/ssw_2004/kominek04b_ssw.pdf ; read as a search summary). Other lists say "BSD" or "permissive, attribution required". So name the source.
- The COPYING file of the original packages was not read: festvox.org is blocked here.
- sha256: bdl 1b2a86ea, rms 3fe0351a, slt 9f76b0da, clb 4cc4b434 (first 8 characters). No sound is in git.

## Programs

`prep.py` (phones and first times; gives the 620 old bdl sentences again with no difference) -> `epo.py` (instants, pitch range and polarity of the speaker) -> `../ctrl/align.py` (own HMM for each speaker, learned without T20 and V; for bdl learned from the 620 old sentences, which keep their old times) -> `plan.mjs` (planner tracks) -> `quality.py`, `check.py`, `drop.py` (split) -> `make.py` (data) -> `fit.py`.
`load.py` loads. `look.py` makes pictures. `steps.py` and `table.py` make the numbers (`results.json`). Queues: `q2.sh`, `q3.sh`, `q4.sh`. To do prep again, put the parquet files in `r3spk/dl/<speaker>.parquet`.
`../diff/scripts/epochs.py` has one new optional argument (polarity); without it nothing changes.
Checked: the 614 old bdl sentences of `r3net/data-r.pkl` are equal here (instants to 1e-10 s, features to 3e-7).

For some minutes a short job (data file, numbers, pictures) ran beside the queue, so I had two processes and not one.
