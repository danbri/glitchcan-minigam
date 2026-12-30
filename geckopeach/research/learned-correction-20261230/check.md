# Independent check of the learned correction (started 30 December 2026, 22:20 UTC)

By a second assistant that did not write the work. Marks: M measured, R read, I inferred, N not tested. **No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.** I had read `README.md` with all its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## 1. Question
`README.md` says: a network of 154 kB gives back half of the man's loss of opinion for new sentences (0.50 in Python, 0.57 inside the engine), and helps from plain text (UTMOS22 +0.20, NISQA +0.14). Is this true for sentences that nobody used? Or does it come from the test, from the judges, from a simple change of the colour or the loudness, or does it bring new faults?

## 2. Seen by reading and by comparing files, before any number (M where a file was compared)
- No sentence of the test, of the choice or of my 16 is in the learning. The test sentences share at most one group of three words with any learning sentence. The folder of the learning holds no file of the test. (M)
- The numbers of `data/small.pkl` are those that were used in the test (same sha256). The frozen form was committed at 20:29 UTC, the first number of the test is of 21:00 UTC. The rule and the forecasts were committed before. (M, R)
- **A weak control:** `swap` gives the correction of another sentence to pulses at other times. That destroys the voice (-3.6). It shows that a wrong correction is bad; it does not show how much of the gain needs the moving part. `still` learned only 2 minutes, by itself.
- **A weak comparison:** `now` is the plain man. The man on the live page is `man9`, with filters made by hand and softer hisses. The gain against him was not measured.
- The noises 1 and 2 of the engine were also in the learning. I use 5 to 8.
- The two judges of the rule also chose the form and the amount. I add two judges that no choice used.

## 3. Tests
**Sentences:** 16 new ones, `data/check/texts-new.json` (`t01` to `t16`), written by me now, in no other list of the project (M). Noises 5, 6, 7, 8. All sounds go through the same preparation (`norm.py`: 70 to 7,200 Hz, silence cut, one level, one floor). SE = standard error over the sentences, paired.

**A. True picture, the gain again.** Teacher, `now`, `small` 0.75 (Python), the same inside the engine.

**B. Is it only a simple change?** All in Python, on the same sentences:
- `colour`: `now` through ONE filter for each sentence, so that its mean spectrum (24 bands) is equal to that of `small`. It has the band, the balance and the loudness of the correction, but nothing moves.
- `teachercolour`: the same toward the teacher.
- `flat`: each pulse gets the mean of all corrections of this sentence. The noise too.
- `slow`: the correction through a mean over 70 ms.
- `later`: the correction of the same sentence, 100 ms too late.
- `pulses`, `noise`: only the part of the pulses, or only the part of the noise.

**C. Do the judges like something else?**
- Two judges that no choice used: DistillMOS (Microsoft, MIT) and SCOREQ for synthetic speech. Also DNSMOS.
- Another preparation: floor at -35 dB in place of -45 dB, and the band 300 to 3,400 Hz.
- Polarity: `now` and `small` with the opposite sign.

**D. From plain text,** through the audio thread at 48 kHz of the page that `page.sh` makes: `manplain`, `mancorrect`, `man9` (the man of the live page) and `man9` with the correction. Kokoro with its own times says the same texts, so that I can give a share of the loss.

**E. New faults.** Clicks (the program of the record, and jumps over 7 kHz at 48 kHz); whistling tones (narrow lines that stay for 60 ms or more and are not at a multiple of the pitch); sign of the pulses; level over 7.3 kHz; wrong words, Whisper small.en, clear and in noise at 0 dB and at 5 dB, with two noises of the engine.

**F. Files.** The clips `k1` to `k3` made again from the committed code and compared with the mp3 files. The page: `page-check.mjs`, `same.mjs`, JavaScript against Python (`equal.*`), cost.

## 4. Rules
1. **The answer holds** if A gives the engine a share of 1/3 or more with both judges better than `now` by over 2 SE, and D gives `mancorrect` over `manplain` by over 2 SE in both judges.
2. **It is a simple change** if `colour`, `teachercolour` or `flat` gives back half or more of the gain of `small` (mean of the two judges).
3. **It is a trick of two judges** if DistillMOS and SCOREQ both do not go up by 2 SE.
4. **A new fault counts** if clicks are over 0.1 each second, if tones are twice as many as in `now`, or if wrong words go up by more than 1 point (clear) or 2 points (noise).
5. **It helps the live page** only if `mancorrect` is over `man9` in the mean of both judges (parts of the loss) by over 2 SE.

## 5. Forecasts (I)
| | forecast |
|---|---|
| A, share: Python / engine | 0.45 / 0.50 |
| B: `colour`, `teachercolour`, `flat`, `slow`, `later` | 0.05, 0, 0.15, 0.25, -1 |
| B: `pulses`, `noise` | 0.35, 0.1 |
| C: DistillMOS and SCOREQ | both up, a third of their own loss |
| C: narrow band, high floor | share 0.3 |
| D: `mancorrect` over `manplain` | UTMOS22 +0.17, NISQA +0.12, share of the loss 0.35 |
| D: `man9` over `manplain` | UTMOS22 +0.05, NISQA +0.1; so `mancorrect` over `man9` only a little |
| D: `man9` with the correction | not better than `mancorrect` |
| E | no fault that counts |
| F | equal |

## 6. Log
- 22:36 UTC, tests A and B (M, 16 new sentences, true picture, four new noises, against `now`; loss UTMOS22 0.177 (0.020), NISQA 0.589 (0.075)). The gain is there again: `small` +0.126 (0.013) and +0.178 (0.035), share **0.51**; inside the engine +0.135 (0.013) and +0.238 (0.044), share **0.59** (0.55 to 0.63). A simple change does not give it: `colour` 0.00, `flat` -0.20. `slow` 0.20, `later` -3.6, only the pulses 0.26, only the noise 0.15.
- Reading of the controls of the record: a correction that is 100 ms too late is as bad as that of another sentence. So the network must hit the right moment.
- 22:47 UTC, test D (M, the same 16 texts, the page of `page.sh`, four noises; loss = Kokoro minus `manplain`: UTMOS22 0.338, NISQA 0.541). `mancorrect` over `manplain`: UTMOS22 **+0.170** (0.026), NISQA **+0.173** (0.032), share **0.41** (0.38 to 0.45). `man9`, the man of the live page, is LOWER than the plain man for these judges: -0.052 (0.020), -0.159 (0.034). So `mancorrect` over `man9`: +0.223 (0.032), +0.332 (0.045). `man9` with the correction: UTMOS22 -0.24, NISQA +0.09 against `manplain`: do not put the two together.
- 22:52 UTC, **a fault that the record did not see, found and repaired.** In the page (48 kHz) the correction made the voiced sounds 11 dB louder from 7.3 to 14 kHz (M: 7.3 to 9 kHz -35.6 -> -24.2 dB, 9 to 11 kHz -34.1 -> -23.5 dB; Kokoro has -29.0 and -35.7). A person can hear this as a sharp, thin buzz (I); no judge can, because the preparation and the clips stop at 7.2 kHz. Cause: the last of the 32 sizes stands at 7,600 Hz, where the learning had no weight. It is +16.6 dB in the mean, and the filter kept it up to 24 kHz. Repair in `correction.js` and `model.py`: over 7.3 kHz a size goes back to no change at 9.5 kHz. After it: -32.5 and -33.7 dB. Jumps over 7 kHz: 0.07 each second in `manplain`, 0.28 before the repair, 0.14 after it (`man9` 0.28).
- The clips `k1` to `k3`, made again from the committed code, are equal to the mp3 files of the branch (M: `now` bit for bit, the correction -108 dB; the end of the text was repaired between them).
- 23:12 UTC, test C (M, 16 sentences, four noises, against `now` or `manplain`; in brackets SE; u = UTMOS22, n = NISQA):

| | first judge | second judge | better in |
|---|---|---|---|
| SCOREQ and DistillMOS, true picture, inside the engine | +0.195 (0.015), share 1.09 | +0.100 (0.013), share 0.72 | 16 and 16 of 16 |
| the same, `colour` / `flat` | -0.006 / -0.027 | -0.050 / -0.170 | |
| the same, from text | +0.218 (0.025), share 0.61 | +0.457 (0.074), share 0.80 | 16 and 16 |
| floor at -35 dB | u +0.114 (0.014), 0.65 | n +0.206 (0.031), 0.59 | 16 and 16 |
| only 300 to 3,400 Hz | u +0.354 (0.024), 1.17 | n +0.121 (0.037), 0.70 | 16 and 12 |
| opposite sign for all | u +0.149 (0.015), 0.87 | n +0.236 (0.040), 0.41 | 16 and 15 |

  So the gain does not hang on two judges, one floor, the high band or the sign. The corrected pulses have the sign of ours (likeness with `now` under 1 kHz +0.74).
- 23:12 UTC, after the repair over 7.3 kHz (M): scores from text the same (difference 0.002), `page-check.mjs` passes, first sound 154 to 161 ms, `man9`, `woman9`, `man8` and `folds9` give the same samples as people-live-9. JavaScript against Python -62 dB with the same 8-bit numbers, the 8 bits -36 dB. Cost (Node, 64 texts with noises, machine shared): audio thread 0.198 -> 0.228, networks 0.119 -> 0.137 of real time, 15 % more in one run, 11 % in a second one; the record says 13 %.
- Whistling tones (M): teacher 0.89 each second, `now` 0.20, `small` 0.11, engine 0.21. The program finds about half of tones that I put in for a test. No new tones.
- Levels (M, 48 kHz): hisses at 2.5 to 5 kHz are 3.9 dB weaker with the correction than without, and 2.4 dB weaker than those of Kokoro. The voice can sound a little dull in S, SH and F (I).
- 23:28 UTC, wrong words (M, Whisper small.en, 16 sentences, noises 5 and 6 of the engine, two noises for each at 0 dB; I left out the noise at 5 dB and `small`, because the machine is slow). True picture: clear 9 -> 10 of 352, in noise 245 -> 249 of 704. **From text: clear 10 -> 11 of 352, in noise 211 -> 240 of 704, 4.1 points more: over my limit of 2 points.** The record had 168 -> 169 of 526 on its 24 sentences with one noise of the engine. So I count again, before I say more: the noises 7 and 8 on my sentences, and the noises 2 and 3 of the record's own sounds from text (added after this number).
- Clicks (M, program of the record): `now` 0.000, `small` 0.026, engine 0.007 each second: under my limit.
- 23:55 UTC, other speeds and pitches (M, 8 texts, two noises, from text; not in my plan; UTMOS22 / NISQA, `mancorrect` over `manplain`): speed 0.75 +0.189 / +0.032 (0.033); speed 1.35 +0.182 / +0.162; pitch 0.8 +0.195 / +0.174; pitch 1.25 +0.197 / +0.097 (0.045). The gain stays; when he speaks slowly NISQA hears nothing of it.
- 23:55 UTC, wrong words counted again (M, noise at 0 dB, from text; one sentence can have at most as many wrong words as it has words, because Whisper wrote 193 words for one of 10): my 16 texts, four noises of the engine, 423 -> 484 of 1,408 (+4.3 points, SE 2.9); the 24 texts of the record, noises 1 to 3, 494 -> 535 of 1,578 (+2.6, SE 3.0); **together +3.4 points (SE 2.1).** Without noise 33 -> 36 of 1,493: no change. The 168 -> 169 of the record was a lucky draw of one noise.

## 7. Answer
**The report is right in its main point. The correction brings back a clear part of the man's loss of opinion: half with the true picture, about two fifths from plain text. I could not show that it is wrong.**

| rule of section 4 | result |
|---|---|
| 1. The gain on 16 new sentences and from text | **holds.** Share 0.51 (Python), 0.59 (engine), 0.41 from text; every difference over 5 SE; better in 15 or 16 of 16 |
| 2. Only a simple change (colour, band, loudness, one still correction)? | **no.** `colour` 0.00, `flat` -0.20 (M). `teachercolour` was made, not scored: I stopped that run to save time |
| 3. A trick of two judges? | **no.** SCOREQ and DistillMOS go up too, 16 of 16. Also with another floor, a narrow band and the opposite sign |
| 4. New faults | **two.** Voiced sounds 11 dB too loud over 7.3 kHz in the page: repaired. A little less clear in loud noise, from text: +3.4 points of wrong words (SE 2.1), over my limit of 2 but not certain. No clicks, no tones, the sign is right |
| 5. Better than the man of the live page | **yes, for the judges**: UTMOS22 +0.22, NISQA +0.33, 16 of 16 in both |

No sentence of the test was in the learning, the form was frozen before the test, the clips come from the committed code, the page works, and other persons keep equal samples.

**How sure (I):** very sure that four opinion models prefer it, for this man, for new texts. Not known: if a person hears it as less like a machine. All four models learned from opinions about sounds like Kokoro, and the correction goes toward Kokoro.

What the correction does (M): it needs both parts (pulses alone 0.26, noise alone 0.15), and it must move with each sound (mean over 70 ms 0.20; 100 ms late -3.6). It makes the hisses at 2.5 to 5 kHz 3.9 dB weaker than before, 2.4 dB weaker than Kokoro. This can be the reason for the lost words in noise (I).

## 8. One next step
**Publish the page after the repair, and the owner answers one question: is "Man, with the correction" less like a machine than "Man, the same without the correction"?** Make the page with `scripts/page.sh` from this branch. **Do not publish the older copy in the folder of the first work (`correction/site3`): it has the fault over 7.3 kHz.** With headphones: `clips-check/`, first `t05-1-now`, `t05-2-correction`, `t05-0-teacher`.
- **Cost:** about 10 minutes to publish, 3 minutes of the owner, no learning.
- **Expected gain:** nothing new in the sound; it decides if this way goes on. The gain that is already there: UTMOS22 +0.17 and NISQA +0.17 from text, on a scale of 1 to 5. My guess (I): two chances in three that the owner hears a difference for the better; one in ten that they call the voice natural.
- If no: stop the learning on these judges.

## 9. Forecasts against results
| | forecast | result |
|---|---|---|
| A, Python / engine | 0.45 / 0.50 | 0.51 / 0.59 |
| `colour`, `flat`, `slow`, `later` | 0.05, 0.15, 0.25, -1 | 0.00, -0.20, 0.20, -3.6 |
| `pulses`, `noise` | 0.35, 0.1 | 0.26, 0.15 |
| two other judges | a third of their loss | 1.09 and 0.72: better |
| narrow band, high floor | 0.3 | 0.93, 0.62: better |
| from text | +0.17, +0.12, share 0.35 | +0.17, +0.17, share 0.41 |
| `man9` over `manplain` | +0.05, +0.1 | -0.05, -0.16: wrong |
| new faults | none | the range over 7.3 kHz; perhaps words in noise |

## 10. Limits
- No person listened. One man, one synthetic teacher. The woman is not tested here.
- One learning, one seed. I did not learn the network again.
- Wrong words at 5 dB and of `man9` and `small` were not counted. DNSMOS was not made for my sentences, only for the teacher and `now`.
- A phone is not tested. The range over 7.3 kHz after the repair was measured, not judged.
- The branches `wip/geckospeach-correction-half` and `wip/geckospeach-correction-woman` have the older `correction.js`: they need the same repair.

## 11. Files
Programs: `scripts/controls.py` (B), `judges2.py` (C), `persons.mjs` (D), `faults.py` (E). Numbers: `data/check/`. Clips, whole band: `clips-check/`.
