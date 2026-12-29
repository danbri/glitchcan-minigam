# Ana on uneven ground

In the shared studio, open `#ana?do=push&solver=walk&drill=trail` (Hill walk) or
`#ana?do=push&solver=walk&drill=sprint` (Walk to run). Restart repeats seed 38
until you use New terrain in settings. Push tests recovery from a disturbance.
The scores below use no extra pushes.

The solver samples a piecewise planar trail every 16 cm along the direction of
travel. The start is level. Crests and dips are 5–22 mm above and below datum.
These are small undulations across the width of a lane, with no sideways bank,
rocks or obstacles. The studio reads the same cross sections from the controller
and draws them at the actor's length scale. Quarter-metre ticks and brighter
crests make the relief visible. Both soles and body contacts use the local
height and normal. Stopping a drill leaves this ground in place. Changing tasks
replaces it along with the simulation.

Both intervals start in the same 49-link simulation and use the same Walker as
mixed practice. Commands go through the existing muscle allocator. The hand
and SDF code is unchanged. The hill walk builds cadence after three seconds,
then stops asking for steps at nine seconds. The running exercise starts after
700 ticks (2.92 seconds), blends the cyclic muscle requests towards braking,
and goes back to the balance reflex. The simulation continues without a pose
reset. These are learned feedback gains and a scheduled change of task. There
is no learned choice of when to start running.

## Scoring

GitHub Actions trains with cross-entropy search, two terrain seeds per generation,
eight courses for ranking checkpoints and 32 for comparison. The paired tables in
[trail](trail/) use a further 64 courses, seeds 4100000–4100063. All distances
are solver metres. Walking speed includes initiation. Fast speed is forward
centre-of-mass displacement divided by the full faster interval (5 s walking,
1.25 s running). A trial ending before that interval completes contributes zero.
A fall at any time counts, including recovery. Stop is peak horizontal speed in
the last half second. Compare it on completed trials since early falls can leave
zero in this column. Tilt is peak chest angle from vertical. Drift is maximum
lateral displacement. Slip integrates contact-point speed weighted by normal
impulse divided by body weight. Steps count alternating single supports.
Flight requires at least 5 consecutive ticks (21 ms) with both feet unloaded
and all sole samples over 1 mm clear, a change of supporting foot and forward
speed above 0.35 m/s. Isolated flights do not establish sustained running.

[Hill walk search](https://github.com/danbri/glitchcan-minigam/actions/runs/52472601024)
used eight workers. Seed 3 had no falls in the 32 comparison trials. On the
64 additional courses, falls changed from 3 to 0, mean peak tilt from 16.3° to
10.9°, and mean drift from 12.6 cm to 5.3 cm. Speed remained about 0.196 m/s
after a 0.108 m/s walk. Adding 10 mm to the stride gained 0.009 m/s but worsened
mean stopping speed from 0.034 to 0.078 m/s. The studio uses seed 3 unchanged.

[Walk-to-run search](https://github.com/danbri/glitchcan-minigam/actions/runs/52473149630)
used ten workers. Seed 2 had the lowest mean loss in the 32-course comparison,
with nine falls. On 64 additional courses it reduced falls from 47 to 8 and
increased mean forward speed in the 1.25 s window from 0.224 to 0.375 m/s.
There were 58 courses with flight, including 53 that ended upright. Only 26
finished upright with two flights. None achieved three. Mean peak sideways
drift **increased** from 20 to 30 cm. There is no claim of sustained running.
The two preview links specify `&course=3000021`, chosen from the comparison
set to show two flights and a recovery on the same ground as the hill walk.
The unqualified URL uses seed 38, where the running trial falls.

## Replay

From lucidleangoose, rebuild with `bash scripts/build-ana-controller.sh`.
The JS replay checks the browser controller. It samples forward velocity
and tilt every four ticks. Native tables sample every tick and use horizontal
speed, including sideways motion, for the stopping metric.

```sh
node tests/ana-terrain.test.js
node scripts/ana-trail-check.mjs sprint 3000021 1
cd rummage
cargo build --locked --release --features hands --bin trail3
target/release/trail3 test ../src/engine/ana/trail.json 4100000 64
GAIT=sprint target/release/trail3 test ../src/engine/ana/sprint.json 4100000 64
```

For the original tables use commit ed1ec207d with the respective initial
or trained JSON. The 14 gains in sprint.json adjust the braking tick, phase,
and twelve parameters of the existing run and brake checkpoints in sports.json.
The 14 gains in trail.json are a different set for the step reflex.
The GitHub workflow jobs are `ana-trail` and `ana-sprint` in muscle-practice.yml.
They store checkpoints on ml/results and do not publish them automatically.

## Next training round

The follow-up search trains the same sprint gains over 1.25, 1.75 and 2.25 s
intervals before recovery, with both signs of initial grade for each duration.
It ranks on 24 worker-specific courses and reports short and long comparisons
on 64 additional courses starting at seed 8100000. It gives greater weight
to staying in the lane, avoiding falls and recovering. Compare the actual
measurements in the reports. The search cost adds penalties to the diagnostic
loss column. Use `GAIT=sprint target/release/trail3 long POLICY FIRST COUNT`
to repeat the longest interval. The linked studio uses the original duration.

[Follow-up run 52474561111](https://github.com/danbri/glitchcan-minigam/actions/runs/52474561111)
started from the published sprint weights. Check the eight policy files and
their paired confirmation and long tables on ml/results before promoting any.
Source a22208b8 is the isolated Pages build. The rebuild after extending the
trainer matched that build on all link values and trail stats sampled every
8 ticks for 11 seconds on courses 38 and 3000021 in both drills.
