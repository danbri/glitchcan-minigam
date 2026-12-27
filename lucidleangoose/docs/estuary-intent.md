# Estuary Hall · the second attempt

[Counter](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-3c/?view=apple) · [Same request with fruit on the floor](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-3c/?view=apple&fruit=floor) · [Walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-3c/?view=walk)

At the counter, wait for the lift, press **Pick / drop**, let the fruit fall, then press again. Watch the hand, the feet and the caption. In the floor comparison the apple starts down there. Try **Gust** during a reach or **Stop** during a walk. Allow time for the planted foot to accept the load and the moving foot to finish. Simulation time can run slowly.

Hall 2 tied the button to a clock. Each press after release started the same shoulder, elbow and finger sequence, even with nothing to grasp. Hall 3c passes a request into the WebGPU simulation. The measured fruit position, speed and stance decide if the counter reach can start. Its muscle timing is still specific to this counter. Holding requires opposing finger contact and measurable lift. A low fruit interrupts the attempt. A fresh request there makes Ana attend to the fruit and attempt a short adjustment if it is safe. **She cannot squat and pick it off the floor yet.** The sensor currently reads the rigid body directly, even if another character blocks the view.

The green Ana can now ask the balance controller for steps along a short aisle. Each request depends on current foot positions, balance, available room and other actors. The muscle solver can recover instead. There is no general route planner or learned walking policy here.

## Local WebGPU experiment

The first prototype ran before the workspace connection failed. These are measurements of that experiment. The experimental snapshots are reconstructions. Check them again on a WebGPU device before adopting the code in the app.

* 240 Hz physics, groups of four ticks. Ask for the apple, call the dogs and blow a gust at 4 s. Ask to drop at tick 1056, then ask again at 1248. After 2040 ticks the fruit, lifted 154 mm, was back at 35.95 mm centre height (36 mm radius). The third request selected tracking. Blue shifted about 11 cm sideways and 14 cm forward without sending the hand back to the empty counter. She did not retrieve it.
* Green advanced 0.807 m in 8.5 s by the midpoint of both feet. This is slow and uneven. A first attempt with a 16 cm request largely cancelled itself in recovery. In the reference sweep that setting travelled 12 mm in 1400 ticks, five requests and five saves. With 11.5 cm requests, 22 cm target stance width and at least 0.59 s between requests, the reference covered 644 mm with seven requests and no saves. Do not add forward root translation to make the number look good.
* Gust during the reach at 1.2 s prevented the lift. Never infer possession from elapsed time. Check opposing fingers and a real rise. Query the current rigid body for each request. This is privileged sensing, with no occlusion yet.
* A separate exact rational Lean check passed for the coarse reach gate and low-fruit interruption. It says nothing about shader rounding, balance or physical grasp success.

## Reconstruction and scope of the checks

The workspace went offline before the prototype could be pushed. The 3c snapshot uses the frozen 2 bundle up through the shared dependencies, the solver's existing Person declaration exposed through its layout and the rebuilt Hall source. The eight unchanged asset blobs come from 2. The [3c files](https://github.com/danbri/glitchcan-minigam/tree/e04c348a24916533766d408757012d9fb5123181/lucidleangoose/snapshots/estuary-hall-3c) live on master. For continued work use this source branch, build into a fresh directory and compare with the frozen version.

* Checked the new code in V8 using the reference muscle solver. In isolation the aisle controller requested ten alternating steps and settled after travelling 0.986 m in 2040 ticks, with requests ending at tick 1750. The reference apple experiment used one body with the counter and floor, in calm air. It lifted 154.4 mm and held, released at tick 1056 and selected tracking at 1248. Starting on the floor skipped the reach and gave zero lift. The JS replay does not check WGSL compilation or other actors' clearance.
* Exercised initialization, buttons, command encoding, reset and camera math with stubbed WebGPU calls. In 3 the desktop view projected the start of the walk at y=723 on a 710 px display and the fruit at y=644 near the toolbar. Version 3b keeps the actors, props and physics. It changes the camera and the caption. In 1120 × 710 the two walking endpoints at ground level project to y=434 and 557 and floor fruit to y=548. In 390 × 844 they are 478, 564 and 573. Also checked 320 × 568 and 844 × 390. Sight lines to those samples clear the fixed solids. A moving neighbour can still obstruct them.
* Version 3c fixes the sign of neck twist. The physical solver uses +X forward and +Z right. Hall uses +Z forward and −X right. With fruit 35 cm either side, a 160-tick isolated JS test gave −7.07° and +7.06° of head turn respectively, both about 14.4° down. This is a small orientation cue, not eye fixation. The earlier two snapshots had the lateral cue reversed.
* Pending on **this reconstruction** are the browser, GPU and full Lake reruns. The exact Lean guard previously passed in isolation. A no-job failure of the existing llm-ci workflow also occurs on the parent revision. Pages is separate.

## Are the three bodies interchangeable?

One controlled JS check varies only the strength multiplier with the same mass, arm settings, fixed ground, straight objective and stopping rule. Advance is the change in the midpoint of the ankle links. A request can be interrupted or corrected. Count actual loaded landings separately in a GPU trial.

| Strength | Requests | Advance in 8.5 s | Quiet at end |
|---|---:|---:|---|
| 0.94 | 11 | 1.063 m | yes |
| 1.00 | 11 | 0.975 m | yes |
| 1.06 | 10 | 0.986 m | yes |

At 1.00 the same leg was requested twice in succession once. At 0.94 the body went slightly farther than at 1.06. Balance and stepping time matter. These short, slow trials do not establish transfer to other proportions or natural walking.

## Release checks

From `lucidleangoose/` on the source branch, with dependencies and Lean installed, use

```sh
node scripts/estuary-aisle.mjs --strengths
npm run verify:lean
node --test tests/estuary-hall.test.js
node scripts/estuary-check.mjs 2040 --retry --walk
node scripts/estuary-check.mjs 1920 --floor-apple --walk --calm
node scripts/estuary-check.mjs 960 --interrupt
node scripts/estuary-browser.mjs /tmp/hall
node scripts/estuary-browser.mjs /tmp/low --floor-apple --quick
```

Only the test harness reads GPU state back. Keep generated files out of commits that would replace frozen snapshots.

Start an identical pick with a moving apple, with the apple on the floor and with the apple on the counter. Check the hand and the contact state after release, including an interruption before closure. Test walking with and without the gust, stopping in mid-step and a blocked aisle. Verify the rendered pose against the body's links, using the phone layout and a wide view. A low request may select a step or refusal. There is no trained squat yet.

## What would make this a transferable skill?

1. **Check the interface.** The [learned dance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=dance) runs separately in [WebAssembly](../src/engine/ana/dance.js). [Its tests](people-body/dance.md#L708-L724) measured about 11 steps in 10 s, zero falls in 240 held-out songs. Dancing in place does not measure travel. Replay the same sensed joints, loads and beat histories through the reference and a GPU implementation. Compare muscle drive, swing foot, requested landing and turn before comparing the two free-running bodies.
2. **Learn to arrive and stop.** Condition the controller on relative destination, facing, desired speed and available footholds. Test unfamiliar layouts, body proportions, interruptions and moving neighbours. Measure distance to goal, stopping error, falls, loaded sole slip and recovery, including refusals. Reward stable arrival with a hand in reach of the target.
3. **Pick from a range of heights.** Choose a stance within reach. Lower the hips under load, keep balance, close the fingers, check contact and load, then rise. Move the fruit halfway through, obstruct it or let another actor take it. A miss must return to sensing. Report success only if the intended fruit rises with a sustained grip.
