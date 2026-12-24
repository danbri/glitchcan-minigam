# More physical realism, as switches for the ear (2026-12-24)

The owner, 2026-12-24: "Only man3 is viable. Everything else is v robotic"; "Yes consolidate on man3. We can look into adding more physical realism, and perhaps elements of webaudio for polish?"
Small changes that a computer judge preferred were not audible to him. So these switches make a clear difference, and he sets them by ear. Nothing was tuned with a judge and nothing was trained. **No person has listened yet.**

All values: man 3, rate 1.3, pitch 0.8, the ten sentences of `ten.json`, one render each.

## Use

- Page: `player.physics = { breath: 1, folds: 1.5 }` before the next `speak()`; or `score(text, { rate, pitch, physics: {...} })`. A change works at the next press on Speak.
- For a page with sliders: `import { PHYSICS } from './src/physics.js'` gives name, text, `off`, `min` and `max` of each switch.
- Node: `node ../natural-20261222/join/say.mjs ../../data/net-voices.bin ten.json <out> voice=man rate=1.3 pitch=0.8 breath=1 folds=1.5`
- With all switches at `off`, `timedSentences` gives no `physics`, and no line of the new code runs.

## The switches

| name | off | range | what it does | where |
|---|---|---|---|---|
| `breath` | 0 | 0 to 3 | Breath in before each sentence, and at a pause inside it if 5 syllables came before and 4 or more follow. Mouth and folds open; the air noise goes through the tube. Soft breath out (0.26 s) after each sentence. The level grows with the square of the value | `net-timing.js`, `prosody.js`, `control-voice.js` |
| `folds` | 0 | -1 to 3 | Slow drift, flutter of 2 to 10 Hz, period-to-period irregularity; a longer period is weaker; creak (low, alternating periods) in the last 0.24 s of a phrase that ends low; more breath noise in soft vowels; noise over 4 kHz is strongest when the folds close, as measured in the man. Under 0: less of the irregularity that the voice already has | `physics.js livingPulses`, `control-voice.js` |
| `effort` | 0 | 0 to 3 | One line for each phrase, in dB: stressed syllables up, weak ones and the end down. It moves the level, the brightness over 1 kHz (0.9 dB for each dB) and the pitch (0.25 semitones for each dB) | `physics.js effortLine`, `control-voice.js` |
| `melody` | 1 | 0.5 to 1.8 | Factor on the pitch movement round the straight line of the phrase. The last 0.3 s of the phrase go back to today's pitch | `physics.js melodyKnots` |
| `contrast` | 1 | 0.5 to 1.8 | Factor on the difference (in ln) of a syllable to its neighbours. Vowels take more of it than consonants, the last syllable half. The length of the phrase stays | `physics.js contrastLengths` |
| `body` | 0 | 0 to 3 | Sound of the pulse through neck and chest (two resonances, 160 and 330 Hz); the open folds let the windpipe hear the tube, so the resonances move inside each period; two dips (650 and 1900 Hz) when the soft palate is open. The dips are filters, not real side branches | `control-voice.js` |
| `clarity` | 1 | 0.3 to 2 | Factor on the movement of tongue, lips and jaw round their mean of 0.3 s. Under 1 lazier, over 1 clearer | `net-voice.js clear` |

## What each one changes (measured)

"Man" = 30 recordings of CMU ARCTIC `bdl` by the same program (`measure.py --man`), or the 39 readers of [`../natural-20261222/anatomy/README.md`](../natural-20261222/anatomy/README.md).
"Distance" = mean difference in dB of 40 bands from 400 Hz to 8 kHz at the same places of the same phones (`far.py`), so about what a phone loudspeaker gives. The noise alone makes about 2.7 dB when the times or the random numbers change (`breath`, `folds`, `contrast`); it makes 0 for `body`, `effort` and `clarity`.

| measure | today | low or 1 | top | real people |
|---|---|---|---|---|
| `breath`: loudest 10 ms against the voice, dB | none | -24 | -5 | -31 (-36 to -26), another detector |
| `breath`: length of a breath in, s (10 dB under its top) | none | 0.26 | 0.21 | 0.22 (0.17 to 0.28) |
| `breath`: length of the sentences, s; pauses inside, s | 3.06; 0.18 | 3.74; 0.34 | the same | pause 0.55 |
| `folds`: jitter, % (-1 / 1 / 3) | 2.48 | 2.06 / 2.56 | 2.89 | 2.75 |
| `folds`: shimmer, % (-1 / 1 / 3) | 12.5 | 12.7 / 13.3 | 17.7 | 9.2 |
| `folds`: quick pitch movement in vowels, semitones/s (-1 / 1 / 3) | 12.1 | 9.4 / 12.7 | 15.2 | not measured |
| `effort`: spread of the vowel levels, dB | 2.9 | 4.8 | 8.4 | 4.9 |
| `effort`: level fall, first to last third, dB | 2.9 | 5.1 | 8.8 | 3.1 (1.3 to 5.3) |
| `effort`: high band against low band for each dB of level, dB | -0.30 | +0.05 | +0.15 | over 0 |
| `melody` 0.5 / 1.8: pitch SD between vowels, semitones | 1.75 | 1.31 | 2.45 | not measured |
| `contrast` 0.5 / 1.8: SD of the vowel lengths, ln | 0.59 | 0.48 | 0.73 | not measured |
| `body`: 60 to 500 Hz against 500 to 1000 Hz, dB | 5.8 | 7.6 | 11.2 | 2.7 (`bdl`) |
| `clarity` 0.3 / 2: SD of F1 and F2 at the middle of the vowels, Hz | 92, 321 | 75, 250 | 105, 364 | not measured |

Distance over a phone loudspeaker, dB (low or 1 / top): `effort` 3.0 / 7.4; `clarity` 3.6 / 3.4; `body` 1.1 / 2.6; with the 2.7 of the noise inside: `folds` 3.2 / 4.3, `contrast` 3.4 / 3.9. The pitch of `melody` is not in this measure.

**What to expect by ear [inferred]:** over a phone loudspeaker `breath` from 1.5, `effort`, `contrast` and `melody` at their ends, and `folds` from 2 are the clearest. `body` is weak there, because its low band is under what such a loudspeaker gives; use headphones.

## Sizes that are not what "1 = real" promises

- `folds`: jitter and shimmer of man 3 are already near or over those of the man. So 1 adds what the numbers of Praat do not show well (flutter, creak, place of the noise), not a missing amount.
- `effort` 1 gives the real spread of levels, but the fall over the phrase is at the upper edge of the readers.
- `body`: the level of the sound through the neck was not measured; its size is a choice (+1.7 dB in the low band at 1). The voice is already 3 dB over `bdl` there.
- `melody` 1 is today's voice, which already has a factor of 1.3 from the timing model.

`measures.txt`: all values of `measure.py`.

## Tests

- **Off = master:** `node same.mjs <geckopeach folder of master>` compares samples: man 3, woman 2 and man 2, ten sentences, with no option and with all switches at `off`: 60 of 60 the same. `port/same.mjs` does not exist in the repository; this is an equal test.
- **Finite, not clipped:** `node same.mjs --stress 6`: each switch at its lowest, 1 and top, all lowest, all top, six random settings: all finite; highest peak 0.76 (page gain 1.12, so 0.85). **Not enough:** with a pitch of 1.2 to 1.4 and `effort` and `body` at 3 the page gave 1.07 (`../lab-20261224/README.md`, independent check); `lab.html` now has a last stage for it. Eight odd texts ("Yes.", "A. B. C.", numbers, one sentence of 67 words) with all at top: finite, peak 0.86.
- **Cost:** smallest of 7 turns, one sentence, part of one core. Sound thread: off 20 %, each switch at its top 17 to 22 %, all at top 23 %. So the cost is at most about 3 points; the machine was busy, so smaller differences mean nothing. Network on the page thread: 4 to 5 % in all cases.
- **Words** (`words.sh`, Whisper small.en, 131 words): 0 wrong with all off, `breath` 1 and 3, `folds` -1, 1 and 3, `effort` 1 and 3, `body` 1 and 3, `melody` 0.5 and 1.8, `contrast` 0.5, and `breath folds effort body` all at 1. 1 wrong with `contrast` 1.8 and with `clarity` 2; **6 wrong (5 %) with `clarity` 0.3**. All at top: 3 wrong. `folds` -1 with `melody`, `contrast` 0.5 and `clarity` 0.3: 10 wrong (8 %).
- **Browser** (`page.mjs`, headless Chromium): five texts one after the other with other switches: no gap, no error, first sound 0.1 to 0.33 s after the call, audio thread 25 to 33 % on this shared machine. **No iPhone and no Safari was tested.** The code uses nothing new of the browser: only arithmetic in the present AudioWorklet and plain objects in `postMessage`.

## Not done

- No person has listened. No sliders on the page: `index.html` changed only in its `?v=`.
- No sinus or windpipe as real side tubes with measured sizes; no wall vibration.
- `folds` does not change the pulse shape (`Rd`), only strength, period and noise.
- A breath in front of the first sentence moves the first word by 0.35 to 0.45 s.
