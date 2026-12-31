# A small room behind the newest voices (started 31 December 2026, 11:20 UTC)

Branch `wip/geckospeach-room` = `wip/geckospeach-melody` + `wip/geckospeach-regular` + `wip/geckospeach-regular-check`. Base of the page: `people-live-20` of `origin/master`.
Marks: M measured, R read, I inferred, N not tested. **No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

## Results in short (31 December 2026)
1. **The page is ready and not published:** folder `geckopeach/snapshots/people-live-21/` on this branch only; built by `bash scripts/page.sh <empty folder>`. Two choices: "Sound" (in a small room / dry) and "Person" (man, woman; new melody, melody until now). All voices have the two small repairs.
2. **The room did not pass our rules (M).** The page takes the smallest and quietest of four rooms (0.22 s, 15 dB under the voice), because it breaks the fewest rules. The page says so.
   - It costs the woman 1.7 and 1.9 of 100 words in very loud noise (limit 1.0), the man 0.5 and 1.0. In quiet: nothing.
   - **Real recordings have less room than we thought.** After a word the sound falls by 60 dB in 0.08 s (middle of 39 readers; 0.12 s at the 90 % line). Our dry voices: 0.05 to 0.10 s. In this room 0.09 to 0.13 s: at the 90 % line, over it on the first texts, inside it on the second.
   - The woman comes nearer to real women in the depth over 1 kHz (18.5 to 17.5 dB; middle 16.6). The man, already low, goes a little away (7.3 to 7.1 dB; middle 9.6).
3. **The page works (M):** the voice has the same samples dry and in the room; no click at a change while it speaks; loudness within 0.3 dB (also mono and phone filter); silent 0.03 to 0.16 s after Stop; first sound 0.12 to 0.17 s; the room costs 0.5 % of one core and 0.1 MB; same echo in WebKitGTK. On a real iPhone: N.
4. **The four voices are as on people-live-20** (likeness 0.33 or less, bands within 0.13 dB, questions the same); 39 older persons have the same samples.
5. **New finding about the melody (M):** in very loud noise the new melody costs 6 to 8 of 100 words on these sentences; before we had measured 4.
6. The programs that give opinions do not agree about the room (section 7). **Only the owner's ear can decide.** Four short pairs of clips: `pairs/`; the key is in another folder, `key-do-not-open/`.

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
- 11:30 UTC, **the choice: no room passes; `a21` breaks the fewest rules** (M, 20 texts, two noises of the engine, all numbers `data/choice.txt`). Middle of the four voices; in brackets: distance from the middle of the readers in their standard deviations.

| | readers: 10 % / middle / 90 % | dry | **a21** (0.22 s, 15 dB under) | a17 (0.22 s, 11 dB) | b19 (0.32 s, 15 dB) | b15 (0.32 s, 11 dB) |
|---|---|---|---|---|---|---|
| woman, depth 1 to 2.5 kHz, dB | 12.9 / 16.8 / 19.8 | 19.1 (+0.9) | **17.9 (+0.4)** | 17.0 (+0.1) | 15.9 (-0.3) | 14.4 (-0.9) |
| woman, depth 2.5 to 5 kHz | 6.9 / 10.2 / 12.9 | 11.8 (+0.7) | **11.1 (+0.4)** | 10.5 (+0.1) | 10.1 (0.0) | 8.9 (-0.5) |
| man, depth 1 to 2.5 kHz | 7.4 / 9.3 / 11.7 | 7.4 (-1.1) | 7.05 (-1.3) | 6.7 (-1.5) | 6.5 (-1.6) | **5.7: under all 56 men** |
| man, period to period, % | 0.45 / 0.53 / 0.71 | 0.63 | 0.67 | 0.71 | 0.72 | 0.80 |
| time of the tail `T`, s (new melody: man, woman) | 0.05 / 0.08 / 0.12 | 0.09, 0.07 | 0.12, 0.12 | 0.15, 0.15 | 0.15, 0.16 | 0.21, 0.25 |
| level after 80 ms, dB (the same) | -45 / -44 / -40 | -43, -44 | -39, -41 | -37, -38 | -35, -34 | -32, -31 |
| mean distance of all, SD | | **0.59** | 0.99 | 1.36 | 1.67 | 2.51 |

  (Woman, man: melody until now; the new melody gives the same picture.)
  **Read:** (1) *All four rooms leave a longer tail than 90 % of the readers* (rule 2: broken by all). `a21` is just over the line; it is about as roomy as the most roomy reader. (2) *For the woman the room does what we hoped:* her depth goes to the middle of real women. (3) *For the man it goes the wrong way:* he was already less regular than nearly all men. (4) Over all, the dry voices are nearer to the recordings than any room. My forecast (0.15 to 0.4 s for the readers) was wrong.
  **Decision, before any word or opinion:** the page takes `a21`, size 0.1, and says that it did not pass. The words of the three louder rooms are not measured: they break more rules already. A limit of the method (I): a listener with a loudspeaker or headphones hears "a person in front of me", and not "a file from a studio"; so recordings may be the wrong goal. Only the ear can say this.
- 11:50 UTC, **new sentences, the part without judges** (M, 24 sentences, noises 21 and 22; `data/final.txt`). The tail of `a21` is now inside the 90 % line for all four voices (`T` 0.09 to 0.11 s, line 0.12; level after 80 ms -41 to -42 dB, line -40); on the choice texts it was just over it. So it lies *at* the line. Depth at 1 to 2.5 kHz: woman 18.5 -> 17.5 and 18.7 -> 17.6 dB (middle of the readers 16.6), man 7.3 -> 7.1 and 8.1 -> 7.7 (middle 9.6, least 6.5): rule (3) holds. Mean distance from the middle: woman 0.62 dry, 0.67 room; man 0.51 dry, 0.82 room.
- Same time, **the page** (M, `room-check.mjs`, `page-check.mjs`: all passed). The voice has the same samples with the room, without it, and with five changes while it speaks (0 of 164,704 other). The echo is the voice through the response and nothing else (fault under 1e-7), 15.8 dB under the voice. Dry: the echo is exactly zero. Loudness room against dry +0.30 dB; phone filter +0.30; mono +0.28; mono phone +0.27. Highest sample 0.48. After Stop all is under -60 dB in 58 to 130 ms (eight places). First sound 121 to 161 ms. Cost of the room 0.5 % of one core, 0.03 % when dry; memory: two channels of 12,146 numbers (0.1 MB). One audio context, made in the press; no biquad filter at all. Mono sum: the echo is 2.8 dB weaker against the voice, it does not go away.
- Same time, `a11y-check.mjs`: axe 0 faults, no text cut at 200 %. It says FAIL for two own points, "targets of 48 px" (it measures the radio circle; the label is 48 px high) and the order of the Tab key (it does not know groups of radio buttons). `people-live-20` has the same two.
- Same time, **the four persons** (M, `pl21.sh` measures): likeness to the nearest of the ten readers, highest of three models: man 0.27 and 0.28, woman 0.32 and 0.33 (new melody: 8 of 200 draws over 0.35; people-live-20 3 of 200). Bands to 14 kHz within 0.13 dB of people-live-20. Yes-or-no questions that go up: 8, 8, 6, 6 of 10, as before. Statements that go up: 0, 1, 1, 1 of 10 (people-live-20: 0, 1, 0, 3). Older persons: 39 persons, 110 comparisons, 0 other samples. 396 sounds at five sample rates, speeds 0.6 to 1.6, pitch 0.7 to 1.5: all finite.
- 12:20 UTC, **words in noise, new sentences, three of the four voices** (M, 24 sentences, two noises of the engine, 0 dB, five recognisers, `data/words.json`; two standard errors = twice the number in brackets). Room minus dry: man new melody +0.5 (1.0), man melody until now +1.0 (0.7), **woman new melody +1.9 (0.7): over the limit of 1.0, so rule (1) is broken.** In quiet: no change (0.0, 0.0, -0.1). *A step of the plan that I did not do:* the words of the rooms on the 20 choice sentences; I stopped that run when all rooms had already failed rule (2), because the machine was shared.
- 12:45 UTC, **words, all four voices** (M). Room minus dry: man new melody +0.5 (1.0), man +1.0 (0.7), woman new melody **+1.9 (0.7)**, woman **+1.7 (0.8)**. The man passes (at the limit), the woman does not. In quiet -0.2 to 0.0.
  **By the way, the new melody costs more words than we knew:** on these 24 sentences +7.9 (2.3) for the man and +6.0 (2.3) for the woman, dry; `reader-melody-20261231` had +3.7 (1.4) and +3.7 (1.0) on 26 others. In quiet no difference.
- Same time, 12 easy sentences in the room, in quiet, Whisper small.en: 48 of 48 right (four voices).
- Same time, **WebKitGTK 2.52 (Linux; the family of Safari, NOT iOS)** (M, `scripts/webkit.mjs`): the echo is the same as in Chromium (16.29 dB under a buzz), dry exactly zero; on the page Say, the change while it speaks, and Stop work; no errors. On a real iPhone: N.
- 13:31 UTC, **opinion programs, room minus dry** (M, 24 sentences, two noises of the engine; standard error over the sentences; `data/opinion.json`). They do not choose.

| | UTMOS22 | NISQA-TTS | DNSMOS P.808 |
|---|---|---|---|
| man, melody until now | +0.041 (0.007) | +0.199 (0.034) | -0.005 (0.016) |
| man, new melody | +0.053 (0.009) | +0.138 (0.032) | +0.002 (0.009) |
| woman, melody until now | +0.068 (0.010) | -0.103 (0.031) | +0.026 (0.016) |
| woman, new melody | +0.066 (0.009) | -0.040 (0.028) | +0.001 (0.014) |

  UTMOS22 likes the room a very little for all four; NISQA likes it for the man and not for the woman (the opposite of the depth between the harmonics); DNSMOS sees nothing. My forecast (-0.05 for UTMOS22) was wrong. **SCOREQ and DistillMOS: N**; the machine was in use by others for a long time, and these numbers choose nothing. To do it: `python3 ../learned-correction-20261230/scripts/judges2.py`.
- **Left for later (N):** a real iPhone; a still quieter room (18 to 20 dB under the voice), which would lie nearer to the recordings (I); the owner's ear.
