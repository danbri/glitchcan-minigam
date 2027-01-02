# Which muscles lift the foot?

## Test rule before aggregate analysis

Use the already recorded [start-step-6 full request](stand-6-foot-audit.md).
This is a retrospective development diagnostic. Record actual tension times
moment arm for every leg path at each tick from the preceding pose. Compare
the four completed load-only events. For each event average the 24 ticks
before unloading and the first 24 ticks from unloading, even for short events.
Separate flexion at hip and knee, hip abduction and internal rotation, ankle
dorsiflexion and inversion. Cross-check the independent Wasm lever calculation
by predicting reported tension from capacity times integrated activation.
Reject if any error exceeds 0.1 N. Check the replayed excitations and
activation histories before removing anything.

Freeze the observed neural state, local sensory data and mechanics. Remove
the swinging side's direct lift contribution (the entire h+1 term, including
its constant offset) to its own leg, preserving the other side's press drive.
Recompute saturation, motor dynamics and asymmetric activation dynamics from
reset. Compare active moments on that same trajectory. This isolates the
readout's direct contribution. It cannot predict what the body or feedback
would have done on a different trajectory. Report individual muscles' effects
as well as net effects and check whether the lift reinforces or opposes hip
and knee flexion. Keep the positive and failed clearances in the same table.

## Result on the Pixelbook, 2 January 2027

**Hamstrings pull the thigh inward as well as bending the knee.** Over the
first 100 ms of the first left event, paths 21–23 together contributed
+17.45 N·m of knee flexion through the lift drive. Their simultaneous
contributions were −37.32 N·m of hip flexion and −28.16 N·m of hip
abduction. Rectus femoris (17) contributed +11.89 N·m of hip flexion and
−23.25 N·m of knee flexion. Reducing gluteus maximus (14) added +44.65 N·m
to the hip flexion balance, a larger effect than driving iliacus (13) at
+9.84 N·m. These numbers include the previous commands and the actual
muscle response times.

First 100 ms from onset of low load, in N·m. A positive Δ is the contribution
of the direct swing drive towards the named action. Negative hip and knee
flexion totals mean the active muscles together still tend to extend.
Passive tissue, gravity, contact, inertia and coupling also move the joints.

| Tick | Foot | Peak clearance (mm) | Hip flexion | Δ hip | Knee flexion | Δ knee | Δ abduction | Δ toes up |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 489 | L | 4.86 | −15.04 | +29.05 | −15.02 | +14.67 | −23.71 | +30.79 |
| 750 | R | 2.34 | −11.94 | +20.50 | −3.56 | +13.71 | −17.82 | +19.75 |
| 943 | L | 1.15 | −20.11 | +4.75 | −25.66 | +2.41 | −4.78 | +14.73 |
| 1110 | R | 24.81 | −14.57 | +34.18 | −2.56 | +18.49 | −18.78 | +21.58 |

These data refine the static estimate in the [earlier audit](stand-3-audit.md).
The lift pathway does move the active balance towards flexion. Its largest
side effect in the first event is hip adduction. A global power increase
would strengthen both directions. Test reducing the extra hamstring and
rectus drives together, retaining knee flexion by releasing the vasti.
The convergence before any cue or swing also needs a separate startup test.

[All 48 joint windows](step-6-moments.csv) include the 100 ms before each
event. The gate is 1 plus hidden cell 37 (R) or 40 (L). d13 through d29
are signed contributions of the local leg paths to delta, with 36 added
to the muscle index for L. Hip rotation is positive inward.

The independent Wasm instance reconstructs each motor frame from the
preceding GPU pose. Model rows verify leg coverage. Across both legs and
1,134 ticks, maximum errors were 1.83e−7 excitation, 1.79e−7 activation and
0.000181 N predicted tension. Reproduce with the full foot recording from
the preceding audit, from lucidleangoose.

```sh
node scripts/ana-step-moments.mjs /tmp/ana-foot-run
```
