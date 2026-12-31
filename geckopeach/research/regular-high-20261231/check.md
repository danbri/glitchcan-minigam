# Independent check: is the sound over 1 kHz too regular, and are the two small repairs good? (started 31 December 2026, 10:00 UTC)

By an assistant that did not do this work. Branch `wip/geckospeach-regular-check`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md), its scripts and its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## Results in short (11:35 UTC, 31 December 2026)
No person has listened. M measured, I inferred, N not tested.

| claim of the record | my result |
|---|---|
| The man is not too regular over 1 kHz | **holds** (fresh men, studio men, third method) |
| The woman is inside the range over 1 kHz, "safely" | **holds in part.** Inside at 2.5 to 5 kHz. At 1 to 2.5 kHz she is at the top: over all 11 studio readers (19.5 dB, their highest 19.3) and in half-loud voice over 47 of 48 women. With a third method she is outside by the record's own rule (+1.9 SD). A small room on her dry voice brings her inside |
| The man is too rough in half-loud voice | **holds** (15 of 16 fresh men are more regular) |
| `calm` makes this smaller, but misses the rule by 0.1 dB | **holds in part.** On my texts 6.3 -> 7.2 dB, over the 10 % line, so the miss is chance. But he missed the rule in one more number, by very little (beat of the breath 1.075, line 1.069), which the record rounds away |
| The woman's periods are more even than those of 28 of 29 women | **holds in part.** 29 of 30 when dry; after a room, noise and MP3 26 or 27 of 30. She is at the 10 % line, not far outside |
| `drift` puts them in the middle | **holds**, also in weak voice, at five distances, at other pitch and speed, in paragraphs |
| Words the same | **holds**: man -0.3 (0.4), woman -0.7 (0.8) points |
| No program hears `drift` (skill) | **does not hold**: UTMOS22 -0.027 (0.009), SCOREQ -0.028 (0.009). But real women with the same wander lose the same (-0.021, -0.018), so the programs cannot judge this change |
| Bands, clicks, likeness, questions, older persons, page | **hold.** The woman has a few more small clicks (at most 0.07 each second) |
| A person hears a difference | **not shown.** For the man very improbable: the change is five to six times smaller than the change that another noise of the engine makes |

**Publish or not: do NOT publish this page as it is.** The man's question has no possible answer: nobody can hear the change (I), and the three blind pairs of the man are lost in the MP3 error. The page also tells before the test which voice is new and what is better.
- `calm` can go into the next page without a question to the owner: no damage in any check, and one real fault is smaller.
- `drift` is a correct small step towards real women. It can go into the next page as one blind question (two names without "new"), or together with a change that is easier to hear.

**The one next step: a very small room at the output (0.2 s, about 15 dB under the voice), as a blind question to the owner.** Reason (M): our dry sound is the largest reason why the woman stands at the end of the readers over 1 kHz; the room moves her by 2 dB, `drift` by 1. It is cheap. Honest chance (I): 70 % that the owner hears it, 35 % that it sounds less like a computer. DistillMOS takes 0.15 away for the same room on real women, so it must not decide. The melody stays the larger job.

## 1. The claims
1. Both voices are inside the range of real readers over 1 kHz. So no repair "less regular" is necessary.
2. The man is too rough in half-loud voice (39 of 40 men are more regular). `calm: 0.7` makes this smaller.
3. The woman's periods are more even than those of 28 of 29 women. `drift` puts them in the middle.
4. Both repairs do no damage: words, opinion, bands, clicks, likeness, questions, older persons, page.

## 2. Seen by reading, before any number (R)
- **Order:** measure, rule and forecast were pushed at 07:17 UTC, the plan of the second part at 07:36, the forms at 07:54, the final test at 08:00 and later. The limit of 0.03 for the opinion programs is in the plan of 07:36. The order is right.
- **A hole in claim 3.** The record puts a room on our voice for the *depth* and says that a room makes a recording less regular. It does not do this for the *change of the period*. But this number is also not free of noise: the man has no change by chance in his code (`folds: 'none'`), and the method still reads 0.66 % for him. So the readers' numbers can be too high because of the room, the noise and the MP3 coding of LibriVox, and our dry woman can look too even without being so. The most even reader (clb) is also the cleanest recording.
- **A second hole in claim 3.** `drift` becomes larger in weak voice: up to three times, 2.5 % of the period. The method looks only at the loud half of the voice. So the record never compared the weak voice, where the wander is largest, with readers. A large slow wander at the end of a sentence can be a tremble.
- **The mean over five recognisers** has HuBERT in it, which hears nothing at this noise. This makes differences smaller. I count without it.
- The report says 26 men for the second method, the record 23. The file has 26 besides ours and Kokoro.

## 3. What I test
New: 20 sentences, 12 yes-or-no questions, 4 other questions, 6 statements, 4 lists and commands, 3 paragraphs (`check/data/`), noises 17 to 20 of the engine. Present persons from people-live-19 of `origin/master` (questions go up).
- **A. Range, with fresh readers.** Readers of LibriTTS test.clean that nobody here used before, about 10 men and 10 women; and apart the readers in a studio only (ARCTIC, HiFi-TTS, DailyTalk, LJ Speech). A third method: Praat's harmonics-to-noise ratio after a band filter (1 to 2.5, 2.5 to 5 kHz).
- **B. Man in half-loud voice.** Fresh men; also with the loudness as a rank of the windows of the same voice, not in dB (the dB scale depends on how a voice spreads its loudness).
- **C. Woman's periods.** (1) The same method on our woman, present and new, after a small room (0.2 s, tail 15 and 10 dB down), noise 35 dB down, and MP3 of 64 kbit/s. (2) The change of the period at other loudness and at more distances (1, 2, 3, 5, 8 periods), against the readers.
- **D. Words in noise:** the four recognisers that hear something, and one more that nobody used if it fits the disk; other noises: a crowd of the fresh real readers, and noise with a falling spectrum (pink). 0 dB.
- **E. Opinion programs** on the new sentences, and two controls: real women with the same wander put on their recordings; real women with a small room.
- **F. Single sentences:** end of each question, statement and list, new against present.
- **G. Paragraphs:** level, pitch, clicks, words, opinion.
- **H. High and low pitch (0.8, 1.25), slow and fast (0.75, 1.4):** level, peaks, clicks, change of the period.
- **I.** Clicks, bands at 48 kHz, likeness, older persons, the page, the six blind pairs (right key, equal loudness, nothing that tells the answer).

## 4. Rules, written before the numbers
- **Claim 1 holds** if our voice is not over all but one of the fresh readers, and not over all but one of the studio readers, in both bands; *in part* if this is so for one group or one band only.
- **Claim 2 holds** if at least 80 % of the fresh men are more regular than the present man at 1 to 2.5 kHz in half-loud voice with both scales of loudness, and `calm` is nearer to their middle.
- **Claim 3 holds** if the present woman is still under the readers' 10 % line in both numbers after the small room (0.2 s, 15 dB). It *does not hold* if the room puts both numbers over the 10 % line. **`drift` is right** if it stays between the 10 and 90 % lines at all loudness and all distances, dry and with the small room.
- **Words:** a new fault is 1 point more or more, with 2 standard errors; "not worse" is shown only if the value plus 1.6 standard errors is under 1.5 points.
- **Opinion:** a new fault is a loss over 0.03 with 2 standard errors in UTMOS22, SCOREQ or DistillMOS. NISQA does not decide.
- **Single sentences:** a new fault is one yes-or-no question that went up by 2 semitones and does not now, or an end that moves by more than 1 semitone.
- **Sound:** bands within 0.5 dB, clicks not 0.1 for each second more, level within 1 dB, no new peak over 1 at pitch 0.8 to 1.25, likeness 0.35 or less, older persons equal.
- **Publish** only if there is no new fault and the reason for the change holds.

## 5. Forecast (I)
| | |
|---|---|
| claim 1 | holds for the man (90 %); for the woman holds with fresh readers (75 %), in part with the studio readers |
| claim 2 | holds (75 %) |
| claim 3 | does not hold in full: the small room takes the present woman from 0.23 to about 0.30 % and 0.52 to 0.60 %, near the 10 % line (60 %) |
| `drift` in weak voice | over the readers' 90 % line at one loudness at least (50 %) |
| words | man -0.5 (0.5), woman 0.0 (0.6) points |
| opinion | man +0.01, woman SCOREQ -0.02, the same sign in real women with wander |
| questions | no change (90 %) |
| page and older persons | no fault |
| what I shall say | publish as a small question to the owner, not as a better voice (55 %) |

## 6. Log
- 10:08 UTC, **the page builds again with equal files** (M): `page.sh` from `origin/master` gives the same bytes as the finished copy; against people-live-19 only `new-voice.js`, `correction.js`, the version numbers and `index.html` differ. Texts: longest group of words shared with older texts 4 (after three changes, before any sound).
- Same time, **the record rounds one point of its rule away for the man** (M, from its own files). On the final test the beat of the high breath of `calm` is 1.075; the 90 % line of the 26 men is 1.069. In the record both are "1.07". So the man misses rule point 1 two times, both by very little, and not one time.
- Same time, **words of the record without HuBERT** (M): man -0.7 (0.3) points, woman 0.0 (0.5). The same answer.
- Same time, **questions, statements, lists** (M, 26 sentences, two noises, `scripts/ends.py`): of 12 yes-or-no questions 11 go up by 2 semitones or more in all four persons, new as present. Largest move of an end: man 0.13, woman 0.8 semitones in a question. One flag: "The doctor has not phoned back yet." ends 3.3 lower with `drift`. I looked: the melody is the same; the program finds 30 ms more voice at the end. Not a fault.
- Same time, **sound at 48 kHz** (M, 92 files for each person): bands within 0.1 dB to 14 kHz; clicks each second man 0.035 -> 0.035 and 0.017 -> 0.017, woman 0.109 -> 0.145 and 0.036 -> 0.072 (few clicks: about four more in 200 s; inside the limit of 0.1); level within 0.13 dB; highest sample the same.
- Same time, **the change of the man is much smaller than the change that another noise makes** (M, `scripts/heardiff.py`). New minus present is 36 dB under the voice. Levels in 24 hearing bands, windows of 20 ms, 0.8 to 2.4 kHz: middle change 0.00 dB, 90 % under 0.7 dB. The present man against himself with another noise of the engine: 0.80 and 3.9 dB. So `calm` changes the sound five to six times less than what is by chance different each time. **No listener can be expected to hear it** (I). The woman's change is as large as another noise under 2.4 kHz (0.33 to 0.39 dB against 0.15 to 0.22), so she is at least not hidden in this way.
- 10:15 UTC, **claim 3, the woman's periods: weaker than the record says, but `drift` is right** (M, `scripts/folds.py`, 11 studio readers and 19 fresh women; loud half; readers 10 % / middle / 90 %: 0.32 / 0.39 / 0.58 % from pulse to pulse, 0.60 / 0.83 / 1.10 % at distance 3):

| our woman | dry | small room, 15 dB down | room 10 dB down | room + noise + MP3 |
|---|---|---|---|---|
| present | 0.24 and 0.54 (29 of 30 women over her) | 0.27 and 0.605 (28, 27) | 0.31 and 0.65 (27, 24) | 0.31 and 0.61 (27, 26) |
| `drift` | 0.42 and 0.80 | 0.43 and 0.84 | 0.46 and 0.88 | 0.45 and 0.82 |

  On made vowels the room changes nearly nothing; on real sentences it adds 0.04 to 0.07 %. So after a recording the present woman is *at* the 10 % line, not far under it. She is still one of the four or six most even. By my rule: **holds in part**. **`drift` at other loudness and distances (my second doubt) is good:** in the loud part, at -4 to -8 dB and at -8 to -14 dB it is between the 10 and 90 % lines at all five distances, dry and with the room; mostly near the middle. Only in the last weak rest (-14 to -24 dB) one of our numbers (distance 2) is over the 90 % line, with and without `drift`. My forecast "over the line in weak voice" was wrong. `drift` moves the pitch by 15 cents in loud voice, 34 at -8 to -14 dB (root mean square).
- Same time, **claim 1, the range with fresh and with studio readers** (M, `scripts/studio.py`: 16 fresh men, 19 fresh women of LibriTTS test.clean; studio: ARCTIC, HiFi-TTS, DailyTalk, LJ Speech; readers lowest / 10 % / middle / 90 % / highest; my 20 texts, 4 noises):

| depth, dB | group | readers | present (readers over it) | new |
|---|---|---|---|---|
| man, 1 to 2.5 kHz | fresh 16 | 6.8 / 7.3 / 9.5 / 11.7 / 12.3 | 6.95 (15) | 7.54 (13) |
| | studio 10 | 6.7 / 8.1 / 9.5 / 10.9 / 11.0 | 6.95 (9) | 7.54 (9) |
| man, 2.5 to 5 kHz | fresh | 2.0 / 3.6 / 4.5 / 6.4 / 8.4 | 3.45 (15) | 3.80 (12) |
| woman, 1 to 2.5 kHz | fresh 19 | 11.6 / 12.5 / 16.0 / 20.1 / 20.6 | 19.45 (4) | 18.89 (5) |
| | **studio 11** | 8.7 / 14.8 / 16.9 / 18.5 / 19.3 | **19.45 (0)** | 18.89 (1) |
| woman, 2.5 to 5 kHz | fresh | 6.4 / 7.5 / 9.6 / 12.9 / 14.0 | 11.79 (5) | 11.23 (6) |
| | studio | 4.8 / 7.6 / 10.6 / 11.8 / 13.3 | 11.79 (2) | 11.23 (3) |
| **woman, half loud (-8 to -4 dB), 1 to 2.5 kHz** | all 29 of the record | 7.1 / 11.1 / 15.3 / 18.2 / 20.6 | **19.06 (1)** | 18.03 (4) |
| | fresh | 8.1 / 10.7 / 14.9 / 18.4 / 18.8 | **19.06 (0)** | 18.03 (3) |
| | studio | 7.1 / 11.2 / 15.4 / 16.7 / 17.2 | **19.06 (0)** | 18.03 (0) |

  **The man: holds.** He is not too regular in any group; he is at the rough end. **The woman: holds in part.** At 2.5 to 5 kHz she is inside. At 1 to 2.5 kHz she is over all 11 studio readers and, in half-loud voice, over 47 of 48 women. The record has this last number in its data (`range-women.json`, 1 of 29) but does not say it in the text, though it reports the mirror case of the man (39 of 40) as a fault. By the size (+1.3 SD) she is not "outside" by the record's own rule. So the right words are "at the upper end, 2 to 4 dB over the middle, not outside", and not "safely inside". `drift` brings her 0.6 to 1 dB down, in the right direction.
- Same time, **claim 2, the man in half-loud voice: holds** (M). 15 of 16 fresh men and 9 of 10 studio men are more regular than the present man; with the loudness as a rank 16 of 16 and 9 of 10. `calm`: 6.32 -> **7.22 dB** on my texts (record: 5.68 -> 6.74), 13 of 16 over it. On my texts he is over the 10 % line (6.7 to 6.9), so the miss of 0.1 dB is the chance of the texts.
- 10:20 UTC, **a third method, without pulse times and without correlation, is less friendly to the woman** (M, `scripts/ripple.py`: how deep the harmonics cut the log spectrum of the band; it falls in steps with each made fault; 30 women and 26 men, only frames near our pitch):

| depth in the log spectrum, dB | readers 10 % / middle / 90 % / most | present | new | present in a small room (15 dB down) |
|---|---|---|---|---|
| man, 1 to 2.5 kHz | 5.8 / 7.7 / 8.8 / 9.2 | 7.5 (14 of 26 over) | 7.8 | 6.8 |
| man, 2.5 to 5 kHz | 2.9 / 4.1 / 5.8 / 6.3 | 4.8 (8) | 5.0 | 4.5 |
| woman, 1 to 2.5 kHz | 9.4 / 11.3 / 13.2 / 14.7 | **14.6 (1 of 30 over, +1.9 SD)** | 13.4 (2, +1.2 SD) | 12.6 (6, +0.7 SD) |
| woman, 2.5 to 5 kHz | 4.7 / 7.1 / 9.0 / 10.0 | **10.0 (0 or 1 of 30, +1.7 SD)** | 9.2 (3, +1.2 SD) | 9.3 (2, +1.3 SD) |

  By the record's own rule (section 4 there) the dry woman is OUTSIDE with this method in both bands. After a small room she is inside. So the sentence "both voices are inside, by two methods" holds for the man; for the woman it depends on the method and on the room. `drift` brings her inside with this method also when dry. The man is in the middle here; his roughness in half-loud voice is a matter of single periods.
- Same time, **likeness** (M, my texts): highest 0.30 for the present man, 0.28 with `calm`, 0.31 and 0.32 for the woman; 0 of 200 draws over 0.35. **Older persons:** 37 persons, 96 comparisons with people-live-19 of `origin/master`, 0 other samples.
- Same time, **other pitch and speed** (M, 20 texts each): at pitch 0.8 and 1.25 bands within 0.2 dB, level within 0.06 dB, clicks of the man 0.18 -> 0.27 (four clicks more in 45 s) and 0.08 -> 0.08, of the woman the same. The man goes to 1.36 at pitch 1.25, the present man too (the page plays with 0.62). The woman's change of the period with `drift` stays between 0.36 and 0.45 % (loud half) and 0.68 and 0.93 % at distance 3 at pitch 0.8 and 1.25, at speed 0.75 and 1.4 and in paragraphs: inside the readers' lines each time.
- 10:24 UTC, **the six blind pairs** (M): I made the six sentences again; `key.json` is right for all six. Loudness of a and b within 0.03 LU, equal length and size, no tags. **But pairs 1, 3 and 5 (the man) cannot give an answer:** the difference between the clips (36 to 37 dB under the voice) is nearly as small as the error of the MP3 coding (34 to 41 dB under it). Also `key.json` is public in the same folder as the clips.
- Same time, **three paragraphs of about 95 words** (M, `para.py`): the same number of wrong words with new and present (0 or 1 of about 95; Whisper small.en, clear sound), level of the quarters within 0.1 dB, pitch of the quarters within 0.1 semitone. Clicks man 0.03 -> 0.04 each second, woman 0.09 -> 0.16.
- **The clicks of the woman** (M): in four of five groups of sounds she has a few more with `drift` (0.11 -> 0.15, 0.04 -> 0.07, 0.09 -> 0.16; the same at both other pitches; record: 0.15 -> 0.14). Always under my limit of 0.1 more. One small click more in 15 to 30 s.
- 10:24 UTC, **the page** (M): `page-check.mjs` all passed in Chromium at 390 px, first sound 123 to 143 ms, no errors, no sideways scroll. In the picture the new persons are named "new" and come first, and the text tells before the test what is better. So the page is not a blind test.
- 10:55 UTC, first of the opinion programs (M): UTMOS22 man +0.008 (0.003), **woman -0.027 (0.009), 15 of 20 texts lower**; the record had +0.003 (0.008).
- 11:20 UTC, **opinion programs, 20 new sentences, four noises** (M; paired difference, standard error over the texts, texts where it is higher):

| new - present | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| man | +0.008 (0.003) 16 | +0.010 (0.003) 18 | +0.012 (0.003) 18 | +0.009 (0.003) 16 | +0.023 (0.012) 12 |
| woman | **-0.027 (0.009)** 5 | **-0.028 (0.009)** 5 | +0.013 (0.026) 10 | -0.002 (0.011) 9 | +0.020 (0.015) 11 |
| man, with the 24 texts of the record | +0.009 (0.002) 35 of 44 | +0.010 (0.002) 36 | +0.014 (0.002) 40 | +0.011 (0.003) 35 | |
| woman, with the 24 texts of the record | -0.011 (0.006) 12 of 44 | -0.025 (0.005) 10 | -0.001 (0.020) 21 | -0.010 (0.009) 20 | |

  The man: the numbers of the record again, nearly to the third digit; steady and very small. **The woman loses a little, on 3 standard errors in two programs**; both are inside my limit of 0.03, but only just. The sentence "no program hears it" in the skill is not right.
- Same time, **the control: what do the programs say when a REAL woman gets the same wander?** (M, `scripts/warp.py`: 48 recordings of eight real women, only moved in time by the numbers of `drift`): UTMOS22 -0.021 (0.005), SCOREQ -0.018 (0.007), DistillMOS -0.010 (0.013). The same loss as in our woman. A real woman already has her own wander, so with ours she has too much; this is a cost for her, and no proof for ours. It shows that these programs take points away for more wander in any voice, so **they cannot say if `drift` is good or bad**. Only a listener can.
- Same time, **real women in a small room** (M, the same recordings, tail 15 dB down): UTMOS22 -0.021 (0.013), SCOREQ +0.020 (0.017), DistillMOS -0.152 (0.022). So DistillMOS counts a room as a fault also with real persons; it must not decide about a room.
- 11:35 UTC, **wrong words in noise at 0 dB** (M; 20 new texts, 215 words; two new noises: a crowd of 12 real readers, and pink; noises 17 to 20 of the engine; `scripts/hear6.py`, with Canary 180M, which nobody used before, in place of HuBERT; points, standard error over the texts):

| new - present | all five | Whisper | Parakeet | Zipformer | Moonshine | Canary | crowd | pink | clear |
|---|---|---|---|---|---|---|---|---|---|
| man, 49.2 -> 48.9 % | -0.3 (0.4) | -0.8 (1.3) | -0.8 (1.0) | -1.9 (0.6) | +0.2 (1.8) | +1.7 (1.0) | -0.6 (0.6) | 0.0 (0.7) | 0.0 (0.1) |
| woman, 50.0 -> 49.4 % | -0.7 (0.8) | +1.5 (1.9) | +0.7 (1.9) | 0.0 (1.4) | -1.4 (1.8) | -4.2 (1.8) | -0.1 (1.1) | -1.3 (1.3) | 0.0 (0.0) |

  Both are "not worse" by my rule. The gain of 0.5 (0.2) points for the man in the record is not there again as a gain: -0.3 (0.4). Say "the same words", not "fewer wrong words".
- 11:36 UTC, not measured: SCOREQ and DistillMOS on the paragraphs and all opinion programs on the question set (the machine was busy). UTMOS22 on the paragraphs: man 4.247 -> 4.257, woman 4.281 -> 4.292.
