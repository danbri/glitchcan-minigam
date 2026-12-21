# A free ball and two opposing muscles

21 December 2026 · [Tennis](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?test=tennis) · [Volleyball](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?test=volley) · [Miss](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?test=tennis&aim=1.4) · [Guided comparison](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?action=yield)

![Tennis rebound with sampled path](ball/return.jpg)
![Larger ball approaching the arm](ball/volley.jpg)

In the [elbow experiment](elbow.md) the guided obstacle could supply unlimited energy. In this test, after launch, the ball falls under gravity and both bodies respond. The dots are the last flight's GPU samples at 120 Hz. Slow motion changes playback speed only. The 120 g, 248 mm link with a 40 g end load is a bench instrument. The mass and tissue parameters do not represent a human forearm.

## One step

- [Contact kernel](../../src/engine/characters/vbd-ball.js) advances conservatively toward the rotating capsule, using linear speed plus maximum tip speed as a bound. Up to 32 iterations, 1 µm gap tolerance, one fast impact per step. The approach threshold is 0.15 m/s.
- For normal speed v < 0 and signed moment arm r, the impulse is −(1 + e)v / (1/m + r²/I). Apply equal and opposite impulses to the ball and shaft. Advance with the velocity jump for the remaining fraction of the step. Recover the full velocity change after the angular solve. J/h is a step average for the load sensor.
- For slow compression the free ball can move away. Eliminating its normal displacement gives the effective stiffness km/(m + kh²) in the angular solve.
- [Lean](../../lean/VBD.lean) checks the local impact velocity, energy, split-step and reduced contact identities over exact arithmetic. The GPU tests independently reconstruct the impulses, motion and velocity changes. Neither proves general collision detection or convergence.

## Results

Five sweeps per 1/120 s, 374 vertices, 1,440 tetrahedra. Hold a 60° goal for 2.5 s, throw, measure for 2.5 s. Browser WebGPU using software Vulkan. Angles are degrees above downward vertical. Volume is the range of individual tet volume ratios over the test.

| Solver | Ball | Impulse (N·s) | Lowest | Highest | Final | Volume |
|---|---|---:|---:|---:|---:|---:|
| AVBD | Tennis 57 g | 0.17816 | 32.57 | 64.21 | 60.04 | 0.912–1.110 |
| AVBD | Same launch, 105 g | 0.26668 | 18.33 | 68.04 | 60.24 | 0.892–1.135 |
| AVBD | Volleyball 270 g | 0.33045 | 7.48 | 72.58 | 60.56 | 0.875–1.154 |
| VBD | Tennis 57 g | 0.17833 | 31.55 | 65.08 | 60.12 | 0.809–1.401 |
| VBD | Same launch, 105 g | 0.26695 | 16.53 | 69.49 | 60.38 | 0.775–1.490 |
| VBD | Volleyball 270 g | 0.33069 | 4.50 | 75.82 | 61.00 | 0.766–1.524 |

Changing mass alone matters. The heavier tennis ball lowers the minimum by another 14.24° with AVBD. In the 20 m/s crossing test both endpoints of the step are outside the capsule. The collision occurs 0.825 ms into the step and transfers 1.539 N·s. A 0.5 mm miss gives zero impulse. A hit through the pivot transfers linear impulse with zero moment.

Run from lucidleangoose with Chromium and Lake available.

```sh
(cd lean && lake build VBD)
node --test tests/heath-vbd.test.js
export CHROMIUM=/usr/bin/chromium
for flags in "--island --avbd" "--island" "--avbd" ""; do
  node scripts/heath-vbd-check.mjs --ball $flags || exit 1
done
node scripts/build-heath-screen.mjs
node scripts/heath-ball-smoke.mjs
```

The table uses the single-workgroup paths. All four combinations passed the [impact and recovery tests](../../scripts/heath-ball-check.mjs). The browser check covers timing, replay, a miss, the SDF view and phone layout. These are correctness runs. Headset frame times remain unmeasured.

Limits include semi-implicit gravity, constant predicted angular velocity during the sweep, possible misses on very shallow approaches at the iteration limit and impulse absorption at the angular stops. No friction, spin, drag or direct ball-to-tissue collisions. A second collision within a step would require restarting the sweep.
