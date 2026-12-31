# Independent check: is the sound over 1 kHz too regular, and are the two small repairs good? (started 31 December 2026, 10:00 UTC)

By an assistant that did not do this work. Branch `wip/geckospeach-regular-check`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md), its scripts and its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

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
