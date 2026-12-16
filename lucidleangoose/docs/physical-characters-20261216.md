# How much of a body should Lucid Goose simulate?

Decision study for games, character effects, AR, VR and telepresence · 16 December 2026

**Use an articulated body with named contacts as the common unit of simulation.**
Give it independent descriptions of muscle action, soft tissue, appearance
and internal state. A contact should say which part touched which surface,
at what time, where, and with what impulse. A hand can then support
Crumb's weight, take a payload or signal a greeting with the same bones.

A practical first test is whether a character that has been carrying
something for ten seconds makes a different decision about the next
catch. Does it switch hands before the grip fails? Can a remote observer
see the same release at the correct time? Does the hand still look
loaded when the surface changes from a field to a mesh?

[Scale experiment](#what-shrinking-crumb-does) · [Working effort experiment](#a-small-loop-that-runs-today)
· [Source comparison](#where-the-evidence-is-strongest) · [Design](#the-shared-model)
· [Tests](#what-would-change-this-decision)

## What shrinking Crumb does

[The paintings](studies/05-figures/README.md) set a visual target.
[All scale measurements](studies/05-figures/scale.json) use the existing
muscle-driven ape on level ground. Each row is the nominal walk after
three seconds of warm-up, then eight seconds at 60 Hz. The last column
repeats the run at the current giant's street speed. Slip is horizontal
travel during contact divided by stride. The maximum is the worst limb
cycle. Heights describe the back in a knuckle stance.

| Back | Scaled mass | Arm chain | Nominal pace | Mean slip | Worst slip | Worst at 3.10 m/s |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12.67 m | 400,000 kg | 10.67 m | 3.10 m/s | 2.9% | 5.9% | 5.9% |
| 2.70 m | 3,874 kg | 2.27 m | 1.43 m/s | 3.7% | 26.3% | 22.2% |
| 2.10 m | 1,823 kg | 1.77 m | 1.26 m/s | 3.5% | 22.3% | 22.7% |
| 1.80 m | 1,148 kg | 1.52 m | 1.17 m/s | 2.7% | 5.1% | 21.2% |

These are the outputs of [similar](../src/worlds/crumble-c-body.js), not
mass estimates from a real gorilla. The similarity rule multiplies time
and speed by the square root of length scale. The animal takes quicker
steps but covers less ground per step. At the old speed the 1.80 m body
lost almost all ground support for a total of 16.7 ms. At its own walk
it did not. The low mean slip hides individual failures.

Use 1.80 m as a **comparison animal** in the lab. Measure crown height
and standing reach separately. Replace the giant's mass estimate with
a segment budget that matches a chosen animal. Set the centre of mass,
rotational inertia and muscle cross sections from the new dimensions.
Retune the transition to a bound and measure a planted turn. Air drag
depends on area and relative velocity. Buoyancy depends on submerged
volume. Both need separate tests. These runs cover ground only.

## A small loop that runs today

The [sensor](../src/engine/characters/effort.js) reads actual simulated
muscle activations after a step. The [comparison](../scripts/crumb-effort.mjs)
uses the same bones, joints, muscles, fat particles, soft links and contact
solver as Crumb. Skin in this system is the visible field over the tissues.
It has no independent membrane tension or cutaneous nerves. Rendering
was off. The experiment adds no behavior to the released patrol.

1. Exertion E is the mean of squared activation, weighted by each
   muscle's maximum isometric force. An isometric hold costs effort
   even when the limb does no external work.
2. A bounded internal variable S accumulates and recovers.
   Its rate of change is E(1−S)/2.5 − (1−E)S/8 per second.
3. An observation Y follows S at (S−Y)/0.25 per second. Solve both
   equations exactly for a constant input over the sample. The test
   also covers the case where both decay rates coincide.
4. In one arm the driver ignores Y. In the other, it reads only the
   preceding Y and reduces the requested pace by a fraction
   clamp(1.5(Y−0.1), 0, 0.35). Both drivers limit acceleration to
   4 m/s². The two copies receive identical requests.

The time constants, threshold and pace law are design parameters. The
observed variable is a proxy for accumulating exertion. It is neither
a fatigue diagnosis nor a measurement of a player's physiology. The
experiment deliberately leaves muscle strength and friction unchanged.
This separates a protective decision from loss of motor capacity.

[All six runs](studies/05-figures/effort.json). Ask for 2.4 m/s for 12 s,
stand for 16 s, then resume for 4 s. The driver sets treadmill speed.
Distance is the integral of that speed. BW denotes the nominal trunk
weight. The peak sums all four vertical forces at a solver substep.

| Display Hz | Speed after 12 s with feedback | Y at 12 s, off → on | Y at 28 s, on | Distance over 32 s, off → on | Peak BW, off → on |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 60 | 1.91 m/s | .318 → .236 | .069 | 37.70 → 33.42 m | 3.63 → 4.10 |
| 72 | 1.81 m/s | .317 → .264 | .068 | 37.70 → 33.13 m | 3.83 → 4.30 |
| 90 | 1.82 m/s | .317 → .262 | .067 | 37.69 → 33.16 m | 3.77 → 4.36 |

The open driver reaches 2.4 m/s at each rate. After resting the responsive
driver again reaches full request in the first second. The largest force
**increased at every rate**. A slower command gives no guarantee of a
softer landing. Measure how the command varies through the support
transition. Test a change of target at the next footfall. The body
still follows a treadmill, so a successful dodge remains to be shown.

Run from lucidleangoose. These are CPU simulations with fixed timesteps.

```sh
node scripts/crumb-scale.mjs
node scripts/crumb-effort.mjs
node --test --test-isolation=none tests/effort.test.js
```
