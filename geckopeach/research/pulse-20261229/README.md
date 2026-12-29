# The too regular voice (started 29 December 2026, 08:54 UTC)

Branch `wip/geckospeach-pulse`, from `wip/geckospeach-text`. Marks: M measured, R read, I inferred, N not tested. **No person has listened to anything of this folder.**
The voice: `own2` and `chain2` of `../text-20261229/README.md` (text -> pictures of the sound -> 29 slow controls -> physical engine). Largest fault found there: our voice is 2.5 to 3 dB more regular than its teacher Kokoro.

Sections 1 to 3 were written and pushed before any number of this work.

## 1. The question
Which of these makes a person less regular than our voice, and by how much: (a) the period changes from pulse to pulse, (b) the strength changes from pulse to pulse, (c) breath noise and its beat inside the period, (d) slow wander of pitch and level, (e) the start and the end of voicing, (f) creak, (g) the training heard smooth pulse instants.

## 2. Measures (`scripts/regular.py`), one method for all sounds
No pulse instants are used. The period P comes from the sound: the shift at which the sound (80 to 1500 Hz, 64 kHz grid) is most like itself. Only the louder half of the voiced frames counts.

| name | what | says |
|---|---|---|
| `irr` low / mid / high, 1 / 2 / 4 | irregular over regular part, dB, in 0.1-1, 1-3, 3-7 kHz, between sound and the sound 1, 2, 4 periods before. Each band finds its own best shift | noise gives the same number at 1, 2 and 4; a wander or a moving mouth grows |
| `period` 1 / 3 | change of the period against the mean of its two neighbours at a distance of 1 or 3 periods, % (as a standard deviation) | fast change / slow wander |
| `strength` low, high, 1 / 3 | the same for the energy of one period, dB, 80-1500 Hz and 1.5-5 kHz | |
| `beat` mid / high | how strongly the irregular part beats with the period, 0 to 1, and where (part of a period after the loudest moment of the sound) | breath at the pulse, or a flat hiss |
| `edge` start / end | `irr` low in the first and last 50 ms of a voiced part minus the middle, dB | |
| `clear` | share of the frames with sound that have a clear period (r over 0.6) | |
| `creak` | share of the voiced frames that are more like the sound two periods before than one (r + 0.1), or with a period over 14.3 ms | |

**Test of the method first**, on made vowels with known values. It must pass before real sounds are measured: period changes of 0.5, 1 and 2 % come out within +-30 %, strength changes of 0.5 and 1 dB within +-30 %, noise at -20, -14 and -8 dB within 1.5 dB, a flat hiss has `beat` under 0.25 and a full beat over 0.5. A measure that fails is not used, and I say so.

**Sounds:** Kokoro (15 listening texts, 20 dev sentences), bdl and rms (real men, CMU ARCTIC, 20 sentences), our `chain2`, `hear2`, `own2`. A person = the range between Kokoro, bdl and rms.
**Cause:** each of the changes (a) to (e) is put alone into the engine, at the size measured in Kokoro. Its share = how much of the gap in `irr` low and mid goes away.
**Also:** level, colour against Kokoro (`../text-20261229/scripts/drive.py`), words by Whisper small.en and Parakeet, loudness in bands.

Every number of the repair is chosen on the 20 dev sentences. The 15 listening texts choose nothing.

## 3. Forecasts and limits (before any number)
| | forecast (I) | good enough | stop |
|---|---|---|---|
| Kokoro: `period` 1 / `strength` 1 | 0.9 % / 0.5 dB; ours 0.3 % / 0.2 dB | | |
| shares of the gap: period / strength / breath | 40 / 20 / 40 % | the sum of the parts explains 70 % or more | no part explains 20 %: the cause is not in the source; go to the training |
| repair: `irr` low and mid, 1 period, against Kokoro | within 0.5 dB | within 1 dB, and inside the range of the persons | still over 2 dB |
| repair: `period`, `strength`, `beat` | inside the range of the persons | the same | over the largest person: too rough |
| level against Kokoro, chain (now 1.66 dB) | +0.05 dB | not more than +0.10 | over +0.30 |
| words of 202 | the same | not more than 2 more, for each recogniser | 5 more |
| loudness in each of 5 bands | 0.3 dB | 0.5 dB | 1 dB |

If the repair passes the numbers, this does not say that it sounds better. An older test (`docs/geckopeach-source2-20261221.md`, R) made the voice of that time less regular, and one machine judge gave it a lower mark. Only the owner's ear decides.
