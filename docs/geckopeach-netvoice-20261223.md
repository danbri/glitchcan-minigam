# Geckopeach: the network voice in the browser (2026-12-23)

Work: branch `wip/geckopeach-netvoice`. Tools: `geckopeach/research/natural-20261222/port/`.
The network (`research/natural-20261222/ctrl/`, file `nets/n400.pkl`) makes mouth AND source of the physical engine from phones. This record is about the port to plain JavaScript, the stream and the trial voice on the page.
`ear` x 100: 0 = real speech, 100 = our live voices, lower is better. No person has listened, if the text does not say so.

## Rules (written 2026-12-23 09:32 UTC, before any result)

1. **Same tracks.** JavaScript and Python get the same phones, times, closure instants and planner tracks of T20. The largest difference of each of the 22 tracks, as a part of its range, must be under 0.001 (weights as 32-bit numbers).
2. **Size of the weights.** 8 bit is accepted when, on the 20 held-out sentences V (not T20), the paired change of `ear` against 32 bit has mean + 1 SE of 2.0 points or less. If not, 16 bit with the same rule. If not, 32 bit.
3. **Same sound.** On T20: sound of `src/control-voice.js` with the accepted weights, minus the Python render, paired, mean of 3.0 points or less. If mean + 1 SE is more than 3.0, the record says "passed, not sure".
4. **Stream**, headless Chromium on this shared machine: first sound 0.5 s or less after the button when the files are in the cache; no gap in 30 s of speech; audio thread 50 % or less of real time.
5. **Present voices**: same bytes as origin/master for all five voices (speech) and for the song; `tools/check.mjs` passes.
6. Choices that only the live voice needs (silence before and after a sentence, jitter of the period) use physics, the training data, or V. T20 with the live pitch and times is scored once, at the end, for the report.
7. (09:39 UTC, before any score of the voice from text) **Speech rate of the trial voice.** Our rules speak the 20 texts of V in 84 s; the man of the recordings needs 49 s, and the network learned his short phones. Candidates: rate 1, 1.3 and 1.6 of the present rules, texts of V. A rate other than 1 is used
   only if `ear` is better than at rate 1 by more than 3 points and more than 2 paired SE, and the words wrong (Whisper small.en) are not more than 2 points worse. The live man is scored at the same rates, for comparison. Then T20 texts once with the chosen rate.
