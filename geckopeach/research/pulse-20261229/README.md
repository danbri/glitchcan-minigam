# The too regular voice (started 29 December 2026, 08:54 UTC)

Branch `wip/geckospeach-pulse`, from `wip/geckospeach-text`. Marks: M measured, R read, I inferred, N not tested. **No person has listened to anything of this folder.**
The voice: `own2` and `chain2` of `../text-20261229/README.md` (text -> pictures of the sound -> 29 slow controls -> physical engine). Largest fault found there: our voice is 2.5 to 3 dB more regular than its teacher Kokoro.

**State, 10:20 UTC. Clips before and after: `clips/<text>-own2.mp3` (before) and `clips/<text>-own3.mp3` (after); section 8.** **Repaired: the breath now beats with the pulses, and the pulses change from one to the next as in a person, more when the voice is weak. Not repaired: against Kokoro the voice is still 2.7 dB too regular under 1 kHz (before 3.9), which is over my own stop limit; against two real men it is inside their range. **Independent check: section 10. At equal loudness the period changes of `own3` are larger than those of persons from -4 to -12 dB; a softer rule is in `clips/<text>-own3soft.mp3`.** Words are the same. Distance to Kokoro 0.09 dB larger with pulses by rule, 0.30 dB larger with his recorded pulses (at the stop limit). No person has listened.**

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

## 4. The method works (M, `data/method-test.json`)
Made vowels, four of 6 s for each value, moving pitch and formants:

| known | measured |
|---|---|
| period changes 0 / 0.5 / 1 / 2 % | 0.10 / 0.50 / 0.96 / 1.87 |
| strength changes 0 / 0.5 / 1 dB | under 1.5 kHz 0.15 / 0.43 / 0.82; over it 0.20 / 0.54 / 1.06 |
| noise -20 / -14 / -8 dB | -18.2 / -14.1 / -8.8 |
| flat hiss / full beat (1-3 kHz) | 0.11 / 0.58 |

All limits are kept but one: the noise of -20 dB comes out 1.8 dB too high (limit 1.5), because the vowel itself moves. **Also: a random period change of 1 % alone gives the same number as noise of -14 dB** (0.1 to 1 kHz). So "irregular" does not mean "breath".
The first form of the period measure gave only half of the known value; I changed it before any real sound was measured.
`edge` and `creak` were not tested on made sounds.

## 5. What a person does and our voice does not (M, `data/people.json`)
Kokoro, chain2: 20 dev sentences. bdl, rms: 20 ARCTIC sentences. Pulses of chain2 by rule, as a page has them.

| | Kokoro | bdl | rms | chain2 | own2 (15 texts) |
|---|---|---|---|---|---|
| `irr` low, 1 period, dB | -10.7 | -12.2 | -13.6 | -13.2 | -14.7 |
| `irr` mid | +1.3 | -1.7 | -1.4 | -0.1 | -1.1 |
| `irr` high | +3.4 | +0.2 | +1.6 | **+5.6** | +5.8 |
| `period` 1 / 3, % | 1.03 / 2.1 | 0.57 / 1.4 | 0.50 / 1.5 | **0.29** / 1.5 | 0.24 / **0.9** |
| `strength` low / high, 1 period, dB | 0.39 / 1.2 | 0.27 / 0.9 | 0.18 / 0.8 | 0.20 / 1.0 | 0.20 / 1.1 |
| `beat` mid / high | 0.50 / 0.80 | 0.64 / 1.0 | 0.82 / 1.3 | 0.45 / **0.10** | 0.39 / 0.09 |
| `clear` | 0.74 | 0.72 | 0.75 | **0.88** | 0.91 |
| `creak` | 0.04 | 0.03 | 0.04 | **0.00** | 0.00 |

**The change of the period depends on the loudness of the voice.** % for all voiced frames, dB under the loud part of the sentence:

| | over -4 | -4 to -8 | -8 to -12 | -12 to -16 | -16 to -22 |
|---|---|---|---|---|---|
| Kokoro | 0.96 | 1.6 | 2.2 | 2.8 | 3.5 |
| bdl | 0.61 | 1.1 | 2.0 | 2.7 | 5.8 |
| rms | 0.53 | 1.1 | 2.3 | 5.3 | 5.7 |
| chain2 | 0.30 | 0.4 | 0.5 | 0.7 | 0.9 |

In weak vowels (-16 to -22 dB) the persons have a clear period in 20 to 27 % of the frames, chain2 in 88 %. In loud vowels the four voices are near each other (-10 to -15 dB). So the fault is in the weak voice: ends, starts, unstressed vowels.

**Kokoro is not a good goal below 1 kHz.** At equal loudness he is up to 4 dB less regular than the two real men in the bands from 0.2 to 1 kHz (only in the weakest voice is one of them equal) (`scripts/sub.py`). A part of "2.5 to 3 dB too regular" is his own way of speaking (a network, not folds). The two men are the better goal there.

## 6. The cause
| | what I found | size |
|---|---|---|
| (a) period | **yes, first cause below 3 kHz**: ours has no change from pulse to pulse. White change of 1 %: 0.45 of the 2.5 dB. With the rule "more when weak": 0.7 dB, and up to 2.7 dB in weak voice | 18 %; 28 % |
| (b) strength | small: 0.5 dB more gives 0.2 dB. Ours is already near the men | 7 % |
| (c) breath | **yes, but the other way round than I thought: not too little breath, but a flat hiss.** Over 3 kHz our voice is 2 to 5 dB LESS regular than a person and has no beat (0.10 against 0.8 to 1.3) | all of the fault over 3 kHz |
| (d) slow wander | not with Kokoro's pitch; yes in `own2` (0.9 % against 1.4 to 2.1): the melody of g144 is too smooth | |
| (e) starts and ends | they are weak voice: the same rule. Not a separate cause | |
| (f) creak | we have none; persons 3 to 4 % of the voiced frames | small |
| (g) training | the goal is a distance to ONE recording with its own chance. Noise or changes at other moments make this distance larger, so the network learns none (I). Its two lowest breath bands (about 0.2 and 0.8 kHz) are at -48 and -60 dB (M). The instants were smooth on purpose (R) | not tested alone |

Two faults of the engine make the flat hiss (M):
1. The gate "breath beats with the pulse" is only full for pulses over ln strength -1.6. This voice has -1.6 only at its loudest and -2.4 in the usual loud vowels: 56 % of the breath stays flat.
2. The stored pulse curves end at harmonic 24 (2.7 kHz), and the LF part does not close. Over 3 kHz there is no regular sound: also with all noises off, only the noise floor is left there (+3.8 dB). This is repair 2 of `wip/geckospeach-folds-engine`. The hiss of the mouth also has no beat in vowels.

**Forecast against result:** I expected period / strength / breath at 40 / 20 / 40 %. Found for 0.1 to 1 kHz against Kokoro: 28 / 7 / 0 %. The sum is under 70 %, so by section 3 the difference to Kokoro is **not** explained. Against the two men it is explained, but for up to 3 dB in the weakest voice at 0.2 to 1 kHz.

## 7. The repair: rules in the engine (`scripts/rule.py`, `data/rule.json`)
No network, no recording. A pulse comes at most 3.5 ms early or late (M, one test of 400 pulses).
- **Pulses** (`src/uneven.js` for the page, the same numbers, tested against Python: difference under 1e-15): period changes of 0.55 % in loud voice, ten times as much for 13 dB less, at most 6 %; strength 0.1 dB, with the same rule; from own text also a slow change of 1 %. A weaker pulse also gets the darker form that the engine knows for it.
- **Breath** (`net3.py`, `px`): the measured beat of a man (`src/folds.js`) x 1.6, full from 10 dB under the loud voice; the hiss of the mouth beats too where there is voice; the breath bands `n3` and `hf` 2 dB lower.
- **Corner** (repair 2 of the folds branch), size 1.3, placed for this voice (0.056 of the period). The LF part stays: this voice learned with it.
- One pulse after the other, so it works in real time. In the page: `uneven.js` is there but **not connected** (this voice is not in the page), and the breath and the corner exist there only as `src/folds.js` of the other branch, with other sizes.

All numbers chosen on the 20 dev sentences, by hand, in 7 rounds (`data/parts*.json`).
Tried and not taken: stronger rules (`weak` 10, `most` 8: period 3.7 % at -10 dB, over each person, and level +0.11 dB); corner 2 (level +0.24 dB); breath under 1 kHz +25 dB (no effect).

## 8. Before and after (M, 15 listening texts, `data/final.json`, `levels.json`, `words.json`, `utmos.json`)
**Clips** (`clips/`, same times, -23 LUFS, 96 kbit/s): `<text>-own2.mp3` before, `<text>-own3.mp3` after = text to speech, no Kokoro in the path. `-own3breath` = only the breath and the corner; `-own3pulse` = only the pulses. `-chain2` before, `-chain3` after = times and pitch of Kokoro, pulses by rule. **`chain2` here is not the `chain2` of the text folder** (that one has the pulses of his recording). Made by `scripts/clips2.py`.

| | own2 | own3 | chain2 | chain3 | Kokoro | persons (section 5) |
|---|---|---|---|---|---|---|
| `irr` low, 1 period, dB | -14.7 | **-13.5** | -14.0 | -13.2 | -10.8 | -13.6 to -10.7 |
| `irr` mid | -1.1 | **-0.3** | -0.3 | +0.2 | +1.3 | -1.7 to +1.3 |
| `irr` high | +5.8 | **+3.6** | +5.5 | +3.7 | +3.5 | +0.2 to +3.4 |
| `period` 1, % | 0.24 | **0.92** | 0.27 | 0.81 | 1.05 | 0.50 to 1.03 |
| `period` 3, % | 0.9 | **1.6** | 1.3 | 1.7 | 2.0 | 1.4 to 2.1 |
| `strength` low, 1 period, dB | 0.20 | 0.29 | 0.20 | 0.28 | 0.37 | 0.18 to 0.39 |
| `beat` mid / high | 0.39 / 0.09 | **0.61 / 0.80** | 0.44 / 0.12 | 0.63 / 0.81 | 0.52 / 0.82 | 0.50-0.82 / 0.80-1.3 |
| `clear` | 0.90 | 0.87 | 0.87 | 0.84 | 0.72 | 0.72 to 0.75 |
| `creak` | 0.00 | 0.01 | 0.00 | 0.02 | 0.02 | 0.03 to 0.04 |
| start of voicing less regular than the middle by, dB | 3.1 | **1.5** | 3.0 | 1.9 | 3.1 | 3.1 (Kokoro) |
| wrong words of 202, Whisper / Parakeet | 1 / 2 | 1 / 1 | 2 / 1 | 2 / 1 | - | |
| UTMOS22 (a machine; decides nothing) | 4.05 | 4.05 | 4.09 | 4.14 | 4.31 | |

In weak voice (`scripts/weak.py`, `own2` -> `own3`, Kokoro): period change at -8 to -12 dB 0.41 -> 2.5 % (2.2); at -12 to -16 dB 0.59 -> 3.6 % (3.0). Loudness in each of the 5 bands: 0.1 dB.

**Distance to Kokoro, dB** (mean of three random seeds; one seed moves it by up to 0.15):

| | before | after | breath and corner alone | pulses alone |
|---|---|---|---|---|
| pulses by rule (as from text) | 2.14 +-0.12 | 2.23 | 2.20 | 2.16 |
| pulses of his recording | 1.66 +-0.11 | **1.96** | 1.76 | 1.89 |

With his recorded pulses the rule puts a second chance on top of his own. Do not use the pulse rule there.

**Against my limits:**
| | result | |
|---|---|---|
| `irr` low and mid within 1 dB of Kokoro | 2.7 and 1.6 dB (`own3`) | **not reached; low is over the stop limit of 2 dB** |
| `irr` low and mid inside the persons | yes (low: 0.1 dB from the edge) | reached |
| `period`, `strength`, `beat` inside the persons | yes (`beat` high: at the lowest person) | reached |
| level +0.10 dB | +0.09 by rule; +0.30 with recorded pulses (the 1.66 of the limit) | **reached by rule; not with recorded pulses** |
| words, loudness in bands | 0 more; 0.1 dB | reached |

I did not make the rule stronger to reach Kokoro under 1 kHz: then the period changes are larger than in each person (section 7).

**Not good:**
- The voice is still too clear in weak vowels at 0.2 to 1 kHz. The breath bands there are nearly dead in this network.
- The start of a voiced part (first 50 ms) did not become less regular (about -12 dB before and after; Kokoro about -8), but the middle did. So the starts are still too clean (I, from the table).
- UTMOS22 gives the breath +0.06 +-0.02 (14 of 15 clips) and the pulses -0.05 +-0.02 (4 of 15); together 0.01 +-0.03. So the pulses may sound rough: compare `own3breath` with `own3`.
- The rule was chosen by hand on 20 sentences of one voice. Another voice needs another `loud` and corner.

**What the owner should hear first:** `own2`, `own3breath`, `own3soft`, `own3` of the same text, for example `clips/t5-*.mp3` and `clips/k1-*.mp3`.

## 9. Is a new training of `hear2` necessary? Not before the owner has heard the clips.
The rules work without it. It can win back most of what the breath and the corner cost (0.06 dB on the listening texts, 0.15 on the dev sentences). It cannot learn the pulses: a distance to one recording always punishes chance (I).
Prepared, not started: arm `beat` of `ci/text.sh` (as `hear`, start `nets/hear2-48min.pkl`, engine with the breath that beats and the corner; `voice.py --engine data/rule.json`; the finished network then always speaks with them) and `ci-jobs.patch` (two jobs, started by hand only).
- **Cost:** free GitHub runners, two runs of up to 4 hours, no paid compute.
- **Stop rule (before any number of a run):** after the one part, both runs over 2.04 dB on the 20 dev sentences with pulses by rule (= today without the repair): stop. Both 1.98 or less: blind listening test against `own3`.
- **Not tested:** the whole job on a runner. Tested: the patch applies; the training and the reading of its network run here.
**A short test here (M, one seed, 371 sentences of Kokoro, 24 minutes of speech; distance to Kokoro on the 20 dev sentences, pulses by rule without random changes):**
| network | engine of before | with the breath and the corner |
|---|---|---|
| `hear2` (today) | 2.04 | 2.19 |
| 620 more steps with the new engine (13 minutes) | 2.14 | **2.08** |
| 700 to 800 more steps with the old engine (control) | 2.06 | 2.21 |

So the training wins back 0.11 of the 0.15 dB, and the control does not. **But it also starts to undo the repair:** with the full rule on the 15 texts `beat` high falls from 0.80 to 0.71 (persons 0.80 or more) and `irr` high rises from 3.6 to 4.5 dB. `irr` low and mid stay (-13.2, +0.1). This fits the cause (g): the goal pulls to a flat hiss. The spectral loss on the dev sentences moved from 3.39 to 3.33 in 200 steps and then not more, so 4 hours will possibly win little (I).
**Added to the stop rule for this reason:** with the full rule, `beat` high on the 15 texts under 0.71 (`scripts/regular.py`): stop, also when the level is good. The runner does not measure this; do it by hand with `ema.pkl`.
I made no clips of this network for the page, and it is not kept (13 minutes repeat it).

**Off = before (M):** without the repair the changed engine gives the same samples as that of `wip/geckospeach-text` (two texts, largest difference 0).

**Not tested:** any person's ear; a phone; the rule in the page; other voices; a loss on irregular energy; true instants in the training; the effect of each cause on the ear.

## 10. Independent check (29 December, 10:45 to 11:10 UTC; another agent; no person has listened)
Scripts: `check/`. All values M if not marked.

**Correct:**
- The limits (08:55, `8a9cd7852`) were pushed before the first number (09:08); sections 1 to 3 were not changed later.
- All 90 clips are what their names say: made again, each mp3 fits its own new sound best (over 20 dB; next name lower). `own2` is the `own2` of the text folder. All -23.0 LUFS, same length.
- The period measure is not misled by noise or by a weak voice: a made vowel without changes that goes down by 22 dB gives 0.1 %, with breath at -8 dB 0.6 %, at -4 dB 1.1 %; persons have 2 to 5 % there.
- A second method (Praat pulses; envelope of 3 to 7 kHz; `check/second.py`) finds the same two faults. Movement of the envelope with the pitch, loud voice: bdl 1.33, rms 1.53, Kokoro 1.05, `own2` 0.38, `own3` 1.02. The beat alone gives 0.80 and the corner alone 0.58 (dev; without them 0.43): both are necessary.
- Words: `own3` with 3 random seeds: Whisper 1, 1, 1; Parakeet 1, 1, 2 (`own2` 1 and 2). Level again 2.14 -> 2.22 dB (seed 1).
- No clicks: the largest burst of 2 ms over 2.5 kHz is 18 dB in `own3`, 21 in `own2`, 29 in Kokoro.

**Not correct, or too good:**
1. **"Period inside the persons" is true only for the mean of the loud half. At equal loudness `own3` is over each person from -4 to -12 dB:**

| change of the period, %, second method (method of section 2) | over -4 | -4 to -8 | -8 to -12 | -12 to -16 |
|---|---|---|---|---|
| bdl | 0.53 (0.61) | 0.96 (1.05) | 1.72 (2.03) | 2.6 (2.7) |
| rms | 0.49 (0.53) | 0.89 (1.08) | 1.66 (2.30) | 4.4 (5.3) |
| Kokoro | 0.94 (1.13) | 1.05 (1.27) | 1.42 (2.16) | 1.9 (3.0) |
| `own3` (`weak` 13) | 0.78 (0.82) | **1.41 (1.47)** | **2.79 (2.49)** | 3.7 (3.6) |
| `own3soft` (`weak` 20) | 0.71 (0.74) | 0.99 (1.04) | 1.87 (1.84) | 3.1 (2.8) |

`own3soft` is new: 15 clips. The value 20 was chosen on the dev sentences. Its price: `irr` low -14.1 dB, not -13.5 (`own2` -14.7). UTMOS22 against `own3breath`: `own3` -0.056 (lower in 14 of 15; other seeds -0.054, -0.041), `own3soft` -0.020 (11 of 15). Words 1 and 1. So about half of the gain under 1 kHz came from changes that are larger than in a person. `rule.json` stays at 13 until the owner has heard both.
2. **"Against the two men it is explained" (section 6) is too strong.** At equal loudness `own3` is still 1.3 to 2.7 dB more regular than both men (0.1 to 1 kHz) from -4 to -12 dB: -12.6 against -9.9 and -10.4; -9.9 against -7.9 and -8.6. Something else is absent there; probably breath under 1 kHz and changes of the shape (I).
3. The test of `beat` was only for 1 to 3 kHz. Over 3 kHz a flat hiss of -14 dB on a made vowel reads 0.71 (limit 0.25), because the vowel itself is still in the rest; from -8 dB on 0.3. The result stands because of the second method. `beat` goes from 0 to 2, not 1.
4. **Fault in a lower voice, repaired.** 8 semitones lower the network makes all pulses 6 to 11 dB weaker; the rule took this for a weak voice and changed the period by 1.46 % in loud vowels and 3.9 % at -8 to -12 dB (persons at most 0.94 and 1.7). New number `pitch` (what the reader asks for) in `rule.py`, `rule.json`, `src/uneven.js`: now 0.84 and 2.1 %. With pitch 1 the samples are the same (difference 0), so no clip changed.

**Extreme pitch and speed** (5 texts; 73, 116, 196 Hz; speed 0.6, 1, 1.7; before the repair of 4): bands within 0.3 dB, bursts at most 2.7 dB larger than before (slow; none over the 29 dB of Kokoro), all samples finite, pulses never change their order. HNR over -8 dB 0.3 to 2.3 dB lower; from -8 to -12 dB up to 2.9 lower, low and slow 4.6 (after the repair of 4: 2.0). So not hoarse by these numbers; the ear decides. Words before -> after, of 54, Whisper / Parakeet: fast 3 -> 3 / 3 -> 2; high and fast 10 -> 10 / 8 -> 8 (already bad before); all others 0 or 1.

**Not checked:** a person's ear; the training (section 9, one seed); the causes (d), (f), (g) alone; the page.
