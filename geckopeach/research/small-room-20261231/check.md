# Independent check of the small room (started 31 December 2026, 13:35 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-room-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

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
