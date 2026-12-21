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
