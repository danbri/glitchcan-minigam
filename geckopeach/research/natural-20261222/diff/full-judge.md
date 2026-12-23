# The full judge on the fits (run by the coordinator, 2026-12-23, 00:50 UTC)

ear.py of wip/geckopeach-ear; 0 = real, 1 = the live voices. Six sentences: a0001 a0002 a0003 a0004 a0006 a0010. The man bdl is in the reference of near6 and near9, so these two columns can favour copies of bdl (near.json has the values without him).

| version | ear | near6 | near9 | fault7 | utmos |
|---|---|---|---|---|---|
| A | 1.11±0.07 | 1.09±0.04 | 1.41±0.05 | 0.90±0.11 | 1.05±0.15 |
| B | 1.10±0.05 | 1.04±0.02 | 1.23±0.07 | 0.68±0.13 | 1.47±0.12 |
| a | 0.88±0.11 | 0.33±0.11 | 0.35±0.19 | 0.84±0.17 | 2.02±0.23 |
| b | 0.68±0.12 | 0.23±0.13 | 0.28±0.20 | 0.60±0.19 | 1.62±0.25 |
| d | 0.43±0.12 | 0.09±0.14 | 0.24±0.21 | 0.29±0.20 | 1.11±0.22 |
| world | 0.37±0.11 | 0.08±0.15 | 0.24±0.21 | 0.46±0.20 | 0.71±0.10 |
| rec | -0.14±0.08 | -0.02±0.18 | 0.20±0.23 | -0.35±0.18 | -0.39±0.03 |

A: live man from text. B: rules at the recorded times and pitch. a: present controls, fitted. b: free area function. d: b + a small filter that is not physical. world: WORLD resynthesis. rec: the recording.

Result: near6 and near9 fall to about 0.3 for a, but fault7 stays near the live voice and utmos becomes worse. The gain of a in the full judge is therefore about one fifth, not four fifths.

## Longer fits (coordinator, 01:52 UTC)

750 steps in place of 250. `ear` for each sentence:

| sentence | a | a-long | b | b-long |
|---|---|---|---|---|
| a0004 | 0.39 | 0.15 | 0.14 | 0.00 |
| a0003 | 0.96 | 0.66 | 0.85 | 0.62 |
| a0010 | 1.09 | 0.82 | 0.76 | 0.62 |
| mean of the three | 0.81 | 0.54 | 0.58 | 0.41 |
| a0001 (FAILED RUN, do not use) | 1.11 | 1.07 | 1.04 | 1.18 |

**Fault in the long runs:** the loss becomes nan after 300 to 500 steps in a-long a0001 and a0002, b-long a0001, self-a-long a0004 (also b-slow a0010). The parameters then stay at a bad point.
The sound of a-long and b-long a0001 has more than two times the level of the short fit and it clips. A long fit must stop at the last finite step, or keep the best parameters. Do not put these runs in a mean.

## All long fits after the repair (coordinator, 02:22 UTC)

All runs have 749 steps and no bad step. `ear`, paired by sentence, +- SE: a 0.82 to 0.56 (ten sentences, change -0.26 +- 0.03); b 0.61 to 0.46 (eight sentences, -0.14 +- 0.04; a0006 and a0011 were still running).
Live man from text on the same ten sentences: 1.10. WORLD of the recording: 0.36. a-long against WORLD: +0.20 +- 0.05. b-long against a-long: -0.10 +- 0.03. Files: ear-long-a.json, ear-long-b.json.
Listening file `clips/learned-controls-2.mp3`: for each of a0008, a0007, a0002: the live man from text, a-long, the recording (CMU ARCTIC bdl).

## Long control fits (coordinator, 02:44 UTC)

Four sentences (a0001 a0003 a0004 a0010), `ear`: plan-long (articulators and velum of the planner kept, all sources fitted, 749 steps) 1.43 +- 0.09; a-long on the same sentences 0.60; live man 1.09.
So a fitted source on the movement of the planner is worse than the live voice in the full judge. UTMOS22 has the largest part of it (3.23).
Error of the method, our own render copied (self-a-long): 1.30 +- 0.15 against 1.06 +- 0.09 of its target: +0.24 (250 steps: +0.39).

## Anatomy with long fits, and one target per phone (coordinator, 03:28 UTC)

`ear` x 100, 749 steps, by sentence:

| | a0001 | a0002 | a0003 | a0004 |
|---|---|---|---|---|
| a, full tracks | 77 | 86 | 66 | 15 |
| a, one fitted target per phone (ph1) | - | - | 80 | 8 |
| a, two fitted targets per phone (ph2) | - | - | 63 | 12 |
| b | 78 | 71 | 62 | 0 |
| c = b + more anatomy | 99 | 73 | - | 9 |
| d = b + small filter | 38 | 60 | - | -19 |

- c against b with long fits: three sentences, mean 60 against 50: still no gain from more anatomy.
- ph1 and ph2: only the articulators, velum and lateral port have targets; the SOURCES keep full tracks. Two sentences only; more were running.
- Simplified AFTER the fit, ten sentences (ear14.json): a-long 56; smoothed articulators (lp) 147; one target per phone (ph) 143; also for the sources (ph-src) 177; a table of targets without context, from the other sentences (lab) 212.

## Fitted targets per phone, four sentences (coordinator, 03:38 UTC)

`ear` x 100 (a0001 a0003 a0004 a0010). a, full tracks: 77 66 15 82, mean 60. ph1: 62 80 8 78, mean 57. ph2: 70 63 12 79, mean 56. Sources: full tracks in all three.
tgt1 (one target per phone for the sources, Rd and the pulse level too, no shift of single pulses; `--srctargets 1`), two sentences: a0003 112, a0004 31.

## Targets for all controls, four sentences (coordinator, 03:49 UTC)

`ear` x 100 (a0001 a0003 a0004 a0010). tgt1 (one target per phone, all controls): 135 112 31 100, mean 95. tgt2 (two): 130 72 25 89, mean 79. ph1 (one for the mouth, full tracks for the sources): mean 57. Live man: 109.

## One fitted target per phone for the mouth, ten sentences (coordinator, 04:00 UTC)

`ear` x 100: a-long (full tracks) 56, a-ph1 56; paired difference -0.1 +- 4.1. The sources have full tracks in both. File: ear-ph1-ten.json.

## A shared table of mouth targets on new sentences (coordinator, 04:33 UTC; not complete)

`joint.py`, 48 training sentences, 80 visits each; the sources are fitted for each sentence. `ear` x 100:

| | new: a0001 | a0003 | a0004 | a0010 | six training sentences, mean |
|---|---|---|---|---|---|
| joint-tab, one table | 145 | 184 | 100 | running | 165 +- 14 |
| joint-ctx, with the phone before and after (additive) | 151 | 187 | running | running | 156 +- 11 |
| own targets for the sentence (a-ph1) | 62 | 80 | 8 | 78 | 56 (ten sentences) |
| live man | 88 | 107 | 109 | 130 | 110 (ten sentences) |

The training sentences are as bad as the new ones. So the shared model does not fit its own training data well enough; this is not a failure to generalise. Not known: too simple a model, or too few steps.

## Network controllers started (coordinator, 04:47 UTC)

Table tests complete, four new sentences: joint-tab 146 +- 17, joint-ctx 150 +- 14 (`ear` x 100).
Running: joint-net48 (`--net 128 --netlr .002 --visits 300`, 48 sentences) and joint-net12 (`--net 256 --netlr .002 --ntrain 12 --visits 750`). Question of net12: does a network reach about 60 on its own TRAINING sentences?
Rule, fixed before the first score: yes at 75 or less (mean of six training sentences); no at 110 or more (the live man); between: more steps first. Logs: /home/user/wt-diff-dl/joint-net*.log. joint.py now has --netlr, --ntrain and a checkpoint every 50 visits.

### joint-net12: verdict (05:29 UTC)

YES by the rule. End of the training (750 passes), `ear` x 100: the same six training sentences 63 +- 9 (75 at pass 300, 65 at pass 450; live man 110; tables 165 and 156; own targets 55). The other six training sentences 45 +- 8.
A network of 2 x 256 values can hold the mouth movements of 12 sentences. It says nothing about new sentences.
joint-net48 on the same six training sentences: 111 at pass 100, 88 at pass 150.
joint-net12 on the four NEW sentences (05:42 UTC): 168 +- 11 (live 109, own targets 57, tables 146 and 150). It learned its 12 sentences by heart. This was expected with 12 sentences; joint-net48 is the first useful test.

### joint-net48: result (05:58 UTC)

`ear` x 100, sources copied, mouth from the network (128 hidden values, 300 passes over 48 sentences):

| sentences | net48 | for comparison |
|---|---|---|
| six training sentences (same as net12) | 75 +- 8 | live 110 |
| ten other training sentences | 64 +- 6 | |
| **four NEW sentences** | **143 +- 9** | net12 168 +- 11, tables 146 and 150, live 109, own targets 57 |

Spectral loss on the four new sentences: net48 3.36 3.57 2.86 3.55; net12 3.64 3.76 2.92 3.70; table 3.48 3.71 2.79 3.70; table with neighbours 3.46 3.74 2.92 3.75. Training loss of net48: 2.49.
So net48 learns its sentences by heart and is NOT better than a table on new ones. There was no dropout, no early stop and no held-out loss in the training. Four times more sentences gave 168 to 143.
Two points do not make a curve. Cheapest next test: the same network with about 100, 200 and 400 sentences, a held-out loss and an early stop, to see if the distance on new sentences goes under the live voice BEFORE the long training.

### joint-net192 and joint-net192d started (06:15 UTC)

Question: does more speech bring NEW sentences under the live voice? Same network (128), 192 training sentences, 75 passes (14,400 steps, as net48), 8 other sentences only for a held-out loss (their sources are fitted, the network does not see them), shared values from the best held-out pass of the second half, same four test sentences. net192d has dropout 0.2.
Reading, fixed before the first score (mean of the four): under 109 (live) = more speech helps enough to go on to the long training; 130 or more = the form of the network or of the loss must change first; between = add the 400-sentence run.
Four sentences are few (SE about 10). Sentences: the first 620 of the corpus that align (483 are short enough); 8 did not align. The final test of milestone 1 must use sentences after bdl-b0148.

### joint-net192 and joint-net192d: result (07:54 UTC)

`ear` x 100, mean +- SE. The four new sentences are the same as before; the sources of the test sentences are fitted (750 steps), the mouth comes from the network. The best held-out pass was 73 of 75 in both.

| sentences | net192 | net192d (dropout 0.2) | net48 | tables | planner's movement, sources fitted | live man | own targets |
|---|---|---|---|---|---|---|---|
| four NEW | **115 +- 15** | 123 +- 14 | 143 +- 9 | 146, 150 | 143 +- 9 | 109 | 57 |
| training | 122 +- 8 (7) | 145 +- 7 (7) | 64 to 75 | 156 to 165 | | | |

Paired, four sentences: net192 against planner's movement -28 +- 9; against net48 -28 +- 15; against the live man +6 +- 18. Dropout +8 +- 4 (worse).
Parts of net192 on new sentences (near6, near9, fault7, UTMOS22): 47, 52, 120, 240; live man 112, 142, 90, 92.

- **Rule: 115 is between 109 and 130, so the next step is 400 sentences.** The workflow test (48, 192, 400 sentences, 20 new test sentences, nothing fitted) does this; there is no separate run.
- **The network no longer learns by heart:** new sentences are as good as training sentences. But the training sentences are now bad (122; net48 had 64 to 75). Each sentence got 75 passes and not 300. So now the training is too short or the network too small [inferred]. The training loss still fell at the end (3.07).
- near6 and near9 are half of the live voice. The bad parts are UTMOS22 and `fault7`, in ALL fits where the mouth is not free (UTMOS22 240 to 323). Idea, not tested: the free sources move fast to repair errors of the mouth, and this sounds rough. A source from a network cannot do that.
- Limit: four sentences, used in all earlier tests. Only a direction.
