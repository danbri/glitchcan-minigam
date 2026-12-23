# Controller: mouth and source from phones, for sentences that it never saw

Started 2026-12-23, 07:27 UTC. Branch `wip/geckopeach-controller`. Only the pitch (closure instants of the glottis) and the phone times come from the recording of a test sentence. Nothing else of it is fitted.
One man (CMU ARCTIC `bdl`). `ear` x 100: 0 = real speech, 100 = our live voices, lower is better.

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
