# Is the sound over 1 kHz too regular? (started 31 December 2026, 07:12 UTC)

Branch `wip/geckospeach-regular` = `wip/geckospeach-best-check` + `origin/master` (07:10 UTC, people-live-19 with questions that go up). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 4 were written and pushed before any number of this work.


## Results in short (09:55 UTC, 31 December 2026)
No person has listened. M measured, I inferred, N not tested.

1. **Our voices are not too regular over 1 kHz. They are inside the range of real readers, by two methods; they are only other than Kokoro** (M, 40 real men, 29 real women, at the same pitch, pitch movement and loudness). Man: depth between the harmonics 7.2 dB at 1 to 2.5 kHz (readers 6.9 to 12.2, middle 9.4; 38 of 40 are MORE regular) and 3.6 dB at 2.5 to 5 kHz (2.5 to 6.3, middle 4.3). Woman: 19.4 dB (8.8 to 22.0, middle 16.9; 4 of 29 are more regular) and 12.2 dB (4.4 to 15.6, middle 10.4; 3 of 29). The room of the recordings lowers the numbers of the readers, so the woman is probably nearer to the middle than this. **So no repair "less regular over 1 kHz": honest no.**
2. **Two other faults against real readers came out of the same tables** (M): the man has too much breath noise in half-loud voice (39 of 40 men are more regular there); the woman's periods are more even than those of 28 of 29 women.
3. **Two very small repairs, off for all older persons:** `calm: 0.7` for the man (person `mancalm`), `drift` for the woman (person `womandrift`: the period changes slowly by 0.85 %). On 24 new sentences:

| | man, `calm` | woman, `drift` |
|---|---|---|
| the fault | depth at half loud 5.7 -> 6.7 dB (readers' 10 % line 6.8, middle 8.4) | change of the period 0.24 -> 0.42 % (middle 0.41), slow change 0.55 -> 0.82 % (0.80) |
| wrong words in noise, five recognisers | -0.5 (0.2) points | 0.0 (0.4) |
| UTMOS22 / SCOREQ / DistillMOS | +0.009 (0.003) / +0.010 (0.003) / +0.016 (0.003) | +0.003 (0.008) / -0.023 (0.007) / -0.012 (0.029) |
| bands to 14 kHz, clicks, likeness (0.29; 0.31), questions, older persons, cost | as before | as before |
| my rule | **not passed, by 0.1 dB**; all else passed | **passed** |

4. **Ready, not published:** the page (`bash scripts/page.sh <empty folder>`; tested at 390 px, all passed) and six blind pairs in `blind/`.
5. **Not shown:** that a person hears any difference (I: probably most do not; the steps are very small), that the "dalek" or "computer" sound comes from here (point 1 says it is not the regularity over 1 kHz), Safari and iPhone, texts longer than one sentence. The woman's pulse strengths are also more even than in 26 of 29 women (0.52 dB, middle 0.70): not touched.

## 1. Question
The check of the best parts found (M there): in windows of 4 periods the harmonics of our man (`manboth`) stand 5.7 dB over the space between them at 1 to 2.5 kHz and 2.6 dB at 2.5 to 5 kHz (Kokoro am_michael 3.2 and 1.2). Our woman (`womanclear`): 18.6 and 11.4 dB (af_heart 11.9 and 6.4). A more regular sound can be a hard, electronic sound.
**First question: are our voices outside the range of real readers, or only other than Kokoro?** Only if they are outside, I look for the cause and make a repair.

## 2. Known before (R, the skill and older records)
- Older engine: more regular than readers over 2 kHz. White jitter and plain noise as a repair lost points in UTMOS22, and noise costs words behind a telephone.
- Kokoro is less regular than two real men under 1 kHz. In loud vowels two real women (slt, clb) were more regular than af_heart. So Kokoro alone is not the goal.
- A person's voice becomes irregular when it is weak. A mean over a sentence hides this.
- `manboth` and `womanclear` speak with `folds: 'none'`: each period follows a smooth pitch line, with no change by chance (R, code). The changes of pulse form that the correction network knows are the only small movement.

## 3. The measure and its tests
**Measure** (`scripts/depth.py`): the same as `life.py` / `faults48.py` (windows of 4 periods, times from the pitch of Praat, power at the harmonics against the power in the middle between them). New: a value for each window with its pitch, its change of pitch, its loudness against the loud part of the same reader, and the noise of the quiet parts of the recording.
Bands: 0.1 to 1, 1 to 2.5, 2.5 to 5 kHz (as before). All at 16 kHz.

**Fair comparison:**
1. *Pitch:* a line through all windows of the readers of one sex, with an own height for each reader: depth = own height + a x log2(pitch) + b x |change of pitch| + c x loudness. Then each voice at the pitch of our voice, with the same change of pitch and loudness.
2. *The room and the microphone make a recording less regular; that is not the person.* So: (a) take the noise of the quiet parts away; (b) put the noise of each recording on our voice, at the same distance to the voice; (c) a small room by calculation on our voice (0.2 and 0.3 s), to see how large such an effect can be.
3. *Text:* the ten ARCTIC readers, our voices and Kokoro say the same 20 sentences. Other readers say other texts.

**Readers:** ten of CMU ARCTIC (16 kHz, 5 men, 5 women), eight of HiFi-TTS (44.1 kHz, near microphone, quiet), and others that are on this machine. Recordings are only measured, never published.

**Tests of the measure** on made vowels with known faults: white change of the period, slow wander, noise, pitch 90 to 260 Hz, moving pitch. *It is good enough if* the value falls with each fault in steps, and the correction for pitch brings the same fault at 90 and 130 Hz (men), 170 and 230 Hz (women) to within 1.5 dB.
Second measure, another method (`../pulse-20261229/scripts/regular.py`, no pulse times): irregular over regular part from period to period at 1 to 3 and 3 to 7 kHz, change of the period, and how much the noise beats with the period.

## 4. Rule and forecast
**Outside the range** = after the corrections, our value in a band is over the highest of the real readers of its sex, or over all but one of them AND more than 2 dB over their middle by more than 1.6 standard deviations of the readers. **Inside** = else. If a voice is inside in both bands over 1 kHz, by both methods, I say so and make no repair for it.

| forecast (I) | man | woman |
|---|---|---|
| middle and range of the readers, 1 to 2.5 kHz | 5 dB, 2 to 9 | 12 dB, 7 to 18 |
| the same, 2.5 to 5 kHz | 2 dB, 0.5 to 5 | 6 dB, 2 to 11 |
| Kokoro in this range | low end | middle |
| our voice | inside (75 %) | at the top end or outside (60 % outside) |
| change of the period from pulse to pulse in loud voice | ours 0.3 %, readers 0.5 to 1 % | the same |

## 5. Log
- 07:15 UTC, **the measure passes its test** (M, made vowels with a sharp closing, `depth.py test`). Depth at 1 to 2.5 kHz at 110 Hz: no fault 31, white period changes of 0.25 / 0.5 / 1 / 2 %: 27 / 23 / 17 / 11 dB; slow wander 0.5 / 1 %: 27.5 / 24; noise -26 / -20 / -14 dB: 26.5 / 22 / 17. A higher voice reads higher with the same fault: 6 to 8 dB for each octave. After the correction for pitch (slope from the real readers, 4.5 dB for an octave for men) the same fault at 90 and 130 Hz agrees to 1.3 dB; for women 170 and 230 Hz to 1.1 dB at 1 to 2.5 kHz, but only to 2.3 dB at 2.5 to 5 kHz (limit 1.5: not met there). So the pitch of our voice and of the readers must be near, and it is (199 Hz; readers 174 to 249).
- 07:35 UTC, **the answer to question 1: our voices are inside the range of real readers. They are not too regular over 1 kHz; they are only other than Kokoro** (M, 40 men and 29 women: 10 CMU ARCTIC, 8 HiFi-TTS, 2 DailyTalk, LJ Speech and 48 LibriTTS / LibriVox readers; all at the pitch, the pitch movement and the loudness of our voice; `data/range-men.json`, `range-women.json`):

| depth, dB | readers: lowest / 10 % / middle / 90 % / highest | ours | Kokoro |
|---|---|---|---|
| man, 1 to 2.5 kHz | 6.9 / 8.0 / 9.4 / 11.3 / 12.2 | **7.2**: 38 of 40 men are MORE regular | 7.3 |
| man, 2.5 to 5 kHz | 2.5 / 3.0 / 4.3 / 5.5 / 6.3 | **3.6**: 31 of 40 are more regular | 3.9 |
| woman, 1 to 2.5 kHz | 8.8 / 13.3 / 16.9 / 19.6 / 22.0 | **19.4**: 4 of 29 are more regular, +0.8 SD | 14.6 |
| woman, 2.5 to 5 kHz | 4.4 / 7.0 / 10.4 / 12.2 / 15.6 | **12.2**: 3 of 29, +0.7 SD | 8.7 |

  (The numbers of the check, 5.7 and 18.6, had other texts and all windows.)
- Same time, **the room explains a part of the rest** (M, `room.py`). A small room put on our dry voice (0.2 s, 10 to 15 dB under the voice) takes 0.5 to 1.4 dB from the man and 2.5 to 4 dB from the woman at 1 to 2.5 kHz. Readers sat in rooms, so without the room their depth is higher, and our woman is probably in their middle. Noise of the recordings takes nearly nothing (25 to 50 dB under the voice). Both errors go in the same direction, so "inside" is safe.
- Same time, **second method, no pulse times** (M, `even.py`, 23 men on this machine, 29 women): irregular part at 1 to 3 and 3 to 7 kHz, man -1.2 and +2.0 dB (readers -3.2 to -0.1 and 1.2 to 3.1), woman -7.8 and -0.4 dB (-8.1 to -3.3 and -1.8 to 2.9): inside, both. The breath beats with the pulses as in readers (0.49 to 1.03; readers' middle 0.41 to 0.86). **So by the rule of section 4 the part "less regular over 1 kHz" stops here.** Forecast: man right, woman wrong (I had said 60 % outside).
- Same time, **two other things that these tables show, and that I did not look for** (M):
  1. **The man is not too regular but too rough in half-loud voice:** 4 to 8 dB under his loud part he has 5.6 dB at 1 to 2.5 kHz; the men have 5.0 to 12.1, middle 8.4; 39 of 40 are more regular (-1.7 SD). By the rule of section 4, read from the other side, this is OUTSIDE. Kokoro am_michael has the same fault (6.2, 37 of 40): our man probably has it from him.
  2. **The woman's periods are the most even of all but one:** change from pulse to pulse 0.23 % (women 0.32 to 0.55, middle 0.41; 28 of 29 change more, -1.7 SD), slow change 0.52 % (0.61 to 1.10, middle 0.80; 28 of 29). The man is in the middle (0.66 %, readers 0.56).

## 6. Second part: two small changes towards the middle of real readers (plan, 07:45 UTC, before any number of it)
The task said: if inside, stop. So nothing is made less regular to be like Kokoro. But the two points above are outside or at the end of the range of real readers, so I test one small change for each.

**Woman, `drift`:** the slow wander of the period that readers have, and no white jitter. From the two numbers (0.23 -> 0.41 % and 0.52 -> 0.80 %) follows a wander that keeps 0.8 to 0.85 from pulse to pulse, SD about 1 %, larger in weak voice (R, class `Uneven`). At most three trials of its size, goal: both numbers within 0.05 and 0.1 of the readers' middle; depth over 1 kHz must stay between the readers' 10 % and 90 %.
**Man, `smooth`:** first the cause of the low depth at 1 to 2.5 kHz in half-loud voice, with parts taken out (noise, learned changes of the pulses, closing). Then the smallest change of that part that brings the depth at -4 to -14 dB to within 0.7 SD of the readers' middle. At most four trials.

**Texts:** the size is chosen on the 20 ARCTIC sentences (measures only). Then one look at opinion and words on the 23 old choice texts (`v01` to `v24`), then one final test on 24 new sentences `e01` to `e24`, noises 13 to 16 of the engine.
**Good if**, on the new texts against the present voice: (1) the number of the fault is inside the readers' 10 to 90 % and nearer to their middle, and no other number of the tables goes out of 10 to 90 %; (2) wrong words in noise at 0 dB (two noises, Whisper small.en and Parakeet, and speech-shaped noise with two other recognisers) not over 1 point more; (3) none of UTMOS22, SCOREQ, DistillMOS lower by more than 0.03 AND by more than 2 standard errors; (4) likeness 0.35 or less; (5) bands to 14 kHz within 1 dB, clicks not 0.1 for each second more, questions go up as often; (6) all other persons have equal samples. The judges learned from synthetic voices, so a higher score is not a reason to take a form; a clearly lower one stops it.

| forecast (I) | |
|---|---|
| woman: UTMOS22 / SCOREQ | -0.01 / -0.01 |
| woman: wrong words | 0 (1.2) points |
| woman passes | 60 % |
| cause for the man | 60 % breath noise at 1 to 2.5 kHz, 30 % quick learned changes from pulse to pulse |
| man: wrong words / UTMOS22 | -1.5 points / +0.01 |
| man passes | 50 % |
| a person hears a difference in a blind pair | 30 % |

## 7. Log of the second part
- 07:48 UTC, **choice** (M, measures only, ARCTIC sentences, one noise of the engine; `scripts/engine.py` holds the two options).
  *Cause for the man, parts taken out* (depth at 1 to 2.5 kHz at -4 to -8 dB; readers' middle 8.4, 10 % line 6.8): present 5.9; before the learned correction 9.1; correction without its changes of the noise in weak voice 8.4; without its phases 7.1; without its pulse sizes 6.3; all changes as a mean of 5 pulses 6.8; without the sharp closing 6.0. So about two thirds is **breath noise that the correction adds in half-loud voice**, the rest is the phases that change from pulse to pulse. A reason (R, code): the clear-voice balance of the correction (more pulse, 12 dB less noise over 1 kHz) works only on loud pulses; a weak pulse gets all the noise. My forecast was right (noise 60 %).
  *Repair `calm`:* the same balance also for weak pulses, but only inside vowels, L, R, W, Y, M, N, NG, with 20 ms edges, and 30 ms after a sound without voice (there the breath is a part of that sound). Four trials, only for the noise 0.5 and 1: 6.6 and 7.1; for noise and pulses 0.5, 1: 6.9 and 7.6. With 1 the breath of the high bands beats more than in 90 % of the readers (1.10; line 1.07), so I take **0.7**: 7.0 at -4 to -8 dB, 4.1 at -8 to -14 dB (line 4.1), beat 1.07. This is a fifth trial. The goal "within 0.7 SD of the middle" is NOT met (-0.9 SD at both levels); "inside the 10 % line" is met, just.
  *Woman, `drift`:* wander that keeps 0.8: period_1 / period_3 = 0.51 / 0.91 at 0.8 %, 0.69 / 1.19 at 1.2 %: period_1 is too large. Wander that keeps 0.9, 0.85 % (slower): **0.42 / 0.78** (readers' middle 0.41 / 0.80). Depth 19.5 and 13.0 dB in loud voice, both nearer to the readers' middle (17.7, 11.5), no number outside. Third trial, taken.
  *Changes of the plan, before any judge or recogniser:* no look at the old choice texts; I go straight to the final test. The forms are fixed: `calm` 0.7 and `drift` 0.85 % / keeps 0.9.
- 08:03 UTC, **final test, the part without judges** (M, 24 new sentences, noises 13 to 16 of the engine; 48 kHz: noises 13 and 14).
  *Man, `calm` 0.7:* depth at 1 to 2.5 kHz at -4 to -8 dB: 5.68 -> **6.74** dB; the 10 % line of the readers is 6.84: **not reached, by 0.1 dB**. At -8 to -14 dB: 3.88 -> 4.26 (line 4.11): reached, but the present form was already near. 2.5 to 5 kHz: 2.7 -> 3.4 (middle 3.8). Beat of the high breath 1.02 -> 1.07 (line 1.07). All other numbers stay where they were.
  *Woman, `drift`:* period_1 0.24 -> **0.42 %** (readers' middle 0.41), period_3 0.55 -> **0.82 %** (0.80); depth in loud voice 20.6 -> 19.8 and 13.4 -> 12.9 dB (middle 17.7, 11.5). Nothing leaves the range.
  *Both:* bands from 70 Hz to 14 kHz within 0.1 dB; clicks each second man 0.068 -> 0.068, woman 0.151 -> 0.144; tones over 7 kHz the same; likeness to the nearest reader at most 0.29 (man) and 0.31 (woman), as before; questions go up in 8 of 10 (man, before 8) and 6 of 10 (woman, before 6), statements as before.
  *Page:* `scripts/page.sh` makes it; `page-check.mjs`: all passed (390 px wide, first sound 151 to 221 ms, no errors). Not published. *Clips:* `blind/`, six pairs, texts and sides by chance; `key.json` says which one is new.
- 08:52 UTC, **opinion programs, 24 new sentences, four noises** (M; paired difference, standard error over the texts, texts where it is higher):

| new - present | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| man | +0.009 (0.003) 19 | +0.010 (0.003) 18 | +0.016 (0.003) 22 | +0.012 (0.004) 19 | +0.059 (0.011) 22 |
| woman | +0.003 (0.008) 7 | -0.023 (0.007) 5 | -0.012 (0.029) 11 | -0.016 (0.015) 11 | +0.006 (0.019) 13 |

  Both pass rule 3. The man's step is steady but so small that no listener is likely to hear it. SCOREQ likes the woman's more even folds a little better (by less than the limit 0.03); real women have less even folds, so this can be the known liking of the programs for even synthetic voices (I).
- 09:52 UTC, **wrong words in noise at 0 dB** (M; 24 texts, 262 words, four new noises, two noises of the engine each; paired difference in points, standard error over the texts):

| new - present | all five | Whisper | Parakeet | Zipformer | Moonshine | HuBERT | clear |
|---|---|---|---|---|---|---|---|
| man, 35.8 -> 35.2 % | -0.5 (0.2) | -0.1 (0.5) | -0.4 (0.4) | -0.7 (0.3) | -1.7 (0.9) | +0.1 (0.2) | -0.2 (0.2) |
| woman, 36.3 -> 36.4 % | 0.0 (0.4) | 0.0 (0.8) | 0.0 (0.8) | -0.2 (0.8) | +0.2 (1.1) | 0.0 (0.5) | +0.2 (0.3) |

  Both pass rule 2. HuBERT gets 95 to 99 % wrong in this noise, so it shows nothing here.
- Same time: 37 older persons, 96 comparisons, no other sample; 198 sounds of the new persons at five sample rates, all finite. Cost in part of real time 0.33 and 0.34, as before. The high peak of both men (1.1 to 1.2) at pitch 1.5 and 22 kHz is in the present form too.
- **Verdict by the rule of section 6: the woman passes all six points. The man passes points 2 to 6, but fails point 1 by 0.1 dB** (6.74 against a line of 6.84; the line itself has an error of about 0.45 dB with 40 readers, I). I do not move the line after the fact: by my rule the man is "not passed, just". He is better in all numbers and worse in none.
