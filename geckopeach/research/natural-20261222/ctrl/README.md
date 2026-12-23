# Controller: mouth and source from phones, for sentences that it never saw

Started 2026-12-23, 07:27 UTC. Branch `wip/geckopeach-controller`. Only the pitch (closure instants of the glottis) and the phone times come from the recording of a test sentence. Nothing else of it is fitted.
One man (CMU ARCTIC `bdl`). `ear` x 100: 0 = real speech, 100 = our live voices, lower is better.

## Summary (14:10 UTC) [measured, T20, n = 20, one man, no person listened]

| | `ear` |
|---|---|
| WORLD copy of the recording | 45 +- 4 |
| **network `w574`, mouth and source from phones, recorded pitch and phone times** | **53 +- 4** |
| **the same network from text only** | **62 +- 3** |
| live man | 105 +- 4 |
| planner at the recorded pitch and times | 117 +- 4 |

- **Yes: a network with 0.3 million values controls the mouth AND the source for sentences that it never saw.** Rule 3 passed (first with `n400`, 81; 36 and 39 better than the planner).
- The milestone gate is NOT SURE, not PASS: all four means are under the limits, but fault7 and UTMOS22 not with enough distance. T20 was scored for nine networks (seven of them up to `w574`), so the final test needs fresh sentences.
- What helped: more constants of the voice (-10 +- 3), and more speech when the form is good (8.5 to 27.8 minutes: -10 +- 2).
- The network is in the Python copy of the engine. The live page does not have it yet.
- Hear: `clips/new-sentences-3.mp3`, `clips/from-text-only-2.mp3`.

## Rules, written before any result (07:35 UTC)

1. **Test set T20**: the 20 sentences in `t20.txt` (made by the measure agent; 3.4 s or less, in no earlier test, not among the first 200 usable sentences). No training, no stop rule and no choice of a setting uses them. Choices use held-out sentences (V, 20 sentences, the last 20 usable ones that are not in T20).
   Sentences after bdl-b0148 are not used, heard or scored.
2. **Cheap test**: mouth fitted to the test sentence, source (level, Rd, breath, hiss) from phones. `ear` over 95 = the source from phones is the first problem to solve. Reverse test: mouth from phones, source fitted.
3. **Main test** on T20, paired by sentence, against our planner at the same pitch and phone times: 85 or less AND 25 or more better than the planner = the network works. Not better than the planner (paired gain under 2 SE) = the form is wrong. Between = more speech.
4. **Data curve**: 48, 192 and 400 training sentences; one size, one stop rule (best held-out loss of V; the training ends when the held-out loss does not become 0.01 better in the last quarter of the steps), one seed, T20.
5. The phone times: the recording is aligned again (`align.py`), with the same phones. The planner gets the same times in the paired test.

## Results

`loss` = our training loss of the finished sound against the recording on T20 (`wavloss.py`): recording 1.00, WORLD copy 2.71, planner at the recorded pitch and times 7.71, a mouth and source fitted to the sentence about 2.9.
All `ear` values are from the T20 scorer of the measure agent (reference without `bdl`): recording -1 +- 2, WORLD 45 +- 4, live man 105 +- 4, planner 117 +- 4.

### First complete result, 48 sentences (08:24 UTC) [measured, n = 20]

Network `n48a` (192 hidden values, 48 training sentences, stopped at the best held-out loss, step 1,500). Mouth AND source from phones, nothing fitted: **`ear` 108 +- 4; against the planner -10 +- 3.** Parts: near6 69, near9 87, fault7 82, utmos 192. Loss 5.14.

### The same network without our engine (08:12 UTC) [measured, n = 20]

`plain.py`: the network gives the WORLD spectrum in place of the controls (a free filter; the voicing is copied from the recording, so it has more help than our network).
400 sentences: `ear` 122 +- 5 (near6 40, near9 58, fault7 71, utmos 318), loss 4.80. 48 sentences: loss 5.11.
So: (a) our engine is not the limit for this kind of training: with 48 sentences it has almost the same loss as a free filter (5.14 and 5.11);
(b) more speech gives only a small gain of the loss (5.11 to 4.80), because one phone sequence has many correct sounds and the network answers with their mean;
(c) a mean sound gets a very bad UTMOS22. So the loss must change, not only the quantity of speech.

### The cheap test, first form (08:54 UTC) [measured, the first 10 sentences of T20]

The voice constants are those of `joint-net48` for all rows. The source model is a small network (96 hidden values, dropout 0.2, early stop) that copies the source tracks fitted to 48 other sentences.

| mouth | source | `ear` | near6 | near9 | fault7 | utmos |
|---|---|---|---|---|---|---|
| fitted to the sentence | fitted | 84 +- 5 | 52 | 58 | 52 | 175 |
| fitted | the same, read at 100 Hz, no shift of single pulses | 87 +- 5 | 53 | 60 | 60 | 177 |
| fitted | **from phones** | **156 +- 4** | 90 | 105 | 122 | 309 |

By the rule (over 95) the source from phones is the first problem. But the reason is the METHOD (copy the fitted tracks), not the source itself: the 48-sentence network that learns mouth and source together through the engine has 108 with NOTHING fitted, 48 better than this mix with a fitted mouth.
100 Hz is enough for the source (+3). A copy of the sentence itself has 84 in this measure, so the limit of 85 for new sentences is as good as a copy.

### MAIN TEST, 400 sentences: the network works (09:12 UTC) [measured, n = 20, T20, no value fitted to a test sentence]

Network `n400`: 0.30 million values (256 hidden), 400 training sentences (about 18 minutes of speech), 9,000 steps of 4.8 s, best held-out loss at step 8,500. 40 minutes on one core. File: `nets/n400.pkl`.

| system, pitch and phone times of the recording | `ear` | near6 | near9 | fault7 | utmos | words wrong (Whisper base / small) | loss |
|---|---|---|---|---|---|---|---|
| **network, mouth and source from phones** | **81 +- 4** | 53 | 67 | 66 | 138 | 6.4 % / 4.0 % | 4.69 |
| planner at the same times (ours / those of the first alignment) | 120 +- 5 / 117 +- 4 | 102 | 123 | 78 | 179 | 18.8 % / 14.4 % | 7.71 |
| live man (its own pitch and times) | 105 +- 4 | 106 | 125 | 84 | 104 | 8.9 % / 5.9 % | - |
| network with 48 sentences (`n48a`) | 108 +- 4 | 69 | 87 | 82 | 192 | 11.4 % / 7.9 % | 5.14 |
| WORLD copy | 45 +- 4 | 30 | 45 | 22 | 81 | 3.0 % / 3.0 % | 2.71 |
| recording | -1 +- 2 | 27 | 44 | -44 | -33 | 3.0 % / 3.0 % | 1.00 |

Paired: against the planner at the same times **-39 +- 4** (all 20 sentences better); against the planner of the T20 scorer -36 +- 4; against the live man -24 +- 5.
**Rule 3 (85 or less and 25 or more better than the planner): PASSED.** The network has the level of a copy with these voice constants (84 +- 5, first 10 sentences).
Limits: the gate of the measure agent for the milestone is NOT passed: fault7 is +110 +- 5 over the recording (limit 86), UTMOS22 +171 +- 8 (limit 136). The limits of near6 and near9 are passed. No person has listened. One man.
To hear: `clips/new-sentences-1.mp3` (the first four sentences of T20, no selection): live man, planner at the recorded pitch and times, network, recording.

### First try of a critic (09:03 UTC) [measured on V, n = 20]

A small critic (real or ours, log-mel patches), weight 1, started from the network at step 6,500. After 1,000 steps: `ear` 94 +- 6 on V, against 85 +- 6 for `n400`. The critic separates the two too easily (its loss falls to 0.11). Stopped.

### More constants of the voice: 66 (09:47 UTC) [measured; chosen on V, then T20]

Network `x400` = `n400` + 5,000 more steps with more CONSTANTS (one set for the voice, no new tracks): equaliser with 24 terms in place of 6, spectra of breath, hiss and floor (8 terms each), and a pulse that is LF plus 1 + 4 stored shapes; the weights of the shapes are a fixed function of Rd, level and pitch (about 320 numbers together).
V: 74 +- 6 against 85 +- 6. **T20: 66 +- 4** (near6 43, near9 57, fault7 53, utmos 112; loss 4.50). Paired: planner of the T20 scorer **-51 +- 4**, live man -39 +- 5, WORLD copy +21 +- 4.
Gate of the measure agent: near6 and near9 pass; fault7 +97 +- 5 (limit 86) and UTMOS22 +145 +- 8 (limit 136) are still a little over.
Not separated: how much comes from the constants and how much from 5,000 more steps. File: `nets/x400.pkl`.

### Data curve (10:14 UTC) [measured, T20, n = 20; the same network (256), the same settings, 22 controls, 6-term equaliser, one seed]

| training sentences | speech | steps (best) | held-out loss, V | `ear`, T20 | paired against our planner at the same times | near6, near9 | fault7 | utmos |
|---|---|---|---|---|---|---|---|---|
| 48 | 2.1 min | 3,000 (2,250) | 5.60 | 100 +- 4 | -20 +- 4 | 67, 83 | 88 | 163 |
| 192 | 8.5 min | 9,000 (9,000) | 5.04 | 82 +- 4 | -39 +- 4 | 53, 66 | 67 | 141 |
| 400 | 17.5 min | 9,000 (8,500) | 4.99 | 81 +- 4 | -39 +- 4 | 53, 67 | 66 | 138 |

**From 192 to 400 sentences there is almost no gain.** So more speech of this man is not the next step, and a teacher voice is not necessary now (not tested). `x400`, with the same 400 sentences and more voice constants, has 66: the sound source and the constants were the limit.
Note: 192 and 400 sentences had the same number of steps, so the 400 sentences had fewer passes (their loss still fell a little at the end).

### From text only (10:21 UTC) [measured, the texts of T20, n = 20]

No rule was written for this test before. `textplan.mjs` + `fromtext.py`: phone times and pitch of our own planner (the same as the live man), mouth and source from `x400`. NOTHING comes from a recording.

| | `ear` | near6 | near9 | fault7 | utmos | words wrong (base / small) |
|---|---|---|---|---|---|---|
| live man | 105 +- 4 | 106 | 125 | 84 | 104 | 8.9 % / 5.9 % |
| **`x400` from text only** | **73 +- 3** | 56 | 79 | 71 | 88 | 3.0 % / 1.5 % |
| `x400` at the recorded pitch and times | 66 +- 4 | 43 | 57 | 53 | 112 | 4.5 % / 4.0 % |

Paired against the live man with the SAME pitch and times: **-32 +- 4**. So the gain is only from the mouth and the source. The speech is still slow, and the pitch is still the rule pitch: the measure does not see this well.
To hear: `clips/from-text-only-1.mp3` and `clips/new-sentences-2.mp3` (order in `clips/README.txt`).

### Longer training and the long sentences too: 58 (10:45 UTC) [measured; chosen on V, then T20]

Network `y574` = `x400` + 8,000 steps on 574 sentences (27.8 min; also the sentences over 3.4 s). V: 66 +- 6 (x400: 74 +- 6). **T20: 58 +- 4** (near6 39, near9 54, fault7 43, utmos 98; loss 4.44). Paired: planner of the T20 scorer -59 +- 4, our planner at the same phone times -62 +- 4 (all 20 better), live man -47 +- 5, WORLD copy +14 +- 4.
Gate: near6, near9 ok; fault7 +87 +- 5 (limit 86, over); utmos +131 +- 9 (limit 136, not sure). So the milestone gate is NOT passed.
From text only: **66 +- 3** (live man 105; paired -39 +- 3).
Not separated: how much is from more steps and how much from more speech. The equal test above (192 against 400) says that more speech alone gives little at 22 controls and 6 equaliser terms.

### Why it fails, T20, by class (network x400) [measured with `why.py`]

| class | error, x400 | error, planner | error, WORLD | level, x400 | movement | spread |
|---|---|---|---|---|---|---|
| vowels | 3.7 dB | 6.5 | 1.1 | +1.2 dB | 0.91 | 0.90 |
| fricatives | 3.6 | 6.1 | 1.8 | 0.0 | 0.94 | 0.95 |
| stops | 3.2 | 5.5 | 1.6 | -0.7 | 0.88 | 0.92 |
| nasals | 3.0 | 5.1 | 1.0 | +0.7 | 1.01 | 0.94 |
| L / glides / R | 3.5 / 3.0 / 3.1 | 6.3 / 5.8 / 5.4 | 1.1 / 0.9 / 1.0 | +1.1 | 0.88 to 0.92 | 0.90 to 0.93 |

(movement and spread: 1 = as in the recording.) The errors are in all classes at about the same size; no one class is the cause. Worst phones: SH 4.6, AY 4.4, Z 4.1, AH 3.9, S 3.9.
The movement and the spread are 5 to 12 % too small: the usual average of a network that learns a mean. By sentence: b0048 is the worst (106), then b0109 (87), b0019 (83), b0107 (82); best b0006 (21), b0070 (27).
The WORLD copy is also bad on the two worst sentences (93 and 82), so a part of this is the sentence and not the network.

### Half tests with the good network: rules, written 10:48 UTC, before the results

The last network is `y574`. For the first 10 sentences of T20: `src` = mouth from the network, source fitted to the recording (this is the reverse test of the task); `mouth` = source from the network, mouth fitted. Both are COPIES in one half, so they are not results for new sentences; they only show where the remaining distance is.
- If one fitted half takes away more than 2 paired SE more of the ear than the other, that half is the first thing to improve.
- If the difference is under 2 paired SE, the test does not say which.
- Wide form (`z400`: 5 more noise bands, 2 more shape modes; 5,000 steps from `x400` on 400 sentences): V 66 +- 6, equal to `y574` (66 +- 6). The two were not given the same training, so this does not say if the wide form helps.
- Next network: wide and the long sentences together (`w574`, from `z400`). It replaces `y574` only if its `ear` on V is lower. T20 is then scored once.

### Control run `c400`: rule, written 11:21 UTC, before the result

`c400` = `n400` + 5,000 steps with the same settings as `x400`, but WITHOUT the new voice constants. On V, paired, n = 20: if `x400` is better than `c400` by more than 2 SE, the constants help by that number. If not, the gain of `x400` was the longer training.

### Half tests [measured, first 10 of T20, network y574, 400 steps of fitting]

| | `ear` | near6 | near9 | fault7 | utmos | loss |
|---|---|---|---|---|---|---|
| all from the network | 56 | | | | | 4.4 |
| mouth from the network, source FITTED (the reverse test) | 79 +- 6 | 46 | 55 | 54 | 161 | 3.25 |
| source from the network, mouth FITTED | 73 +- 6 | 55 | 62 | 54 | 123 | 3.27 |

**To fit a half to the recording makes the sound WORSE for the judge** (paired: source +23 +- 2, mouth +17 +- 3; all 10 sentences each), although the loss falls by 1.2 dB. Check: the same program with 0 steps of fitting gives the network result again (+0 +- 1), so the program is not the cause.
- Source fitted minus mouth fitted: +6 +- 3 (5.8, SE 2.9: at the limit of 2 SE). By the rule the test does not say which half is the first problem, because no half took anything away.
- Meaning [inferred]: a free track at 100 Hz follows the random part of the recording and becomes rough; the loss likes it, the judge (mostly UTMOS22) does not. The network must give one smooth answer for many sentences, so it cannot do this.
- Thus **a lower loss is not always a better sound**, and the copies with fitted tracks (84 to 87 in the cheap test) are NOT the best that the engine can do. Compare networks with the judge on V, not with the loss only.
- Next, to test this meaning: the same fits with slow corrections only (steps of 40 and 160 ms). If they are not worse than the network, the roughness was the cause. (Rule written 11:22 UTC, before the result.)

### Critic, second try [measured, V, n = 20]

`adv2` = `y574` + 3,000 steps with a weaker critic (weight 0.3, matching 1, noise of 4 dB on what the critic sees). Paired against `y574`: -1 +- 1. No gain that this measure sees. `y574` did not get the same number of steps without a critic. The critic is not used.

### Best network: 53 (11:55 UTC) [measured; chosen on V by the rule, then T20 once]

Network `w574` = `z400` + 8,000 steps on 574 sentences: 29 outputs (22 controls, 5 bands of noise from the glottis, 2 more shape modes of the tube) + the voice constants. V: 62 +- 6; paired against `y574` -5 +- 1 (18 of 20 lower).

| T20, n = 20 | `ear` | near6 | near9 | fault7 | utmos | words wrong (base / small) |
|---|---|---|---|---|---|---|
| recording | -1 +- 2 | 27 | 44 | -44 | -33 | 3.0 / 3.0 % |
| WORLD copy | 45 +- 4 | 30 | 45 | 22 | 81 | 3.0 / 3.0 % |
| **`w574`, recorded pitch and times** | **53 +- 4** | 36 | 51 | 36 | 91 | 3.5 / 3.0 % |
| **`w574`, from text only** | **62 +- 3** | 50 | 72 | 62 | 63 | 3.0 / 1.5 % |
| live man, from text | 105 +- 4 | 106 | 125 | 84 | 104 | 8.9 / 5.9 % |
| planner, recorded pitch and times | 117 +- 4 | 105 | 121 | 78 | 166 | 18.8 / 14.4 % |

Paired: planner -64 +- 4, our planner at the same phone times -67 +- 4 (all 20 better), live man -52 +- 5, WORLD copy +8 +- 3. From text only against the live man (same pitch and times): -43 +- 4.
**Gate of the measure agent: NOT SURE.** All four means are under the limits (near6 +8 of 41, near9 +7 of 41, fault7 +80 +- 5 of 86, utmos +124 +- 9 of 136), but fault7 and utmos are not under them with +1.73 SE. From text only, fault7 is over the limit (+106 +- 6).
Checked: no T20 or V sentence and no T20 text is in the training list; the training uses no sentence after b0148.
Weak points: (1) T20 was scored for six networks (n48a, n400, n192/n48, x400, y574, w574). Each choice was made on V, but T20 is not fresh now; the sentences after b0148 are. (2) One speaker, one seed. (3) The gate does not see half of a lack of pitch movement, and no person listened. (4) This is the training copy of the engine in Python, not the live page.
To hear: `clips/new-sentences-3.mp3`, `clips/from-text-only-2.mp3` (older listening files are in the git history).

### Which change helped [measured, V, n = 20, paired]

| change | `ear` |
|---|---|
| 5,000 more steps, no other change (`n400` to `c400`) | -1 +- 1 |
| the voice constants (`x400` against `c400`, same steps) | **-10 +- 3** (by the rule: they help) |
| 8,000 more steps and the long sentences (`x400` to `y574`) | -8 +- 2 |
| the wide form (`x400` to `z400`, 5,000 steps more) | -8 +- 1 |
| wide form and long sentences (`y574` to `w574`) | -5 +- 1 |

### The next run: rule, written 11:55 UTC, before the result

`v574` = `w574` + 12,000 steps (higher rate at the start, other seed). It replaces `w574` only if its `ear` on V is lower by more than 2 paired SE. Then T20 once.

### Data curve again, with the best form: rule, written 12:02 UTC, before the results

The first curve used the form with few constants, and that form was a limit; so "more speech gives nothing" can be wrong for the better form. Two runs FROM ZERO, the same in all other things (wide, voice constants, 12,000 steps, seed 0): `s192` (192 short sentences, 8.5 min) and `s574` (574 sentences, 27.8 min).
Score on V and T20, paired. If `s574` is better by more than 2 SE on T20, more speech helps this form, and the size of the step (3.3 times the speech) tells how much; else the limit is again the form.

### Half tests with slow corrections only (12:10 UTC) [measured, first 10 of T20, paired against the network]

Corrections with steps of 40 and 160 ms only: source fitted +30 +- 3, mouth fitted +21 +- 4. That is worse than the fits with fast corrections (+7 +- 2 and +4 +- 2 more).
**So my explanation "the fitted tracks are too rough" is WRONG by the rule.** What stays: a fit to one recording comes 1.2 dB nearer to it and the judge likes it less, in all 10 sentences, fast or slow. The cause is not known. A possible cause (not tested): one sentence can pull the voice to values that no sentence needs in the mean, and only many sentences together hold it back.
So the half tests do not say which half is the first problem.

### Longer training of the best network [measured, V, n = 20]

`v574`: the best held-out loss in 12,000 more steps was the start (4.632; at the end 4.642), so the best file IS `w574`. The gain has stopped for this form and this speech. By the rule `w574` stays. (The last state of `v574` is in the list below for information only.)
    v574-last minus w574 n 20 near6 -6 +- 1  near9 -2 +- 1  fault7 -2 +- 4  utmos +3 +- 3  EAR -2 +- 1  lower on 14

`s192b` = `s192` with seed 1, started 13:09 UTC: it shows how much the start value changes the score. No decision hangs on it.
Stopped at step 5,000 of 12,000 (13:47 UTC) to give the time to `s574`; its held-out loss at step 5,000 was 5.02, `s192` had 5.09 at the same step. The spread between seeds in the judge is NOT tested.

### Can a free synthetic voice be an unlimited teacher? [judgement, not tested]

- Licence: Kokoro-82M is published with the Apache 2.0 licence for its weights, so its speech can be used (from memory; read the licence file again before use).
- Quality: the measure agent gives it 11 on our scale, near real speech. So it is a good enough target.
- It gives any text, thus as much speech as we want, and equal pitch and times are easy to get with our aligner.
- Against it: it is one more voice, so the constants of the voice and the planner's man must be fitted again; the network would learn the faults of that voice; the engine must still copy it.
- When to do it: only if the second data curve below shows a clear gain from more speech. Before that, five more ARCTIC men with one shared network are nearer to our case.

### Why it is not perfect: `w574`, T20 [measured]

Error of the spectrum by class (`why.py`), planner -> `w574` (WORLD copy): vowels 6.5 -> 3.6 dB (1.1), fricatives 6.1 -> 3.4 (1.8), stops 5.5 -> 3.1 (1.6), nasals 5.1 -> 3.0 (1.0), L 6.3 -> 3.4 (1.1), glides 5.8 -> 3.0 (0.9), R 5.4 -> 3.0 (1.0), affricates 6.7 -> 3.5 (2.2).
Worst phones: AY 4.4, Z 4.0, SH 4.0, AH 3.9, IH 3.9, EY 3.9.
- Vowels and consonants: errors of about the same size; no class is the one cause. Vowels have the most frames (1,766 of 5,182).
- Movement: 0.90 in vowels, 0.88 to 0.91 in L, glides and R (1 = recording). So the movement is about 10 % too small in the voiced sounds; in fricatives (0.96) and nasals (1.03) it is correct.
- Level: vowels are 1.3 dB too loud and pauses 0.6 dB too soft.
- Source or mouth: the half tests do not answer this. The parts far from the recording are fault7 and utmos, and a WORLD copy is far away there too (+66 and +114 over the recording; `w574` +80 and +124).

Sentence by sentence (correlation with the WORLD copy r = 0.65, n = 20):

| sentence | w574 | near6 | near9 | fault7 | utmos | WORLD copy | planner |
|---|---|---|---|---|---|---|---|
| b0109 | 86 | 51 | 58 | 77 | 159 | 82 | 129 |
| b0048 | 85 | 66 | 68 | 87 | 119 | 93 | 137 |
| b0107 | 74 | 21 | 36 | 74 | 166 | 53 | 116 |
| b0073 | 70 | 40 | 53 | 50 | 136 | 42 | 130 |
| b0019 | 65 | 46 | 58 | 41 | 114 | 59 | 127 |
| b0131 | 61 | 47 | 74 | 2 | 122 | 61 | 134 |
| b0122 | 58 | 50 | 84 | 25 | 74 | 40 | 151 |
| b0004 | 58 | 30 | 48 | 66 | 88 | 41 | 114 |
| b0111 | 57 | 36 | 58 | 4 | 128 | 10 | 86 |
| b0013 | 53 | 46 | 61 | 5 | 99 | 45 | 82 |
| b0064 | 52 | 16 | 28 | 45 | 119 | 36 | 108 |
| b0017 | 52 | 48 | 42 | 41 | 76 | 37 | 130 |
| b0016 | 49 | 40 | 47 | 29 | 82 | 58 | 121 |
| b0027 | 49 | 36 | 65 | 4 | 91 | 21 | 113 |
| b0129 | 47 | 31 | 51 | 15 | 90 | 44 | 126 |
| b0061 | 41 | 39 | 54 | 40 | 32 | 44 | 135 |
| b0130 | 39 | 13 | 23 | 85 | 35 | 32 | 107 |
| b0063 | 38 | 21 | 46 | 52 | 34 | 32 | 108 |
| b0006 | 17 | 30 | 48 | -36 | 28 | 41 | 104 |
| b0070 | 16 | 8 | 20 | 15 | 23 | 25 | 91 |

### Data curve with the best form (14:07 UTC) [measured, from zero, 12,000 steps each, one seed]

| | speech | loss, V | `ear`, V | `ear`, T20 | near6 | near9 | fault7 | utmos |
|---|---|---|---|---|---|---|---|---|
| `s192` | 8.5 min | 4.85 | 70 +- 6 | 65 +- 4 | 40 | 55 | 50 | 114 |
| `s574` | 27.8 min | 4.67 | 61 +- 5 | 55 +- 4 | 32 | 49 | 27 | 112 |

Paired on T20: `s574` minus `s192` **-10 +- 2** (17 of 20 better); on V -9 +- 3. **By the rule, more speech helps this form.** The first curve (no gain from 192 to 400) was limited by its form. The gain is in near6, near9 and fault7, not in utmos (-2 +- 4).
`s574` against `w574`: T20 +2 +- 2, V -1 +- 2. So one run from zero reaches the same level as the chain of four runs. `s574` has a better fault7 (-9 +- 4) and a worse utmos (+21 +- 4); its gate result is FAIL by utmos only.
`s574` includes the sentences over 3.4 s and `s192` does not; seeds were not repeated.
What this says about a teacher voice: it is now worth a test (more speech did help), after more ARCTIC speech or together with it.

### Work of the machine

For some minutes at a time, short jobs (render, score) ran beside two trainings, so I had three processes and not two. At 11:22 UTC a third fitting job started by mistake; I stopped it after less than a minute.
