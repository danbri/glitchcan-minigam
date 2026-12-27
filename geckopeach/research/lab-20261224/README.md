# The sound lab: sliders for man 3 (2026-12-24)

Page: `geckopeach/lab.html` (on the site after a release: https://danbri.github.io/glitchcan-minigam/geckopeach/lab.html). One listener, a phone in one hand, man 3 only.
Why: small changes that a computer judge preferred were not audible to the owner. He found his best setting (speed 1.3, pitch 0.8) with two sliders in one minute. So he gets more sliders, and no judge sets a value.
**No person has listened yet, and no iPhone was tested.**

Code: `lab.html` (page and sound), `src/lab-settings.js` (sliders, mixes, sentences, settings code), `src/physics.js` ([record](../physics-20261224/README.md)), `src/polish.js` ([record](../polish-20261224/README.md)), `tools/lab-check.mjs`.

## The page
- The bar at the bottom is always there, near the thumb: **Speak** (then Stop), **Before** (all off: the samples of the homepage) and **Now** (the sliders). One tap on Before or Now speaks the same text again from its start.
- The sliders of the room and microphone act while he speaks (Room size: when the finger goes up). The others need a new reading: when the finger goes up, the text starts again, but only if he was speaking.
- A mix sets all sliders. "Back to mine" gives the setting before the mix.
- **Another reading** speaks the same text and sliders with the next draw of the melody. **Previous** and **First** go back; First = reading 1. "Reading 3" stands over the keys. A mix keeps the reading, Before always uses reading 1.
- The address keeps the setting, so a reload loses nothing.

## Sliders and letters of the code

| letter | slider | value in the code of the engine | start | range |
|---|---|---|---|---|
| s | Speed | `rate` | 1.3 | 0.6 to 1.6 |
| p | Pitch | `pitch` | 0.8 | 0.6 to 1.4 |
| m | Melody | physics `melody` | 1 | 0.5 to 1.8 |
| r | Rhythm | physics `contrast` | 1 | 0.5 to 1.8 |
| e | Emphasis | physics `effort` | 0 | 0 to 3 |
| b | Breath | physics `breath` | 0 | 0 to 3 |
| f | Rough voice | physics `folds` | 0 | -1 to 3 |
| c | Mouth | physics `clarity` | 1 | 0.3 to 2 |
| h | Room | polish `room` | 0 | 0 to 1 |
| t | Top | polish `top`, dB | 0 | -18 to 6 |
| q | Softening | polish `soft` | 0 | 0 to 1 |
| o | Chest (in "More sliders") | physics `body` | 0 | 0 to 3 |
| n | Near the microphone (More) | polish `near`, dB | 0 | -6 to 12 |
| w | Room tone (More) | polish `tone` | 0 | 0 to 1 |
| x | Presence (More) | polish `presence`, dB | 0 | -12 to 9 |
| z | Room size (More) | polish `size` | 0.4 | 0 to 1 |
| a | Another reading (a button, no slider) | `seed` + 1 | 1 | 1 to 999 |

Code: `G1`, then a letter and a number for each slider that is not at its start. `G1b1.5t-9` = Breath 1.5, Top -9 dB. `G1b1.5a3` = Breath 1.5, reading 3. A code without `a` is reading 1, so the old codes give the same sound as before. In a link: `lab.html?s=G1b1.5t-9`. `decode()` in `src/lab-settings.js` reads it.
The five in "More sliders" are there to keep the page short. Chest and Room tone are weak on a phone (table below).

## Mixes (chosen from the measurements, not by ear)

| mix | code | reason |
|---|---|---|
| Plain | `G1` | the homepage |
| Living voice | `G1m1.3e1.5b1.5f1.5` | 1 is about the size in real people; breath is inferred to be clear on a phone only from about 1.5 |
| In a room | `G1h0.45t-6w0.3z0.3` | echo 7 to 8 dB under the direct voice; Top takes a part of the hard band at 4.5 to 6 kHz |
| All, moderate | `G1m1.2r1.2e1b1f1h0.35t-9q0.3x-3z0.3` | real sizes, small room, the hard band 3 to 4.5 dB over the mean man in place of 8 to 10 |

## Checks (headless Chromium, `node geckopeach/tools/lab-check.mjs`)
- **All off = the homepage: 96,064 samples from the live page, 0 different.** `../physics-20261224/same.mjs` against `origin/master`: 60 of 60 renders the same.
- Each slider at its two ends, the four mixes, all lowest and all highest: finite, not silent, no clipping. The highest peak in this check is 0.44 with a short text; see "Independent check" for longer texts.
- 2,000 random settings through the code: the same back, also in capital letters.
- No console errors, no sideways scroll at 320 px, a pinch changes nothing, controls are 44 px high or more (48 px since the evening), the focus never goes under the bar.
- The live check records after the first press: the recorder can start later than the first sound.

## Open
- An iPhone: first sound, slider with the thumb, copy, silent switch.
- The physics sliders change the loudness (Chest at 3: about +4 dB on a full loudspeaker, +0.5 dB on a phone; Emphasis at 3: the loudest 0.1 s is 7 dB louder); the polish sliders hold it. A louder voice can seem better.
- When a polish part goes in or out there is a silence of about 0.1 s.

## Independent check (the same day, by another session)

**Size of each slider** at 300 Hz to 8 kHz behind a high-pass of 400 Hz (a phone loudspeaker), three texts, the whole chain. "Spectrum" = mean difference of 28 bands in each phone, without the change of level.
A new reading of the same text (another seed) gives 1.2 dB and 1.1 semitones (mean change of the pitch in the vowels), so a smaller change is hard to hear. The words about hearing are inferred; no person has listened.

| slider | low end | high end | on a phone |
|---|---|---|---|
| Speed 0.6 / 1.6 | 8.3 s in place of 4.9 s | 4.35 s | clear; the high end is small |
| Pitch 0.6 / 1.4 | 64 Hz in place of 86, 3 dB weaker | 151 Hz, 4 dB louder | very clear |
| Melody 0.5 / 1.8 | pitch in the vowels 0.5 semitones other; range 8.9 semitones in place of 9.8 | 0.8 semitones; range 11.6 | the ends only; 1.3 (0.3 semitones) is hardly audible |
| Rhythm 0.5 / 1.8 | vowels 26 % longer or shorter | 31 % | clear |
| Emphasis 3 | - | spectrum 5.1 dB, vowel levels spread 10.0 dB in place of 4.9, pitch 1.5 semitones | very clear; 1 gives 1.9 dB |
| Breath 1 / 1.5 / 3 | - | 20 / 13 / 1 dB under the voice; first word 0.3 s later | clear from 1 to 1.5 |
| Rough voice -1 / 3 | 0.6 dB, 0.2 semitones | 2.3 dB, 1.0 semitones, +3 dB at 2.5 to 3.5 kHz | under 0: not audible; clear from about 2 |
| Mouth 0.3 / 2 | 1.6 dB | 1.7 dB | small to clear, only at the ends |
| Room 0.25 / 0.6 / 1 | - | pauses 3 / 7 / 8 dB louder, spectrum 0.6 / 2.0 / 3.2 dB | clear from about 0.4 |
| Top -18 / 6 | -7 dB at 3.5 to 5 kHz, -11 dB over 5 kHz | +2 and +3.5 dB | clear; the high end is small |
| Softening 0.5 / 1 | - | +1.5 / +2.7 dB at 2.5 to 3.5 kHz, vowel levels spread 4.4 / 3.1 dB | clear from about 0.5 |
| Chest 3 | - | 1.4 dB, +0.5 dB louder | weak: use headphones |
| Near the microphone -6 / 12 | low against high band 2 dB | 4.7 dB | clear at the high end |
| Room tone 0.5 / 1 | - | 36 / 21 dB under the voice, only in the pauses | weak, 1 only |
| Presence -12 / 9 | -10 dB at 2.5 to 3.5 kHz | +6.4 dB | very clear |
| Room size 0 / 1 (Room 0.6) | pauses 2 dB louder than with no room | 12 dB louder | clear, with Room |

**Faults found and repaired**
- Emphasis 3 with Chest 3 and a high pitch clipped (peak 1.07) when no slider of the room and microphone was on. Now the last stage of `polish.js` is in the path as soon as a slider of the voice moves (`chain.safe`): highest peak 0.94. With all off nothing is in the path.
- Room tone never stopped after the text in a live page. The offline test did not see it.
- A finger that scrolled the page and began on a slider changed it. Now the value goes back.
- `packages/geckospeach/build.mjs` stopped with an error because of the new `?v=` of `net-worklet.js`.

**Also measured:** a text of 73 s with all at the top (Speed 1.3): 0 gaps, the level stays (1 dB), peak 0.61, no click; Stop, six quick presses, a new text, an empty text: correct.
Audio thread (its own clock) 24 % of real time with all off and 25 % with all at the top; the nodes after the voice take 2 % and 5 to 8 %. A phone was not measured.

## Another reading (2026-12-24, evening)

The melody comes from a draw (option `seed` of `score()`: `Prosody.one()` takes the pitch deviations of other real phrases of the man, and one of the measured ends for a question). The irregularity of the pulses and the breath noise come from it too.
Until now the lab used one draw, seed 0, as the homepage does. The button "Another reading" speaks the same text with the next draw. **Reading 1 = seed 0 = the homepage; reading N = seed N - 1.**

### Rules of the measurement, written before the result

Texts: 20 new everyday sentences (`readings/texts.json`): 12 statements, 5 questions for yes or no, 3 with a question word. No text is from T20, V or M. Voice man 3, rate 1.3, pitch 0.8, all other sliders off. Readings 1 to 20 (seeds 0 to 19): 400 renders. Program: `readings/measure.mjs` and `readings/table.py`.
No computer judge scores the readings, and the result does not choose, remove or order a reading. It tells the owner what to expect.

1. **How different:** for each vowel, the pitch (mean of four places in the vowel, from the pulse times) and the length. Given: the mean difference from reading 1, and the SD over the 20 readings. Also the length of the whole sentence, and where a pause is.
2. **Faults of one text in one reading:**
   - *Wrong highest word:* the syllable with the highest mean pitch is in a function word ("the", "to", "is"), or it has no stress. In a question for yes or no the last word does not count, because its rise is normal.
   - *A question that falls:* a question for yes or no whose last value is not more than 1.5 semitones over the middle of the voice (median of the vowels of all statements). The same definition as in [the melody record](../natural-20261222/melody/README.md): there 72 % of 373 real questions end over +1.5, so 28 % do not. Questions with a question word: 20 % of the real ones end over +1.5; the share is given, it is no fault.
   - *Very flat:* the SD of the vowel pitch in the sentence is lower than in 95 % of the recorded sentences of the man (CMU ARCTIC `bdl`, 6 syllables or more).
   - *Sound:* not finite, peak over 0.99, or level more than 3 dB from reading 1.
   The recordings of the man give the normal share of the first and the third fault.
3. **A bad reading number:** a number is called bad only if its count of faults over the 20 texts is higher than chance permits: the readings of each text change places at random 20,000 times, and the largest count of the 20 numbers must be over the 95 % point of these largest counts. If no number is bad, a bad reading belongs to one text only, and the button "Another reading" is the repair.

### Result [measured, one voice, no person has listened]

All tables: [`readings/result.txt`](readings/result.txt). `node readings/measure.mjs out.json` (4 minutes), then `python3 readings/table.py out.json <pros folder of the training data>`.

1. **Only the melody changes. The rhythm does not.** The length of each vowel, of each sentence and the place of each pause are the same in all 20 readings: difference 0.0 %.
   Cause: the timing file has `choice.spread` = [0, 0.6, 0] for length, pitch and level, so the draw moves the pitch only. The first value is 0 because a machine judge liked each draw of the lengths less ([record](../natural-20261222/vary/README.md)).
   The first text of the button said "melody and rhythm"; that was wrong and is repaired. The slider Rhythm changes the lengths, but in the same way each time.
2. **The melody does change.** A vowel moves by 1.1 semitones (mean) from reading 1; 44 % of the vowels move by more than 1 semitone, 18 % by more than 2. If the mean of the sentence is taken away, 1.0 stays.
   One press changes the vowels of a sentence by 0.4 to 1.8 semitones (10 to 90 % of the presses); 3 % of the presses give nearly the same melody (under 0.3), so a second press can be necessary.
   In 18 of 20 texts the highest word is not the same in all readings; 65 % of the readings have the highest syllable of reading 1.
3. **Faults:**
   - *A question that falls: 0 of 100.* All five questions for yes or no go up at the end in all 20 readings (+5.9 semitones over the middle of the voice, SD 1.0). The file permits only the rising ends (`kinds.yn` in `data/prosody-man.json`). Of the real readers 28 % do not go up. The three questions with a question word fall in all readings.
   - *Wrong highest word: 40 % of the 400 readings.* By the same rule the recordings of the man have 50 % (585 sentences, other texts). So the rule was too strict and finds no fault of the voice: a real man also puts the highest pitch on "she" or "to", and "Where" at the start of a question counts here as wrong too.
     In 6 texts it is so in 19 or 20 of the 20 readings, for example "**She** is learning to drive", "Do **you** want to go", "I forgot **to** call", "Why **is** the garden gate open". If the owner hears one of these as wrong, another reading does not help much.
   - *Very flat: 6 %* (the man: 5 % by definition; limit 1.30 semitones). Nearly all are one short text, "Is the kettle still warm?" (19 of 20), then "Do you want to go for a walk?" (4 of 20).
   - *Sound:* all 400 finite, highest peak 0.48, level at most 1.9 dB from reading 1.
4. **No number is bad.** The counts of the 20 numbers go from 7 to 12; by chance the largest count is over 13 in 5 % of the trials (p = 0.75 for 12). Reading 1, the homepage, has 11: not shown to be better or worse than the others. So no reading is taken out.

**Seen on the way, not repaired:** the last vowel of a statement ends 9 semitones under the middle of the voice (mean: 52 Hz at pitch 0.8; the lowest 38 Hz). In the recordings of the man the end is 2 to 4 semitones under the middle where the pitch could be measured, and 9 at the 5 % point.
In 66 % of his sentences the last point could not be measured (creak, or no voice), so the two means are not from the same kind of sentences. It is a question for the ear: does the voice fall too deep at the end?

**For the owner's words "not so natural yet":** the button can show if the melody is the cause. It cannot show it for the rhythm. For that, a draw of the lengths is necessary (`choice.spread[0]` over 0), as a new slider; it was not made here.

### Checks
`node geckopeach/tools/lab-check.mjs`: reading 1 with all sliders off = the homepage (largest difference 6e-8); Previous, First, Now and a link give the same samples again; Before stays reading 1; six old codes give the old setting; 2,000 random settings with readings go through the code.
The engine of the homepage has no seed: it speaks reading 1 only. If the owner chooses another number for the homepage, `geckospeach.js` needs that seed. Not tested: a real iPhone.
`tools/a11y-check.mjs lab.html` (not in its list of pages): the keys and sliders are now 48 px high, and no text is cut at 200 %. Independent check, 2026-12-24: at 320 px with text of 200 % the bar covered the whole page; now it has at most 55 % of the height and scrolls in itself. One fault stays on purpose: a pinch does not zoom this page, because the lab follows the rule for demos in `CLAUDE.md`.

The independent check also compared six texts, five readings each, in the sound itself (Praat, voiced parts): the mean difference from reading 1 is 0.3 to 2.5 semitones, about 1.3 in the middle, and the length is the same. Reading 1 from `src/` of `master` and of this work is equal byte for byte. 5,000 random codes of the old format give the old values and reading 1.
