# Ana • learning to stretch

28 December 2026 · WIP · [Transfer notes](ana-transfer.md)

In the shared app, open `#ana?do=push&solver=walk&drill=flow`. Use **Drill** to repeat Star stretch, Forward reach or Chair squat. The individual route values are `star`, `reach` and `chair`. The flow rotates through all three on one continuously simulated body. The count advances after the return to standing. **Stop drill** withdraws the request. Restart resets the episode and random sequence.

**Wait for a steady stretch** is on by default. Turn it off for a fixed rhythm. **Stretch gusts and shoves** starts at Calm. Choose **Build up gradually** to go up one level after three good repetitions, or down one after an imperfect block. A fixed level makes comparisons easier. Changing a practice setting restarts the episode.

## What earns a repetition

| Exercise | Movement goal | What else must happen |
| --- | --- | --- |
| Star | Both wrists travel outwards to roughly shoulder height | Limit forward swing and keep the shoulders level |
| Forward reach | Both wrists reach forward at roughly shoulder width | Keep both feet planted and avoid leaning forward to buy reach |
| Chair | Reach forward while lowering the pelvis about 5 cm | Both knees bend about 0.52 rad beyond standing and then extend again |

The teaching signal uses shoulder-relative wrist positions in metres. The target sweeps an arc of radius 51.5 cm with 6.5 cm of offset on the other horizontal axis. Both sides have to meet the goal at the same time. The learner pays for tracking errors, foot displacement, arm and leg compensation, trunk and head tilt, hand curl away from relaxed, activation, wrist speed and changes in wrist velocity. Wrist acceleration is sampled at 30 Hz. It is one measure of smoothness and cannot establish visual realism.

The rise and return each take 1.25 s. The timed hold lasts 0.9 s. The sensed hold ends after 0.4 continuous seconds of good form or times out at 1.8 s. Both modes require that same 0.4 s of good form plus a steady final 0.25 s of the 0.7 s settling phase. Timeouts earn no hold credit. The checks include both feet bearing load, slow wrists, a quiet centre of mass, head and trunk orientation, knee and elbow alignment, pelvis height and wrist error below 13.4 cm. Even a brief foot displacement of 5 cm or combined wrist bend and deviation of 0.57 rad fails the repetition. These are training tolerances, not clinical norms.

A disturbance has a random horizontal direction, onset and magnitude. A 0.1 s shove or 0.6 s gust delivers a raised-cosine impulse at the chest through the external-force path. The four levels sample 60–100% of 3, 6, 9 and 12 N·s respectively. The policy receives no advance warning. The gust approximates wind as a single resultant force on the torso.

## What learned

The existing 49-link solver supplies the balance reflex and both hands. The lesson defines the phases, grading and a family of feedback controllers. Episodic cross-entropy search fitted 13 shared parameters for shoulder and elbow requests, chair depth, hip and trunk effort, balance feedback, hand tone and resting arm position. Each generation compares 12 entries on the same three timed exercises with common disturbance seeds, retains the best and averages the top four. Training advances from calm to level 3. Level 4 and the continuous sensed sequence are reserved for evaluation.

The policy requests muscle excitation through the usual allocator, including the bilateral tendon controller. Only the common episode initialiser sets the starting joint coordinates. The shared SDF renderer and the other tasks' policies are unchanged. This is a small learned feedback policy. The Bin and Orchard neural networks have yet to learn from it.

## Paired results

For each controller we ran one calm set and 12 fresh seeds at each of four disturbance levels. Each set contains three separate timed trials and one three-part sensed flow. That gives 294 repetitions across 196 episodes. The same seeds are reused across exercises, so the repetitions are correlated.

| Exercise | Starting passes / 98 | Trained passes / 98 | Mean wrist acceleration RMS, m/s², start → trained | Trained mean peak reach of the shorter side |
| --- | ---: | ---: | ---: | ---: |
| Star | 86 | 97 | 13.441 → 0.978 | 50.0 cm |
| Forward reach | 60 | 96 | 0.931 → 0.896 | 50.1 cm |
| Chair | 95 | 96 | 0.932 → 0.876 | 49.2 cm |

Passes went from 241 to 289 with zero falls for either controller. Peak combined wrist deviation went from 16.0° to 12.6°. The average chair descent increased from 4.2 to 4.9 cm. Mean peak reach decreased by 0.4–1.3 cm depending on exercise. The largest smoothness improvement was in Star.

The trained policy passed 142/147 timed trials and 147/147 repetitions in sensed flows. In separate WebAssembly replays of the five timed misses, waiting for stability rescued Star and Reach at seed 304000 and Reach at 303004. Chair still timed out at 304000 and 304011. A 15-repetition WebAssembly flow at the app seed of 38 reached level 4 and passed all 15 without resetting. There has been no device or visual validation of these stretches.

## Reproduce from lucidleangoose

```sh
cargo build --locked --release --features hands --manifest-path rummage/Cargo.toml --bin stretch3
trainer=rummage/target/release/stretch3
"$trainer" train 14 0 > /tmp/tracking.json
"$trainer" train 16 1.2 > /tmp/smooth.json
"$trainer" baseline 12 300000 > /tmp/before.txt
"$trainer" src/engine/ana/stretch.json 12 300000 > /tmp/after.txt
node tests/ana-stretch.test.js
```

The first search prioritised tracking. Its wrist acceleration increased on two exercises. The second added a mean squared acceleration penalty and missed chair holds. We compared blends using 20%, 35% and 50% of the first policy by parameter, with the remainder from the second. All passed 78/78 on the smaller selection set (three seeds per level, base 90000). The saved 20% blend had the lowest mean wrist acceleration. The table uses the separate base 300000 set.

Each output row gives level, exercise (0–2 or 3 for flow), seed, index within the episode, pass, cost per tick, peak bilateral reach, peak pelvis descent, peak combined wrist angle in degrees, peak foot displacement, wrist acceleration RMS, best hold streak and final settle streak. Streaks are in ticks at 240 Hz. A terminated episode prints `fall` in the pass column. Match rows using the first four columns because workers finish in different orders.
