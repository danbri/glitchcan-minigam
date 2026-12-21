# Can I sit here and get back up?

21 December 2026 · Design proposal for Lucid Goose · [What runs today](effort.md)

A low wall may be a fine seat for one person. Another can lower themselves
onto it but needs a hand on the rail to rise. The same person carrying a
hot drink may walk on. **The seat is a relation between this person, the
surface and the intended next action.** A place graph can tell an agent that
there is a bench. It cannot tell them that this particular spot is free,
dry, within reach and capable of taking their weight.

## What to ask of the body

1. **Can it happen?** Limit muscle pull, rate of recruitment and joint
   travel. Use passive resistance near the ends of travel, self-contact and
   finite friction. Check leverage at each angle. A muscle at its maximum
   force with a poor moment arm may be unable to brake descent. An unloaded
   foot provides no traction. Losing balance is physically possible.
2. **Would I choose it?** Look ahead through approach, descent, supported
   rest and intended exit. Estimate minimum strength reserve, clearance,
   slip risk and available recovery contacts. Prefer comfortable, familiar
   motions and avoid hard impacts or prolonged effort. A person resting
   should be able to reduce leg effort as seat load builds. Preserve the
   option to lean forward, reposition a foot, brace or walk away.
3. **Is it working?** Compare expected and measured pressure, slip, joint
   speeds, muscle stretch and trunk motion. Pre-activate the extensors
   before lowering. Let the hip and knee extensors lengthen under load
   to brake. If seat support arrives early, ease off. If it arrives late,
   brake while there is still reserve to stand, step or reach. An
   unrecoverable fall must remain possible.

A useful interface would return candidate contacts, required hand use,
confidence and a reason for declining. A planner could choose a different
spot without ever specifying a knee angle. The skill would issue bounded
muscle demands and receive measured body state on the next tick. The
[ankle experiment](effort.md) covers a small part of that loop. The current
walk uses programmed feedback and some joint-level targets. There is no
learned sitting policy, full-body self-contact or complete muscle model.

## First experiment

Give one walker a goal of resting beside a friend. Vary seat position,
depth, slope, height, friction and compliance independently of its visible
appearance. Use one distance and normal query for the collision geometry
under the character and its visualisation. Test a slab, bench edge and
curved wall, then withhold shapes and body parameters from tuning.

* Sample the soles, back of the thighs and pelvis. Keep contact patches
  finite. Measure seat and foot loads, net moment, penetration, slip,
  descent speed and peak demand. A separated patch must exert zero force.
* For a feasible seat, require an approach, a controlled transfer of
  load, sustained rest, unloading, a rise and a clean first step. Track
  peak loads and effort as well as completion. Check what the viewer sees
  against those same contacts.
* Pair two trials that start identically. Move the support during one
  descent. Measure time until the motor commands diverge and the outcome.
  A timely abort, a hand brace and a failed recovery are distinct results.
  Include a seat that looks suitable but tips under load.
* Report successful sits, justified refusals, missed opportunities and
  unsafe attempts separately. Always refusing and hovering in an
  unsupported squat should both fail. Compare against a controller
  without pressure feedback, holding capacity and geometry fixed.

For **lifting**, first establish contact and gradually take load. Estimate
mass from force and acceleration once the object moves. A box that has
not budged may be anchored. Do not assume an exact weight from a failed
attempt. For **doors and lids**, probe the handle with limited force,
sense whether the latch releases, follow the permitted arc and reposition
the feet. Include sliding, locked and obstructed cases and a release
condition. A scripted purpose such as delivering a parcel is compatible
with discovering all of these details during action.

## What is available to borrow?

* [Unreal navigation](https://dev.epicgames.com/documentation/en-us/unreal-engine/navigation-system-in-unreal-engine) and [Smart Objects](https://dev.epicgames.com/documentation/en-us/unreal-engine/smart-objects-in-unreal-engine-overview) cover
  routing and reserving interactions. [Motion matching](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine)
  selects example motion and [warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine) adapts it to a target.
  This is useful for planning and movement preferences. The visible
  result alone cannot establish that a seat actually carries weight.
* [Houdini 21 Otis](https://www.sidefx.com/docs/houdini21.0/muscles/overview.html) and its [solver](https://www.sidefx.com/docs/houdini21.0/nodes/sop/otissolver.html) give an
  example of coupled muscle and tissue simulation with rest and animated
  bone inputs. [Crowd behaviours](https://www.sidefx.com/docs/houdini21.0/crowds/index.html) and
  [terrain adaptation](https://www.sidefx.com/docs/houdini21.0/crowds/terrain.html) are separate facilities. Tissue
  fidelity alone says little about deciding when to abandon a lift.
* [AI4Animation’s neural state machine](https://github.com/sebastianstarke/AI4Animation#siggraph-asia-2019)
  demonstrates scene-conditioned chair, box and door interactions. Use
  this as a reference for how intent and geometry can guide motion.
* [MaskedMimic, Table 6](https://arxiv.org/pdf/2409.14393) reports 96.9%
  sitting success on test objects and 10.5 cm average minimum error. The
  paper gives reaching within 20 cm of a valid pelvis position during an
  episode as its sitting criterion. A bounding box is supplied at close
  range. This is promising evidence for generalisation across furniture.
  Sustained load, controlled descent and getting back up need separate tests.
* [NVIDIA Metatron](https://research.nvidia.com/labs/par/projects/metatron/)
  represents a sofa with two boxes plus torso and foot goals. There is a
  [browser demo](https://nvlabs.github.io/ProtoMotions/demos/metatron/)
  and an [ONNX model](https://huggingface.co/nvidia/Metatron-v1).
  Its browser integration uses MuJoCo WASM for physics and ONNX Runtime
  Web for inference. Its outputs are joint targets and gains for a
  Unitree G1 robot. The exact state history, action mapping, body and
  observation layout matter. Reuse the experiment design. A muscle-driven
  Goose controller would need adaptation and evaluation on our dynamics.
* [robomimic checkpoints](https://robomimic.github.io/docs/model_zoo/robomimic_v0.1.html)
  report about 100% on the narrow Lift (PH) task. [robosuite](https://robosuite.ai/docs/modules/environments.html)
  provides tasks including turning a door handle and lifting a pot with
  two arms. A benchmark task and a trained policy for a specific robot
  are different deliverables. Neither supplies general-purpose hands
  for an arbitrary avatar.

These are readings of published results and documentation. We have not
run these third-party controllers on Goose. A sensible next comparison
is a hand-built pressure controller versus a small policy trained offline
on the same randomised seat trials, with identical sensory inputs, force
limits and independent success checks. Start with one nearby person.
Measure total frame cost before deciding how many nearby people can run
the skill together.

## First measured part of the seat test

21 December 2026 · [GPU block](../../src/engine/characters/vbd-support.js) ·
[Reference and fixture](../../scripts/heath-support.mjs) ·
[Lean proof](../../lean/VBD.lean)

Hold rotation and horizontal motion fixed and minimise the implicit
vertical energy for one block. For a lift y above the inertial prediction,
the energy is A y²/2 plus the sum of k max(depth − y, 0)²/2 across
two pelvis and two thigh samples. A is mass divided by timestep squared.
A patch outside the horizontal seat face has k = 0. This is a compliant
VBD subproblem with no persistent multiplier.

For each active set the new y is the stiffness-weighted sum of depths
divided by A plus total active stiffness. Start with all positive depths.
Lean's `support_release` proves that discarding a shallow spring cannot
lower the solution in exact arithmetic. Thus released springs stay out.
Each changing pass removes at least one patch and the deepest loaded
patch remains, so four solves suffice. Rounding is checked numerically.

| Bench condition | Vertical force (N) | Side moment (N·m) |
|---|---:|---:|
| Centred | 994.74 | 0 |
| Only the right side supported | 510.81 | 45.97 |
| Moved clear | 0 | 0 |
| Below all samples | 0 | 0 |

These are independent single steps with a 75 kg block at 120 Hz,
15 kN/m per present spring and lateral offsets of ±90 mm. The high
bench starts with predicted overlap of 20 and 15 mm. Force can exceed
weight during compression. The fixture computes the moment from GPU
loads. The block cannot rotate in response. No seat load is yet applied
to the street walkers. Sparse point samples can miss a narrow support.

Chromium WebGPU via SwiftShader, four fixtures and 4,092 seeded cases
versus a 60-step double-precision bisection. Maximum absolute lift
difference 4.72 nm or less, maximum patch force difference 0.000179 N
or less. These measure numerical agreement only. Next couple the reaction
and its moment to the pelvis and test a moving surface over multiple ticks.

```sh
CHROMIUM=/usr/bin/chromium node scripts/heath-support.mjs
(cd lean && lake build VBD)
npm run verify:lean
```

## Moving support and roll

The same command now also runs five 32-tick WebGPU histories. The
isolated pelvic footprint has two degrees of freedom, vertical motion
and small-angle roll. Start at rest, four level springs compressed
12.26 mm, mass 75 kg, roll inertia 4 kg·m². After eight ticks a
320 mm wide bench shifts laterally. There is no horizontal drag.

| Support after the shift | Roll after 0.2 s | Roll speed (rad/s) |
|---|---:|---:|
| Centred | 0° | 0 |
| Right only | +16.16° | +3.048 |
| Left only | −16.16° | −3.048 |
| Absent | 0° | 0 |
| Right for eight ticks, then centred | +3.59° | −0.156 |

Removing the bench gave zero contact and −1.962 m/s vertical velocity.
The return case shows passive rebound. The footprint is still rolling.
No muscle response, recovery decision or full character is involved.

The shader alternates vertical minimisation and angular Newton updates
eight times per tick. Lean's `support_roll` proves angular balance for
one update with fixed lift and unchanged active patches. Convergence
outside these parameters is untested. Reconstructing forces from patch
geometry and comparing against velocity changes across all 160 ticks
gave maximum residuals of 0.00140 N and 0.000120 N·m on SwiftShader.
Large angles and deep compression exceed the intended linear regime.
Next test the contact against the articulated body's own inertia and
foot loads before using it as a seat sensor for a character.
