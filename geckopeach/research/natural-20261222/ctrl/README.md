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

