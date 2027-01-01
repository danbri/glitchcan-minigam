# How people stay upright, and what to measure in Ana

1 January 2027 · Targeted literature review and fixed-weight experiment for the [Holosuite balance lab](holosuite-balance.md). The question is how a biped with muscles can steer a moving mass using small contacts with the ground. Human experiments, mechanical deductions and proposed Ana tests are distinguished below. I selected mechanistic studies and consulted abstracts and available full texts. This review is selective.

**Main finding.** In Ana, two cells already combine mass offset and speed to drive the ankle muscles. After a shove, almost identical head angles occurred with opposite travel and different muscle commands. See the [recording](#a-counterexample-to-a-pose-only-rule) and [proposed tests](#tests-that-distinguish-the-candidate-representations).

## What could "knowing where my weight is" mean?

**My working hypothesis for Ana is a small set of questions the body can answer in action.** Where am I headed relative to my support? How much further can I shift pressure that way? Which leg can accept load without folding? Which foot can I free in time? What must stay steady for the task? The same posture can require opposite actions. These questions are more informative than a picture of ideal alignment.

There are three different claims about a centre of gravity. Under uniform gravity its location equals the centre of mass.

1. **Mechanical fact.** A mass-weighted average of all the parts is useful to an observer. Gravity acts as if concentrated there. The point moves relative to the navel when the arms reach, a leg lifts or a load is carried. A backpack changes the combined centre even if the torso keeps its pose.
2. **Regulated quantity.** People can keep something steady while changing the joints used to do it. In [quiet standing](https://pubmed.ncbi.nlm.nih.gov/17314243/), joint motions covaried in ways that spared both head and CoM position. After [platform disturbances](https://pubmed.ncbi.nlm.nih.gov/17256165/), changed joint configurations could preserve CoM position. A stronger clue comes from [Safavynia and Ting](https://pubmed.ncbi.nlm.nih.gov/23803325/). With a sequence of perturbations that separated joint motion from whole-body motion, delayed CoM motion explained long-latency ankle muscle activity better than the joint signals tested. This is evidence for control at the scale of the whole body.
3. **Internal representation.** Those observations cannot tell us that a person consciously locates a point, calculates a weighted average, or has one neuron dedicated to it. Many feedback loops could jointly behave as if tracking that quantity. For Ana, an estimate is worth calling functional if changing it while holding the physical scene constant changes corrections in the predicted direction, and its usefulness survives new poses and loads. Being able to decode it from a recording is weaker evidence.

### Movement cues as hypotheses

| Cue, paraphrased for Ana | What it might simplify | Where to break the rule deliberately |
| --- | --- | --- |
| **Dance — stack head, rib cage and pelvis.** | The [UNCG dance alignment guide](https://vpa.uncg.edu/wp-content/uploads/2024/01/Definition-of-Good-Alignment.pdf) proposes a vertical through those three masses for some modern dance. It may reduce sustained bending moments, free movement in either direction and steady the sensory platform. | Align all three over a moving pelvis. The stack can travel off the feet. Conversely, reach sideways and countershift the hips. The head can leave the stack while mass stays controlled. Measure head position relative to pelvis separately from head tilt and gaze. |
| **Ballet — arrive ready to finish the turn.** | [Experienced and novice dancers](https://pubmed.ncbi.nlm.nih.gov/31709249/) differed in preparation, overshoot and control of the angle between mass and pressure at the finish. [Pirouette mechanics](https://pubmed.ncbi.nlm.nih.gov/26731094/) illustrates how unforgiving a rigid spinning body would be. | Ask for a quarter turn followed by a reach. Look for residual spin, how soon the next movement is possible, and a second correction after apparent success. Freezing every joint may lose this test. |
| **Tai Chi push hands — receive through a leg with room to take load.** | A [force-plate and EMG case study](https://pubmed.ncbi.nlm.nih.gov/21104521/) describes a master transferring load toward a rear foot, moving the mass sideways and redirecting the interaction with considerable thigh activity. It is one practitioner in a partnered task. | In a staggered stance reverse the push or release it unexpectedly. If the rear leg is already fully loaded, the same transfer is unavailable. A prescribed simulated force cannot be redirected like the hand of a responsive partner. |
| **Robotics — put support where you can still catch yourself.** | [Pratt et al.](https://www.cs.cmu.edu/~cga/legs/Pratt_Goswami_Humanoids2006.pdf) and the [M2V2 robot](https://journals.sagepub.com/doi/10.1177/0278364912452762) ask whether pressure, angular momentum or a reachable step can arrest motion. Include the time it takes to unload and swing the leg. | A point within leg reach now can be beyond reach by touchdown. A step can succeed with the head temporarily well outside the original support. For continued walking, preserve the desired travel speed. |
| **Walking — let the next step follow the fall.** | In [steady human walking](https://pubmed.ncbi.nlm.nih.gov/25252834/) pelvis state relative to the stance foot predicted subsequent foot placement. [Kuo's passive walker](https://journals.sagepub.com/doi/abs/10.1177/02783649922066655) illustrates how lateral foot placement can stabilise an otherwise unstable mode. | Separate forward progression from lateral capture. Vary an arm load or swing the trunk. When the pelvis ceases to track whole-body motion, a pelvis-only rule should lose accuracy. |

**A thought experiment.** Freeze the same upright photograph twice. Mass centre 20 mm forward of the support reference, head directly above the pelvis. In one take the person moves forwards at 0.10 m/s. In the other they move backwards just as fast. At 1 m height the simple stopping estimates below are +52 mm and −12 mm. The same photograph calls for pressure on opposite sides of the reference. A person might experience this as a growing pull at the toes or a heel becoming heavy. That last description is an analogy. The experiments leave the conscious experience open.

### Where an estimate could come from

- [Muscle receptor recordings](https://pubmed.ncbi.nlm.nih.gov/2213138/) show movement and loading information in spindle and tendon afferents. Plantar skin adds local pressure and contact information. The effect of [reducing sole sensation](https://pubmed.ncbi.nlm.nih.gov/14968274/) in two-foot quiet stance was clearer with eyes closed. An ankle angle has a different meaning on a tilting floor.
- Otoliths alone cannot tell whether the head tilted or accelerated horizontally. Canal rotation signals and recent history help separate the two. [Human experiments](https://pubmed.ncbi.nlm.nih.gov/10217143/) support internal estimation of gravity and translation. [Vestibular modelling and neural evidence](https://pmc.ncbi.nlm.nih.gov/articles/PMC2853943/) include animal recordings. [Peterka's moving-scene and support experiments](https://doi.org/10.1152/jn.2002.88.3.1097) show the relative influence of available cues can change. A useful state estimate includes which cues are currently trustworthy.
- [Welch and Ting](https://pubmed.ncbi.nlm.nih.gov/19357335/) varied acceleration and speed at fixed platform displacement. Initial muscle bursts tracked peak acceleration and sustained activity tracked peak velocity. Test a brief response to onset, a longer brake for speed, and slower recentering for displacement. Treat them as overlapping signals. A delayed acceleration response to one's own brake could amplify the rebound.
- Self-generated movement offers advance information. [Preparatory thigh and back activation during arm raises](https://pubmed.ncbi.nlm.nih.gov/12770639/) depended on starting posture. Compare a cued reach with an unexpected pull of comparable effect. Check for a pressure shift **before** the reach, and for spurious anticipation on surprise trials.

**Start with a shove to the chest.** The person is already moving by the time a fresh neural response produces appreciable muscle force. Existing activation, muscles, tendons, joint geometry and foot contact determine what moves first. Record how the knees yield, where foot pressure can still go and how quickly the person can reverse the change. A torso that looks vertical can be travelling backwards over collapsing knees.

## What has to change mechanically?

Use X forward, Z right and Y up, in metres. Let c be whole-body centre of mass (CoM), p the centre of pressure (CoP) of the feet on a level floor, and h the CoM height. Pressure is the weighted location of the upward contact forces. The horizontal **force** that changes momentum comes from ground shear plus any applied force. Internal muscle forces redistribute momentum among segments and change what the feet do to the floor. The six floating pelvis coordinates need no voluntary drive.

- In either horizontal direction the exact impulse balance is `m Δv = J_ground + J_external`, including all contacts. No amount of internal twisting cancels horizontal momentum in flight.
- For X in right-handed XYZ with the above axes, the exact sagittal moment balance about the CoM is `dH_z/dt = (p_x − c_x) F_y + h F_x + M_external,z`. Here F is ground reaction, H is whole-body angular momentum about the moving CoM, and the external moment is from other forces about that point. This assumes coplanar floor contacts without a residual pitch couple. A forward push above the CoM has a negative Z moment. Use the vector cross product for lateral motion. See [Hof, three balance mechanisms](https://pubmed.ncbi.nlm.nih.gov/16530203/).
- With no further push, nearly constant height and little change in angular momentum, this reduces to `c″ ≈ (g/h)(c − p)` horizontally. To **brake forward motion**, get pressure ahead of the mass. To brake backward motion, get it behind. Re-centre pressure as speed approaches zero or the correction launches a new fall. Segment rotation can buy time if pressure runs out of room. It also leaves angular momentum to arrest.
- In that approximation the [extrapolated CoM](https://pubmed.ncbi.nlm.nih.gov/15519333/) is `ξ = c + v √(h/g)` on a stationary floor. It is the pressure location that would remove the growing mode if held fixed. At 1 m height, forward speed 0.10 m/s adds 32 mm. Equal lean with opposite speeds therefore demands different action. Compare ξ with the available support boundary in the direction of travel. A foot centre, a point of pressure and a support boundary are three different things. A heel may lift, a foot may slip, and feasible pressure can be constrained by strength. This diagnostic alone cannot certify a fall or recovery.
- **Steady wind differs from an impulse.** At equilibrium under a horizontal force P applied at height H above a level floor, the pressure offset is `p − c = HP/(mg)` along the force. For example, 10.4 N at 1.3 m on a 70 kg body requires about 20 mm, with opposing shear of 10.4 N. These are illustrative dimensions. Measure Ana's actual mass and application height. Leaning into the wind restores pressure margin. Test removal of the wind too.

### Two feet give two ways to move pressure

Let r be the right fraction of the two vertical foot loads, and R and L the two sole pressure centres in the same world coordinates. Then `p = r R + (1 − r) L`. Over any pair of samples with both feet loaded, the exact change is

```text
Δp = mean(r) ΔR + (1 − mean(r)) ΔL + Δr (mean(R) − mean(L))
     └── motion of the two pressure centres ──┘   └── load transfer ──┘
```

Each mean is the arithmetic average of the two endpoints. Sum successive increments to follow a response. With pressure centres 20 cm apart, changing the right share from 50% to 60% moves total pressure 2 cm right even if neither local pressure centre moves. In that simplified state the mass begins accelerating left. Moving pressure towards the falling side can therefore be the right response.

[Winter et al.](https://pubmed.ncbi.nlm.nih.gov/8793746/) separated the mechanisms using two force plates. In ordinary side-by-side quiet stance ankle plantarflexion and dorsiflexion dominate fore–aft corrections. Hip abduction and adduction redistribute load for much of the lateral correction. In tandem stance the geometry largely reverses their roles. [Rougier](https://pubmed.ncbi.nlm.nih.gov/17196210/) examines contributions from both sources. The decomposition measures effects. It cannot identify which muscle produced them.

**In Holosuite** use `holosuite_stance` fields `soleXZ` (right then left) and `loadBW`, with `r = right/(right+left)`. Check against `pressureMinusComXZ` after subtracting CoM motion. Use the [raw contact report](../../src/holosuite/balance.js) for fine timing. Exclude intervals with other support or an unloaded sole. When feet move or rotate, transform to foot coordinates or separately account for foot motion before attributing the first term to ankle action. Compare the pressure components alongside gluteus medius, adductors, tibialis posterior and fibularis activity. Stronger ankle gains helping in [Ana's wind probes](proprioception/feedback-lateral.md) is compatible with overcorrection by a hip gain on this body.

## What human muscles actually do

| Condition | Human observation | Discriminating measurement for Ana |
| --- | --- | --- |
| Small forward sway while standing quietly | Ankle dorsiflexion can coexist with shortening of the active soleus and gastrocnemius fibres as the series elastic tissues stretch. [Ultrasound study](https://pmc.ncbi.nlm.nih.gov/articles/PMC1664994/), [active corrections](https://pmc.ncbi.nlm.nih.gov/articles/PMC1456051/) | Track muscle path length, fibre length where modelled, tendon stretch, activation and tension separately. An ankle angle cannot supply all five. |
| Tiny rapid ankle perturbations | [Loram and Lakie](https://pmc.ncbi.nlm.nih.gov/articles/PMC2290720/) measured mean intrinsic ankle stiffness around 91% of the destabilising gravitational slope in ten people. The estimate depends on the protocol. [Medial gastrocnemius motor units](https://pubmed.ncbi.nlm.nih.gov/21994258/) can be recruited intermittently. | Compare near-identical trials with live and pre-push frozen excitation. Estimate short-window resisting moment per radian at several amplitudes. Do not set global stiffness from the 91% figure or require zero sway. |
| Brief translation of a normal floor | [Horak and Nashner](https://pubmed.ncbi.nlm.nih.gov/3734861/) found responses beginning at 73–110 ms, typically ankle then thigh then trunk on the same body surface. With shorter support the order and muscles changed, including proximal responses and horizontal shear. | Label the direction the **body** goes relative to the feet. A floor moving backwards and a chest pushed forwards load different segments first. Vary available support length separately from impulse. |
| A direct upper-trunk disturbance | [Shoulder perturbation experiment](https://pubmed.ncbi.nlm.nih.gov/26487178/) found soleus, hamstring and lumbar extensor activity for forward disturbances. Backward disturbances recruited tibialis anterior (median onset 78 ms), quadriceps and soleus. Opposing ankle muscles can participate together. | The closest comparison to Ana's trunk shove. Separate early shin motion and knee flexion from torso motion. Measure both ankle antagonists and both knees. A rigid left–right or agonist–antagonist sign rule could hide useful combinations. |
| Lateral force at the pelvis | In [five subjects](https://pubmed.ncbi.nlm.nih.gov/9928835/), gluteus medius and gastrocnemius responses appeared at 70–80 ms. Direction mattered. [Stance width](https://pubmed.ncbi.nlm.nih.gov/11160493/) altered response size and trunk involvement. | Match opposing directions and compare first braking, overshoot and unloading. Repeat with altered stance width before generalising. |
| Starting a voluntary step | [Gait initiation experiment](https://pubmed.ncbi.nlm.nih.gov/27642280/) found a bilateral drop in soleus activity, more tibialis anterior activity, stance-knee flexion and a pressure shift toward the future swing foot. [Fore–aft component](https://pubmed.ncbi.nlm.nih.gov/26220907/) shifts pressure backwards. | To step with the right foot, first look for pressure back and right, mass moving forward and left, then right unloading and swing. A reward for equal loading throughout would punish preparation. |
| Unexpected loss of support margin | [Maki and McIlroy](https://pubmed.ncbi.nlm.nih.gov/9149760/) describe early protective stepping or reaching, sometimes without normal preparatory adjustments. | Score feet-fixed resistance separately from successful recovery with a step. A voluntary first step and an emergency catch deserve different tests. |

EMG records electrical activity. Excitation, activation, tension, pressure change and reversal of CoM velocity occur at different stages. A human EMG onset is neither a deadline for stopping nor a neural delay to insert everywhere. An initial pressure change may be entirely mechanical.

## Does Ana already compute something like a capture point?

The [standing recipes](proprioception/feedback-lateral.md) give an unusual opportunity to inspect this directly. The [observations](../../src/engine/ana/ctrnn-gpu.js) include quantities a human would have to estimate. The [mechanics](../../src/engine/ana/anatomy-gpu.js) supply gravity in head and pelvis coordinates separately from head specific force (acceleration minus gravity), world CoM velocity, relative CoM motion and a per-joint inertial reaction from the preceding interval. These overlap. Adding all the load channels as independent forces would double count. The [clock record](ana-clock.md#reference-frames) gives their units.

Look at the [actual wiring](../../scripts/ana-feedback.mjs). In standing, let d be CoM X less the midpoint of the two foot origins and a fixed 45 mm forward offset on reference Ana. This is different from pressure. Let v be world CoM velocity along X. The following describes two contributions to the motor input before saturation. Other cells, local muscle feedback and command history also contribute.

| Part of the calculation | Stand 2 | Stand 3 |
| --- | ---: | ---: |
| Cell 13 input before self-feedback | 0.5 + 2 × filtered(6d) | same |
| Cell 67 input before self-feedback | 3 × filtered(1.5v) | same |
| Tibialis anterior input from these two cells, both legs | −0.31795 h13 − 0.32664 h67 | −0.4 h13 − 0.45 h67 |
| Soleus input from these two cells | −0.35 × the row above | same factor |
| Head gravity X route, cell 45, direct weight to these ankle paths | 0 | 0 |

The two cells each have 0.08 self-feedback, tanh and a 21 ms time constant. In small changes near their linear region the ankle contribution is proportional to **Δd + T Δv**, with the opposite effect on the two muscle groups. The ratio of velocity to position coefficients has units of time. Ignoring tanh curvature, `T = 4.5 × brake / (12 × support)`. This gives **0.385 s and 0.422 s**. Compare with the pendulum coefficient of about 0.32 s at 1 m height. For a local curvature check, approximate each quiet onset cell as settled and multiply T by S(h67)/S(h13), where S(h) = (1 − h²)/(1 − 0.08(1 − h²)) is the steady-state slope with self-feedback. This gives 0.405 s and 0.432 s for the recorded initial states. This approximation ignores transient dynamics.

This is a distributed position-plus-speed heuristic in the ankle readout. Its form follows from explicit wiring. It does not establish that evolution discovered a physical law. The weights vary in effect with posture, saturation, changes in foot position and neural lag. There is no literal prediction at a future time or choice of a landing point here. The [offline stance score](../../src/engine/ana/stance-feedback.js) separately computes a pressure versus extrapolated-mass error. A score can use information that the live network never sees.

### Recording and limitations

From `lucidleangoose` run the [fixed-weight probe](../../scripts/ana-stance-response.mjs) with a local Chromium supporting WebGPU and Playwright installed.

```sh
node scripts/ana-stance-response.mjs > /tmp/ana-stance-response.csv
```

[Recorded samples](proprioception/stance-response.csv) use Chromium with SwiftShader, simulation time, one reference anatomy on level ground, normal muscles, no intent or exploration. Each recipe uses a quiet copy and four copies pushed forward, backward, right or left at 2 s. The [shove](../../rummage/ana-page/src/lib.rs) lasts 24 ticks, 9 N·s spread over 100 ms. The [solver](../../src/engine/ana/mechanics-gpu.js) applies it on link 1, a quarter unit above its origin along the trunk. The script checks the recipe fingerprint, pre-shove equality of physics and commands, activation dynamics, delivered impulse and replay of every motor command. It observes each tick and exports every sixth tick through 1 s after onset. The quiet row at the same relative time is the control. I repeated the experiment with extra columns for alignment and neural state. All shared fields in the 410 exported rows matched at the recorded precision.

- `vx,vz` in m/s, `copX,copZ` in m of **pressure minus CoM**, `rightShare` fraction of plantar load, `comHeight` in m. The pressure observation belongs to the preceding contact solve. `trunkUp` is a direction cosine. `headPitchDeg` is pitch in degrees. Relative head position is unmeasured. `kneeDeg` averages the knees.
- `forwardSensor` is a filtered normalised value. `headCell,offsetCell,speedCell` are the post-update states of cells 45, 13 and 67. U denotes excitation and A the activation entering that tick. Both are fractions. Vasti, calf and tibialis anterior are means across both legs. MedRL is right minus left gluteus medius. See [path names](../../src/engine/characters/muscle-body/paths.js).
- This is a development comparison on a familiar body. It cannot decide promotion, estimate population performance, isolate which gain caused a change or measure human neural delay. The manual and search changes in Stand 3 travel together.

### A counterexample to a pose-only rule

In the Stand 2 forward shove I looked for two recorded instants after the force ended with similar head pitch and opposite mass velocities. This is a descriptive pair selected after recording.

| Time after onset | Head pitch | CoM speed X | Cell 13 | Cell 67 | Pair's input to tibialis anterior | Actual tibialis anterior excitation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 125 ms | −1.11° | +116 mm/s | −0.137 | +0.500 | −0.120 | 0.100 |
| 850 ms | −1.09° | −23 mm/s | +0.063 | −0.118 | +0.019 | 0.179 |

The contribution in the penultimate column is the dot product above. Substituting the later cell 67 value into the earlier readout, with everything else held fixed, would add **0.202** to the pre-clamp drive of each tibialis anterior. That is a calculation on the recorded state. The full filtered motor output would change by a different amount. The two observations also differ in other ways. This tests ambiguity of head **pitch** alone. Testing the dance alignment cue itself requires head, thorax and pelvis **positions**.

The newer Stand 3 has an even closer pair. At 125 and 1,000 ms after the forward shove began, head pitch was −1.89° and −1.90°. The position cell was similar too (+0.228 and +0.214). But speed went from +118 to −33 mm/s, cell 67 went from +0.518 to −0.174, and tibialis anterior excitation went from 0.019 to 0.211. The pressure centre was first 38.5 mm ahead of the mass, then 21.8 mm behind. In both cases pressure was on the side that would brake the current motion in the simple model.

The converse problem occurs for position alone. In Stand 2, at 275 and 875 ms of the forward trial the filtered forward offsets were −0.2266 and −0.2271, with velocities +31 and −23 mm/s. Tibialis anterior excitation was 0.048 and 0.185. A controller limited to present displacement would struggle to tell these phases apart. A controller with memory could recover velocity from its recent history.

### Can the supporting leg still take the load?

The same 9 N·s **backward** shove gives a different comparison. Values below are absolute snapshots from the reference body. Time starts at the beginning of the shove.

| Time | Recipe | Backward speed, mm/s | Pressure behind CoM, mm | Mean knee flexion | Vasti activation |
| --- | --- | ---: | ---: | ---: | ---: |
| 200 ms | Stand 2 | 88 | 25.5 | 0.8° | 0.125 |
| 200 ms | Stand 3 | 63 | 51.0 | 0.1° | 0.124 |
| 400 ms | Stand 2 | 68 | 7.8 | 6.7° | 0.132 |
| 400 ms | Stand 3 | 22 | 23.5 | 6.3° | 0.153 |
| 600 ms | Stand 2 | 98 | −9.8 | 21.2° | 0.167 |
| 600 ms | Stand 3 | 33 | 43.2 | 6.8° | 0.154 |

At 400 ms the knees have almost the same bend. The pressure lever and remaining speed are quite different. By 600 ms Stand 2 has pressure **ahead** of the mass during backward travel. Its trunk up component is still 0.976. Stand 3 reverses travel between 675 and 700 ms, then needs to brake forward motion. A brief pause or a larger extensor response late in collapse is a poor criterion for success. The [longer comparison](proprioception/feedback-lateral.md#stand-3-result) is particularly instructive. The two recipes had the same reported mean head tilt (7°) and both ended 24 of 24 ten-second trials in stance on new bodies. Yet in the separate 24-push test on the reference body, Stand 2 fell 10 times and Stand 3 never fell. Stand 3 still fell in all eight steady 7 m/s winds. The reference body was used to choose gains. These results motivate tests on new bodies, including a comparison of sustained loads with short impulses.

## Tests that distinguish the candidate representations

The [first intervention study](ana-stance-interventions.md) now covers matched upper-body alignment, replay of muscle commands and closed-loop suppression of selected signals in Stand 3. It uses one body and four push directions. The comparisons across new loads and voluntary steps below remain open.

These are future comparisons. All analysis variables can stay outside the live controller. No desired angles, joint torques or corrective impulses need to be added.

1. **Stack versus mass.** Match starting head, trunk and pelvic landmarks in two bodies with different carried loads. Also try a counterbalanced reach with a displaced head but a similar whole-body mass path. Compare head–pelvis offset, head tilt, pelvis-to-feet offset and CoM-to-feet offset as predictors. The full mass calculation should earn its complexity on the asymmetric loads. Use a combined body-plus-load CoM if the load is included in the system. Otherwise count the force at the hands as external.
2. **Mass versus momentum.** Reverse velocity at similar displacement using matched perturbations and sample both passes. Compare position-only, position-plus-velocity and delayed history models on new bodies. Predict signed pressure movement over the next 100–200 ms, then braking time and secondary overshoot. A score for survival alone loses the distinction.
3. **Information versus causal use.** Replay the same recorded inputs offline, replacing cell 67 by its quiet trace, then cell 13, then both. Compare head cell 45 and a matched unrelated cell as controls. Re-run closed loop on reserved development trials to assess consequences for pressure, head stability and falls. Direct readout influence is already established. The value of each route to recovery remains open.
4. **Readiness to receive weight.** Start evenly loaded, heel-heavy, staggered and already loaded toward the disturbance. Vary push duration at fixed impulse, then test release of a sustained load. Compare knee flexion speed, pressure travel still available, each leg's vertical load and each foot's time to unload. A force of the same size applied at a different height changes the rotational problem.
5. **Standing versus moving.** When an unassisted step is allowed, ask whether either foot can reach a viable landing by the time it can touch down. Score time to free the foot, touchdown relative to the moving mass, subsequent support and availability for a second step. Report failures separately for foot slip, knee collapse, pressure saturation and late or misdirected stepping.

A practical first comparison for the CMA-ES work is to keep the existing mass and velocity routes, test the extra value of knee rate and load transfer using matched disturbances, and assess how quickly the stance becomes usable again after reversal. Fit on development cases and reserve fresh conditions for testing. Do not turn every diagnostic into a reward. A quiet stack, a resisting stance and a prepared first step can require opposite pressure changes.
