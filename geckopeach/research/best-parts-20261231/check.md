# Independent check of the best parts: the man and the woman (started 31 December 2026, 06:22 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-best-check`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## 1. Questions
- **The man.** The record says: `manboth` = `mansharp` + learned stops + middle of two melodies is better than `mansharp` (UTMOS22 +0.039 (0.014), SCOREQ +0.059 (0.021), DistillMOS +0.050 (0.015), wrong words in loud noise -3.2 (1.5) points). True on other texts? And is it more natural, or only more like Kokoro?
- **The woman.** The record says: `womanclear` = `womanboth` + a fixed colour has 4.2 (1.2) points fewer wrong words, the same UTMOS22, and SCOREQ -0.007 (0.002), so she fails one point of the rule.

## 2. Seen by reading, before any number (R)
- Order: the plan was pushed at 03:51 UTC (commit `232a95e1d`); the man's form was frozen at 04:19 and tested at 04:59; the woman's colour was frozen at 05:22 and tested at 05:38. Three colours were tried, each on old texts.
- The texts were compared with other lists by the author. I compare them again, also with the texts of the labels from which the older melody network learned.
- **No control for "only more like Kokoro".** The half of the new melody that is new comes from a network that learned from am_michael, the same voice that is the teacher and the goal. The record says this as a limit, but it did not test it. The check of the text side found for the woman that only a melody of her own teacher helps (R).
- **The two parts of the man were not apart on new texts.** The stops alone gave +0.024 (0.013) in UTMOS22 on the choice texts: under 2 standard errors.
- The recognisers and the two noises of the test of the woman are the same as those of the choice of the colour. The "many voices" noise has af_heart in it.
- The depth between the harmonics (a buzz), clicks and whistling were not measured again. No long text was scored.
- The rule of the woman has no size for the loss. I say here what size I take: **0.02 of a point**.

## 3. Tests
**Texts.** 16 new sentences `check/data/texts-new.json` (`d01` to `d16`), three paragraphs `check/data/texts-long.json`, written now. For another kind of text: the 20 sentences of old books (CMU ARCTIC) of the check of the text side. Noises of the engine 9 to 12 (the record used 1 to 8). All sounds: delay taken away, then `norm.py`. SE = standard error of the paired difference over the texts. Judges: UTMOS22, SCOREQ, DistillMOS, DNSMOS P.808; NISQA-TTS in the tables only.

**A. Opinion, 16 new texts, from text, four noises.** Man: Kokoro am_michael, `sharp`, only stops, only melody, both. Woman: Kokoro af_heart, `wstops`, `wboth`, `wclear`. Then together with the 24 texts of the record: 40 texts.
**B. More natural, or only more like Kokoro? (man)**
- In our engine, always with the learned stops and our lengths, only the melody changes: `a` middle of ours and the older Kokoro network (must be equal to `both`); `b` and `c` middle of ours and the melody of two other good Kokoro men (am_fenrir, am_puck), moved to the same middle and spread as the older network; `f` ours with the middle and the spread of `a`; `t` middle of ours and am_michael's own answer.
- Real men: recordings of four ARCTIC readers (bdl, rms, ahw, jmk; 20 sentences each). Their own pitch, ours, `a`, am_michael's, a wrong sentence, all through the same tool (WORLD) in their own voices. And the likeness of the curves. The recordings are only measured, never published or used as a goal.
- `sharp`, stops, melody, both on the 20 old-book sentences.
**C. Is it the place, the level or the colour?** `sharp` with the mean spectrum of `both` (one filter for each sentence); `sharp` and `both` with other small shifts for each noise (0 to 45 ms, drawn by lot); start of the speech of each form. Woman: `wstill` = `wboth` through ONE still filter, the same for all texts.
**D. Wrong words with other noises and other recognisers.** New noises: many voices (new draw, without am_michael and af_heart), speech-shaped noise, white noise, speech-shaped noise that goes up and down four times a second; 0 dB. Recognisers: Zipformer (GigaSpeech), Moonshine base and HuBERT with CTC (none was used in the record), and Whisper small.en and Parakeet again.
**E. Faults.** 48 kHz: bands to 14 kHz, clicks, whistling tones. Depth between the harmonics at 2.5 to 5 kHz. Likeness from text to the ten ARCTIC readers in three models. Speeds, pitches and rates: finite samples, level, peaks.
**F. Paragraphs.** Three texts of about 90 words: opinion in windows of 8 s at the same places, level and pitch from the first to the last sentence, wrong words, clicks, peak, an end.
**G. The page** of `page.sh`: build, start, Stop, cost, other persons with equal samples; and the published people-live-18 against the tested form.

## 4. Rules (I keep them)
**Man**
1. *He helps for programs* if `both` is over `sharp` by 2 SE in two or more of the four judges on my 16 texts and under it by 2 SE in none, and UTMOS22 is up by 2 SE on all 40 texts.
2. *The stops help by themselves* if two judges are up by 2 SE and none down by 2 SE.
3. *The gain of the melody is only "more like this teacher"* if `b` and `c` (mean) give less than half of the gain of `a` over the stops alone (mean of the four judges, each divided by the loss of `sharp` against Kokoro), AND in the recordings of real men `a` is not over ours by 2 SE in two judges. *Not only that* if `b` and `c` give half or more, or real men agree. Else not decided.
4. *A simple change* if colour or place gives a third or more of the gain.
5. *Clearer words* if `both` minus `sharp` is under 0 by 2 SE over all five recognisers; *not worse* if it is not over +1 point.
6. *New faults*: clicks 0.1/s more, two times as many tones, depth between harmonics 1 dB more than `sharp`, a band over 7.3 kHz changed by 1.5 dB, likeness over 0.35.

**Woman**
7. *The colour gives words back* if `wclear` minus `wboth` is under 0 by 2 SE with the new noises and all five recognisers, and also with the three new recognisers alone. Point of the record: not over 1 point more than `wstops`.
8. *The opinion stays* if no judge of the four is lower than `wboth` by more than 0.02. The strict rule of the record (1 SE) is given beside it.
9. *Only an equaliser* if `wstill` gives the same within 0.01 of opinion and 1 point of words. This is no fault, but it says what the gain is.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| A, man, both - sharp: UTMOS22 / SCOREQ / DistillMOS / P.808 | +0.045 / +0.06 / +0.06 / +0.01 |
| only the stops / only the melody, UTMOS22 | +0.015 / +0.03 |
| B: `b`, `c` against the gain of `a` | about 0.1: other Kokoro men do not help |
| B: real men, `a` against ours | 0.00: no difference; their own pitch is the best |
| old-book sentences, both - sharp, UTMOS22 | +0.015 (0.02) |
| C: colour, place | 0.00; the differences move by 0.01 |
| D, man, both - sharp | -2 points (1.5) |
| D, woman, wclear - wboth | -2.5 points; in white noise -1 |
| A, woman, wclear - wboth: UTMOS22 / SCOREQ | 0.000 / -0.008 |
| `wstill` | the same as `wclear` |
| E | no new fault; depth between the harmonics 3.0 dB for both men, Kokoro 1 |
| F | no drift |
| G | passes |

## 6. Log
- 06:30 UTC, **texts** (M, `check/scripts/overlap.py`: all text files of `geckopeach/` and `docs/`, the learning texts of the stops, and the 293 label files of am_michael and af_heart from which the older melody network learned; 13.3 million words). The 24 texts of the record: no equal sentence; the longest shared groups are 5 words ("and only one of them", "was far better than the") and 4 words in two other texts. So **no text of the test was in the learning or in the choice**. Three of my first 16 sentences shared 5 or 6 words with older texts; I changed them before any score. Now my longest shared group is 4 words.
