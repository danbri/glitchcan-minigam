# Speed of the offline lab

The owner said on 2 January 2027 that 10 minutes for 62 trials is far too long, and that is correct. This page gives the cause and the
correction. Speed is in body-seconds per second: simulated seconds of all bodies together, divided by real seconds. 4 CPU cores, no GPU.

| Change | 48 bodies, or as given |
|---|---|
| Before: Chromium with SwiftShader, 6 bodies | 0.72 |
| Mesa llvmpipe through Node and Dawn, 24 bodies | 1.47 |
| The solver skips zero entries, 24 bodies | 1.87 |
| One body per vector lane in the serial stages, 24 bodies | 4.30 |
| 48 bodies, one network for each body, new trials enter at once | 5.2, with the start time |

Cause: `factor`, `gather` and `integrate` were written with a workgroup size of 1. A vector unit of 8 to 32 lanes then used one. This is also
true on a real GPU. The `integrate` stage alone took 61 % of the time. It is now 13 times faster. Bounds checks cost almost nothing.

Use: see the header of `scripts/ana-fast-lab.mjs`. Set `DAWN` and every search and test that calls `openLab` or `labs` uses it.

## Check of the same motion
Two sets of 6 bodies for 4 s: pushes and winds with Stand 6, and weight requests with Stand 3. Old sources in the browser against
new sources in Node. The 11 bodies that stand agree in hip height to 1 mm and in foot load to 0.01 body weight, and the same body falls in both. The
last bits differ, because the sums run in another order and the two drivers round differently. The fall itself ends differently (0.137 m and
0.110 m hip height). Results near the limit of balance can change, so compare recipes only inside one lab.

## What is still slow
At 48 bodies: matrix products of the network, the sensors, and the setup of the contact rows, about equal. The aim of thousands of trials per minute needs a
real GPU. One 9 s trial takes about 1.7 s here.
