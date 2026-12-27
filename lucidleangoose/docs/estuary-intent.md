# Estuary Hall · the second attempt

27 December 2026. The [published Hall 2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-2/?view=apple) has a real physical grip, but the button starts a clock. After release it replays the same muscle commands even when the fruit has fallen. The three women can recover balance, with no way to ask one to walk somewhere.

## Local WebGPU experiment

The first prototype ran before the workspace connection failed. These are measurements of that experiment. Recheck the committed version before freezing a snapshot.

* 240 Hz physics, groups of four ticks. Ask for the apple, call the dogs and blow a gust at 4 s. Ask to drop at tick 1056, then ask again at 1248. After 2040 ticks the fruit, lifted 154 mm, was back at 35.95 mm centre height (36 mm radius). The third request selected tracking. Blue shifted about 11 cm sideways and 14 cm forward without sending the hand back to the empty counter. She did not retrieve it.
* Green advanced 0.807 m in 8.5 s by the midpoint of both feet. This is slow and uneven. A first attempt with a 16 cm request largely cancelled itself in recovery. In the reference sweep that setting travelled 12 mm in 1400 ticks, five requests and five saves. With 11.5 cm requests, 22 cm target stance width and at least 0.59 s between requests, the reference covered 644 mm with seven requests and no saves. Do not add forward root translation to make the number look good.
* Gust during the reach at 1.2 s prevented the lift. Never infer possession from elapsed time. Check opposing fingers and a real rise. Query the current rigid body for each request. This is privileged sensing, with no occlusion yet.
* A separate exact rational Lean check passed for the coarse reach gate and low-fruit interruption. It says nothing about shader rounding, balance or physical grasp success.

## Release checks

Start an identical pick with a moving apple, with the apple on the floor and with the apple on the counter. Check the hand and the contact state after release, including an interruption before closure. Test walking with and without the gust, stopping in mid-step and a blocked aisle. Verify the rendered pose against the body's links, using the phone layout and a wide view. A low request may select a step or refusal. There is no trained squat yet.

## What would make this a transferable skill?

1. **Check the interface.** The [learned dance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=dance) runs separately in [WebAssembly](../src/engine/ana/dance.js). [Its tests](people-body/dance.md#L708-L724) measured about 11 steps in 10 s, zero falls in 240 held-out songs. Dancing in place does not measure travel. Replay the same sensed joints, loads and beat histories through the reference and a GPU implementation. Compare muscle drive, swing foot, requested landing and turn before comparing the two free-running bodies.
2. **Learn to arrive and stop.** Condition the controller on relative destination, facing, desired speed and available footholds. Test unfamiliar layouts, body proportions, interruptions and moving neighbours. Measure distance to goal, stopping error, falls, loaded sole slip and recovery, including refusals. Reward stable arrival with a hand in reach of the target.
3. **Pick from a range of heights.** Choose a stance within reach. Lower the hips under load, keep balance, close the fingers, check contact and load, then rise. Move the fruit halfway through, obstruct it or let another actor take it. A miss must return to sensing. Report success only if the intended fruit rises with a sustained grip.
