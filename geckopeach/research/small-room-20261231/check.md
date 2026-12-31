# Independent check of the small room (started 31 December 2026, 13:35 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-room-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## Results in short (15:20 UTC)
1. **Do not publish the folder of this branch.** `people-live-21` is already live, since 11:45 UTC, with the same engine, the same room and a simpler page (two persons, one question). The folder here would replace it with a page that starts with a melody that has failed two tests.
2. **The report is right in nearly all its numbers** (table below). Three points are not right: "I did not publish it, the address does not work before that" (it works); "4 to 8 of 100 words" for the new melody (the newer check: man 11, woman 6); "loudness equal within 0.002 dB" for the clips (0.24 dB in one pair with the usual gates; not a real problem).
3. **The room really costs the woman clear words in very loud noise:** +2.0 (0.35) of 100, over the limit of 1. **It costs the man none:** +0.1 (0.3). In quiet it costs none.
4. The page works also when it is used in odd ways. No click, no echo when dry, silent in 0.14 s after Stop.
5. **To change on the live page:** the sentence "An independent check of this page still runs"; the words in noise (woman about 2 of 100, man none); "36 sets of recordings" is 39. Can wait: a message if `room.js` does not load.

| claim of the report | result |
|---|---|
| page works: 390 px, keyboard, change while it speaks, Stop, second press, slow load, long text | holds |
| the voice has the same samples dry and in the room | holds (two odd cases under heavy load, not by the room, see log) |
| no click at the change | holds |
| dry and room equally loud, 0.5 dB, also mono and phone | holds for the mean (0.0 to 0.24 dB); some single sentences of the woman to 0.74 dB |
| silent under 0.3 s after Stop; first sound under 0.3 s | holds: 14 to 140 ms; 118 to 239 ms |
| the room costs the woman more words than the limit | holds, now clear |
| the man passes "at the limit" | holds, better than the report says |
| the new melody costs more words | holds; the number on the page is too low |
| real readers have less room than ours | holds, also with another way to measure |
| ends of questions and statements | holds (questions up: man 11, woman 10 of 12) |
| likeness under 0.35 | holds: 0.32 or less, 0 of 200 draws over |
| 39 older persons unchanged | holds |
| WebKitGTK | holds; a real iPhone: N |
| build script, folder, clip key | holds |
| opinion programs | holds (counted again, not measured again) |
| depth between the harmonics, evenness of the periods | not checked again |
| "I did NOT publish it", "does not work before that" | does not hold: a page with this name is live |

## 1. Questions
1. Does the page do what it says, for a person with a phone, a keyboard or a slow connection?
2. Are the numbers of the report right, also with other texts, other noises and another way to measure?
3. Must this page go out as people-live-21?

## 2. Seen by reading, before any number (R)
1. **`people-live-21` is already on `master`, since 11:45 UTC** (commit 030f21b59, https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-21/, answers 200). All its engine files are equal to those of this branch; only `index.html` is other: two persons (melody until now), one question. The report says "I did NOT publish it" and "it does not work before that". So the folder of this branch would REPLACE a live page.
2. **The melody work has ended with "no"** (its record, and its check: more wrong words than the record says). The page of this branch starts with "Man, new melody".
3. **The test of words may punish the room for its loudness.** `norm.py` gives each clip the same level before the noise comes. The room adds energy, so the voice itself is made softer in the room than when dry. On the page this does not happen: the voice keeps its level and the echo comes on top. At 0 dB each dB counts.
4. The limits of the words, "+1.0 points", are smaller than one and a half standard errors (0.7 to 1.0). "Passed" and "not passed" are then near to chance.
5. The tail `T` is the quickest fifth of the falls. Nobody looked at the middle fall. If the recordings have a closed noise gate, or MP3 coding (LibriVox), the quickest falls can show this and not the room.
6. The test for clicks looked only at the echo, with changes 330 ms apart and only in one place of one text.
7. `Room` starts closed and `on` before `resume()` is ready sets the value at once. A second change while the context wakes up is not tested.

## 3. Tests
**A. The page as a user** (`check/scripts/user.mjs`, my own code; both pages: this folder = `four`, live folder of master = `two`), Chromium, 390 px, touch: first press; press twice quickly; Say again while it speaks; change of the sound every 60 ms, 40 times; change before the first press and between press and sound; Stop while it loads; a long text (6 paragraphs, over 1 minute) with changes and Stop near the end; Escape; keyboard only (Tab, arrows, Space, Enter) with visible focus; empty text; a network of 1.5 s for each file; one file 404 and then again; text at 200 %; width 320 px; dark mode.
**B. Sound of the page**, tape on the destination: loudness dry against room on six other texts, all four persons (BS.1770 with the gate), also behind my own phone filter and in mono; largest sample; clicks = energy over 8 kHz in 2 ms windows of (output with changes) less (voice and gate worked out exactly); the tail after Stop under -60 dB of full scale and also under -60 dB of the voice; same samples of the voice.
**C. Words**: 24 new sentences (`check/data/texts-check.json`), noises of the engine 31 and 32, noises `crowd, shape, beat, white` (not used in this work), 0 dB, five recognisers. Three forms: dry; room at equal level (as the author); room with the voice at the level of dry (as on the page). Then the numbers of the author again from his file, with my own count.
**D. The room of recordings**: `tail.py` with the middle fall in place of the quickest fifth, and without LibriTTS / LibriVox.
**E. Ends**: 12 yes-or-no questions, 12 statements (`check/data/ends-check.json`), from the sound (Praat), four persons, dry.
**F. Likeness** of the dry voice to the ten readers with my texts, three models.
**G. Older persons**: all 39 with other texts, speeds and pitches than the author.
**H. WebKitGTK**: the page, and the echo.
**I. The build script** into an empty folder: equal to the folder? The pairs of clips: key, level, length, texts.

## 4. Rules (I keep them)
- Page works: no error, no sound after Stop later than 0.3 s, the state text is right in each case of A.
- Loudness: each person and text within 0.5 dB, all ways of listening.
- Click: the difference to the exact gate under -60 dB of full scale.
- Words: the author's claim "the room costs the woman more than the limit" **holds** if at equal level the mean of the two women is over +1.0 in my noises too; **the reason is the level** if the form "voice at the level of dry" is lower by 0.5 points or more and at or under +1.0.
- Tail: "real readers have less room" **holds** if the middle fall in our room is also over the middle of the readers, with and without LibriTTS.
- Likeness 0.35 or less. Older persons: 0 other samples.
- **Publish the folder of this branch** only if it is better for the owner than the live page: works, says the truth, and does not put a voice in front that has failed.

## 5. Forecasts (I)
| | |
|---|---|
| A | works; I find 1 to 2 small faults in odd cases |
| B | loudness +0.2 to +0.4 dB, no click |
| C, equal level | man +0.7, woman +1.2 (0.6) |
| C, voice at the level of dry | man +0.2, woman +0.5 (0.6) |
| D | the claim holds; the middle of the readers 0.12 s, our room 0.14 s |
| E | man 9 of 12, woman 6 of 12; statements that go up: new melody 3 of 12, until now 0 |
| F | the highest 0.34 |
| G | 0 other samples |
| "publish the four-person folder" | 15 % |

## 6. Log
- 13:50 UTC, **the numbers of words in the report are right** (M, own count, `check/scripts/count.py`, his file): room minus dry man +1.00 (0.70), man new melody +0.55 (1.02), woman +1.73 (0.77), woman new melody +1.89 (0.75); new melody minus old, dry, +7.9 (2.3) and +6.0 (2.3). If I draw the sentences again 4,000 times, the cost is over the limit of 1.0 in 47 % (man), 34 %, 83 % (woman), 90 %. So "passed" for the man and "not passed" for the woman are not a clear difference between the persons.
- Same time, **my idea about the level (2.3) is wrong** (M, `check/scripts/loud.py`): in the test of words the voice is only 0.0 to 0.13 dB softer in the room. So I do not make the third form of test C.
- Same time, **loudness holds** (M, 24 other sentences, two noises, BS.1770 with both gates; mean, in brackets the range): two ears man +0.06 (-0.09 to +0.21), new melody 0.00 (-0.28 to +0.27), woman +0.20 (-0.08 to +0.65), new melody +0.24 (-0.06 to +0.74). A few single sentences of the woman are over 0.5 dB. Phone filter +0.05, mono -0.03 to +0.21, small loudspeaker +0.11 to +0.22. Echo 15 dB under the voice.
- Same time, **ends hold** (M, 12 other questions, 12 statements): questions up by 2 semitones or more man 11 of 12, woman 10 of 12, the same with both melodies. Statements that go up: man 0, new melody 1; woman 1, new melody 2.
- Same time, **the page works** (M, `check/scripts/user.mjs`, all of test A; both pages): press at once, three presses at once, Say again while it speaks, 40 changes in 2.4 s (the switch moves at most 0.00104 between two samples, that is the slow fade and no click), change in the same moment as the first press, Stop while it loads (no sound later), a slow network, a missing file and then again, a text of over 1 minute, keys only, 320 px, text at 200 %, dark mode. After Stop silent in 140 ms at most, under -60 dB of the voice in 175 ms at most. One small fault: **if `room.js` does not load, the whole page is dead without a message** (it is a fixed import; people-live-20 has the same weakness with `page.js`).
- On a phone (390 x 844) the text field starts at 1,031 px and Say at 1,722 px in the page of this branch; 923 and 1,518 px in the live page. Before the field: 189 and 180 words.
- Same time, **the tail claim holds, also with the middle fall** (M, `check/scripts/tail2.py`): middle fall, 10 % / middle / 90 % of 39 readers 0.10 / 0.16 / 0.21 s; dry 0.16 to 0.20, room 0.20 to 0.24. Quickest fifth: readers 0.05 / 0.08 / 0.12, dry 0.07 to 0.09, room 0.10 to 0.12. Without ARCTIC, and without LibriTTS / LibriVox, the same picture.
- 14:00 UTC, **the voice keeps its samples** (M, `user.mjs` part `same`, another text, all four persons, room / dry / nine changes while it speaks): 0 other samples in each of 14 comparisons of the last runs. In my first run, with a load of 6.5 on 4 cores, the first sound of two of the four persons was moved by whole blocks of 128 samples from one place on, and `room-check.mjs` on the live page failed one time in the same way. It did not come again. Either my tape lost blocks or the voice waited for its next numbers, as the engine does on purpose on a slow machine (I). The room is not the cause: `dry` and `changes` were equal to each other.
- Same time, `page-check.mjs`: all passed on both pages; first sound 118 to 219 ms (four persons), 123 to 239 ms (live page), with other programs running. `room-check.mjs` on the live page: cost 0.77 % of one core, room against dry +0.17 dB.
- Same time, **older persons hold** (M, `check/scripts/same2.mjs`): 39 persons, 117 comparisons with other texts, speeds, pitches, noises and 44.1 kHz: 0 other.
- Same time, **WebKitGTK 2.52.6 holds** (M): echo 16.29 dB under the buzz as in Chromium, dry exactly zero; Say, change and Stop, no errors. It is not iOS.
- Same time, **the build script and the folder hold** (M): `page.sh` into an empty folder gives the same files as the branch and as `page2`. **The engine files are the same as in the live people-live-21; only `index.html` is other.**
- Same time, **the pairs hold** (M, `check/scripts/clips.py`): the key is right, the room is a, a, b, b (even), equal length, equal size, no names inside. With the gates of BS.1770 pair 1 and 4 are 0.24 and 0.18 dB apart, the room louder (the report: 0.002 dB, measured without gates). A person does not hear this (I).
- Same time, **opinion programs hold** (M, own count from the file): the same numbers.
- Same time, **the text about the new melody is too old** (R). The check of the melody (branch `wip/geckospeach-melody-check`, 13:26 UTC) measured +11.0 (2.1) points for the man and +5.9 (1.6) for the woman. The page of this branch says "4 to 8 of 100 words".
- 14:49 UTC, **words in four other noises: the cost for the woman is real** (M, my 24 sentences, noises `crowd, shape, beat, white`, 0 dB, five recognisers): woman, melody until now, 23.1 % dry, 25.2 % in the room: **+2.0 (0.4)**. All five recognisers and all four noises say the same. In quiet 1.9 and 1.8 %: no cost.
- 15:15 UTC, **words, the man and the new melody of the woman** (M, the same 24 sentences and noises). Room minus dry: man **-0.1 (0.3)**; woman, new melody +1.1 (0.4); woman +2.0 (0.4). Mean of the two women +1.6: by my rule the claim about the woman holds. With the author's 24 sentences (weighted by the standard errors): man +0.1 (0.3), woman +2.0 (0.35), woman new melody +1.3 (0.35). The new melody costs the woman +3.7 (1.1), dry. The man with the new melody: N (I stopped it, others waited for the machine). The third form of test C: not made, see 13:50.
- Same time, **likeness of the dry voice holds** (M, my 24 sentences, noise 31, highest of ten readers in three models): man 0.28, man new melody 0.28, woman 0.30, woman new melody 0.32; 0 of 200 draws over 0.35 for all four.
