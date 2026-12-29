# From text to the sound picture (started 29 December 2026)

Branch `wip/geckospeach-text`. Marks: M measured, R read, I inferred, N not tested. **No person has listened to anything of this folder.**
Reason: the network of man 3 comes near a recording when it hears the sound picture (`../../ci/sound/HEAR.md`: 3.49 -> 1.62 dB, R). So the weak part is the way from text to the sound.

**State, 08:30 UTC (M, one seed each, distance to Kokoro in dB, 15 listening texts):** our engine when it hears Kokoro's sound 1.00; from T, with Kokoro's times and the pulse instants, voicing and releases of his recording 1.66, **with these three by rule, as a page has them, 2.14 (section 9)**; the same without the picture 2.67; man 3 of today 6.00 (another person). Text to speech with no Kokoro in the path exists as clips: `chain/clips/<text>-own2.mp3`.
Largest measured fault: our voice is about 3 dB more regular than Kokoro, and training does not repair it. Not in the page, not on a phone.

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

## 4. Step 0a: the engine hears Kokoro, no training on him (M, 06:35 UTC)
**This is not text to speech: the network hears the sound picture of Kokoro's own speech of the sentence.** hear-90 (23 minutes of training on ARCTIC people) never heard this voice.
Kokoro said 20 sentences for the choice of the person (ARCTIC texts of set V) and the 15 listening texts. Pulse instants: his own pitch gives the periods, the peaks in the sound give the phase (`scripts/person.py`, `instants()`).

| 20 sentences for the choice | level, dB | colour | breath |
|---|---|---|---|
| today's network, man 3 | 5.76 +-0.11 | 4.33 | -9.5 |
| hear-90 as man 3 | 2.41 | 2.41 | -8.1 |
| hear-90 as bdl (45 sections) / b50 / r51 / r44 | 2.90 / 3.34 / 2.76 / 2.77 | | |
| **hear-90 as rms (48 sections)** | **2.28 +-0.03** | 2.26 | -9.0 |
| the same with 44 / 46 / 50 sections | 2.82 / 2.56 / 2.69 | | |

Forecast was 3.0. **On the 15 listening texts: hear-90 as rms 2.51 +-0.10 dB, man 3 of today 6.00 +-0.11 dB** (man 3 is another person, so his number cannot be small).

- **Clips (15 texts x 3): `ceiling/clips/<text>-kokoro.mp3`, `-hear0.mp3` (our engine from Kokoro's picture), `-man3.mp3`** (man 3 of today at the same times and pitch). All 16 kHz, one loudness (-23.5 +-0.1 LUFS since the check, section 9). Kokoro himself has a band to 12 kHz; here he is cut at 8 kHz like the others.
- `level` is a distance minus a floor (the recording against itself with other noise). The floor of Kokoro is 2.96 dB, that of bdl 2.39. So compare with the numbers of bdl with care: on the scale of bdl these values are up to 0.6 dB higher.
- **Breath: our voice has 9 dB less irregular sound than Kokoro (100 Hz to 1 kHz).** A part of this is an error of the measure: the pulse instants of Kokoro are not exact, and then a regular voice looks irregular. How large this part is: N. The rule "breath inside 5 dB" is not met.
- The first check of section 3, step 1 (95 % of the periods inside half a semitone) failed with the method of the recordings: 55 %. With Kokoro's own pitch as the period it is 99.5 %, but this check is then empty. What can be checked: the instants lie 0.25 ms (median; 90 %: 0.83 ms) from the peaks in the sound.
- The first try with a woman's tube (slt) gave values that are not finite; I left out the women. The kernel of the tube on this machine was the one from before the repair of 29 December; the clips and all later steps use the repaired one.

## 5. Step 0b: the person `michael` learns 24 minutes on Kokoro (M, 07:00 UTC)
**Not text to speech either: the network hears Kokoro's own sound of the sentence.** 943 steps on this busy machine, 371 ARCTIC texts said by Kokoro (23.8 minutes), one seed, start hear-90 as rms, 48 sections (`scripts/voice.py`).

| | level, dB | colour | breath | wrong words of 202, Whisper small.en / Parakeet |
|---|---|---|---|---|
| Kokoro | (floor 2.93) | | | 1 / 3 |
| our engine, hear-90 unchanged (`hear0`) | 2.51 +-0.10 | 2.44 | -9.0 | 2 / 0 |
| **our engine, after 24 minutes (`hear1`)** | **1.28 +-0.06** | 1.25 | -7.1 | 2 / 1 |
| man 3 of today, same times and pitch | 6.00 +-0.11 | 4.54 | -8.1 | 1 / 1 |

15 listening texts, never trained. On the 20 sentences for the choice: 1.19 +-0.06.
- Forecast 2.1, limit 1.9: **level passes. Breath (inside 5 dB) does not pass**: -7.1 dB, better than before (-9.0). So by section 3 this is no full "go": the voice is still too regular against Kokoro, or the measure is wrong for him (section 4).
- The higher floor of Kokoro can make 1.28 look better than it is, by up to 0.6 dB on the scale of bdl.
- A level near the recording is not a natural voice. The owner must hear `hear1` against Kokoro and man 3.
- **Clips: `ceiling/clips/<text>-kokoro.mp3`, `-hear1.mp3`, `-man3.mp3`** (and `-hear0.mp3`). This is the ceiling of the road as it is today.
- Control: with the picture of another sentence the same network is at 17.7 dB (20 sentences for the choice). So it uses the picture.
- **The breath number is not usable for Kokoro (M).** I moved the exact pulse instants of bdl's recordings by chance: 0.12 ms (median) changes his breath from -17.3 to -10.7 dB, 0.25 ms to -9.3 dB. Kokoro has -10.5 dB with instants that are 0.25 ms from the peaks. So the whole gap can be an error of the instants (`scripts/breath.py`).
  Another measure without instants (`scripts/hnr.py`: how much 30 ms of sound are like the sound one period before; irregular over regular, 0.1 to 1 kHz / 1 to 3 kHz): Kokoro -10.1 / +7.4 dB, `hear1` -12.8 / +3.9, `chain0` -12.7 / +4.3, man 3 -12.3 / +2.4.
  **So our voice is really more regular than Kokoro, by about 3 dB, not by 7.** Kokoro also has less sound with a clear period (1,748 frames against about 2,500). A too regular voice can sound like a robot (I). My instants make his periods smooth (1 % free), so the network never hears the true irregularity: a possible cause (I). This does not change the rule of section 3; I report both numbers.

## 6. First sound from text (M, 07:20 UTC)
**Network T, local and small in data:** 0.94 million values, only 24 minutes of Kokoro (371 ARCTIC texts), 14 minutes of training, one seed (`scripts/tnet.py`, `nets/t1-24min.npz`, `data/t1-numbers.json`).
20 sentences never trained: **error of the picture 4.24 dB, movement 0.90**, 12 % of the movement not explained (training sentences: 2.98 dB). Forecast was 4.7 and 0.85; the limit for the long training (under 5.0 dB) is passed.
The error still falls with more speech (I): the training sentences are much better than the others.

**Chain text -> T -> `hear1` -> engine.** `hear1` never learned with a picture of T.

| 15 listening texts | level, dB | colour | breath | wrong words of 202, Whisper / Parakeet |
|---|---|---|---|---|
| picture of Kokoro's sound (`hear1`, section 5) | 1.28 | 1.25 | -7.1 | 2 / 1 |
| **picture from T, times and pitch of Kokoro (`chain0`)** | **2.45 +-0.11** | 2.15 | -6.9 | 5 / 4 |
| **all from our own networks: g144, T, `hear1` (`own0`)** | no measure: other times | | | 3 / 4 |
| man 3 of today, times and pitch of Kokoro (`man3`) | 6.00 | 4.54 | -8.1 | 1 / 1 |
| man 3 of today with g144 at the pitch of this man (`man3own`) | | | | 1 / 2 |

- `chain0`: Kokoro still gives the times, the pitch and the level of the vowels. **`own0`: no Kokoro in the path. This is the first real text to speech of this road.**
- On the 20 sentences for the choice the chain has 2.33 +-0.11 dB. Forecast 3.0.
- **Not good: words.** `chain0` is 2.0 and 1.5 points worse than man 3; the limit is 1 point. Three of the wrong words are in one text (t1). 202 words are few: one wrong word is 0.5 points.
- **Control "direct0"** (the network of today without a picture, the same 24 minutes of Kokoro, the same 943 steps): **3.05 dB on the 20 sentences for the choice (chain 2.33), 3.12 dB on the listening texts (chain 2.45)**; wrong words 3 / 4. So the chain is 0.7 dB better; the limit was 0.2. Not fully equal: `hear1` started from hear-90, which had 23 more minutes of training, and T had its own 14 minutes. Clips `chain/clips/<text>-direct0.mp3`.
- A cost for the local movement of the picture (`--move 0.25`, 9 minutes): movement 0.96 in place of 0.90, error 4.27 against 4.24 dB, chain 2.25 +-0.09 against 2.33 +-0.11 dB. The difference is inside the error. No clips.
- **Clips: `chain/clips/<text>-own0.mp3`, `-chain0.mp3`, `-man3own.mp3`.** Rough: 24 minutes of speech for each network.

## 7. Short runs on GitHub's runners (M)
One seed each. `hear` and `direct`: 68 minutes on a runner, 48 minutes of them training, free sentences said by Kokoro: 66 minutes of speech for `hear`, 47 for `direct` (the runners made speech for an equal time, not an equal amount; **so the control had 30 % less speech**. The job now makes a fixed number of sentences).

| | steps | level, 20 sentences | level, 15 listening texts | colour | wrong words of 202, Whisper / Parakeet |
|---|---|---|---|---|---|
| **`hear2`: our engine hears Kokoro's sound (the ceiling)** | 7,063 | **0.94 +-0.06** | **1.00 +-0.08** | 0.97 | 1 / 1 |
| `direct2`: control, text only, no picture | 6,868 | 2.63 +-0.11 | 2.67 +-0.13 | 2.33 | 3 / 1 |
| `chain1`: T of section 6 (24 minutes of speech) + `hear2` | 0 more | 2.22 +-0.11 | - | - | - |
| `chain2`: T from **14 hours**, movement cost + `hear2` | 0 more | **1.65 +-0.08** | **1.66 +-0.11** | 1.46 | 1 / 1 |
| **`own2`: the same, rhythm of g144, no Kokoro in the path** | 0 more | - | - | - | 1 / 2 |

**T from 14 hours.** 6 runners made 14.9 hours of Kokoro in 31 minutes (1.5 to 3.9 hours each: the runners differ in speed). Then 35 minutes of training on one runner, 11,271 sentences, one seed:

| T | error of the picture, 20 sentences | movement | error, 200 other held-out sentences | error, training sentences |
|---|---|---|---|---|
| 24 minutes of speech, local (section 6) | 4.24 dB | 0.90 | - | 2.98 |
| 14 hours | 3.28 | 0.92 | 3.09 | 2.98 |
| **14 hours, cost for the movement** | 3.43 | 0.97 | 3.22 | 3.12 |

- Limits of section 3 for the long run (3.7 dB or less, movement 0.90 or more) are already passed. Held-out and training sentences are now almost equal: more speech cannot help much; only a larger or a longer trained T can, and the error fell by only 0.03 dB in the last third.
- **Chain from text: 1.66 dB; control without a picture 2.67; ceiling 1.00 (listening texts).** The chain is 1.0 dB better than the control (limit 0.2). So T stays. But T learned from 14 hours and the control from 47 minutes of speech through the engine: a part of the gain is probably the amount of speech (I), which T can use because it needs no engine. A control with 14 hours is not possible at this price.
- Which T and which "hear" to join was chosen on the 20 sentences: 1.68 (T without movement cost), 1.65 (with), and 1.73 / 1.71 with the network of the arm `chain`. All are inside the error.
- **The arm `chain` (half of the pictures from T while "hear" learns) did not help yet:** 33 minutes from `hear1`, with the weak T of section 6: 2.20 dB, against 2.22 for `hear2` with the same pictures. It had fewer steps (4,761) than `hear2`. No decision.
- Regular against irregular (section 5): `hear2` -12.6 / +4.2 dB, `chain2` -12.5 / +4.8, `own2` -13.4 / +3.2, Kokoro -10.1 / +7.4. **More training does not make the voice less regular.** This is the largest fault that I can measure, and a person may hear it as a robot (I).
- **Clips to hear first: `ceiling/clips/<text>-hear2.mp3` (ceiling), `chain/clips/<text>-own2.mp3` (text to speech, no Kokoro), `chain/clips/<text>-chain2.mp3`**; to compare: `ceiling/clips/<text>-kokoro.mp3`, `-man3.mp3`, `chain/clips/<text>-man3own.mp3`, `-owndirect2.mp3`.
- Full results of the runs: branch `wip/geckospeach-text-results`.

## 8. The long training on GitHub (prepared, NOT started; the check says: not yet, section 9)
Written 07:55 UTC, before any long run. The coordinator or the owner starts it; this branch starts no long run.
Frame: `../../ci` (`geckospeach-practice`). The new kind is `text`: `../../ci/text.sh`. The jobs are in `ci-jobs.patch` (only `jobs.json`; tested with `git apply`, `rule-test.mjs` and `lib.mjs` on the state of `wip/geckospeach-ci` of 07:05 UTC). All jobs have `hand: true`: nothing starts by itself.

To put it on `wip/geckospeach-ci`:

    git checkout wip/geckospeach-ci && git fetch origin
    git checkout origin/wip/geckospeach-text -- geckopeach/ci/text.sh geckopeach/research/text-20261229
    git apply geckopeach/research/text-20261229/ci-jobs.patch && node geckopeach/ci/rule-test.mjs

To start one job (order below):

    gh api -X POST repos/danbri/glitchcan-minigam/actions/workflows/geckospeach-practice.yml/dispatches -f ref=master -f 'inputs[job]=text/hear-0'

**Changed 08:27 UTC, after section 7, before any long run.** First plan: 44 hours with 20 hours of speech and two long runs of T. T has already passed its limits in 35 minutes, so these jobs are gone (the arms `pics_<k>of<n>`, `t`, `tmove` still work in `text.sh`). The limits of `chain` are now lower: the short runs have 1.65 dB.

| order | jobs | runner hours | what | measure, go on | stop |
|---|---|---|---|---|---|
| 1 | `text/hear-0`, `text/hear-1` | 2 x 4 | the person `michael` hears Kokoro's sound; 1,200 sentences | `dev_text_level` (with the pictures of T) under 1.55, `dev_true_level` under 0.9 | both not better than 1.65: longer training does not help |
| 1 | `text/direct-0` | 4 | control without a picture | - | within 0.2 dB of the others: drop T |
| 2 | `text/chain-0`, `text/chain-1` (after `hear-<same number>`) | 2 x 2 x 4 | half of the pictures come from T, for sentences that T never learned | both 1.4 dB or less after part 2: blind test by the owner | rule `textchain` in `jobs.json`: both over 1.65 dB after part 1, or both over 1.55 after part 2 |

Sum 28 runner hours, free; about 13 hours on the clock (I). T is `nets/tmove-14h.npz`.
**Not in these runs: the too regular pulses.** They need another change first (the true instants of each period as a goal, or a rule for the change from period to period).
**Before any of these the owner should hear `hear2` and `own2`.** If he hears a robot in `hear2`, the engine is the limit and the long training does not help.

**Tests of the program (M, 08:36 UTC):** on runners with 48 sentences, 10 minutes each: `chain` 1.67 dB from text and 1.02 from Kokoro's sound, `direct` 3.34 dB; `result.json` has all measures. The restart from a saved state works (here, 20 steps). The run inside the frame `geckospeach-practice` itself: not tested (the list on `wip/geckospeach-ci` has no job of this kind yet).
The workflow `.github/workflows/geckospeach-text.yml` is only on this branch. It starts when `run.json` changes; it made the speech and the short tests. Delete it with the branch.

## 9. Independent check (09:00 UTC, M if not marked; numbers and pictures only, nobody listened)
**Result: the clips are safe to show. The long training: not yet.**

*The clips are what their names say.*
- I made own2, man3own, hear2, chain2, man3 and kokoro again from the texts and the files of this branch: all equal to the clips here (correlation 0.998 or more in each text).
- own2 was made with the weights of Kokoro out of reach and with a list of every opened file: no sound, label or weight of Kokoro. It uses numbers that were learned from him: g144, T, hear2, `data/kinds.json` (the 371 ARCTIC texts, not the listening texts), a pitch shift and two scale constants.
- No sample of Kokoro in our clips: hear2 has the same likeness to his wave (0.51) as direct2 (0.50), which gets no picture at all. This likeness comes from the pulse instants. Himself: 1.00.
- No listening text and no sentence for the choice is in the 396,291 rows of labels (all four voices) or in the 371 ARCTIC texts, not even five words in a row. Held-out (h) and trained (c) sentences: no common text.

*Faults that I found.*
1. **"From text" was too good.** `chain2`, `chain0`, `direct2` get the pulse instants, voiced or not, and the releases of the stops from Kokoro's **recording** (`person.py`). With these three by rule from the same times and pitch (`scripts/byrule.py`; own2 has them so):

| | from the recording | by rule |
|---|---|---|
| hear2 (ceiling), 15 texts | 1.00 | 1.59 +-0.09 |
| **chain2, 15 texts** | 1.66 | **2.14 +-0.12** (only releases by rule 1.81, only pulses and voicing 2.12) |
| direct2, 15 texts | 2.67 | 3.07 +-0.15 |
| chain2, 20 sentences for the choice | 1.65 | 2.04 +-0.10 |

   T stays: 0.9 dB better than the control. But the clips `chain2` are a little better than text alone can give; own2 is the honest one.
2. **The rule of the long training uses the number that is too good** (`dev_text_level`), and the training never hears pulses by rule. `text.sh` now also writes `dev_rule_level` and `listen_rule_level`; the start is 2.04. No limit exists for it: set one before a start.
3. **A whisper with Kokoro's spectrum and no voice has 0.82 dB, better than the ceiling (1.00).** So `level` cannot show that the ceiling is near a good voice.
4. The clips were not all -20 LUFS: Kokoro was up to 2.7 dB quieter than man 3 (peak limit). All 195 clips are made again from the same sound at one loudness (spread 0.2 dB).

*Wrong words of 202, counted again (Whisper / Parakeet):* Kokoro 1 / 3, hear2 1 / 1, own2 1 / 2: as in section 7. chain2 by rule: 2 / N.

*Why not start yet.*
- The rules of section 3 are not met: breath is not inside 5 dB, and step 0c (the owner puts our engine over man 3) has not happened.
- Longer training of "hear" gives little for text (I): with the same T, hear1 to hear2 (7 times the steps, three times the speech) went from 2.33 to 2.22 dB; the better T gave 0.57 dB. The limit "under 1.55" of `hear` will probably not be met.
- The largest fault, too regular pulses, is not touched by these jobs (measured again: the same values).

*Tested:* the patch applies to `wip/geckospeach-ci` (67d03f4d8), `rule-test.mjs` passes, and `textchain` stops and passes where it must. *Not tested:* a run inside the frame, the changed `text.sh` on a runner (only its two parts, here), and the way by which `chain` gets the weights of `hear` from `ml/geckospeach-results`.
*Limits were written before the numbers* (2868585b0, 06:17; first number 8057837b0, 06:33). Two changes later, both with a reason: the check of the pulses (step 1) was replaced after it failed, and the limits of `chain` were made lower.
*Licences (R):* Kokoro Apache-2.0, Common Voice CC0 (most of its sentences come from Wikipedia), ARCTIC free. Open: the card of Kokoro does not say who `am_michael` is. Before, only his rhythm was learned; hear2 and T learn his **voice**. The owner's "Learning FROM KOKORO is ok" was about learning from him; ask him if a voice near `am_michael` may go to the page. Do not call it Michael.
