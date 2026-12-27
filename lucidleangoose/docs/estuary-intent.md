# Estuary Hall · the second attempt

[Counter](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-4b/?view=apple) · [Same request with fruit on the floor](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-4b/?view=apple&fruit=floor) · [Walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-4b/?view=walk)

At the counter, wait for the lift, press **Pick / drop**, let the fruit fall, then press again. Watch the hand, the feet and the caption. In the floor comparison the apple starts down there. Try **Gust** during a reach or **Stop** during a walk. Allow time for the planted foot to accept the load and the moving foot to finish. Simulation time can run slowly.

Hall 2 tied the button to a clock. Each press after release started the same shoulder, elbow and finger sequence, even with nothing to grasp. Hall 4b passes a request into the WebGPU simulation. The measured fruit position, speed and stance decide if the counter reach can start. Its muscle timing is still specific to this counter. Holding requires opposing finger contact and measurable lift. A low fruit interrupts the attempt. A fresh request there makes Ana attend to the fruit and attempt a short adjustment if it is safe. **She cannot squat and pick it off the floor yet.** The sensor currently reads the rigid body directly, even if another character blocks the view.

The green Ana can now ask the balance controller for steps along a short aisle. Each request depends on current foot positions, balance, available room and other actors. The muscle solver can recover instead. There is no general route planner or learned walking policy here.

## Checks on 27 December

Chromium WebGPU (SwiftShader), physics at 240 Hz, four ticks per decision. Times below are simulated. No claim about real-time speed on a phone.

| Test | Ana in blue | Green, midpoint of ankles |
|---|---|---|
| Counter, call, gust at 4 s, drop at 4.4 s, request again at 5.2 s | Grip detected, 154 mm lift, then tracking with fruit centre at 35.95 mm (radius 36 mm) | 0.857 m in 8.5 s |
| Gust 1.2 s into the reach, no walk | No grip, less than 0.001 mm lift. Fruit knocked to floor | 0.004 m in 4 s |
| Same request with fruit already down, calm | No grip or lift. Tracked fruit, checked head pitch and turn | 0.756 m in 8 s |

All three runs finished without a fall. On the low requests the hand stayed within 0.283 m forward of the origin, well behind the counter target at 0.417 m. Maximum sampled coordinate error between physical links and skin transforms was below 0.0000002 m. Wildlife pads stayed planted across 6,899 and 5,988 stance comparisons, but one limb stretched to 1.185 times rest length in the calm trial. That is a remaining weakness. None of those measurements establishes a natural human gait.

The targeted suite passed 81 tests. Lake built the guard proofs and all ten generated files matched. The exact rational Lean model covers the reach gate and low-fruit interruption. It excludes shader rounding, balance and physical grasp success.

## What failed

* Requesting 16 cm with the original settings led to recovery steps in the opposite direction. In one 1,400-tick JS trial the net was just 12 mm. Shorter requests, 22 cm stance width and at least 0.59 s between requests worked better.
* The Hall 3 view clipped feet and the controls covered the fallen apple. Versions 3 and 3b turned the head the wrong way. Solver +X maps to Hall +Z and solver +Z maps to Hall −X. The two-sided test now gives −7.07° and +7.06° for fruit 35 cm either side, about 14.4° down. This is a small orientation cue. There is no eye fixation.
* The workspace went offline during the first trial. The reconstructed 3c camera cleared the collision solids in projection but a rendered leaf obscured the walker. Hall 4 uses the standard snapshot build and moves the camera across the aisle. The environment and occupants are unchanged. Inspected the aisle at 1120 × 710 and 390 × 844. Moving actors may still occlude one another.
* Hall 2 and its trials remain [available for comparison](estuary-hall.md).

* On a narrow screen, parts of the Hall 4 caption disappeared where the sky was visible between beams. Hall 4b draws the caption quad last in the same GPU pass. The GPU selects its texture row directly from the actor state. No per-frame map or readback. The extra four vertices are independent of room complexity.

## Are the three bodies interchangeable?

One controlled JS check varies only the strength multiplier with the same mass, arm settings, fixed ground, straight objective and stopping rule. Advance is the change in the midpoint of the ankle links. A request can be interrupted or corrected. Count actual loaded landings separately in a GPU trial.

| Strength | Requests | Advance in 8.5 s | Quiet at end |
|---|---:|---:|---|
| 0.94 | 11 | 1.063 m | yes |
| 1.00 | 11 | 0.975 m | yes |
| 1.06 | 10 | 0.986 m | yes |

At 1.00 the same leg was requested twice in succession once. At 0.94 the body went slightly farther than at 1.06. Balance and stepping time matter. These short, slow trials do not establish transfer to other proportions or natural walking.

## Release checks

From `lucidleangoose/` with dependencies and Lean installed, run

```sh
node scripts/estuary-aisle.mjs --strengths
npm run verify:lean
node --test tests/estuary-hall.test.js
node scripts/estuary-check.mjs 2040 --retry --walk
node scripts/estuary-check.mjs 1920 --floor-apple --walk --calm
node scripts/estuary-check.mjs 960 --interrupt
node scripts/estuary-browser.mjs /tmp/hall
node scripts/estuary-browser.mjs /tmp/aisle --aisle --quick
node scripts/estuary-browser.mjs /tmp/low --floor-apple --quick
```

Only the test harness reads GPU state back. Keep generated files out of commits that would replace frozen snapshots.

Start an identical pick with a moving apple, with the apple on the floor and with the apple on the counter. Check the hand and the contact state after release, including an interruption before closure. Test walking with and without the gust, stopping in mid-step and a blocked aisle. Verify the rendered pose against the body's links, using the phone layout and a wide view. A low request may select a step or refusal. There is no trained squat yet.

## What would make this a transferable skill?

1. **Check the interface.** The [learned dance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=dance) runs separately in [WebAssembly](../src/engine/ana/dance.js). [Its tests](people-body/dance.md#L708-L724) measured about 11 steps in 10 s, zero falls in 240 held-out songs. Dancing in place does not measure travel. Replay the same sensed joints, loads and beat histories through the reference and a GPU implementation. Compare muscle drive, swing foot, requested landing and turn before comparing the two free-running bodies.
2. **Learn to arrive and stop.** Condition the controller on relative destination, facing, desired speed and available footholds. Test unfamiliar layouts, body proportions, interruptions and moving neighbours. Measure distance to goal, stopping error, falls, loaded sole slip and recovery, including refusals. Reward stable arrival with a hand in reach of the target.
3. **Pick from a range of heights.** Choose a stance within reach. Lower the hips under load, keep balance, close the fingers, check contact and load, then rise. Move the fruit halfway through, obstruct it or let another actor take it. A miss must return to sensing. Report success only if the intended fruit rises with a sustained grip.
