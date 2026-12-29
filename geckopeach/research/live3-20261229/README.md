# The new voice live, with less regular vocal folds

2026-12-29. Branch `wip/geckospeach-live3` = `wip/geckospeach-newlive` + `wip/geckospeach-pulse`. M measured, R read, I inferred, N not tested. **No person has judged the voice.** An independent check of the same day repaired one fault of the sound; see the last section.

- **First page that works:** commit 26a290331. The coordinator published it as
  https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/new-voice-live-3/ (R, `master` 1f710e076). That copy does not have the repair of the independent check (last section).
- The page of this branch, after a merge: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/new-voice-live/
- Why the voice needs this: `../pulse-20261229/README.md`. The live voice: `../newlive-20261229/README.md`.

## What is new

`NewVoice.create({ context, folds })`, `score(text, { folds })`, `NewVoice.prepare(text, { folds })`:

| `folds` | name in the page | what | clips of the pulse folder |
|---|---|---|---|
| `none` (default of the code) | Even (build 2) | as before | `own2` |
| `breath` (default of the page) | Breath follows the folds | the breath and the hiss of the mouth beat with the pulses; two breath bands 2 dB lower; sharp closing | `own3breath` |
| `soft` | Also small changes of the pulses | also uneven pulses, `weak` 20 | `own3soft` |
| `full` | Also larger changes of the pulses | also uneven pulses, `weak` 13 | `own3` |

- **Uneven pulses:** class `Uneven` in `new-voice.js`, on the page side. `src/uneven.js` is gone: it was the same rule, and nothing used it.
- **Breath and closing:** class `Closing` in `geckospeach-core.js`, which man 3 has for his repair 2. The numbers of a voice now come with the score, so both voices use one class.
- The option `repair` of `NewVoice` is gone: it used the numbers of man 3. `Geckospeach` keeps it.
- **Chance comes from the text** (`randomFrom(text)`). The same text gives the same samples, for pieces of 1, 7, 10 and 50 steps too (M).

**How the live path gets the loudness of the voice round a pulse.** The level of a pulse is one of the 29 controls. The page knows it before the sound: the value between the two steps of 10 ms round the pulse.
The rule needs this one value, and nothing later. But the period of a pulse ends at the next pulse, which also moves. So the networks go at most one period and one step (about 20 ms) further than before. That is no
delay in the sound: the page is always 0.4 s or more ahead (M). The audio thread gets the new times with each piece.

**The pitch slider needs no correction.** In Python a lower voice had weaker pulses, so the rule had the number `pitch`. In the live voice the networks always see the learned pitch. The middle ln level is -2.65, -2.63 and -2.64 at pitch 0.8,
1.0 and 1.3 (M, 12 texts), so the live rule does not have this number.

## Is it the voice of Python? (`scripts/pulses.mjs`, `scripts/equal.py`, `data/equal.json`)

18 sentences of the listening texts. Python gets the normal numbers of the page, so each pulse can be compared. The noise of the breath is different in the two, so sounds are compared by measures. All M.

| 6,675 pulses | `soft` | `full` |
|---|---|---|
| how much a pulse moves: spread / most, ms | 0.86 / 6.7 | 0.96 / 6.9 |
| page minus Python, time: rms / most, ms | 0.03 / 0.7 | 0.04 / 1.0 |
| page minus Python, change of the strength: rms / most, dB | 0.009 / 0.46 | 0.015 / 0.88 |

With equal inputs the two rules are equal to 1e-16 (`../pulse-20261229/scripts/uneven-test.py`). The differences come from the levels (middle 0.05 dB, 99 % under 0.5 dB: weights of 8 bits), and from 4 pulses at the edge of a sound that are voiced in one
and not in the other (known from build 2: Python rounds the times). Python itself moves pulses by up to 6.9 ms here, so "at most 3.5 ms" of the pulse record is too low for long texts.

Sound, page / Python / Python with other noise:

| | none | breath | soft | full |
|---|---|---|---|---|
| `irr` low, dB | -14.6 / -14.6 / -14.5 | -14.6 / -14.6 / -14.5 | -13.9 / -13.8 / -13.8 | -13.4 / -13.3 / -13.3 |
| `irr` mid | -0.8 / -1.0 / -0.9 | -1.4 / -1.6 / -1.7 | -0.2 / -0.4 / -0.3 | 0.1 / 0.1 / 0.0 |
| `irr` high | 5.8 / 5.8 / 5.6 | 3.6 / 3.7 / 3.7 | 3.6 / 3.7 / 3.6 | 3.6 / 3.6 / 3.5 |
| `period` 1, % | 0.20 / 0.24 / 0.24 | 0.20 / 0.24 / 0.24 | 0.77 / 0.80 / 0.79 | 0.91 / 0.93 / 0.94 |
| `strength` low, dB | 0.20 / 0.20 / 0.20 | 0.19 / 0.20 / 0.20 | 0.25 / 0.25 / 0.25 | 0.28 / 0.29 / 0.29 |
| `beat` mid | 0.39 / 0.39 / 0.39 | 0.55 / 0.57 / 0.57 | 0.61 / 0.62 / 0.62 | 0.60 / 0.61 / 0.61 |
| `beat` high | 0.08 / 0.09 / 0.09 | 0.81 / 0.80 / 0.80 | 0.81 / 0.81 / 0.80 | 0.82 / 0.81 / 0.80 |
| level in 5 bands, page minus Python: largest mean, dB | 0.4 | 0.4 | 0.4 | 0.4 |

- **The first version had one real difference, now repaired:** from 1 to 3 kHz the breath of the page beat less than in Python (`beat` mid 0.47, 0.54, 0.53). Cause: `breathColour`, the filter of the breath, holds the tones round 2.5 kHz back
  by 1.4 ms (M), a seventh of a period, and lifts them by 18 dB. Python filters without a delay. So this part of the breath was late against the pulses and against the other breath. Now its beat comes after the filter (`afterFilter`, `nextSample()`).
  `none` and man 3 stay the same. Persons have 0.50 to 0.82; the three new values are now inside.
- In single sentences a band over 2.5 kHz differs by up to 1.3 dB, also with `none`: that is the noise.
- Change of the period at equal loudness (over -4 / -4 to -8 / -8 to -12 / -12 to -16 dB), page: `none` 0.2 / 0.2 / 0.3 / 0.6 %, `soft` 0.7 / 1.0 / 1.7 / 2.7 %, `full` 0.8 / 1.4 / 2.7 / 3.4 %. Python within 0.1 %. So the warning of the
  pulse record is also true here: from -4 to -12 dB `full` is over each person.

**The same as before (M, sha256 of the samples):** `none` against build 2, and man 3 against the same commit: 30 texts, each at two settings of speed and pitch; man 3 also with repair 1 and 2 at two pitches. `compact-check` 128 cases, 0 faults;
`home-check` and `lab-check` pass; `new-voice-check` passes.

## Loudness, clicks, words (`scripts/render.mjs`, `scripts/loud.py`; 30 texts of the earlier record)

| | none | breath | soft | full | voice of today |
|---|---|---|---|---|---|
| LUFS before the limiter (M); at the loudspeaker all are 1.7 dB louder | -27.76 | -27.80 | -27.80 | -27.80 | -27.77 |
| clicks; values that are not finite (M) | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 |
| words wrong of 430, Whisper small.en (M) | 17 | 17 | 18 | 18 | 16 |
| words wrong of 430, Parakeet (M) | 17 | 17 | 17 | 18 | 17 |

- The one word more is "reading in London" for "Reading and London"; Whisper wrote the same for `breath`, but with other options it counts the word right (M). Most wrong words are only another way to write ("1987"). "sheep's wall" for "sheep's wool" is still a real fault.
- **Ends of the sliders** (speed 0.7 and 1.3, pitch 0.8 and 1.3; 12 texts, 123 words; M): no clicks, all finite; the four values within 0.1 dB of each other at each end. Words wrong: the same as `none` or one more or one less, for both recognisers.
- Also finite: "Shh.", "Hmm.", "A.", "...", "Pst!", a number of 9 figures, a picture sign, 32 words without a stop; 16, 24, 44.1, 48 and 96 kHz; 60 times the same text.

## Speed (Chromium headless, 4 cores shared with others, M)

| from the press to the first sound, ms (page: `breath`) | normal | page thread 4 times slower |
|---|---|---|
| first press, files here | 120 to 202 | 346 |
| the text stood there for a second | 58 to 75 | 62 to 81 |
| press at once after a new text | 140 to 195 | 397 to 995 (build 2: 631 to 769) |

| | none | breath | soft | full | voice of today |
|---|---|---|---|---|---|
| audio thread, ms for 1 s of sound (Node, two runs) | 168 | 183 to 224 | 185 to 204 | 183 to 213 | 202 to 215 |
| networks on the page, ms for 1 s of sound | 107 | 108 to 131 | 111 to 121 | 110 to 124 | 47 to 53 |

- So the new parts cost about 8 % of the audio thread in the quiet run, and nearly nothing on the page.
- **Reserve:** 15 s of text, 4 times slower: 0 stops in 6 runs, least reserve 0.47 s; the check: 0 stops in 3 more runs. 8 times slower: 1 to 4 stops of the voice in 6 of 7 runs, with `none` as with the others (M, machine shared).
- The recorded samples of the page are those of Node (difference 191 dB or more under the sound), also at 4 times slower, and at 8 times slower when the voice does not stop.

## The page

The choice "How the vocal folds work", default "Breath follows the folds". The page says that the voice of today has no such choice. Checked in Chromium at 390 px with `tools/new-voice-page-check.mjs` (M): four names in their order, label and note of
the group, arrow keys, 48 px, a long press selects nothing, a change while the voice speaks changes nothing and says nothing, each of the four sounds after the next press. `a11y-check`: axe 39 rules pass, light and dark, 320 and 1280 px; its two
own faults are the known false ones (it measures the radio button without its label, and expects a Tab stop for each radio button).

## Faults and what is not tested

- **Not tested:** any person's ear, iPhone, Safari, Firefox, a screen reader, a real slow telephone.
- `full` moves the pulses more than a person at middle loudness; `soft` does not. The owner's ear decides.
- The voice is still more regular than the two real men under 1 kHz, as the pulse record says.
- With a press at once after a new text on a page 4 times slower the first sound needs up to 1.0 s.

## Independent check (2026-12-29, all M)

Sound recorded in Chromium at the loudspeaker, with the controls of the page (text, choice, Say), not only in Node.

- **Four choices against the clips `own2`, `own3breath`, `own3soft`, `own3`** (15 texts): the loudness over time agrees (correlation 0.992 or more) in the 14 single sentences; level in 5 bands within 0.12 dB in the mean, 1.1 dB at most;
  `regular.py`, page / clip: `beat` mid 0.39 / 0.39, 0.55 / 0.57, 0.62 / 0.61, 0.61 / 0.61; `beat` high 0.08 / 0.09, 0.81 / 0.80, 0.82 / 0.81, 0.83 / 0.80; `period` 0.20 / 0.24, 0.20 / 0.24, 0.77 / 0.77, 0.90 / 0.93 %.
  In the paragraph `p1` the sentences begin up to 0.2 s earlier or later than in the clip, also with `none`: a difference of build 2, not of the folds.
- **The same as before:** `none` against 2dcc2dc1a (43 texts, 3 settings) and man 3 against `master` (43 texts, 5 settings, repair 0, 1 and 2): the same sha256, also after the repair. The texts have odd ones: "Shh.", one letter, 40 times "The",
  prices, dates, letters of other languages.
- **Clicks:** none in 320 clips (16 texts, four values, normal and the four corners of speed 0.7 and 1.3 with pitch 0.8 and 1.3), none in 40 quick presses of Say, Stop, examples and choices, at normal speed and 6 times slower. The four values have the
  same loudness within 0.12 dB in each of the 15 texts of the clips. In 25 ms pieces the largest step against `none` is 9 dB, in a weak place of one odd text; it is the hiss, with no fault in the pulses. No period is under 0.75 of the even one.
- **A press during speech:** the new sound starts after 0.13 to 0.17 s, 0.40 to 0.45 s on a page 4 times slower. Text of 44 s, 4 times slower: no stop.
- **After the repair:** loudness, clicks and wrong words as in the tables above (Parakeet has one more for `full` than before the repair); `compact-check`, `home-check`, `lab-check`, `new-voice-check` and the page test pass.
- **A false alarm in the page test:** in some runs it told of stops that did not exist. The clock of the audio thread in Chromium is sometimes wrong by a few blocks of 2.7 ms for some ms. The test and `live.mjs` now count only a move of 0.03 s or more.
