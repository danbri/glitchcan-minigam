# Geckopeach: timing and pitch from the text, learned from one man (2026-12-23)

Full record with the rules, all tables and limits: https://github.com/danbri/glitchcan-minigam/blob/wip/geckopeach-prosody4/geckopeach/research/natural-20261222/pros/README.md (until it lands on master: branch `wip/geckopeach-prosody4`).
`ear` x 100: 0 = real speech, 100 = our live voices of 2026-12-22; lower is better. All values measured on T20 (20 new sentences, CMU ARCTIC `bdl`). **No person has listened.**

1. The network voice `n400` now speaks from the text alone, better than with the times and the pitch of the recording: **`ear` 65 +- 4**. With our present rules it has 90 +- 4 (paired -25.6 +- 2.8), with the recorded times and pitch 81 +- 4. The live man has 105 +- 4. Wrong words 3.5 % (rules 4.0 %, live man 7.4 %, recording 3.0 %).
2. The present rules cost 9.4 +- 3.4 points against the recorded ones. Measured: they speak 1.6 times too slowly and move the pitch only two thirds as much as the man. That this is the reason is inferred.
3. The usual (mean) length of each phone is best. The man's real deviations of length cost 11 points and more wrong words (V, n = 20). Inferred reason: a very short phone of the man was also said carelessly, and the network copies this.
4. A mean pitch is flat (SD 1.7 semitones; man 2.45). We stretch it by 1.42 and add 0.6 of real deviations from the same man. On T20 SD 2.67 (these recordings 2.64). Our strict range (2.33 to 2.57) is not met on the high side.
5. The irregularity of the man's voice periods is a slow wander from period to period, not the white jitter of our engine, and it is two times larger (0.42 % against 0.22 %). It is now in the pulse times, fitted so that the sound has the same statistics.
6. The closure instants that we took from the recordings hold many picking errors. A repair (`jitter.py refine()`) improves UTMOS22 of the same network by 4.7 +- 1.9 (V, n = 20). The controller training should use it (not tested in a training).
7. Code for the browser: `geckopeach/src/prosody.js`, `geckopeach/data/prosody-man.json` (136 kB), test `node geckopeach/tools/prosody-test.mjs`. No page uses it yet.
8. The gate of the first milestone is still FAIL: only `fault7` is over its limit (+1.13, limit 0.86).

## Questions, commas and the end of statements (2026-12-23, 14:25 UTC, branch `wip/geckopeach-r3-melody`)

Record: `geckopeach/research/natural-20261222/melody/README.md`. The fixed rise of yes/no questions is replaced by ends measured on 372 LibriTTS speakers (CC BY 4.0; only pitch and time, pooled). The ends are now like real ones (distance 0.06, real samples under 0.18; before 1.36),
but `ear` shows no sure gain for questions (-0.5 +- 2.0, n = 30), so the special rule for questions is not met. `ear` also likes real questions less than real statements (+8.7 +- 2.7).
A false jump of the pitch at the end of all statements is repaired: V -2.5 +- 1.1, T20 -3.0 +- 1.3 (n = 20 each).
