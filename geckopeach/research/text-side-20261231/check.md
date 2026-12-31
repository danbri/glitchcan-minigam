# Independent check of the text side and of the clear words (started 31 December 2026, 05:10 UTC)

By a second assistant that did not write the two works. Branch `wip/geckospeach-text-check` = `wip/geckospeach-text-side` + `wip/geckospeach-clear-words`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
I had read both records with all their numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## 1. Questions
**A. The text side** ([record](README.md)). It says: for the woman the melody loses most and the stops by rule second; the repair (stops from the picture, middle of two melodies) gives 0.62 of the loss back.
**B. The clear words** ([record](../clear-words-20261231/README.md)). It says: the learned correction of the man does not cost words; its duller colour hides a gain; `bright` fails its own rule; `sharp` needs no repair.

## 2. Seen by reading, before any number (R)
- Order of the commits: both plans come before the first numbers. The woman's form was frozen at 01:15 UTC, her test is of 01:31. The plan for B was written at 03:09, the first number on the texts B (hisses) at 03:14.
- **"The order of the parts is sure (four judges, both ways round)" is stronger than the table.** In UTMOS22 the stops and closings lose more (-0.072) than the melody (-0.059). For the stops only one direction was measured. The way back, from the page to better stops, gave +0.020 and -0.006. I test this.
- The repair was tested only as a whole. The share 0.62 can come from one of its two parts.
- The melody part goes toward Kokoro af_heart, and the measure of the loss is the distance to af_heart. The record says this openly. Its control is a second Kokoro voice. **There is no control with real people.**
- A middle of two melodies is also a flatter melody and a mean of two errors. No control for this.
- In B all recognisers and noises were seen in the choice. `sharp` was not chosen by this job.

## 3. Tests
**Texts:** 16 new sentences, `check/data/texts-new.json` (`q01` to `q16`), written by me now. No group of four words is in another text of `geckopeach/`, in the learning texts of the stops or in the new texts of the job "best parts" (M, `check/scripts/overlap.py`). Noises of the engine 5 to 8 (the works used 1 to 4 for the woman). All sounds go through `norm.py`. SE = standard error of the paired difference over the sentences. Judges: UTMOS22, NISQA-TTS, SCOREQ, DistillMOS.

**A1. The repair and its two parts, from text:** `now`, only the stops, only the middle of the melodies, both. Four noises.
**A2. Is it the middle, or is it Kokoro?** Our lengths, our levels, network T, stops by rule; only the melody changes (two noises):
`a` middle of ours and the older Kokoro network (the repair) · `b` middle of ours and af_bella · `c` middle of two draws of our own network of real readers · `f` ours, made as narrow as `a`.
**A3. Real people as control.** 20 sentences of CMU ARCTIC that real women read (slt, clb, eey, lnh). Engine as in A2, two noises. The pitch of the recording goes to our lengths by the distance of the spectra (dynamic time warping) and to the middle and the spread of the teacher. Melodies: ours; ours in that range; `a`; the older network; the teacher's answer for our lengths; the teacher's own reading brought over in the same way as the real readers (control of the way); af_bella; four real women; the melody of a wrong sentence (it must lose).
And in the recordings of slt and clb themselves (WORLD): their own pitch, our melody, `a`, the teacher's. The recordings are used only here and are not published.
**A4. The reason:** the numbers of the record again from its files, with the difference between the parts for each judge.
**A5. The stops:** their time error on my 16 texts against af_heart with our lengths; the page (JavaScript) against `stopfit.py` (Python).

**B1. Is the fault real?** `now`, `today`, `sharp`, `bright`, Kokoro; my 16 texts; new noises (other random numbers) of the same four kinds, 0, -2 and 3 dB; the two recognisers and a third one that has no model of the language (HuBERT large with CTC).
**B2. Is the reason the colour?** The same forms, each with the mean spectrum of the teacher (one still filter for each sentence).
**B3. Opinion of `bright` and `sharp`** with SCOREQ and DistillMOS too.
**B4. Hisses** at 2.5 to 7 kHz, 48 kHz, on my texts.

**C. For both:** bands to 14 kHz at 48 kHz; likeness from text to the ten ARCTIC readers in three models, my texts and the texts of the clips; the published clips made again from the committed code; the two pages: build, start, Stop, cost, other persons with equal samples, finite samples.

## 4. Rules
1. **The repair of the woman helps** (for programs) if both parts together are over `now` by 2 SE in UTMOS22 and in at least two of the three others, and no judge is lower by 2 SE.
2. **A part helps by itself** if two judges are higher by 2 SE and none is lower by 2 SE.
3. **The gain of the melody is only "more like Kokoro"** if the judges put the real women's own melodies (mean of four) lower than `a` by 2 SE in at least two judges AND not over ours by 2 SE in any judge. It is **not only that** if the real women are over ours by 2 SE in at least two judges. Else: not decided.
4. **The gain is only the middle** if `c` or `f` gives half or more of the gain of `a` in the mean of the four judges (each divided by its own loss in the record).
5. **The reason is right** if the melody loses more than the stops by 2 SE in at least three judges, and the stops lose by 2 SE in at least three judges.
6. **The fault of the words is real** if, on my texts and three recognisers, `today` minus `now` is over 1 point and over 2 SE; together with the 80 texts of the record I give the mean of all 96.
7. **The colour is the reason** if, with the colour of the teacher for both, `today` has fewer wrong words than `now` by 2 SE.
8. `sharp` and `bright` keep the words if they have not over 1 point more than `now` at 0 dB. The hisses keep the limit of the record, 1.5 dB.

## 5. Forecasts (I)
| | forecast |
|---|---|
| A1, both parts, UTMOS22 / NISQA / SCOREQ / DistillMOS | +0.04 / +0.08 / +0.07 / +0.12 |
| only the stops / only the melody, UTMOS22 | +0.02 / +0.025 |
| A2: `b`, `c`, `f` against the gain of `a` | 0.5, 0.5, 0.1 |
| A3: real women against ours | lower in UTMOS22 (-0.05), equal in the others: the judges do not know a natural melody |
| wrong melody | -0.15 in UTMOS22 |
| in the recordings: own pitch against `a` | own pitch higher by a little |
| A4 | melody first in three judges, not in UTMOS22 |
| B1, `today` minus `now` | +0.5 points (SE 1.5) |
| B2, with one colour | `today` -5 points |
| `sharp`, `bright` against `now` | -5, -6 |
| hisses, `bright` / `sharp` | +2 / +1.5 dB |
| clips, pages, other persons | equal; no fault |

## 6. Log
