# Attack on the results of the gate, tract and controller agents (started 14:10 UTC, 2026-12-23)

Branch `wip/geckopeach-attack2`. Large files: `/home/user/wt-diff-dl/attack2`. `ear` x 100, reference without `bdl`, lower is better. No sentence after bdl-b0148 is used.

## Rules, written 14:10 UTC, before any result of this attack

A claim is **refuted** when my test contradicts it, **unproven** when the evidence does not reach it, **confirmed** only when I made it again or read it in code that cannot give another result.

- **C1 split.** The lists of training, choice and test are made again from the logs. One T20 sentence (or a text with 5 equal words in a row) in the training list = leak.
- **C2 same result.** T20 rendered again from the committed `nets/w574.pkl` and scored: the mean must be within 1 point of 53.
- **C3 pitch leak.** The network gets the closure instant of each pulse, so also the jitter and the exact place of each pulse. Test: the same sentences with a pitch track smoothed over 50 ms, random jitter of 0.6 %, another random phase, and nothing else of the pulses.
  Paired change over +10 and over 2 SE = the 53 depends on more than "pitch"; under +5 = the claim stays. Between = say the number.
- **C4 choice leak.** Nine networks were scored on T20. If T20 steered the work, the gains on T20 are larger than those on V. Test: gain of each step on T20 minus the gain on V (V steered the work openly).
- **C5 new texts.** 20 texts that I write now (`texts.json`; not from ARCTIC), from text only, `w574` in the Python copy, against the live man with the same pitch and times. The claim "62 against 105" holds if the paired gain is 25 or more. A judge that nobody used (DNSMOS P.808 and SIG) must agree in sign by more than 2 SE; if not, "more natural" hangs on one family of judges.
- **G1** the baselines of 5 clips scored again must be equal to 0.01.
- **G2 holes of the gate.** Ten bad voices made from the recordings (ring modulators of 15, 50 and 80 Hz; constant pitch by PSOLA, not by WORLD; comb filter; robot vocoder with one fixed period; pitch movement at half with PSOLA; formants moved down 20 % ("foghorn"); clipping; the words in reverse order). A voice that is an obvious fault to the design (robot, constant pitch, ring) and is not FAIL = a hole.
- **T1 live voices.** All voices, 6 sentences that the agent did not use, and one song, against master before the work: one different byte = refuted.
- **T2 hiss.** My own solver (chain of tubes in the frequency domain, not `tract.c` or `model.py`) with a pressure source at a junction. The repaired engine must be within 1 dB of it to 5 kHz and the old engine must not.
- **T3 gate of the tract.** The same ten sentences with two other noise seeds and the reference without `bdl`: both costs must stay under 10. Then the controls of the network itself (`w574`, T20) through the live voice, because this is the use: cost under 10.
- **Short fits:** a comparison of two forms with fits that still gain is "unproven".

## Results so far (14:21 UTC) [measured]

- **C1**: no T20 or choice sentence, and no text with 5 equal words in a row, in the 574 training sentences; none after b0148. Holds.
- **C2**: rendered again from the committed file: 53 +- 4, the same four parts. Holds.
- **C3**: smooth pitch, new jitter, new phase: 49 +- 4, better and not worse. No leak through the pulses. Holds.
- **C4**: gains on T20 / V: n400 to x400 -15 / -11, to y574 -8 / -8, to w574 -5 / -5; s192 to s574 -10 / -9. No sign that T20 steered the work.
- **G2, the large hole**: the same recordings with a CONSTANT pitch made with Praat PSOLA (measured pitch SD 0.14 semitones; recordings 2.57) get **PASS**: `ear` 35 +- 4, better than WORLD (45) and better than the network (53).
  So the gate does not see a monotone voice at all. "The gate fails the constant pitch" is true only for a constant pitch that also has the damage of WORLD.
- **T1**: 60 speech renders and 2 songs, same bytes as before the work; the switch on does change the bytes (control). Holds.
- **T2**: one step of the engine against the algebra of a series pressure source, 400 random tubes: old engine breaks the flow (error up to 0.87 of 1), repaired engine exact to 5e-15. Holds.

**Added 14:24 UTC, before the result, after I saw that the gate passes a constant pitch:** the network `w574` itself with a constant pitch (the median of the sentence, jitter 0.6 %; pulses and the pitch input). If its `ear` is not worse than 53 by more than 5, the score of the network also says nothing about the melody.
