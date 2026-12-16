# Geckopeach: coda /d/ and /b/ in clusters (2026-12-16)

Goal (owner: intelligibility first): fewer word errors from coda /d/ (deleted, or heard as N) and from /b/ in onset
clusters, with no loss elsewhere. Starting point: the voiced-stop record
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-stops2-20261216.md): both-judge voiced-stop
errors on 50 Harvard sentences, woman B/D/G 5/6/3, man 1/5/1.
Data, scripts, transcripts and clips: `geckopeach/research/coda-d-20261216/`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/coda-d-20261216/README.md).
Lesson: the geckopeach skill, "Coda /d/ and /b/ after a nasal".

## 1. Which words fail

The base transcripts (50 sentences, four judges, clean and telephone) show that the failing /b/ and /d/ words are
mostly AFTER A NASAL, not in clusters as such:

| word (sentence) | context | heard as (base) |
|---|---|---|
| broke ("The soft cushion broke...") | /n b r/ | "rode", "wrote", "ruled" (both voices, all judges) |
| books ("...the seven books at once") | /n b uh/ | "whoops", "whips", "hooks", "mooks", "wooks" |
| boards ("...for making boards") | /ng b/ | "words", "modes" |
| bonds ("...sold fifty bonds") | /n d z/ | "bons", "bans", "barns", "buns" |
| stunned ("...stunned the young boy") | /n d dh/ | "stun the", "stunt" |
| crooked, oiled, rod, road | after a vowel or /l/ | "crook and", "oil", "rub", "robe" (fewer judges) |

## 2. Measurements against CMU ARCTIC (150 sentences per speaker)

References: CMU ARCTIC bdl (man) and slt (woman), 150 sentences each, PocketSphinx phone times with our phones
(`cref.py`). Engine renders of the same texts (`arc.sh`). Tool: `meas.py` (this folder). Tables: `meas-nd.txt`,
`meas-bon.txt`.

### 2.1 /b d g/ after a nasal: the closure is a nasal

Level in the middle half of the stop closure, dB re the middle of the nasal before it (0.06-2 kHz):

| stop, context | bdl | engine man | slt | engine woman |
|---|---|---|---|---|
| D after nasal, word-final (n 53-64) | -4.1 | -0.2 | -1.9 | 0.0 |
| D after nasal, word-medial (n 16) | -6.9 | -0.1 | -2.3 | +0.7 |
| B after nasal (n 4-6) | -8.9 | -0.2 | -5.2 | +0.2 |
| G after nasal (n 8-9) | -7.0 | -0.6 | -2.7 | +0.8 |
| D after a vowel, word-final (n 77-81), for comparison | -11.4 | -10.8 | -8.3 | -6.0 |

In 0.4-2 kHz the real closures after a nasal are 7-16 dB (bdl) and 3-8 dB (slt) under the nasal; the engine's 1-2 dB.
Cause (trace of "cushion broke", man): the velum starts to close `velumLead` 30 ms before the nasal ends, towards 0,
at `OMEGA.velum` 26 rad/s (critically damped). The port was 0.36 cm^2 at the start of the /b/ closure and still
0.07 cm^2 at its release. So the stop closure was a nasal murmur, the oral pressure stayed at 0.01-0.10 of lung
pressure, and the release had a weak burst: /nb/ was heard as /m/ or as nothing ("rode" for "broke"), /nd/ as /n/.

### 2.2 /b/ release before /r/ and rounded vowels: too slow

Time from the release (largest 1-8 kHz rise) until the 0.3-3 kHz level is within 6 dB of the next vowel's, ms
(median; word-initial /b/):

| next sound | bdl | engine man | slt | engine woman |
|---|---|---|---|---|
| /r/ (n 4-5) | 15 | 38 | 10.5 | 42.5 |
| rounded vowel (n 4-5) | 9 | 24 | 9 | 14.5 |
| other vowel (n 43-44) | 9 | 15 | 8 | 9 |
| /l/ (n 6) | 30 | 17.5 | 10.5 | 13 |

Cause: a critically damped articulator opens at a speed proportional to its target. From the closure (lips at 0,
target -0.35 cm^2) to a rounded target of 0.4-0.8 cm^2 the lip area grew at about 5-10 cm^2/s; to an open vowel at
40-60 cm^2/s. Also, before /r/ the /r/'s own lip target (0.6 cm^2, from its gesture lead) opened the /b/ closure
20 ms before the release command, slowly. A slow labial opening is the cue of /w/ (the "/w/ release" work found the
same cue the other way round): "books" was heard as "whoops", "broke" as "rode".

## 3. Knobs (all off by default)

| knob | file | what it does |
|---|---|---|
| `velumShut` (0) | phonemes.js CONS_KNOBS | velum target before an obstruent that follows a nasal; negative = overshoot, so the port closes sooner (the state stops at 0) |
| `velumShutOn` (0) | phonemes.js | which obstruents get it: 0 all, 1 stops, 2 voiced stops /b d g/ |
| `velumShutFunc` (1) | phonemes.js | 0: not when the stop ends a function word ("and", where /d/ is elided before a consonant) |
| `velumShutLead` (0.03) | phonemes.js | s before the nasal's end at which that shut starts (negative: after the nasal's end) |
| `nasStopRel` (1) | phonemes.js | release noise and transient factor of a voiced stop after such a nasal |
| `labRelAp` (0), `labRelDur` (0.015), `labRelOn` (0) | planner.js GESTURE_KNOBS | /p b/ release before a rounded vowel, /r/ or /l/: the lips first go towards labRelAp cm^2 for labRelDur s, then to the next sound's target; before /r/ the /r/ lip target waits for the release |

## 4. Candidates and the four-judge rule (50 sentences)

Mean of the 8 cells (4 judges x clean, telephone), WER points; "pass" = no cell worse by more than 2 SE. UTMOS22 change
with paired SE. Tables: `<name>-vs-base-50.txt`.

| name | knobs | man mean | man UTMOS22 | woman mean | woman UTMOS22 | result |
|---|---|---|---|---|---|---|
| V | velumShut -1.5 (all obstruents) | +0.73 | (not run) | +1.69 FAIL (Moonshine clean +2.8 ± 1.2) | (not run) | worse |
| L | labRelAp 2, labRelDur 0.025 | +0.54 | -0.008 ± 0.004 | +0.73 | +0.006 | worse ("books" heard as "box", "booth" as "both") |
| L15 | labRelAp 1.5, labRelDur 0.015 | -0.03 | +0.001 ± 0.004 | +0.25 | +0.004 | no gain |
| V2 | V, voiced stops only | +0.16 | -0.013 ± 0.005 DROP | +0.92 | -0.026 ± 0.006 DROP | fail |
| V3 | V2, not function words | **-0.51** | -0.010 ± 0.005 DROP | +0.29 | -0.021 ± 0.006 DROP | fail (UTMOS22) |
| VL3 | V3 + L15 | -0.22 | -0.010 ± 0.006 | +0.45 | -0.015 ± 0.007 DROP | weak |
| M1 (= S5) | V3 with velumShutLead -0.01, nasStopRel 0.3 | **-0.45** | -0.002 ± 0.004 | (UTMOS22 -0.009 ± 0.004, -2.3 SE: not judged) | | **pass**, man |
| W1 | V3 with velumShutLead -0.02, nasStopRel 0.3 | | | **-0.10** | -0.003 ± 0.003 | **pass**, woman |
| M2 (= S6) | V3 with nasStopRel 0.3 | -0.19 (Parakeet, Moonshine only) | -0.007 ± 0.005 | (UTMOS22 -2.9 SE) | | weaker than M1 |

M1, man, per cell: Whisper -0.5 ± 0.3 / -1.0 ± 0.6, Parakeet 0.0 / -0.5 ± 0.3, Moonshine -0.5 ± 0.3 / -0.3 ± 0.3,
HuBERT -0.3 ± 0.6 / -0.5 ± 0.4 (clean / telephone). No cell is worse.

UTMOS22 screen (render + UTMOS22 only, change in SE): `screen-utmos.txt`. Shutting the port faithfully (velumShutLead
0.03, nasStopRel 1) always cost UTMOS22 by 2-4 SE; per sentence, the loss sits on the /nd/, /nb/ words ("stunned the",
"turned on", "bonds", "background", "swan dive"). The engine's /d/ release is 13-27 dB stronger (rise 1-8 kHz) than
ARCTIC's; after a nasal that was masked by the open port; with the port shut it is a loud click. M1 starts the shut
10 ms after the nasal's end (closure re nasal -0.4 dB for /d/, -1.8 for /b/, -2.6 for /g/, bdl -4 to -9) and weakens
that release to 0.3: UTMOS22 is kept and the words are heard.

## 5. 150-sentence confirmation (man, M1)

`M1-vs-base-150.txt`. Base: research/stops2-20261216/runs150/L-mbase (master; same man code).

| judge | clean | telephone |
|---|---|---|
| Whisper small.en | 15.4 -> 14.9 (-0.4 ± 0.3) | 19.6 -> 20.2 (+0.5 ± 0.5) |
| Parakeet-TDT | 7.9 -> 7.8 (-0.1 ± 0.3) | 10.9 -> 11.0 (+0.1 ± 0.2) |
| Moonshine base | 23.7 -> 23.1 (-0.7 ± 0.4) | 30.5 -> 30.7 (+0.3 ± 0.4) |
| HuBERT large | 22.9 -> 22.7 (-0.2 ± 0.3) | 26.4 -> 26.3 (-0.1 ± 0.1) |

Mean -0.07, no cell worse by 2 SE, UTMOS22 3.613 -> 3.613 (+0.000 ± 0.002): pass. The gain is small on 150
sentences (the 50-sentence set has more /nb nd/ words that failed); the change is kept for its measured physical
reason and because no measure got worse.

## 6. Decision

- Man: M1 ADOPTED in `voices.js` man `plan.CONS_KNOBS` (`velumShut -1.5, velumShutOn 2, velumShutFunc 0,
  velumShutLead -0.01, nasStopRel 0.3`). Global defaults stay off. A render with the new voices.js is byte-identical
  to the M1 render.
- `labRelAp` (the /b/ release before /r/ and rounded vowels): not adopted (L worse, L15 neutral).
- Woman: W1 ADOPTED in `voices.js` woman `plan.CONS_KNOBS` (`velumShut -1.5, velumShutOn 2, velumShutFunc 0,
  velumShutLead -0.02, nasStopRel 0.3`): the man's M1 with the shut 20 ms (not 10 ms) after the nasal's end. Her
  M1 (= S5) cost UTMOS22 2.3 SE; W1 cost 1.0 SE in the screen. A render with the new voices.js is byte-identical to the
  W1 render.

### 6.1 Woman, W1

50 sentences (`W1-vs-base-50.txt`): mean -0.10, pass, UTMOS22 3.530 -> 3.527 (-0.003 ± 0.003).

150 sentences (`W1-vs-wbase-150.txt`; base `runs150/wbase` rendered and judged here from master, because the woman
Whisper transcripts of the 150-sentence base were missing):

| judge | clean | telephone |
|---|---|---|
| Whisper small.en | 18.4 -> 17.7 (-0.7 ± 0.5) | 23.7 -> 23.7 (+0.1 ± 0.5) |
| Parakeet-TDT | 11.4 -> 10.7 (-0.7 ± 0.4) | 18.2 -> 18.4 (+0.3 ± 0.4) |
| Moonshine base | 27.2 -> 27.3 (+0.2 ± 0.5) | 33.5 -> 33.9 (+0.4 ± 0.8) |
| HuBERT large | 23.1 -> 22.8 (-0.3 ± 0.2) | 29.5 -> 29.1 (-0.3 ± 0.4) |

Mean -0.13, no cell worse by 2 SE, UTMOS22 3.526 -> 3.531 (+0.005 ± 0.003): pass.

## 7. Voiced-stop errors (both judges: Whisper and Parakeet agree the stop is wrong), 50 sentences

| voice | | B | D | G | all stops |
|---|---|---|---|---|---|
| man | base (master) | 1 | 5 | 1 | 17 of 482 |
| man | M1 | 0 | 3 | 1 | 11 of 482 |
| woman | base (master) | 5 | 6 | 3 | 23 of 482 |
| woman | W1 | 2 | 4 | 3 | 14 of 482 |

/g/ is unchanged (its errors are not after nasals; see the stops2 record). Tables: `base-man.stops.txt`,
`M1-man.stops.txt`, `base-woman.stops.txt`, `W1-woman.stops.txt`. Man words that changed (Whisper, clean): "broke" (was "wrote"), "dive"
(was "knife"), "stunned" (was "views on"); "parked truck" became "parked rock" (the /d/ of "parked" is now heard, the
/t/ of "truck" lost).

## 8. Clips (before = master, after = M1 for the man, W1 for the woman)

| sentence | before | after |
|---|---|---|
| The soft cushion broke the man's fall. | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/man-broke-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/man-broke-after.mp3 |
| The swan dive was far short of perfect. | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/man-swan-dive-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/man-swan-dive-after.mp3 |
| The beauty of the view stunned the young boy. | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/man-stunned-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/man-stunned-after.mp3 |
| woman: The soft cushion broke the man's fall. | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/woman-broke-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/woman-broke-after.mp3 |
| woman: The swan dive was far short of perfect. | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/woman-swan-dive-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/coda-d-20261216/clips/woman-swan-dive-after.mp3 |

Woman words that changed (50 sentences, clean): "broke" (Parakeet; was "rode"), "dive" (Whisper; was "knife"); "books"
is now "loops" (was "whoops"), "stunned" now "views on" for Whisper (was right), "parked" now right, "truck" now "rock".

## 9. Next

- The engine's /d/ release is 13-27 dB stronger than ARCTIC in every context. With it, a faithful port shut costs
  UTMOS22; weakening all /d/ releases may be the next step (judge with the four-judge rule; earlier work found the
  judges like the loud release).
- /b/ release speed before /r/ and rounded vowels is still 2-4 times slower than ARCTIC; labRelAp did not help.
  A change of the lip articulator speed itself (OMEGA.lipAp) would touch every labial.
- Woman /g/ (3 errors) is untouched.

## 10. WER history and showcase

Commit 7558f788 ("velum in nasal+stop") is in `geckopeach/tools/wer-history.py`; 30 held-out sentences, one run each
(noisier than the paired tests above), against the previous point 1a10f377: man Parakeet 7.3 -> 7.3, Whisper 14.1 ->
13.7; woman Parakeet 10.3 -> 10.3, Whisper 14.1 -> 14.5 (one word). Showcase: man 11 of 30 sentences fully right on
both judges, woman 9 of 30 (was 10). Chart: https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html
