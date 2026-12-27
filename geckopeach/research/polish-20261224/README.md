# Polish: Web Audio nodes after the voice (2026-12-24)

Owner, 2026-12-24: "We can look into adding more physical realism, and perhaps elements of webaudio for polish?" This is the second part: sliders that he sets by ear.
Nothing here was set by a judge or by a person. No person has listened yet, and **no iPhone was tested**.

Code: `geckopeach/src/polish.js`. No file of the voice changed. `src/net-player.js` needs no change: `NetVoice.create` already takes `destination`.

```js
import { polish, PARAMS } from './src/polish.js'
const p = polish(ctx)                       // make it in the same press as the audio context
p.output.connect(ctx.destination)
const v = await NetVoice.create({ context: ctx, voice: 'man3', destination: p.input })
p.set('room', 0.4)                          // PARAMS: label, min, max, step, value (start), hint for each slider
```

## Parameters (all start at 0 = off; Room size acts only with Room)

| name | range | what it is |
|---|---|---|
| `room` | 0 to 1 | echo of a furnished room, two ears. Level of the echo against the direct voice: -15 dB at 0.25, -6 dB at 0.5, +3 dB at 1 |
| `size` | 0 to 1, start 0.4 | 2.4 x 2 x 2.3 m to 6.4 x 5 x 2.8 m; decay (T60) 0.17 to 0.44 s, 0.13 to 0.36 s over 4 kHz |
| `near` | -6 to 12 dB | low shelf at 400 Hz: a microphone near the mouth |
| `presence` | -12 to 9 dB | band at 3.2 kHz (Q 1): soft or clear |
| `top` | -18 to 6 dB | high shelf at 4.5 kHz: dark or bright |
| `soft` | 0 to 1 | compressor (threshold -14 to -40 dB, ratio 1 to 5, 10 ms and 200 ms), then a gentle bend of the wave (tanh, 2x oversampling) |
| `tone` | 0 to 1 | low noise, -74 to -44 dBFS; opens with the voice, closes 1 to 2 s after it |

The loudness is held nearly constant (middle of a full loudspeaker and a phone), so that the ear compares colour, not level. A last stage is straight up to 0.8 and never goes over 0.98.

## The hard band of man 3

Vowel levels, dB against 50 Hz to 1 kHz, mean of 12 vowels; 40 sentences at rate 1.3 and pitch 0.8 (522 vowels); the seven real men of `research/men-20261222/reference.json`, the same method (`bands.py`).

| kHz | 1-1.5 | 1.5-2 | 2-2.5 | 2.5-3 | 3-3.5 | 3.5-4 | 4-4.5 | 4.5-5 | 5-5.5 | 5.5-6 |
|---|---|---|---|---|---|---|---|---|---|---|
| man 3 | -19.8 | -25.2 | -27.5 | -29.0 | -26.9 | -32.9 | -41.2 | -42.1 | -40.8 | -41.2 |
| men, mean | -19.6 | -23.3 | -26.8 | -30.7 | -31.2 | -33.3 | -40.7 | -50.0 | -51.2 | -51.7 |
| men, highest | -16.4 | -18.3 | -20.8 | -19.9 | -19.9 | -25.1 | -30.0 | -42.5 | -42.0 | -41.0 |
| man 3 minus mean | -0.1 | -1.9 | -0.8 | +1.7 | **+4.3** | +0.4 | -0.5 | **+8.0** | **+10.4** | **+10.5** |

So there are two bands: 3 to 3.5 kHz (+4 dB, in the range of the men) and **4.5 to 6 kHz (+8 to +10 dB, at or over the loudest man)**. /s/ is also strong: -2.3 dB against the vowel (46 tokens, approximate method), men -9.4 (-15.0 to -1.5).
`top` alone brings 4.5 to 6 kHz to 3 to 4.5 dB over the mean man at -9, and 1.4 to 2.7 dB over him at -12. It also cuts 3.5 to 4.5 kHz by 3 to 5 dB; `presence` -4 then makes 3.5 to 4.5 kHz 6 to 9 dB weaker than the mean man (still in the range). So `top` first, `presence` only by ear.
That the band is the cause of the "robot" sound is not proven: the slider is the test.

## What each value does (dB against no chain, mean of three texts)

"phone" = behind a filter of a phone loudspeaker. Bands: at equal loudness. "pause" = level between the words. "ears" = correlation of left and right.

| value | loudness | phone | 60-250 Hz | 250-700 | 0.7-2k | 2-4.5k | 4.5-10k | crest | pause, dBFS | ears |
|---|---|---|---|---|---|---|---|---|---|---|
| none | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | -66 | 1.00 |
| room .25 | 0.2 | -0.0 | 0.3 | -0.1 | -0.1 | -0.3 | -0.3 | 0.5 | -58 | 0.96 |
| room .5 | 0.8 | -0.3 | 0.6 | -0.1 | -0.3 | -1.1 | -1.0 | 0.5 | -52 | 0.78 |
| room 1 | 1.4 | -1.1 | 0.5 | 0.2 | -0.2 | -2.3 | -2.2 | 0.2 | -48 | 0.50 |
| room .5 size 0 | 1.1 | 0.0 | -0.2 | 0.4 | -0.2 | -1.3 | -1.7 | 0.0 | -54 | 0.82 |
| room .5 size 1 | 0.6 | -0.2 | 0.4 | 0.0 | -0.3 | -0.8 | -1.0 | 0.7 | -49 | 0.77 |
| near -6 | -1.0 | 0.6 | -3.2 | -0.2 | 2.3 | 2.5 | 2.5 | 1.6 | -68 | 1.00 |
| near 6 | 1.3 | -1.0 | 2.2 | -0.5 | -3.3 | -3.4 | -3.4 | -1.6 | -64 | 1.00 |
| near 12 | 2.7 | -2.2 | 3.6 | -1.4 | -7.2 | -7.6 | -7.6 | -2.0 | -61 | 1.00 |
| presence -12 | 1.0 | -0.4 | 0.8 | 0.6 | -1.2 | -9.0 | -4.1 | -0.3 | -65 | 1.00 |
| presence -6 | 0.6 | -0.2 | 0.5 | 0.4 | -0.4 | -4.6 | -2.0 | -0.1 | -66 | 1.00 |
| presence 9 | -1.7 | 0.4 | -1.8 | -1.7 | -0.2 | 5.9 | 2.1 | 0.4 | -68 | 1.00 |
| top -18 | 0.7 | -0.0 | 0.5 | 0.5 | 0.3 | -3.5 | -10.9 | 0.1 | -66 | 1.00 |
| top -9 | 0.4 | 0.0 | 0.3 | 0.3 | 0.3 | -1.5 | -5.7 | 0.1 | -66 | 1.00 |
| top 6 | -0.5 | -0.1 | -0.5 | -0.5 | -0.4 | 0.8 | 3.7 | -0.2 | -65 | 1.00 |
| soft .25 | -0.0 | -0.1 | 0.3 | -0.2 | -0.6 | 0.4 | 0.7 | -2.4 | -62 | 1.00 |
| soft .5 | 0.0 | -0.1 | 0.6 | -0.6 | -1.2 | 1.1 | 1.7 | -4.3 | -59 | 1.00 |
| soft .75 | 0.0 | 0.0 | 0.8 | -0.8 | -1.3 | 1.6 | 1.9 | -5.2 | -56 | 1.00 |
| soft 1 | 0.0 | 0.1 | 0.8 | -0.9 | -1.3 | 1.9 | 2.0 | -5.5 | -52 | 1.00 |
| tone .5 | 0.0 | 0.0 | -0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 1.2 | -57 | 1.00 |
| tone 1 | 0.1 | 0.1 | 0.0 | -0.0 | 0.1 | 0.0 | 0.1 | 1.5 | -43 | 0.98 |
| all, middle | 2.3 | -0.9 | 2.5 | -0.4 | -3.6 | -6.0 | -8.6 | -1.9 | -49 | 0.91 |
| all, highest | 2.6 | -2.1 | 3.8 | -3.3 | -8.0 | 0.3 | -1.1 | -1.6 | -34 | 0.51 |

"all, middle" = room 0.35, size 0.3, near 4, presence -3, top -9, soft 0.4, tone 0.4.

## Checks (`node geckopeach/tools/polish-render.mjs --test <dir>`: all passed; `measure.py`, `webkit.mjs`)

- **All at 0: 170,400 samples in each ear, 0 different** from the voice, gain and limiter of the player without the chain (own test, not `same.mjs`). Without the chain nothing changes: no old file in `src/` or `data/` is different from master.
- No clipping: highest peak 0.50 (0.44 with no chain); with an input 12 times too loud it stays under 0.985.
- Delay of the direct sound: 0 ms; with `soft` 8.7 ms (compressor 6 ms, oversampling 2.7 ms).
- CPU, % of one core (Chromium, this server): room 1 to 2, soft 1.2, room tone 3 (it has a convolver of 2 s now), filters under 0.3, all 6. The first use of Room takes 10 ms to compute the echo.
- Live in Chromium: 15 moves of the sliders while a tone sounds, no click. When a part goes in or out there is a silence of about 0.1 s. NetVoice speaks through the chain while three sliders move: 0 gaps.
- WebKitGTK 2.52 on Linux: level, peak and pause of 10 sets are the same as in Chromium at the printed precision, and the samples at 0 are exact. This was offline and is not iOS.
- API tables: all nodes used (gain, biquad, compressor, wave shaper with oversampling, convolver, buffer source) are in Safari since version 14.1 without a prefix; NetVoice itself needs AudioWorklet (14.5). Not tested on a phone.

## Limits

- `near` and `size` 0 to 0.2 are small on a phone, but `near` 12 makes the sound there clearly darker (4.7 dB between the low and the high band).
- With all at 0 the last stage is not in the path. `safe(true)` puts it there: necessary when the voice itself can be too loud (Emphasis). Clear on a phone: `room` from 0.4, `presence`, `top`, `soft` from 0.5.
- `soft` makes the weak sounds louder (pauses +7 dB at 0.5, +14 dB at 1). It can also make the voice more even, which is not more natural.
- The loudness table is that of man 3 at rate 1.3 and pitch 0.8. For another voice the level can move by some dB.
- `room` hides faults in the pauses and joins the words; it does not repair the voice.
