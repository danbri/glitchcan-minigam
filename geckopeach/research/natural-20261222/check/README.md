# Independent check of the network voice "man 2 (trial)" (2026-12-23, started 12:15 UTC)

Branch `wip/geckopeach-check`. The task: find faults in the results of the timing, port and join work.

## Rule for the 20 fresh texts C (written 12:30 UTC; the word errors were known then, `ear` was not)

`texts-c.json`: 20 texts that I wrote, in no other set. The frozen voice of the page speaks them one time.
The claim "much better than the live man" is confirmed if `ear` is better by more than 2 paired SE and the words wrong are not more than those of the live man. If not: refuted.

## Results (12:15 to 12:42 UTC)

**The trial voice was already on master and on the live page when this check began** (merge 9c823269d, 12:15 UTC; all 11 files that I compared are the same bytes on the live site). The check used these files and the tip of `wip/geckopeach-netvoice`.
**Safe as a trial: yes**, with the repairs below. No fault makes the present voices sound different. No person has listened, and no iPhone was used.

| attack | result |
|---|---|
| test sentences in the training | none: 0 of T20 and 0 of V in the lists of n400, x400, y574, w574 and their starts; the pitch bank has exactly the 574 permitted sentences; no sentence after b0148; no shared four words between training and T20, V or N (`leak.py`) |
| the test on N | code frozen 11:46:22, first sound of N 11:46:44; the 20 sounds come out again as the same bytes with the code of now. T20 also |
| **fresh texts C** (mine, one run, n = 20) | **ear 56 +- 3, live man 109 +- 4, paired -53.0 +- 3.8, 20 of 20 better.** Words wrong 1.9 % and 3.8 % (-1.9 +- 1.5: not worse, not proven better). **Confirmed by the rule** |
| only the colour of the microphone? | no: the live man with the long-term spectrum of man 2 (`colour.py`) has 108 (109 before) |
| pitch movement in the sound, C | SD 2.52 +- 0.14 semitones (live man 1.91; training recordings about 2.45) |
| values of a recording | "nothing comes from a recording" was too strong: the pitch uses a bank of measured movements of training sentences. Text corrected here |
| the gate | `gate.json` has one commit (08:04 UTC), not changed. Milestone gate still FAIL (fault7 +0.88, limit 0.86) |
| choice of y574 | **weak point of the method.** At 11:25 the rule refused y574 (V -1.8 +- 2.0) and its T20 score was seen (-6.6 +- 0.9). At 11:27 the new rule J1 made y574 the default. So T20 was known when the rule turned round. No harm found: with the new timing V gives -3.7 +- 1.4, which also passes the old rule, and N and C are clean |
| present voices | same bytes as 007b70b31 (before the merge): 40 renders (5 voices, 3 back ends, other rate and pitch), 10 sentences, 5 songs |
| clipping, not finite, crash | 72 runs at the limits of Rate and Pitch: highest peak 0.69 after the page gain, 0 failed (`sweep.mjs`). Clicks on C 0.04 for each second |
| page, headless Chromium | passes at 320 to 768 px, missing file, quick presses, change of voice (`stress.mjs`). First sound on a new page 1.8 to 2.1 s in 3 runs at load 8 (the record says 0.6 s) |
| WebKit | speaks in WebKitGTK 2.52 on Linux, also when the data comes 6 s after the press. This is not iOS |
| long text | 6.9 minutes of speech: 1.5 s of plan before the first sound |
| dead outputs | confirmed on C: no breath at the glottis, no hiss inside the mouth |

### Faults of the page

1. **New, repaired on this branch:** the page loaded the code of the trial voice at the start, for all visitors. `spoken.js` has look-behind patterns, which Safari before 16.4 cannot read, so on such a phone **no voice of the page would work**. Tested with a missing module (the present man was silent); old Safari itself not tested.
   Now the code loads only when man 2 is chosen, and the audio context starts in the press. Both page tests pass.
2. Old, not repaired: Stop while a voice loads does not stop it (also in the page before the merge).
3. A clip with recordings had no licence line beside it (`pros/clips`); added.

    node stress.mjs <repo root> [picture.png]; node sweep.mjs <geckopeach dir>; node same2.mjs <other geckopeach> <this geckopeach>; python3 leak.py
    WebKit: apt-get install webkit2gtk-driver xvfb pulseaudio; Xvfb, a null sink, WebKitWebDriver --port=4455, server.mjs; then node wk.mjs <url> man2
