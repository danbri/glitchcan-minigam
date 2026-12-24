# Blind listening test of the voices (started 2026-12-24, 11:20 UTC)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/listen/ (after the merge). Branch `wip/geckopeach-listen`.
**Do not read this file before you do the test: it says which voices are compared.**

## 1. Why, and the three questions (written before any sound)

The computer judge `ear` is right about two versions of one voice only in part: 10 points are 0.11 to 0.16 MOS, and it is nearly deaf for a voice that is too even (`../research/natural-20261222/judge/CHECK.md`). No person has rated versions of our own voice. So people decide these three:

| | A | B | what the judge says (B minus A) |
|---|---|---|---|
| Q1 | man 2 of the page (`data/net-man2.bin` of master) | the next man `u0` (`data/net-man2.bin` of `wip/geckopeach-g4-man`) | -13.5 +- 1.6 on T20: B better |
| Q2 | `u0` | the more varied `z0`, amount 0.7 (section C4 and B of `../research/natural-20261222/g4man/README.md`) | about +6 on V + M: B worse, but it cannot hear if variation is better |
| Q3 | man 3 of the page (`data/net-voices.bin` of master, voice `man`) | the new man 3 (the same file of `wip/geckopeach-g4-four`) | -12.9 +- 0.9 on T20: B better |

- 4 pairs for each question, and 2 pairs with the SAME file two times (`u0` and the new man 3): how often does a person hear a difference that is not there?
- Texts: `make/texts.json`, 14 new everyday sentences of 7 to 10 words, written by an AI assistant for this test and committed before any sound was made. `make/check-texts.py`: no text has more than 3 equal words in a row with any of 3,896 text files of the project on the three branches, so none is in T20, V, M, S or another set [measured]. All words are in the dictionary.
- One render, seed 0, by the page's own code (`join/say.mjs`). No clip is left out or made again for its sound or a score.

## 2. The rule for the answer (written 2026-12-24, 11:26 UTC, before any sound and any answer)

- For each question: exact two-sided sign test on the answers with a preference. "No difference" is listed and left out.
- **Decided:** p < 0.017 (0.05 divided by three questions). **A hint:** p < 0.05. Else: **not decided.**
- Under 7 answers with a preference nothing can be decided: 7 of 7 gives p = 0.016. One person gives 4 for each question, so **one person alone cannot decide a question.** The smallest number is two persons with the same clear answer.
- How many are necessary [calculated, chance 80 % to get p < 0.017]: if people prefer B in 80 % of the answers, 30 answers (8 persons); in 75 %, 43 (11 persons); in 70 %, 72 (18 persons).
- Limit: the answers of one person are not independent, and all persons hear the same 4 sentences. So `count.mjs` also counts each person as one vote.

## 3. The clips [measured, 2026-12-24, 11:28 to 11:30 UTC]

- `make/render.sh`, one time. Files: `man 2` and `man 3` of the page from master 78963a37f, `u0` from 7dbbc43d3, new man 3 from e9bfa494a, rate and pitch as on the page. The commit with the texts (2f3125eba) is older than the first sound.
- `z0` with amount 0.7: `export-net.py nets/z0.pkl --bits 8 --habits bank8.json --amount 0.7` of the branch `g4-man`; the result is byte for byte the file with which that branch made its scores. It is here as `make/z0-a0.7.bin`, because `bank8.json` is not in a branch. Its code is `src/net-voice.js` with `habits-net-voice.patch`; the other voices do not change with this patch (same bytes, one clip tested).
- **Phone times and pulse times are equal in the two versions of each of the 12 pairs.** So only the sound is different, not the timing and not the melody.
- `make/finish.py`: speech starts at 0.30 s and ends 0.30 s before the end; one loudness for all clips (-22.0 to -22.1 LUFS in the MP3 files); true peak -1.9 dB or lower, no limiter; mono, 48 kHz, MP3 128 kbit/s, no tags. The names are letters by chance. Key: `make/pairs.json`; levels: `make/clips.json`.
- No person has listened to them before the test, and no score was made of them.

## 4. The page

- `index.html`, `code.js` (pairs, code of the result, counting) and `clips/`. No library, no other host, no cookie. The answers stay in the tab (`sessionStorage`), so a reload does not lose them, until the person sends the code.
- Order by chance for each visit: four rounds with one pair of each question, so an early stop leaves nearly equal numbers; the 2 same pairs go anywhere after the first pair. In each question each version is clip 1 in 2 of 4 pairs.
- An answer is possible when both clips were played to the end. "Back" shows the answer and lets the person change it. After the result nothing can change.
- The sentences are not written on the page: if a word is not clear, that must count.
- **The key is in `code.js` and in this file.** A person who reads the source before the end is not blind.
- The code of the result: 15 letters and digits with a check sum. It holds the answers, which version was clip 1, how the person listened, and a number of the visit by chance (it finds a code that was sent two times). No name, no time, no address.

## 5. Count the answers

    node geckopeach/listen/count.mjs GL1-XXXXX-XXXXX-XXXXX GL1-...      # or a text file with the messages, or - for the standard input

It prints the counts and the sign test for each question by the rule of section 2, each person as one vote, the counts by sentence, how often a difference was heard in the same file, and if clip 1 or clip 2 was preferred. Put the codes that arrive into `results.txt` in this folder.
A new set of pairs needs a new `VERSION` in `code.js`.

## 6. Test

`NODE_PATH=<folder with playwright> node geckopeach/listen/test.mjs [folder for screenshots]` (about 3 minutes). Result 2026-12-24, 11:44 UTC: **all passed** [measured, headless Chromium, size of an iPhone SE].
- A full pass with known answers, back, reload, early stop, keyboard, dark and small window, copy with one tap and its fallback; `count.mjs` reads the known numbers from the code; 2,000 codes by chance read back, 2,000 of 2,000 wrong letters found; no error in the console; no request to another host.
- Touch events: a pinch does not zoom (an empty page zooms in the same test), a long press on a button selects nothing, one finger scrolls.
- All clips played one time: 93 s with the taps. With the time to think about 3 minutes [inferred].

**Not tested:** a real iPhone (none is here), Safari and the in-app browser of iOS, WebKit (its download is blocked here), VoiceOver, Bluetooth headphones. Look first at these on an iPhone: the first tap on Play 1 gives sound, also with the silent switch on; hold a button; copy the code and paste it in a message. No person has done the test yet.
