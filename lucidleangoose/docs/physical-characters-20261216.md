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
three seconds standing and three warming up at speed, then eight seconds
at 60 Hz with a 720 Hz contact solve. The last column
repeats the run at the current giant's street speed. The [slip proxy](../scripts/stance-contact.mjs)
is the diagonal of the horizontal bounds of near-ground limb-end samples
divided by stride. The proximity tolerance is 1% of mean limb length.
The maximum is the worst completed limb cycle. Nominal back height
comes from the authored scale. Arm chain sums three segment lengths.

| Back | Nominal trunk mass | Arm chain | Nominal pace | Mean slip | Worst slip | Worst at 3.10 m/s |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12.67 m | 400,000 kg | 10.67 m | 3.10 m/s | 2.9% | 5.9% | 5.9% |
| 2.70 m | 3,874 kg | 2.27 m | 1.43 m/s | 3.7% | 26.3% | 22.2% |
| 2.10 m | 1,823 kg | 1.77 m | 1.26 m/s | 3.5% | 22.3% | 22.7% |
| 1.80 m | 1,148 kg | 1.52 m | 1.17 m/s | 2.7% | 5.1% | 21.2% |

The [scaling rule](../src/worlds/crumble-c-body.js) uses the giant’s
nominal support mass. It multiplies gait timing and speed by the square
root of length scale. The integration step and tissue rate stay fixed. The animal takes quicker
steps but covers less ground per step. At the old speed the 1.80 m body
spent 16.7 ms in total below 2% of nominal trunk weight in vertical support. At its own walk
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
muscle activations at the end of each control step on the 1.80 m body. The [comparison](../scripts/crumb-effort.mjs)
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
4. One driver ignores Y. The other reads only the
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

| Control Hz | Speed after 12 s with feedback | Y at 12 s, off → on | Y at 28 s, on | Distance over 32 s, off → on | Peak BW, off → on |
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

## Where the evidence is strongest

**I could not verify a single reusable character with all six parts working
together.** The strongest anatomical examples follow an animated skeleton.
The strongest action examples treat muscle as a source of force. The
strongest internal feedback examples can run without a skeleton at all.
These distinctions matter when choosing what to reuse.

This is a targeted review of papers, code and product documentation checked
on 16 December 2026. I looked for a worked example, an account of the
coupling between parts, and separate evidence for access to models and data.
The table describes the cited example. An empty cell says nothing about
what another user of the same toolkit could build. I ran the Lucid Goose
experiments above. I did not benchmark the other systems locally.

### What counts as a layer?

A bone is a segment with a local frame. A joint specifies relative motion,
limits and axes. A muscle may pull across joints, change the visible shape,
or do both. Fat can provide mass, thermal insulation or a layer that shears.
Skin may be a visible boundary, a mechanical membrane or a sensory surface.
A thermal node cannot produce a fold. A detailed fold cannot report a grip.

[Chen et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7780231/) describe
interoception broadly, including sensing, interpreting, integrating and
regulating signals from within the body. For engineering, distinguish these
paths, even where their biology overlaps.

| Path | Example | Question to ask |
| --- | --- | --- |
| Motor command and a copy of it | Excite the forearm flexors | How hard did I try? |
| Mechanical capacity | Available motor units limit tension | How hard can I pull now? |
| Proprioceptive feedback | Length, rate of stretch, tendon load | Where is my hand and what is it bearing? |
| Contact and touch | Pressure and slip at a fingertip | Is the parcel slipping? |
| Internal feedback | A delayed estimate of local strain, heat or respiratory drive | Should I change my action before I fail? |
| Expression | Sound of breath, chest expansion, change of grip | Can another person read the load? |

For this study an **interoceptive loop** needs an internal state, an
observation derived from it, and a causal path from that observation to
regulation or choice. It can be a reflex. A scripted heartbeat and a strength
multiplier fail this test on their own. No claim about consciousness follows.

### Which bodies are close?

| Worked example | Bones and joints | Muscles | Fat | Skin | Internal feedback in this example |
| --- | --- | --- | --- | --- | --- |
| SideFX Otto / Otis | Animated joint rig, bone surfaces | Deforming volumes with fibres | Tetrahedral shell | Deformed render surface, optional slide | Animation drives tissue |
| Kadleček et al. | Rig with prescribed rotations | Active material, tendons | Fitted subcutaneous region | Outer surface used for fitting and collision | No sensed body state reported |
| SKEL | Anatomical bones and articulated pose | — | — | Parametric surface | — |
| Ito et al., gorilla | CT segments, anatomical axes | Measured architecture and estimated path lengths | — | — | No policy in the accessible study description |
| Chimpanzee standing | Sagittal leg joints, composite upper body | Hill-type units | — | — | Offline posture score |
| MyoSuite / MyoSim | Articulated bodies | Force plus optional fatigue | — | Contact-force proxy in tutorial | Stretch feedback and capacity loss shown separately |
| OpenSim muscle demo | Sliding block joint in this test | Fatigable actuators | — | — | Time-prescribed command |
| JOS-3 | Thermal regions | Heat nodes | Heat nodes | Skin temperatures | Thermal error controls heat loss and production |
| Pulse | Physiological compartments | Respiratory pressure driver | — | Thermal regulation | Gas feedback changes ventilation |
| Lucid Goose Crumb experiment | Jointed segments | Force and shape channels | Soft particles | Bound field surface | Delayed strain changes pace |

#### Flesh that moves over bones

* **[Otto](https://www.sidefx.com/docs/houdini/muscles/muscle_ottomuscletissuesim.html)**
  is the first FX reference to inspect. The Houdini recipe supplies muscle
  and bone meshes, rest and animated joints and rest skin.
  [Otis](https://www.sidefx.com/docs/houdini/muscles/overview.html) uses
  GPU vertex block descent. The [inner fascia and outer fat](https://www.sidefx.com/docs/houdini/muscles/fasciatissuesetup.html)
  let thickness vary with the gap to the skin. [Skin processing](https://www.sidefx.com/docs/houdini/muscles/skinpostprocessing.html)
  adds sliding and wrinkles. In the [earlier Vellum workflow](https://www.sidefx.com/docs/houdini/muscles/overviewvellum.html)
  skin can have a volume and a triangle layer, solved in a separate pass.
  Use a sliding patch over Crumb's scapula as the first comparison.
  The [solver settings](https://www.sidefx.com/docs/houdini/muscles/otissimulation.html)
  describe iterations per animation frame. They give no headset frame rate.
  [Commercial terms](https://www.sidefx.com/legal/license-agreement/) apply.
  I found no independent grant to ship Otto.
* **[Kadleček et al., 2016](https://tiantianliu.cn/papers/kadlecek16reconstructing/kadlecek16reconstructing.pdf)**
  fit internal anatomy to two to five posed scans. Their template uses 204
  bone meshes and 111 muscle meshes. The model has 67 joints, about 64,000
  tetrahedra, fibre directions and a muscle envelope that allows different
  fat thicknesses. Prescribed skeletal motion drives the flesh. A 1/30 s
  integration step is simulated time. A scan fit alone cannot tell us the
  subject's internal anatomy. The authors report limitations at hands and
  feet, precisely where we need contact. [Author page](https://tiantianliu.cn/papers/kadlecek16reconstructing/kadlecek16reconstructing.html)
  provides the paper. A redistributable implementation and rights to the
  underlying Zygote template remain unverified.
* **[ArtiSynth](https://www.artisynth.org/doc/html/modelguide/modelguide.html)**
  gives a useful intermediate construction. See §6.9 on muscle bundles
  of fibres and active finite elements and chapter 11 on skinning.
  Test one deformable palm coupled to rigid links before attempting an
  entire deformable animal. This is a modelling toolkit. The guide does
  not supply a single complete character with the six requested layers.
* **[Keller et al., SKEL](https://skel.is.tue.mpg.de/)** learn a mapping
  between body shape, surface and an anatomical skeleton. Scapular sliding,
  forearm rotation and the knee are relevant to the greeting. Use multiple
  poses to judge a joint centre. Check the [licence](https://skel.is.tue.mpg.de/license.html)
  before using the [loader](https://github.com/MarilynKeller/SKEL), fitted
  motions or meshes. Research access has use and distribution limits.

#### An ape, a biped and a swimming animal

**Start Crumb with [Ito et al., Primates, 2026](https://doi.org/10.1007/s10329-026-01300-0).**
The authors use CT of one adult male western lowland gorilla, 22 rigid
segments, joint axes from bone geometry and dissections for 100 muscles.
They measure mass, fascicle length and physiological cross-sectional area.
The MuJoCo application fits knuckle-walking motion from several cameras
and estimates muscle–tendon lengths. The public abstract supports these
claims. I could not verify a downloadable rig, a reuse licence or a
validated free-running controller. One male is a reference for proportions,
not a population average. Give Crumb distinct values for shoulder breadth,
elbow height in support, forearm length, wrist extension and knuckle contact.
Record the origin of each estimate.

The [2025 chimpanzee study, Fig. 1 and STAR Methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC12719758/)
optimises upright postures with lower-limb muscles and a combined
head, arms and trunk. A stable stance, the ability to move the head,
resistance to perturbation and support under the hip are different
objectives. Test a brief rise to receive an object with both hands.
This planar model cannot tell us how an ape turns on one hand. Code
and data are available by request according to the paper. Its CC BY-NC
article terms alone do not establish software rights.

[Tu and Terzopoulos, Artificial Fishes, §§3–5](https://web.cs.ucla.edu/~dt/papers/siggraph94/siggraph94.pdf)
connect muscle springs and water forces to motor routines and persistent
intentions. Hunger depends on the amount eaten and time since eating.
The animal can interrupt and resume a task. This is an early useful
example of internal state changing action. Its hunger variable is an
authored drive. Take the ability to interrupt a catch to regain balance,
remember the object, then decide whether another catch is feasible.


### Force, fatigue and feeling

**The closest runnable control example is MyoSuite.** Compare three cases.

1. A [stretch reflex](https://myosuite.readthedocs.io/en/latest/quickstart_neuroscience.html#implementing-a-stretch-reflex-controller)
   feeds elbow velocity into the next excitation. The tutorial also
   derives [spindle and tendon organ proxies](https://myosuite.readthedocs.io/en/latest/quickstart_neuroscience.html#simulating-proprioceptive-signals)
   from tendon velocity, length deviation and actuator force. The contact
   force can drive a touch proxy. Distinguish those signals from sensors
   at different depths in real skin.
2. In [MyoSim's fatigue model](https://github.com/MyoHub/myo_sim/blob/5cd36ee4d823bced6cbd7c02424458ed0fefb2b2/myo_sim/physics/fatigue.py#L633-L690)
   active, resting and fatigued fractions partition motor units. The
   active fraction limits the delivered command. Rest speeds recovery.
   The code's effort measure is a norm of the difference between target
   and active fractions. The [elbow demo](https://github.com/MyoHub/myosuite/blob/16bee1a93a33f373337ac42a144f9ec944d9c4cc/tutorials/files/4.2/fatigue_demo.py#L6-L40)
   shows the change in movement for the same input.
   [Validation](https://myosuite.readthedocs.io/en/latest/fatigue_validation.html)
   concerns sustained isometric endurance. Errors near maximal loads and
   joint-specific parameters limit transfer to an ape catching an object.
3. Give a policy only an observation of that reserve with finite response
   time. Demonstrate a different action **before** the same mechanical
   failure. This is the extra test I would add to their task. Our pace
   comparison isolates this path with a much simpler internal variable.

[OpenSim](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1006223)
provides two useful cross-checks. Its [fatigable muscle](https://github.com/opensim-org/opensim-core/blob/main/OpenSim/Examples/MuscleExample/FatigableMuscle.cpp#L196-L238)
multiplies target activation by the active motor-unit fraction.
[Commands come from prescribed functions](https://github.com/opensim-org/opensim-core/blob/main/OpenSim/Examples/MuscleExample/mainFatigue.cpp#L159-L173).
The [Moco walking example](https://github.com/opensim-org/opensim-core/blob/main/Bindings/Python/examples/Moco/example2DWalking/example2DWalkingMetabolics.py#L172-L184)
can instead optimise metabolic cost per mass and distance. It accounts
for several kinds of heat, mechanical work and basal rate and has a
separate control cost. Energy estimated in an offline optimiser still
needs a sensor and a policy if it should change a live decision.

**Two examples close a physiological loop.**

* [Kitware Pulse](https://pulse.kitware.com/) uses [simulated arterial
  gas pressures](https://pulse.kitware.com/_respiratory_methodology.html#respiratory-chemoreceptors)
  to set target ventilation. A [respiratory driver](https://pulse.kitware.com/_respiratory_methodology.html#respiratory-feedback)
  changes rate and depth. Ventilation changes gas exchange. The
  [energy model](https://pulse.kitware.com/_energy_methodology.html#energy-exercise)
  includes stores and exercise. The developers document simplifications
  in replenishment and the exertion response. Use its distinction between
  demand and delivered ventilation. [Unity](https://gitlab.kitware.com/physiology/PulseUnityAsset/)
  and [Unreal](https://gitlab.kitware.com/physiology/unreal) integrations
  show how a physiology engine can remain separate from a scene engine.
* [Takahashi et al., JOS-3](https://doi.org/10.1016/j.enbuild.2020.110575)
  model heat transfer in 17 body regions. The [implementation](https://github.com/TanabeLab/JOS-3/blob/master/src/jos3/matrix.py#L23-L68)
  has distinct muscle and fat nodes for the head and pelvis only.
  [Temperature errors](https://github.com/TanabeLab/JOS-3/blob/master/src/jos3/jos3.py#L344-L407)
  drive evaporation, skin blood flow and shivering, which change the
  [next heat balance](https://github.com/TanabeLab/JOS-3/blob/master/src/jos3/jos3.py#L430-L491).
  Activity is an input. Deriving it from muscle histories would be our
  work. Start with core and skin only for a walk from a warm hall into
  snow. Add hands if insulation or cold contact changes a decision.
  The paper's temperature tests cannot validate grip, comfort or effort.

**Evidence for the extra observation.** In [Blain et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5023715/)
eight men cycled 5 km with and without attenuation of a subset of muscle
afferent feedback. Power shifted towards the first half, peripheral
fatigue increased and overall time was similar. A finish time can conceal
a different control strategy. This is a small human experiment, with
no numerical threshold we can carry into Crumb. The [ATS review](https://pmc.ncbi.nlm.nih.gov/articles/PMC5448624/)
distinguishes respiratory work or effort from air hunger. A copy of a
command and a mismatch between drive and lung inflation describe different
experiences. Avoid one universal stamina number.

[Keramati and Gutkin, Fig. 3](https://elifesciences.org/articles/04811#s2-4)
show how a change in distance from a preferred internal state can serve
as reward. A cue can prompt warming before a disturbance. Omit the
disturbance and the agent can overshoot. Test anticipation with the
occasional **empty** parcel after a series of heavy ones. This gives a
way to detect feed-forward preparation separately from correction after touch.

### Games and real-time control

| Decision | Evidence | Application |
| --- | --- | --- |
| What should the controller output? | [MuJoCo actuation](https://mujoco.readthedocs.io/en/stable/computation/index.html#actuation-model) separates transmission, activation dynamics and force generation. [Muscle modelling](https://mujoco.readthedocs.io/en/stable/modeling.html#muscles) shows how actuator length relates to the path. | Preserve the directions, attachments and units of each drive. Compare a joint servo and a muscle pair at the same task target. |
| Where does the foot go next? | [SIMBICON](https://www.cs.ubc.ca/~van/papers/Simbicon.htm) demonstrates authored feedback control across perturbations and terrain. | Keep explicit support transitions. Change a step using trunk velocity and available reach. Log any extra stabilising torque. |
| Where should motion capture enter? | [DeepMimic](https://www.cs.ubc.ca/~van/papers/2018-TOG-deepMimic/) combines imitation and a physical task in a learned policy. | Let a motion provide style, timing or an initial guess. Score contact, balance and task completion independently of pose error. Keep an authored policy as a baseline. |
| How much flesh must move? | [Macklin et al., XPBD](https://matthias-research.github.io/pages/publications/XPBD.pdf) introduce compliance and an accumulated multiplier for constraint-force estimation. | Try a few tethers, shear constraints and a volume constraint per patch. Compare at several substep counts. This method alone does not supply friction, constitutive parameters or stable high-speed contact. |

In the [existing whole-body controller](../src/engine/characters/whole-body.js)
goals lead to posture, load sharing and inverse kinematics. The
[anatomy](../src/engine/characters/anatomy.js) turns the resulting joint
requests into muscle action and solves stance. Preserve this useful split.
A stronger policy cannot repair a hand that has no independent grasp
frame, or a load that has no reaction on the body.

### AR, VR and telepresence

**Which joints were seen?** [QuestSim, §§3.5, 3.8, Table 1](https://arxiv.org/pdf/2209.09391)
predicts joint torques from sparse tracked poses and simulation state.
The paper reports a 36 Hz policy and simulation, 72 Hz sensor input and
about 160 ms of algorithmic delay from six future samples. Its 3.7 cm
mean joint position error uses simulated inputs from held-out motions.
The 6.3 cm figure with real headset and two controllers measures **headset**
agreement. The real legs were not ground truth. A convincing inferred
foot can still be on the wrong step. Keep this kind of lookahead away
from the wearer's view and local hand response.

**Does the foot cross the floor?** [PhysCap, Tables 2 and 5](https://arxiv.org/pdf/2008.08880)
uses monocular video, estimated contact and physical pose optimisation.
On DeepCap, nonpenetrating frames rise from VNect's 45.6% to 92.9%.
Mean penetration error falls from 39.3 to 28.0 mm. Aligned joint error
is similar at 68.4 and 68.9 mm. The authors report 25 fps on a desktop
with RTX 2070. Processing rate alone gives no sensor-to-display delay.
Test floor alignment on stairs, after a map correction and with the
hands out of view. Label inferred floor forces as estimates.

**What travels?** Three ways to show the same person have different costs.

* A skeletal avatar can use [glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
  skinning and inverse bind transforms. [VRM 1.0](https://vrm.dev/en/vrm1/)
  adds humanoid mapping, expressions and spring bones. A remote actor
  still needs a clock, reference frame, current motion and ownership
  of props. A humanoid convention must allow extensions for the ape.
* [Li et al., Animatable Gaussians](https://arxiv.org/abs/2311.16096)
  use a garment-aware template with front and back maps of splats and
  pose-dependent appearance. Test the same pose with a field, a skinned
  surface and a splat layer. Loose sleeves can hide a wrist. Keep the
  grip on a named frame under the sleeve.
* [Holoportation](https://www.microsoft.com/en-us/research/publication/holoportation-virtual-3d-teleportation-in-real-time/)
  reconstructs and transmits volumetric appearance. [ISO V-DMC](https://www.iso.org/standard/85254.html)
  defines a dynamic mesh bitstream. A remote viewer can see a surface
  without enough information to catch its prop. Stream a small interaction
  proxy beside video, a keyed cutout or volumetric geometry where needed.
  The public ISO abstract supplies scope. I did not verify codec licensing,
  deployment cost or end-to-end latency.

### What can we obtain?

| Need | Starting point | Boundary |
| --- | --- | --- |
| Muscle and joint software | [MyoSuite](https://github.com/MyoHub/myosuite), [MyoSim](https://github.com/MyoHub/myo_sim), [OpenSim core](https://github.com/opensim-org/opensim-core/blob/main/LICENSE.txt) | Apache 2.0 code. Check model provenance and motion licences independently, particularly AMASS-derived motions. |
| Physiology | [Pulse](https://pulse.kitware.com/) and [JOS-3](https://github.com/TanabeLab/JOS-3/blob/master/LICENSE) | Apache 2.0 and MIT respectively. Equations and validation tasks are more useful here than shipping both engines. |
| Human movement and loads | [AddBiomechanics](https://addbiomechanics.org/) and its [marker guidance](https://addbiomechanics.org/data.html) | Prefer trials with measured forces. Fitted joint moments depend on scaling, marker placement and contact assignment. The service states that uploads are shared under CC BY 4.0. Keep private recordings off it. Check each download's source. |
| Internal shape | [NLM Visible Human](https://www.nlm.nih.gov/research/visible/visible_human.html) | CT, MR and sections from two individuals. Useful for spatial relationships. No activation, living motion or policy. Check access terms and ethical use before any extraction. |
| Ape architecture | [Gorilla paper](https://doi.org/10.1007/s10329-026-01300-0) and [chimpanzee data statement](https://pmc.ncbi.nlm.nih.gov/articles/PMC12719758/#sec4.3) | Confirm availability, subject limits, units and redistribution directly before promising import. |
| A complete FX comparison | [Otto recipe](https://www.sidefx.com/docs/houdini/muscles/muscle_ottomuscletissuesim.html), [editions](https://www.sidefx.com/products/compare/) | Use within licensed tooling. Record measurements separately from any asset export. |

This study adds no foreign body model, weights or subject data to the app.
For each later import record the source revision, rights, attribution,
coordinate system, rest pose, scale, uncertainty, what was measured, what
was fitted and what was invented for the character.


## The shared model

Keep **one description of the actor and its attachment frames**. Let each
app choose how to solve and draw it. For example a palm has a rest frame,
surface patch and maximum normal load. A controller can ask it to support
the body, a mesh can show the compressed pad, and a collaborator can see
which object has been picked up. None needs to know the number of field
primitives in the palm.

Comparing possible units of reuse makes the choice clearer.

| Shared unit | Works well for | Cost when used alone |
| --- | --- | --- |
| Animation clip or joint transforms | Cheap playback, crowds, tracked hands | A pose cannot explain a load or decide a safe release. |
| Named articulated segments with contact frames and drive limits | Actor control, attachment, recording, replication | Needs explicit calibration, contact events and an appearance binding. This is the default. |
| Every muscle fibre and tetrahedron | Authoring, surgical research, detailed offline deformation | Solver, topology and calibration become dependencies of every app. Reserve dense solves for reference or selected patches. |
| Final pixels, splats or surface samples | Capture, compositing and remote presence | Occlusion and appearance alone leave collision ownership ambiguous. Supply proxy frames for interactions. |

### Minimum records

Proposal for the boundary between components. These are **not new file
formats**. Start with the existing body descriptions. Preallocate numeric
arrays for a running actor. Keep names in a dictionary so a change to
array order cannot change the meaning of a recording.

| Record | Contents | Primary writer |
| --- | --- | --- |
| Body definition and revision | Parent IDs, rest transforms, joint axes and limits, mass in kg, local centre and inertia in kg m², drive paths, contact shapes, named frames, source and units | Author or importer |
| Observation | Actor, capture time, clock ID, reference space and calibration revision, measured or inferred, validity and uncertainty | Tracker, perception model or replay |
| Intent | Target frame and time, task priority, desired support or release, effort limits | Player, script or policy |
| Dynamics | Simulation tick, root pose, joint coordinates and velocities, activations, effective forces and impulses | Mechanics solver |
| Contact | Pair of body and feature IDs, local points, world normal with stated direction, tangential and normal impulse in N s, begin/persist/end, time and authority | Contact solver or explicit proxy |
| Internal state and observation | Per-region reserve, time constants, estimate available to the controller, units and age | Physiology and sensor models |
| Appearance binding | Rest-local attachments, tissue thickness and motion, expression, materials, level of detail | Field, skin, splat or composite adapter |

Use metres, seconds, radians, +Y up and +Z forward in the actor frame.
Convert at import and XR boundaries. A pose is relative to a named frame
at a time. For a moving hand, the velocity at an offset includes angular
velocity crossed with the offset. A joint target is a request. A motor
can saturate. A contact can fail. Return achieved values to the caller.

**One causal update** proceeds as follows.

1. Bring input observations into the current world frame. Retain age and
   provenance. Read the prior internal observation and the last contacts.
2. Choose support, target and timing. Solve for achievable drives. Update
   recruitment and any capacity limit. Apply equal and opposite impulses
   for solved interactions. Record the actual support and slip.
3. Integrate internal state using the elapsed simulation time and actual
   activation or work. Filter into the observations for the next decision.
   A paused scene consumes no effort. A replay must restore filter history.
4. Advance secondary tissue and bind the surface to the solved frames.
   Only contact-bearing material returns force to the body. A cosmetic
   patch cannot add inertia a second time. Interpolate for display.

A simple model can drive surface muscle bulge from activation and fibre
length. Check approximate volume through shortening. Let the overlying
fat lag in the tangent plane and compress against a normal thickness
limit. Let the skin slide over it within a range. Put hair and scratches
in stable local coordinates. Changing a material or switching to splats
must leave the grip and the support points fixed.

### First application in the existing code

* [The ape definition](../src/worlds/crumble-c-body.js) supplies lengths,
  mass and actuator paths. Its present scaling keeps peak force per body
  weight constant. For geometrically similar muscles at equal stress,
  area scales as length squared and mass as length cubed. Separately
  set mass, lever arms and force capacity. Check broad shoulders, a short
  load-bearing wrist and a pelvis that can shift across the stance.
  An upright height of 1.80 m would be a different animal from a back at
  1.80 m. Record both.
* [The field builder](../scripts/fields/crumble.mjs) bakes anatomy and
  soft data. [Patrol](../src/worlds/crumble.js) reads the baked asset.
  [Encounter physics](../src/worlds/spar-physics.js) reads source mass.
  [Street contact](../src/engine/contact.js) can derive mass from compound
  geometry. Test these consumers against one declared physical mass and
  coordinate scale. Confirm which limb masses contribute to trunk support
  and which only affect joint inertia. Include the rooftop wind area.
* [Tetrapod channels](../src/engine/characters/tetrapod.js) and
  [human anatomy](../src/engine/characters/person-body.js) can share a palm
  frame, an opposing thumb, pad landmarks and a support definition. Keep
  the [soft solver](../../lucid/core/physics/soft-model.js) separate from
  the draw path. Measure tangential motion of a **loaded pad**. A centroid
  moving as the hand rolls can be compatible with a stationary contact.
* The [rooftop hold](../src/worlds/rooftop-stand-sim.js#L895-L913) copies
  a hand pose with a fixed 1.5 m vertical offset and later adds velocity.
  Preserve the story event. Test a small inert parcel first, with a grip
  frame on each body, finite compliance and a force limit. Move weight to
  the other supports before lifting. Apply the load back through the arm.
  On separation continue from the solved parcel position and velocity.
  Compare the sum of external impulses to the change in total momentum.
  Then test a hand-to-hand transfer, a missed catch and a turn. A mobile
  creature carried by another needs its own state and a clear release event.

### Three clocks and one owner per prop

[OpenXR 1.1](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html#xrLocateSpace)
allows valid pose components whose tracking flags are clear. Relative
locations can change after map refinement. [WebXR](https://www.w3.org/TR/webxr/#xrpose-interface)
exposes emulated position. Preserve what the API actually reports.
Never fabricate per-joint confidence from a single flag.

* **Capture.** Tag each observation with the sender's acquisition time.
  Map clocks with estimated uncertainty. A late sample does not become
  a fresh measurement when it arrives. Mark inferred joints and retain
  a calibration revision when the floor or anchor moves.
* **Simulation.** One authority decides each shared object's attachment,
  release tick and velocity. Send sequenced transitions, owner revision
  and periodic full baselines. Discard stale transitions after a transfer.
  On tracking loss, decay pose confidence and bound prediction. Let the
  authority expire a grip and publish the result. Do not create a second
  local release from a missing packet.
* **Display.** Use the runtime's predicted display pose for the local
  view. Keep inferred spine, feet, delay and correction off the user's
  head camera. For a peer interpolate timestamped samples. Measure delay
  across capture, estimation, network, buffering and presentation.

[WebRTC data channels, RFC 8831 §6.1](https://www.rfc-editor.org/rfc/rfc8831.html#section-6.1)
support reliable ordered messages and unordered messages with limited
retransmission. Send calibration, ownership and full recovery state
reliably. Send replaceable pose samples with sequence numbers. Include
enough state for the next sample to survive a loss. Example payload
budget for a peer with 24 joints, four 16-bit quaternion components each,
12 bytes of root translation and a 20-byte header is **224 bytes/sample**,
or 6,720 bytes/s at 30 Hz before transport, expressions and resend traffic.
This is arithmetic for comparison, not a measured network cost.

Keep biometric signals local by default. A visible breath or a character
choosing to rest can be shared without transmitting a person's heart rate
or inferring their health. A virtual effort model is actor state. A real
wearer's measurements require separate provenance, consent and retention
choices.

### Spending a frame

Quest 3 at 72 and 90 Hz has **13.89 and 11.11 ms** per display interval
respectively for everything a frame needs. Report CPU and GPU timings
separately and check the compositor. A desktop triangle count cannot
certify headset comfort.

| Situation | Preserve | Work to reduce first |
| --- | --- | --- |
| Local interaction or a load-bearing hand | Solved hand, payload, stance, drive limits, contact timing | Far surface detail, distant tissue, optional shadows |
| Nearby observer | Authoritative pose and contact, legibility of effort and expression | Number of soft particles, fingers outside interaction |
| Crowd or far silhouette | Trajectory, event time, support phase and identity | Use shared poses or analytic motion and a proxy |
| Off screen | Ownership, recovery and time-dependent state used in future choices | No rendering. Integrate slow state over elapsed simulation time where the input history permits it. |
| Offline hero study | Matching task, camera, material coordinates and event trace | Spend extra computation to identify what is visibly missing. |

The current 720 Hz contact solve gives 10 and 8 substeps at 72 and 90 Hz.
That is a starting point for the measured animal. Test convergence before
changing it. Select detail using projected size **and** interaction state.
A small hand holding a shared prop can still matter. Use hysteresis, match
pose and velocity on promotion and retain support anchors and internal
history. Count allocations, uploaded bytes, active bodies, solver steps,
CPU/GPU p50 and p95, missed frames and thermal drift on the device.

## What would change this decision

Run matched trials with a fixed seed, command trace, physical scale and
ground. Save the worst continuous sequence as well as aggregate numbers.
These are proposed tests, apart from the scale and pace measurements above.

| Question | Controlled comparison | Evidence to keep |
| --- | --- | --- |
| Can the ape respond quickly? | Current similarity rule, then new segment masses, then new muscle area, then a new gait. Repeat on a turn. | Time to travel one body length, yaw rate, acceleration, minimum support margin, loaded pad slip, peak and integrated contact forces, failures. |
| Does the hand carry weight? | Empty reach and parcels of 1%, 5% and 10% of declared total mass, left and right. Vary moment arm. | Grip force, wrist moment, opposite support reaction, trunk shift, momentum residual and release continuity. |
| Does sensing help? | Capacity fixed or fatigable crossed with observation hidden or available. Start fresh or after a hold. Swap observations between arms as a negative control. | Which hand, when it changes, drop rate, sustained work, recovery and peak impact. Reject feedback that merely slows every trial. |
| Does the extra tissue earn its cost? | Same motion with rigid binding, active shape, sliding fat and independent skin. Compare against an offline reference. | Wrist and scapula silhouette, measured pad compression, volume change, lag after a stop, false gaps and render cost. |
| Does a greeting carry weight? | Two adult figures from front, side and below. Switch the supporting leg while keeping the raised palm fixed. | Knee alignment, heel lift, pelvis and shoulder counter-rotation, palm orientation and support under the projected mass. |
| Is presence stable? | Hide a controller, rebase the floor, lose 5% of pose samples, delay a release and replay an older attach after it. | Owner count, duplicated events, maximum pose correction, contact discontinuities, local view delay and peer delay. |
| Is the representation portable? | Draw the same solved trace as an SDF, mesh and composited or splat avatar. Switch detail during the hold. | Same actor, prop, grip and tick. Compare visual registration and frame costs independently. |

Keep the simplest version that passes each task. If an impulse cannot be
explained without pad compliance, move that patch into mechanics. If a
painted fold reads just as well with a local material change, leave it in
appearance. If an unseen internal variable never affects a choice or an
outcome, remove it from the running character. The decisive test is a
repeatable difference in the action, contact or image that matters to an app.
