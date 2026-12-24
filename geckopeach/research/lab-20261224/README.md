# The sound lab: sliders for man 3 (2026-12-24)

Page: `geckopeach/lab.html` (on the site after a release: https://danbri.github.io/glitchcan-minigam/geckopeach/lab.html). One listener, a phone in one hand, man 3 only.
Why: small changes that a computer judge preferred were not audible to the owner. He found his best setting (speed 1.3, pitch 0.8) with two sliders in one minute. So he gets more sliders, and no judge sets a value.
**No person has listened yet, and no iPhone was tested.**

Code: `lab.html` (page and sound), `src/lab-settings.js` (sliders, mixes, sentences, settings code), `src/physics.js` ([record](../physics-20261224/README.md)), `src/polish.js` ([record](../polish-20261224/README.md)), `tools/lab-check.mjs`.

## The page
- The bar at the bottom is always there, near the thumb: **Speak** (then Stop), **Before** (all off: the samples of the homepage) and **Now** (the sliders). One tap on Before or Now speaks the same text again from its start.
- The sliders of the room and microphone act while he speaks (Room size: when the finger goes up). The others need a new reading: when the finger goes up, the text starts again, but only if he was speaking.
- A mix sets all sliders. "Back to mine" gives the setting before the mix.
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

Code: `G1`, then a letter and a number for each slider that is not at its start. `G1b1.5t-9` = Breath 1.5, Top -9 dB. In a link: `lab.html?s=G1b1.5t-9`. `decode()` in `src/lab-settings.js` reads it.
The five in "More sliders" are there to keep the page short. Chest, Near the microphone and Room tone are weak on a phone (inferred from the measured bands).

## Mixes (chosen from the measurements, not by ear)

| mix | code | reason |
|---|---|---|
| Plain | `G1` | the homepage |
| Living voice | `G1m1.3e1.5b1.5f1.5` | 1 is about the size in real people; breath is inferred to be clear on a phone only from about 1.5 |
| In a room | `G1h0.45t-6w0.3z0.3` | echo 7 to 8 dB under the direct voice; Top takes a part of the hard band at 4.5 to 6 kHz |
| All, moderate | `G1m1.2r1.2e1b1f1h0.35t-9q0.3x-3z0.3` | real sizes, small room, the hard band 3 to 4.5 dB over the mean man in place of 8 to 10 |

## Checks (headless Chromium, `node geckopeach/tools/lab-check.mjs`)
- **All off = the homepage: 96,064 samples from the live page, 0 different.** `../physics-20261224/same.mjs` against `origin/master`: 60 of 60 renders the same.
- Each slider at its two ends, the four mixes, all lowest and all highest: finite, highest peak 0.44, not silent.
- 2,000 random settings through the code: the same back, also in capital letters.
- No console errors, no sideways scroll at 320 px, a pinch changes nothing, controls are 44 px high or more, the focus never goes under the bar.
- The live check records after the first press: the recorder can start later than the first sound.

## Open
- An iPhone: first sound, slider with the thumb, copy, silent switch.
- The physics sliders change the loudness a little (Chest at 3: about +4 dB); the polish sliders hold it. A louder voice can seem better.
- When a polish part goes in or out there is a silence of about 0.1 s.
