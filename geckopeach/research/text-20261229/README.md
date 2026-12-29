# From text to the sound picture (started 29 December 2026)

Branch `wip/geckospeach-text`. Marks: M measured, R read, I inferred, N not tested. **No person has listened to anything of this folder.**
Reason: the network of man 3 comes near a recording when it hears the sound picture (`../../ci/sound/HEAR.md`: 3.49 -> 1.62 dB, R). So the weak part is the way from text to the sound.
This folder joins two designs of 29 December. Section 1 to 3 were written and pushed before any number of this work.

## 1. The road
text -> rhythm network (exists: g144, learned from Kokoro) -> **network T: picture of the sound** (new) -> network "hear" -> tube and folds.
Kokoro (`am_michael`, Apache-2.0) is a teacher only. No part of Kokoro goes to the page.

| part | choice | reason |
|---|---|---|
| teacher of the sound | only Kokoro `am_michael` | one text gives one sound (no random part, R); any amount of speech; the owner gave him 10 of 10 and permitted learning from him. The same small network learns his picture better than that of a man: 5.4 against 6.4 dB (R, one seed) |
| picture | 40 mel bands, 25 ms, a frame each 10 ms, absolute level, calculated from the finished sound: `raw()` of `hear.py` | the weights of "hear" fit. The inside values of Kokoro are no picture (R) |
| beside the picture | phones, times, pitch, voiced or not, pulse instants, releases, as today | `level` gives a whisper 0.77 dB (R): the picture does not say if there is a voice |
| person | a new person `michael` in "hear", not man 3 | man 3 has no recordings, so no goal exists for him |
| against a mean answer | first one teacher and exact times and pitch; then a cost for the local movement of the picture; judges and flow matching only later | cheap things first |
| how "hear" learns later | half true pictures, half pictures of T on sentences that T did not learn; then both together through the engine | "hear" ignores free noise but follows the errors of a text network (R) |
| control | **"direct"**: the old network without a picture, same speech, same number of steps | the picture adds no information to the text. If "direct" is as good, T is not necessary |

Not in this work: CMU ARCTIC as teacher of T (measured as useless: 3.60 dB), judges, flow matching, learned styles, the page.

## 2. Measures
Goal is always the sound of Kokoro at the same times. `level`, `colour`, `breath`: the functions of `../../ci/sound/measure.py`. Picture: root of the mean square error in dB in speech, and movement (change over 20 ms, spread of ours over spread of the teacher).
Words: Whisper small.en and Parakeet, wrong words in %. **dB can stop a road, but no number here can say that a voice is good. Only the owner's ear does this.**
The listening texts k1 to k6, p1, t1 to t8 are in no training set and choose nothing.

## 3. Steps, limits and forecasts (before any number)
| step | what | forecast (I) | go on | stop |
|---|---|---|---|---|
| 0a | hear-90 unchanged hears Kokoro. Its person and tube are chosen on other sentences (ARCTIC texts said by Kokoro) | `level` 3.0 dB | - | - (he never heard this voice) |
| 0b | the person `michael` learns from true pictures (local, short: under 40 minutes of speech and of time) | 2.1 dB | 1.9 dB or less, breath inside 5 dB | over 2.5 dB: the engine or the pulse instants do not fit this voice. Then T cannot help before this is repaired |
| 0c | clips: Kokoro, our engine from Kokoro's picture (0b, or 0a), man 3 of today with the same rhythm | - | the owner puts "our engine" 3 points of 10 or more over man 3 | he hears a robot here too: the engine is the limit |
| 1 | speech of Kokoro: free sentences (Common Voice, CC0), no text of T20, V or of a listening test | - | pulse instants: 95 % of the voiced periods inside half a semitone of Kokoro's own pitch | under 90 % |
| 2 | T, small, local, 1 to 3 hours of speech | 4.7 dB, movement 0.85 | under 5.0 dB: the long training may start | 5.0 dB or more after the local run: the inputs are wrong |
| 2, long | on GitHub, 10 hours of speech | 3.8 dB, movement 0.88 | 3.7 dB or less and movement 0.90 or more | over 4.5 dB |
| 3 | chain text -> T -> `michael` -> engine | 3.0 dB | 0.2 dB or more better than "direct" with equal steps; words not more than 1 point worse than man 3 with both recognisers | not better than "direct": drop T, train "direct" on Kokoro |

A value between "go on" and "stop" is no decision: more training, and I say so. Nobody changes a limit after the first number of its step; a change gets a date and a reason here.
