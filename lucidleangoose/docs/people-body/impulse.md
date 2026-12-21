# Does a more accurate solve improve a landing?

21 December 2026. [Replant](replant.md) supplies the controller,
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
The 64-sweep cap bound the cost and sometimes left the error above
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
