# Does a more accurate solve improve a landing?

21 December 2026. Open [Mira2 in a WebGPU browser](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=impulse&rise=36&sweeps=64&v=heath-impulse-1)
and tap **Right trial**. Tap **Step memory** to turn it off, then
run the right trial again. The same 15 N·s push comes three seconds
after weight transfer starts. The two recordings keep 64 sweeps
throughout. After the second push, watch which way the foot is moving
when it hits the slope.

[Download the comparison](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/impulse.mp4)
· [Watch the SDF legs with Auto](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=impulse&rise=36&model=sdf&focus=legs&v=heath-impulse-1)
· [Change Eli’s solver budget on a 32 mm rise](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=eli&solver=avbd&test=impulse&rise=32&v=heath-impulse-1)

[Replant](replant.md) supplies the controller,
the 16-sweep baseline and the three rightward trials. A full sweep
visits both colours and updates all multipliers. The new spatial option
takes a fixed budget of 16, 32 or 64 sweeps or checks the total external
impulse after 16 sweeps and every eight thereafter. The entire workgroup
can stop when the residual norm divided by mass falls to 0.25 mm/s.
There is a hard cap of 64. The original 16-sweep loop still compiles
separately for ordinary scenes.

## Three independent landings

[WebGPU results](impulse.csv) from the first 20-second test, starting
at rest for each policy. The budget applies during warmup and the
one-leg stand too. The impulse metrics use all three axes from the
push through the first lost tick or second 20. Travel measures the larger
of the two shoe centre ranges along the lateral axis over seconds 5–20.
Ignore travel for any failed trial, since the demonstration freezes on
loss of support. A tick of −1 means the corresponding event never occurred.

Eli on the 30 mm rise used 20.75 sweeps per tick on average. His
shoe travel dropped from 24.99 to 0.61 mm. On the 32 mm rise, peak
loaded corner slip per tick fell from 12.02 to 0.48 mm. He needed
one push in both cases. At fixed 32 he still needed a late second
push on the 32 mm rise.

**Counterexample.** On a 36 mm rise Mira2 stayed upright at 16
sweeps. At 32 she lost support at tick 752, at 64 at 203 and with the
adaptive budget at 663. The fast outward swing of the shoe on her
second push hit the bevel while still rising. At tick 96 the adaptive
trial registered 17.02 mm of loaded corner slip and the trailing shoe
eventually lost support. These results rule out a blanket increase in
the solver budget as a fix for recovery.

## A controller that remembers the step

The first landing told Mira2 the lead foot was about 17 mm higher.
The second push reset the reference even though her other foot had
never touched down. This made the new height estimate about 19 mm
when the actual rise was 36 mm.

Step memory keeps the original reference until the free foot lands.
The extra recruitment is proportional to a smooth transition from 2
to 15 mm of measured height gain. At full strength, the controller
starts retraction 0.05 rad earlier in extension and requests 18% more
of the usual hip, knee and ankle excursion. All three use the existing
force limits. The controller reads no terrain height or actor name.
Greater ankle extension alone still hit the edge at 64 sweeps.
Extra retraction without keeping the reference got across but Mira2
pitched forward at tick 397. The same test with the original reference
kept both feet loaded at 20 seconds.

[The same 12 trials with step memory](impulse-lift.csv) all kept
support. For Mira2 at 36 mm, adaptive peak slip fell from 17.02 to
6.37 mm. Her lighter foot carried at least 43.4% of her weight from
5 to 20 seconds. Fixed 64 sweeps got down to 22.75% in this interval.
For Eli at 32 mm, fixed 16 sweeps still gave 12.02 mm of slip. The
combined result depends on both effort and contact resolution.
The 20 s adaptive trials averaged 16.55 to 20.75 sweeps per tick.
The 64-sweep cap limits cost and sometimes leaves the error above
the requested tolerance.

## What the GPU checks

For the 11 links, sum the mass-weighted changes in velocity. Subtract
gravity and the external shoulder impulse. Add the eight shoe multiplier
vectors times the timestep, since those gradients oppose the ground
forces. The norm of this sum is the linear impulse error in N·s.
The comparison is workgroup-wide, after the last multiplier update.
All lanes make the same exit decision. No CPU readback controls it.
The display gives mean sweeps and worst error since the shoulder push.

[Lean](../../lean/VBD.lean) verifies cancellation of opposite pin
gradients, additivity of the signed residual, and the lateral component
bound implied by the norm test. Opposite local errors can cancel.
The test cannot certify torque balance, contact quality, or the stability
of the controller. A cap exit need not satisfy the tolerance.

The [one-tick audit](../../scripts/heath-impulse-audit.mjs) compares
separate islands from the same 16-sweep starting state, including the
pin and shoe multipliers. It also checks that the independently measured
sideways momentum change agrees with the GPU result within 0.00005 N·s
on every tick including the push. No shader source patch is needed.
The maximum below covers the second decision through ten ticks after
touchdown. Unlike the independent runs, all columns follow the same
input trajectory.

| Body | Fixed 16 | Fixed 32 | Fixed 64 | Auto | Mean sweeps on Auto |
|---|---:|---:|---:|---:|---:|
| Eli, 30 mm | 0.73386 | 0.10113 | 0.01214 | 0.01214 | 25.36 |
| Mira2, 36 mm | 0.21655 | 0.02614 | 0.00479 | 0.01777 | 22.48 |

[Five-second screen trials](impulse-cast.csv) start the transfer
immediately after warmup. The 20-second tables use the original extra
180 quiet ticks before the same three seconds of transfer. With Auto and
step memory, all 16 street profiles held the rightward 30 mm landing
individually. The highest slip among these was 3.57 mm. Eli at 32 mm
and Mira2 at 36 mm also held in both directions. The standing proxy
uses the fitted reach, trunk length and mass. Some people still have
identical dynamics. Mira and Leon are one example. The changes here
apply only to the new trial. Street walking, facial geometry, cloth
collisions and independent spine motion remain separate problems.
The skirt hides knee motion and a hand can pass into the fabric.

## Cost

The [timing script](../../scripts/heath-sweep-cost.mjs) restores the
pre-push state of three bodies, submits 120 ticks in 61 dispatches
and waits for the queue. One warmup and four timed runs per policy
in rotating order. The fixed 16 path uses the original unmetered loop.
All other variants include the impulse meter. Chromium with software
Vulkan, milliseconds for one simulated second, excluding rendering,
compilation, initial stance and state readback.

| Sweeps | Samples, ms | Median, ms |
|---|---|---:|
| 16 | 356, 276, 308, 253 | 292 |
| 32 | 450, 444, 424, 433 | 438.5 |
| 64 | 1094, 1111, 898, 1327 | 1102.5 |
| Auto | 413, 479, 663, 413 | 446 |

Auto has a similar median here to 32 fixed sweeps. Fewer mean sweeps
alone cannot predict a speedup. The stopping test and synchronisation
cost time too. Next measure on a hardware GPU with rendering active.
Keep 16 as the default outside this study. These are software
measurements on a joint and contact proxy, with no claim of Quest frame
rate, a full muscle and fat simulation or equivalence to Houdini.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/build-heath-screen.mjs
node scripts/heath-impulse-audit.mjs
node scripts/heath-sweep-check.mjs --hold
node scripts/heath-sweep-check.mjs --hold --lift
node scripts/heath-sweep-check.mjs --cast --screen --lift
node scripts/heath-sweep-cost.mjs
TABLE=/tmp/replant.csv node scripts/heath-replant-check.mjs
diff -u docs/people-body/replant.csv /tmp/replant.csv
HEATH_SHOTS=/tmp/impulse-views node scripts/heath-wardrobe-smoke.mjs --impulse
HEATH_SHOTS=/tmp/impulse-film node scripts/heath-wardrobe-smoke.mjs --record-bank --impulse
node scripts/heath-bank-film.mjs /tmp/impulse-film /tmp/impulse.mp4 --impulse
node scripts/heath-streets-smoke.mjs --ensemble
```

For the [solver API](../../src/engine/characters/avbd-body.js), pass
`{spatial:true, sweeps:'adaptive'}` at creation. A per-body array
such as `[16,32,64,'adaptive']` enables a mixed batch with diagnostics
for every island. On a recovery command with `replant:true`, set
`highStep:true` for the measured response. It is independent of the
iteration budget.

The previous 35-pair CSV and the new 12-trial step-memory CSV reproduced
byte for byte in a second run. The street smoke test timed out at the
All 16 tap while the 70-island trace ran concurrently on SwiftShader.
On its own the same test passed the individual and collective pushes in
Titan and switched to the Canary Wharf side and phone views. Run it
separately when checking this build. The phone controls also ran the
new trial in the clothed, SDF and splat views at 390 × 680.
