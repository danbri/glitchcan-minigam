# A small room behind the newest voices (started 31 December 2026, 11:20 UTC)

Branch `wip/geckospeach-room` = `wip/geckospeach-melody` + `wip/geckospeach-regular` + `wip/geckospeach-regular-check`. Base of the page: `people-live-20` of `origin/master`.
Marks: M measured, R read, I inferred, N not tested. **No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

## 1. Questions
1. How much room do recordings of real readers have?
2. Which of four small rooms brings our voices nearest to these recordings, and what does it cost in words?
3. Does a page with the choice "dry" or "in a small room" work: same voice, equal loudness, no click, Stop, first sound, cost, phone?

Why: recordings of people have a room in them, our voices have none. A dry voice straight from the loudspeaker can sound like a machine (I). Nobody tested this with the newest voices.

## 2. Voices
| person | what |
|---|---|
| `mancalm` | `manboth` + `calm: 0.7`: melody until now |
| `mantunecalm` | `mantune` + `calm: 0.7`: new melody |
| `womandrift` | `womanclear` + `drift` 0.85 %: melody until now |
| `womantunedrift` | `womantune` + `drift` 0.85 %: new melody |

## 3. The room
The response is `roomResponse(rate, size)` of `src/polish.js`, not changed: reflections of a box up to 45 ms, then noise that dies away, one channel for each ear, high sounds die two times as fast. Only a convolver and a gain, *beside* the voice: output = voice + room. So the voice keeps its samples.
**Four settings, no others:** size 0.1 (2.8 x 2.3 x 2.4 m, 0.22 s) and size 0.35 (3.8 x 3.1 x 2.5 m, 0.32 s), each with the room 15 dB and 11 dB under the voice (energy of the response against 1). `a15`, `a11`, `b15`, `b11`.
All measures hear one ear (one microphone), 16 kHz.

## 4. Measures for the choice
- **The room of recordings** (`scripts/tail.py`): all pauses where the voice goes down by 25 dB or more. (1) `T`: the time for 60 dB, from the slope of the fall between -5 and -25 dB; the quickest fifth of the falls of a reader (a voice also needs time to stop, so the quickest falls show the room best). (2) The level 40, 80 and 120 ms after the last loud frame (over -10 dB of the loud part), quickest fifth. Bands 0.3 to 1 and 1 to 4 kHz. Readers: ten ARCTIC, eight HiFi-TTS, two DailyTalk, LJ Speech (studio), and 19 of LibriTTS / LibriVox (at home). The early energy of a real room cannot be measured alone from speech; the level at 40 ms is what I have for it.
- **Depth between the harmonics** at 1 to 2.5 and 2.5 to 5 kHz (`regular-high-20261231/scripts/depth.py`, line of the readers from `check/scripts/studio.py`), and by the third method (`ripple.py`).
- **Change of the period** at distance 1 and 3 (`check/scripts/folds.py`).
- **Wrong words** at 0 dB in two noises, on the 20 texts of the check (`f01` to `f20`): Parakeet, Zipformer, Moonshine, Canary, Whisper small.en.

## 5. Rules, written before the numbers
**A room may be chosen if** (1) neither voice has over 1.0 point more wrong words than dry (mean of the recognisers); (2) `T` and the levels at 40, 80, 120 ms are not over the 90 % line of all readers; (3) no number of depth goes under the lowest reader that was over it when dry.
**Of these I take** the one with the smallest mean distance from the middle of the readers (in standard deviations of the readers), over: depth in two bands, change of the period at 1 and 3, `T`, level at 80 ms; man and woman together. If two are within 0.05: the quieter one. If none may be chosen: the one that breaks the fewest rules, and the page says so.
UTMOS22, SCOREQ, DistillMOS are reported and do not choose.
**Final test** of the one setting on 24 new sentences (`data/texts-final.json`), new noises of the engine: the same rules (1) and (3) with two standard errors named.
**The page is ready if:** voice alone the same samples; loudness of dry and room within 0.5 dB, also in mono and behind a phone filter; highest sample under 1; no click at the change; first sound under 300 ms; 0.3 s after Stop nothing over -60 dB; mono sum of the room not under -3 dB of one ear; likeness 0.35 or less for the four voices; older persons the same samples; `page-check.mjs` and its longer copy pass.

## 6. Forecast (I)
| | |
|---|---|
| `T` of the readers | studio 0.15 to 0.25 s, at home 0.25 to 0.4 s; our dry voices 0.10 s |
| chosen | `a15` (45 %), `a11` (25 %) |
| depth | the woman goes 2.5 to 4 dB nearer to the middle; the man goes 0.5 to 1.5 dB *away* from it and comes near the lowest reader: rule (3) can stop the rooms at 11 dB for him |
| wrong words | +0.5 points at 15 dB, +1.0 at 11 dB |
| UTMOS22 / SCOREQ | -0.05 / -0.10: the programs like dry sound |
| loudness | room +0.15 to +0.4 dB |
| cost | under 2 % of one core |
| the owner hears the room in headphones / on a phone | 70 % / 40 % |

## 7. Log
- 11:25 UTC, **a fault of mine in section 3: the level of the room** (M, `scripts/level.py`). The response has energy 1, but its reflections add up at the low frequencies where a voice is strong: on our voices it is 6.1 dB louder (size 0.1) and 4.1 dB louder (0.35) than its energy says. So `a15` was really only **9 dB** under the voice and `a11` 5 dB. That is not the "10 to 15 dB under the voice" of the task. I had seen the depth and the tails of these four, no words and no opinion. **The four settings are now measured against the voice:** size 0.1 and 0.35, 15 and 11 dB under the *voice*: `a21`, `a17`, `b19`, `b15` (the number: response level). `b15` was one of the first four. The three others of the first four stay in the tables as louder controls and may not be chosen. The rules stay.
- Same time, **the tails of real readers are much shorter than I thought** (M, `scripts/tail.py`, 36 readers): 40 ms after the last loud frame the readers are 36 dB down (middle), LJ Speech, the most "roomy", 28 dB. Our dry voices: 33 to 39 dB. The measure sees a room: `T` of our man goes 0.10 (dry), 0.17, 0.23, 0.22, 0.30 s with the first four rooms. So the first sentence "recordings have a room, our voices have none" is **not true for the tail** of the readers in our sets: near microphones, quiet rooms, and for some readers perhaps a program that closes the pauses (I).
