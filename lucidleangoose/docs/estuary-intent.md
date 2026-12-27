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

## Tabletop experiment

This is a headless geometry test in the source tree. The public 4b snapshot above predates it. It has no camera capture. Run `node scripts/estuary-check.mjs 0 --table` in `lucidleangoose/`. Use `npm run verify:lean` to check [Intent.lean](../lean/Intent.lean).

[updateSolids](../src/estuary/motion.js) updates the same fixed number of axis-aligned boxes for sensing and physical contact, transforming between room and solver coordinates before the next simulation dispatch. It does not rebuild the rendered room. Each revision is static. There is no observed surface velocity or persistent object identification yet. Body positions stay in the solver.

[The voluntary step check](../src/estuary/intent.js) places the oriented heel-to-toe rectangle at the proposed landing. The entire rectangle must fit on the known flat top of box zero. Expand it by 25 mm in body coordinates. Check the padded bounds against low boxes and check an upright envelope for overhangs even if the feet fit. This last test is approximate. An allowed request can still be changed by the balance controller. There is no guarantee for a step already in flight, an emergency recovery, other actors or missing pieces inside a scan. The Lean theorem covers containment along one axis given conservative projected extents and bounded registration error, not the quality of a scan.

The old decision began shifting weight at a lip with part of the proposed sole beyond it. The first box I tested would still have left 35 mm of toe clearance, so movement there was reasonable. I moved the test obstruction to overlap the proposed footprint by 35 mm. All three fruit trials used the same pick request. The resting fruit triggered the reach. Moving it sideways by 40 mm or giving it a speed of 0.20 m/s prevented the reach.

Walk stayed on throughout the geometry trial. Each condition lasted 160 ticks. We sampled the step phase every four ticks on Chromium WebGPU with SwiftShader, 27 December.

| Geometry in sequence | Samples outside quiet stance | End ankle midpoint along aisle (m) |
|---|---:|---:|
| Table ends at −1.09 m | 0/40 | −1.30535 |
| Full support with a low box | 0/40 | −1.30521 |
| Head-height overhang with toe clearance | 0/40 | −1.30519 |
| Clear aisle | 36/40 | −1.25153 |

No fall or contact overflow was reported. This tests refusal and resumption from stance. It does not establish autonomous navigation or braking while already running.

### A first capture to replay

1. Record time-stamped poses, camera intrinsics, RGB and metric depth or measured geometry. Use an anchored table coordinate frame. Preserve holes, edge uncertainty, object identities and updates. Use the same revision for depth occlusion, the visible surfaces, contact and agent queries. A single photo cannot establish underside clearance.
2. Pick a scale explicitly. A 5 cm toy representing a 1.75 m adult gives 35 body metres per desk metre. A 2 mm error becomes 70 mm at the body, more than the current 25 mm allowance. Erode support by the measured uncertainty and expand obstacles before testing. Keep noisy observations from imparting fictitious impulses. For ordinary-looking miniature people start with human time and gravity in body coordinates, and document the resulting scaled motion.
3. Give several actors independent exploration goals. Moving a box or another actor should interrupt one route and open another. Start with gaze, approach, a stable stop, and contact with a reachable surface. Read back contact and load in tests. Under a low bridge require a detour until there is a tested transition onto hands and knees, supported motion and a safe way back up.
4. Check identical captures with changed object positions, low confidence, stale updates and different body sizes. Require support, collision and contact traces before connecting live iPhone poses. For a replay, the browser can take recorded geometry. A live iPhone bridge would need access to tracked poses and depth or scene reconstruction, for example via native ARKit on suitable hardware.

## What would make this a transferable skill?

1. **Check the interface.** The [learned dance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=dance) runs separately in [WebAssembly](../src/engine/ana/dance.js). [Its tests](people-body/dance.md#L708-L724) measured about 11 steps in 10 s, zero falls in 240 held-out songs. Dancing in place does not measure travel. Replay the same sensed joints, loads and beat histories through the reference and a GPU implementation. Compare muscle drive, swing foot, requested landing and turn before comparing the two free-running bodies.
2. **Learn to arrive and stop.** Condition the controller on relative destination, facing, desired speed and available footholds. Test unfamiliar layouts, body proportions, interruptions and moving neighbours. Measure distance to goal, stopping error, falls, loaded sole slip and recovery, including refusals. Reward stable arrival with a hand in reach of the target.
3. **Pick from a range of heights.** Choose a stance within reach. Lower the hips under load, keep balance, close the fingers, check contact and load, then rise. Move the fruit halfway through, obstruct it or let another actor take it. A miss must return to sensing. Report success only if the intended fruit rises with a sustained grip.
