# Stand 3 independent review for issue #1177

**Handoff for [#1177](https://github.com/danbri/glitchcan-minigam/issues/1177).** In a fast transfer the feet move closer together before Ana falls. The first near-single-support samples reproduce the reported 6–7 cm pressure distance. Investigate support-foot motion during the initial unloading before increasing gains. The wired swing command can oppose itself. Stand 3’s archived endpoint counts agree and the default policy drives muscles only. The duration field and the description of continuous stance need correction.

[Foot and strength](#a-foot-support-and-strength) · [Transfer replay](#transfer-replay) · [Stepping](#b-stepping-in-place) · [Stand 3](#c-stand-3)

## Scope and check rule

Freeze the 1 January 2027 source at `22bdb580c`. This is a retrospective audit of an existing claim, with the published summary already known. No new selection, tuning, held-out cohort, training or promotion. Check the following before drawing conclusions.

1. Use the actual reference body seed and contact model. Measure contact bounds with and without radii, support relative to each ankle and body midline, and maximum signed active moments with all favourable paths at unit activation at the reference pose and zero velocity. Separate estimates from dynamic, anatomical and human maxima. State which single-foot pressure coordinates are feasible on a level floor.
2. Inspect stepping code against human evidence and mark animal findings separately. Suggest falsifiable tests on development conditions only.
3. Compare deployed, committed and materialised Stand 3 bytes. Inspect all default output and mechanics paths. Flag any non-muscle voluntary effort or state overwrite. Recount all reported endpoints and falls by condition, reconstruct seeds, timing and inputs separately, and flag any discrepancy between metric and prose. Distinguish interval coverage, duration, termination, endpoint, exposure and independently verifiable quantities. A matching summary cannot validate an unavailable trajectory.

Additional development check specified before replay. Use the published Stand 3 plus transfer 0.6, time constant 0.1 s, on the 74 kg reference body only. Replay no request and full right and left from 2 to 6 s in Balance on level ground without wind or shove. Sample every eight ticks through 6 s. For each requested side, between onset and first sampled hip height below 0.6 m, report peak combined lateral CoP relative to the ankle midpoint, peak requested sole CoP with at least 0.9 body weight on that foot, and the first sample with at least 0.9 on that foot and less than 0.05 on the other. Report missing events. This is a diagnostic of coordinate conventions and reachable pressure, separate from Stand 3 evaluation.

## A Foot support and strength

**6–7 cm is plausible during a transfer. It is not the geometric limit.** At reset the right ankle is 77.2 mm right of the ankle midpoint. A level right sole alone can put its normal-force centroid anywhere within a geometric outer bound of **33.2 to 121.2 mm** right of that midpoint. Mirror for the left. A centroid at 65 mm is 12.2 mm **medial** to the right ankle. A displacement of 65 mm from that ankle would be outside this flat sole. Recompute the hull in world coordinates when the foot rolls, moves or yaws. Some corners can be unloaded.

### Reference measurements

Use Ana 0, body 2, strength 1, no boot, flat ground. From the shipped [Wasm model](../../../src/engine/ana/controller.wasm), the sum of 60 link masses is 74.00 kg. Units below are mm except angles.

| Quantity | Ana | Human comparison |
| --- | --- | --- |
| Heel to tip, maximum breadth | SDF approximately 260.2 × 101.9. Authored ball proportion gives 99.1 at length 260. | 250.39 × 98.35 mean scanned length and forefoot breadth. Breadth/length 0.393 vs Ana 0.392. |
| Heel behind ankle | SDF 73. Rear ground points 55. | 60.67 medial and 54.02 lateral malleolus from pternion. Midpoint proxy 57.35, or 59.6 scaled to 260. |
| Heel centre separation and angle between feet | 154.4 between ankle lines and contact heel centres, parallel | 170 and 14° preferred average across 262 adults. |
| Flat ground point hull | 215 × 88, fore edge 160 ahead of ankle | Smaller than the skin outline, particularly in length. A footprint does not specify how far a person can sustain pressure. |

- [3D scan study, 40 feet, 20 healthy subjects](https://doi.org/10.3390/bioengineering10080968). Use the mean measurement column for projected lengths and forefoot width. The malleolar midpoint is an external proxy for the internal pivot. The paper's separate HC-to-pternion row gives 32.51, inconsistent with the arithmetic midpoint of the two projected landmarks. Do not calibrate a joint from that row. [Preferred stance](https://doi.org/10.1016/S0268-0033(96)00040-X) varies widely. [Footprint study, table 3](https://doi.org/10.1080/20961790.2020.1776469) reports female right/left heel-to-first-toe means 221.2/222.0 and ball breadth 84.3/84.5. These support the **ratio** 0.381 used in the authoring file. They are prints from a different population.
- [Foot form](../../../src/engine/characters/foot-form.js) uses 260, despite the older 256 in [feet.md](../feet.md). Sampled the outer zero crossings of `footForm(skinShapes().limbs[0].parts).at` along X and Z, 1 mm transverse spacing, heights 1–65, root approach to 0.05 mm. The ankle landmark in [skin-shapes.js](../../../src/engine/characters/skin-shapes.js) is (0,82,77). This is rest geometry, before display processing.
- For reproduction, run `ana_who(0), ana_body(2), gpu_stand(1,0,0), gpu_pose_begin(), gpu_model()`. Index the model as float32. Sum coordinates at 16384 + 24 × link + 2 along links 10–12 or 13–15. On the right, 93.53 − 7.53 − 8.80 = 77.20. Inspect contact rows at 10000 + 6 × key. Both feet have four points (−55 or 160, −82, ±44). The capsule from (−20,−45,0) to (120,−55,0), radius 30, extends from −50 to 150 and ±30 laterally. [Detection and integration](../../../src/engine/ana/contacts-gpu.js) apply ground forces under its endpoints, with **zero** lateral arm at level. Its distal surface is 3 mm below the corner plane. It can take central load before the corners engage. Check its actual impulse share before changing the foot.
- In [ana-recovery.mjs](../../../scripts/ana-recovery.mjs), `copZ = (R*zR + L*zL)/(R+L) - COMz`, zero if unloaded. This is combined pressure relative to moving COM. The [transfer note](weight-transfer.md) does not identify the trace calculation. Never read that field directly as distance from the ankle midpoint. Subtract `(frame[34]+frame[54])/2` from the weighted world position instead. Use loads 35/55, sole Z 94/100, COM Z 6, and reject unloaded feet. The force and pressure come from the preceding solve.

### Active moment ceilings

Both sides agreed. Units are N·m. Each entry maximises **one** signed moment independently, before passive torques, co-contraction, activation lag, balance or simultaneous demands at other joints. A sampled extreme is neither a healthy joint combination nor a sustained voluntary maximum.

| Direction | Standing seed | Largest sampled | Angles at sampled peak | Human reference |
| --- | ---: | ---: | --- | --- |
| Inversion | 30.71 | 123.44 | 0° dorsiflexion, 30° inversion | 25.1 ± 6.8 |
| Eversion | 14.41 | 70.52 | 5°, −18° | 18.7 ± 5.9 |
| Plantarflexion | 257.11 | 328.08 | −20°, 0° | 55.9 ± 23.5 |
| Dorsiflexion | 49.75 | 52.19 | 15°, −18° | 30.1 ± 8.7 |
| Hip abduction | 95.82 | 116.42 | 25° abduction | 1.45 ± 0.25 N·m/kg right and 1.43 ± 0.27 left, equivalent to 107 and 106 at 74 kg |

[Ankle pilot, table 4](https://doi.org/10.1590/1413-785220253302e288925) gives dominant peak torques in 11 women at 30°/s. Its isometric table is in kgf. [Hip study](https://doi.org/10.1055/a-2940-7121) measured isometric torque in 26 female collegiate runners. Ana's standing hip capacity is 1.29 N·m/kg. The ankle pilot is a small dynamic comparator for a static model. The large plantar discrepancy warrants checking tendon routing and calf leverage with a matched protocol before rescaling any muscle.

**Method.** Chromium SwiftShader, isolated initial states, no search. In the [motorBatch audit callback](../../../src/engine/ana/motor-gpu.js) read the pre-integration [anatomy frame](../../../src/engine/ana/anatomy-gpu.js). For each path i from 0 through 71, d = fibres + 5i, sum the signed arms for the chosen joint across frame[d+2] (joint, arm) pairs starting at frame[d+3]. Multiply by frame[d+1], the unit-activation force. Sum positive contributions or magnitudes of negative ones, as in [contract](../../../src/engine/ana/mechanics-gpu.js). Joint indices 18/24, 21/27 and 22/28 have positive abduction, dorsiflexion and inversion respectively. The remaining 78 hand paths do not cross these joints.

Standing seed hip flexion 0.1, knee flexion 0.2, dorsiflexion 0.1 rad, other leg angles and speeds zero. Separately sampled 203 initial states in disposable Wasm instances, setting pose word 32 + 2j before the first observation, never sending a target to a controller. Sweep dorsiflexion −50 to 30° by 5° crossed with inversion −18° and −15 to 30° by 5°. Sweep hip abduction −28° and −25 to 45° by 5° with ankle angles zero. Check both sides and read back the angles. No GPU errors. These are grid maxima with the other angles held fixed.

**Implications for transfer.** At one body weight the 44 mm edge lever corresponds to 31.9 N·m. In a simplified vertical-load balance, ignoring shear, foot mass and acceleration, the standing capacities correspond to about 42 mm outward and 20 mm inward. With the added condition of *zero active sagittal ankle moment*, maximising the same linear sum over six activations in [0,1] gives only 30.36 and 6.65 N·m respectively. The latter uses fibularis brevis at 1 and tibialis anterior at 0.09775. The two axes compete. At neutral dorsiflexion, varying inversion through −5°, 0°, +5° changes the eversion ceiling from 29.38 to 14.16 to 8.33 N·m. At +30°, soleus alone supplies 55.6 N·m of **inversion**. Inspect the Achilles path through roll before interpreting high end-range capacity as useful strength.

At COM height 1 m, lateral speed 0.11 m/s implies about 35 mm extra stopping distance in the constant-height inverted-pendulum estimate `v*sqrt(h/g)`. Reaching the ankle at that speed leaves about 9 mm geometric margin even with every corner available. This supports testing earlier braking. It does not establish the original failure's cause.

### Transfer replay

At transfer 0.6 the control and both requests stayed up through 6 s. The peak combined pressure distance toward the request was **48.0 mm right, 52.9 mm left** from the instantaneous ankle midpoint. Peak combined pressure minus COM was 25.7 and 25.3 mm. The individual requested foot's pressure reached 101.5 and 84.9 mm from the midpoint under partial load. Peak requested vertical load was 0.711 and 0.790 body weights. Neither side gave a 0.9 sample or the specified single-support event. This case cannot measure a single-support ceiling.

Additional check specified after the above partial-load result and before the second replay. Repeat the same diagnostic with the published faster 0.85 transfer, 0.03 s time constant, both sides. Count single-support events with the same rule, distinguish a transient from a maintained stance, and report failures.

**Fast replay.** Both requests failed. The no-request control stayed up. The mean load shares at 4–6 s in the earlier slow run were 69.1% and 70.1%, consistent with the published development log. [Sampled rows for all six runs](stand-3-transfer-audit.csv) use X forward, Y up and Z right. Read each lane every eight ticks starting at tick 7. Request at tick 480, last observation 1439. Zero load makes the corresponding pressure coordinate undefined. All measurements below are from independent development replays with the indicated transfer wiring, absent from the live Stand 3 recipe.

| First sample meeting the load rule | Right request | Left request |
| --- | ---: | ---: |
| Time from reset (s) | 2.529 | 2.496 |
| Requested / opposite load (body weights) | 0.924 / 0.047 | 0.937 / 0.031 |
| Lateral separation of ankle centres (mm) | 68.0 | 70.2 |
| Combined pressure toward request from ankle midpoint (mm) | 67.1 | 63.6 |
| Requested sole pressure from ankle midpoint (mm) | 72.4 | 66.6 |
| Requested sole pressure outward from that ankle (mm) | 38.4 | 31.5 |
| Combined pressure ahead of COM laterally (mm) | 25.6 | 6.0 |
| Lateral COM speed toward request (m/s) | 0.082 | 0.100 |
| First sampled hip below 0.6 m (s) | 4.196 | 3.863 |

The ankle lines start 155.7 mm apart immediately before the request. As the intended support foot first **loses** load, its ankle moves inward. By 2.196 s right Z moved from +78.6 to +31 mm in the right trial and left Z from −77.1 to −20 mm in the left trial. This changes the available braking margin before the swing command would normally start. Ankle translation alone cannot separate sliding from rotation, rolling or a brief loss of contact. Log contact-point tangential velocity, normal impulses by key, sole orientation and clearance in the next development run. Check foot-to-foot collision too. A large share of vertical force alone does not establish a stable planted foot.

Across the full pre-fall windows the peak combined pressures from the changing midpoint were 99.7 and 97.4 mm. Peak requested sole pressure with at least 0.9 body weight was 99.7 and 66.6 mm. The right peak occurred at 3.863 s with COM already 418 mm beyond the midpoint. Treat these late, rotating configurations separately from useful standing. Neither run maintained single support.

## B Stepping in place

**First separate weight acceptance from swing. Then separate hip flexion from knee flexion.** Keep these as trainable recurrent connections. All efferents still end at muscle excitations. Do not feed desired poses or ground forces into mechanics.

### What the current network actually does

In [stepper](../../../scripts/ana-feedback-lateral.mjs), the request releases cells 7/55. Load changes swing cells 37/40. It does **not** pause oscillator phase. At a settled full request the input to the left swing cell is approximately `stepPhase*A + stepLoad*(rightLoad-leftLoad) - stepGate`. Mirror signs for the right. With defaults, A = 1 and equal loads, the steady additive multiplier at the readout is `1 + tanh(-0.5) = 0.538`. That is already over half a gain before motoneuron clipping, even with the swing foot loaded. A difference of loads cannot distinguish double unloading from equal support. At request 0.8 the oscillator bias also changes by 4 × (tanh(0.8) − tanh(1)) ≈ −0.39. Check that it cycles at both training amplitudes.

There is a second conflict. At the standing seed, unit activation of rectus femoris gives +38.1 N·m hip flexion **and 40.0 N·m knee extension**. The three hamstrings together give 62.5 N·m knee flexion **and 196.3 N·m hip extension**. Their wiring increments alone at default lift gains of 0.25 and 0.15, including iliacus, would give about **15 N·m hip extension** and near-zero net knee moment for a unit swing multiplier in an unsaturated linear approximation. Inhibiting extensors can help only to the extent they are already recruited. These are illustrative moment sums, not measured activations. Treating all these muscles as one lift command makes antagonism likely.

### Priorities for development

1. **Prepare and brake.** A brief pressure shift toward the intended swing foot accelerates COM toward the support foot. Then move pressure under the support foot ahead of COM to slow the lateral motion. Use support gluteus medius (15), graded vasti (18–20) against knee yield and ankle roll control (27–29). The opposite leg must actually accept load. A backward pressure shift is useful for forward travel, potentially disruptive in place. [Human gait initiation review](https://doi.org/10.5312/wjo.v8.i11.815).
2. **Let afferents delay or reset the rhythm.** Couple the phase transition to separate signals for low ipsilateral load, adequate contralateral support, low other support, knee stability, lateral velocity and available stopping room. Keep extensor recruitment under load. Reduce soleus drive as the limb unloads. [Human unloading during walking](https://doi.org/10.1111/j.1469-7793.2000.00817.x) decreased soleus EMG with mean onset around 64 ms. [Platform-drop study](https://doi.org/10.1152/jn.91175.2008) supports positive force feedback in late stance, with different evidence in midstance. Neither specifies a universal threshold. Use persistence and distinct entry/exit biases to avoid chatter. Ana's load sensors subtract 0.5 body weight before filtering, with 12.5 ms time constant and 0.1 self-feedback. Verify thresholds in physical loads.
3. **Add hip extension as a permissive input.** Extension with falling load advances swing. Flexion with persistent load delays it. [Pang and Yang](https://doi.org/10.1111/j.1469-7793.2000.00389.x) studied supported infant treadmill stepping. [Hip flexor afferent experiments](https://doi.org/10.1152/jn.2001.86.3.1321) were in decerebrate cats. These support testing a soft interaction, with no mandatory trailing-leg angle for the first step from quiet stance. Positive hip flexion is 17/23, so extension has the opposite sign. Angle sensors use radians divided by π before recurrence. Use rate too.
4. **Initiate flexion before toe-off.** Ease swing-side vasti and gluteus maximus (14). Separate soleus (26) from gastrocnemii (24/25), which also flex the knee. Test a brief late-stance gastrocnemius contribution if forward progression is wanted. Avoid a sustained calf push in place. Use iliacus (13) to advance the thigh and a small, brief knee-flexor contribution (21–23) only as needed to obtain knee velocity. [Plantar-flexor simulation](https://doi.org/10.1016/S0021-9290(01)00105-1) distinguishes soleus and gastrocnemius. [Swing knee analysis](https://doi.org/10.1016/j.jbiomech.2003.09.018) highlights knee flexion velocity at toe-off.
5. **Clear, place, reload.** Recruit tibialis anterior (27) around toe-off, checking the inversion it also generates. Use fibularis brevis (29) as needed. Ana raises the whole foot here. Reduce hamstrings as the thigh advances, allow the knee to extend, then brake and accept weight through the hip extensors and vasti. Verify renewed load before moving the other leg. Left path IDs add 36. See [muscle paths](../../../src/engine/characters/muscle-body/paths.js).

**Proposed development comparison, unrun.** Freeze standing gains. On matched practice bodies pair current oscillator, load feedback to phase, then separate iliacus/rectus and calf gains. Include both lead legs, 0.8 and 1 requests, a no-request control and a stop. Report all falls, time to first transfer, actual minimum sole clearance, support knee speed, stance slip, touchdown impulse, lateral COM velocity and completed L–R or R–L pairs. The present [lift detector](../../../scripts/ana-step-trial.mjs) requires load below 0.02 body weight for 15 ticks followed by reload. It has no clearance or opposite-support check. The [score](../../../scripts/ana-step-search.mjs) gives unloading credit from one minimum sample in 600 ticks, credits the first isolated lift, and still awards partial credit beyond 0.6 s. For a stricter development event, require low load plus measurable clearance and sustained opposite support for 0.1 s, then recontact and acceptance. Reject simultaneous flight and hand support. Use actual body dt. Preserve the independent standing test.

## C Stand 3

### Controller and mechanics

**No voluntary joint target, supporting force, pose servo or post-fall reset found in the default Balance path.** This conclusion covers the inspected source and the checked weight file. It does not certify every browser build or an altered lab session.

- At inspection the [public index](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/weights/index.json) selected `stand-3`. The public binary, [committed binary](../../../../ana-preview/holosuite/weights/stand-3.bin) and float32 bytes from `materialize(feedback-stand-3.json)` matched. SHA-256 `f7dcf54c0ec8d0f02ef012a3e167b84ea6a626fd545aa32ea967af8849baddde`. The [recipe](feedback-stand-3.json) is built on PPO 980 with CMA-ES and hand edits. [Policy selection](../../../src/holosuite/policies.js) uses the catalogue default unless explicitly selected. A failed load can fall back to PPO 980. Check the displayed label.
- [App](../../../src/holosuite/app.js) → [Balance](../../../src/holosuite/engine.js) → [studio motor](../../../src/engine/ana/studio-motor.js) → [motor batch](../../../src/engine/ana/motor-gpu.js) → [CTRNN](../../../src/engine/ana/ctrnn-gpu.js). 494 filtered sensor states, 120 central cells and 150 bounded muscle excitations with their own dynamics. The four trailing buffer slots are three zeros and bookkeeping. Lab overrides require `?lab=1`. No controller write to generalized effort, ground impulses or pose.
- [Mechanics](../../../src/engine/ana/mechanics-gpu.js) integrates each activation, turns tension into moment through signed leverage and solves the articulated system with gravity, tissue, joint stops and ligaments. A shove or wind is an external chest impulse. Quiet trials supply zero. [Contacts](../../../src/engine/ana/contacts-gpu.js) solve normal, friction and constraint impulses, integrate velocities and normalize the root quaternion. Transport corrects floating-base velocities for momentum balance. It leaves joint rates unchanged and has no upright reference. Passive restoring moments and floor reactions are real contributors to standing.
- `npm run audit:ana-direct` on SwiftShader reported 150 force changes, zero leak and drift, 18,000 replayed values, max replay error 5.80 × 10⁻⁷ or less, no reported errors. `npm run verify:lean` passed. These are implementation checks, not a formal proof of the deployed GPU program or a hardware replay of the archived trials.

### What the archived test establishes

The [rule](feedback-lateral.md#stand-3-result) was revised in `f5db4d752` before the result in `c863abf8c`. The push search stopped after generation 14 and the gains were edited. The revised rule applies. I read the result-time evaluator and checked the current code against it. Recounted the [standing and ladder rows](cma/stand-3-heldout.json) and the **separate** [Stand 2](cma/stand-2-wind.json) and [Stand 3](cma/stand-3-wind.json) wind files.

| Observed result | Stand 2 | Stand 3 |
| --- | ---: | ---: |
| 24 varied trials, falls / endpoints in stance | 0 / 24 | 0 / 24 |
| 6 longer varied trials, falls / endpoints in stance | 0 / 6 | 0 / 6 |
| Quiet subset, endpoints in stance | 15/15 | 15/15 |
| Mean absolute lateral head tilt, 24 varied trials | 7.09° | 7.34° |
| Falls at 5, 7, 9, 12 N·s, six trials each | 0, 2, 3, 5 | 0, 0, 0, 0 |
| Endpoints in stance at those impulses | 4, 3, 1, 1 | 6, 6, 6, 6 |
| Wind falls at 3, 5, 7 m/s, eight angles each | 3, 5, 8 | 0, 1, 8 |

The published endpoint counts agree. Stand 3 lost the 45° wind trial at 5 m/s and all directions at 7 m/s. The [4 s image](cma/stand-3.png) shows an upright body with head roll −6.7°, knee bends 1° and −2° and curled hands. It cannot establish natural movement throughout a trial.

**Condition reconstruction.** In [ana-stand-evaluate.mjs](../../../scripts/ana-stand-evaluate.mjs) the CLI argument is **950000**. The first job adds one. Regenerated `conditions(950000+i,true)` for i = 1…5, checked IDs, every shove vector and block, and dt against both files. The [generator](../../../scripts/ana-feedback-lateral-search.mjs) substitutes lane 5 of seed + 500009 for lane 0. Thirty distinct reconstructed specifications, strength 0.9654–1.0397, mix 0.0380–0.1217 with one of two other presets, always upright Balance on flat ground in still air. Three quiet and three pushed per set, including the long set. Actual generated impulse norms 2.144–4.732 N·s, programmed onset in blocks 3–7. The indicated seeds are separate from seed 21 practice. The archive omits raw tapes and full body specifications, so reconstruction can test consistency but cannot independently authenticate the executed bodies.

**Exposure.** The ladder uses one reference body, six directions (+X, −X, +Z, −Z, +X+Z, −X−Z) per magnitude. Diagonals use 0.707 each. A shove starts at 2 s and is distributed over 24 ticks, leaving about 3.9 s after it ends. [Wind trials](../../../scripts/ana-wind-evaluate.mjs) use the same reference body, 45° increments, 2 s quiet then up to 12 s of constant force, 0.5 × 1.225 × 0.68 × speed² N. The reference and some perturbations informed hand tuning. These are **regression comparisons**, with limited evidence of generalisation. The wind comparison reuses the earlier Stand 2 file. Later reuse of the varied cohorts also reduces their value as fresh tests.

### Discrepancies and limited fixes for the owner of the evaluator

1. **Duration is wrong in the JSON.** [Recorder](../../../scripts/ana-feedback-cma.mjs) and [tape](../../../scripts/ana-muscle-ppo.mjs) use 24 ticks per block. `measure` returns `blocks*16*dt`. The ladder says 4 s for a 6 s trial. Reconstructing dt = √physical[0]/240 yields scheduled 9.951–9.991 s and 29.872–29.964 s on the varied bodies. The last observation is at tick N−1. Store scheduled time, actual ticks executed and last observed time separately. A whole batch may end early if all hips are down. Do not multiply measured holds or falls by 1.5. They already use actual samples.
2. **Endpoint versus continuity.** `last` means no sampled hip height below 0.5 m and the last sample passes all stance thresholds. It does not require staying inside. The stance predicate requires both feet above 0.06 body weight, total foot load above 0.55, other support below 0.015, head and self-head each below 0.003, digits below 0.15, hip and COM heights above 0.80 and 0.86 m, trunk up above 0.93, speed below 0.18 m/s, spin below 0.5 rad/s, slip below 0.2 m/s and horizontal offset below 0.14 m. In all 15 Stand 3 quiet cases, 30–31 of N−1 intervals were outside, and the longest run was 33 ticks short of N−1. Quiet holds were 9.830–9.850 and 29.731–29.807 s. The rule passes as an endpoint test. Literal unbroken stance from reset fails. If continuity after settling is intended, specify a grace period prospectively and save the last uninterrupted run and first violation. A low hip threshold alone also misses some supported collapses.
3. **Score versus selection.** The practice formula is longest run + 0.5 × total stance + 0.5 × smooth integral − 0.05 × min(4, peak head load), pooled 85% mean and 15% worst. It uses the full trial including pre-shove intervals. Only the smooth integral stops at first fall. The evaluator reports outcomes, with no automatic enforcement of the written promotion rule. Head tilt is mean absolute asin of filtered head gravity Z divided by 1.1, a lateral proxy. The effort field is RMS command over the final 240 samples, not metabolic work. Its denominator assumes at least 240 samples.
4. **Replay coverage.** Full network recomputation runs only on `heldout-1`, six of 54 standing/ladder rows per recipe. All rows get activation, liveness and external impulse **magnitude** checks. This cannot catch reversed impulses of equal magnitude. Preserve the direction, sensor/actor digest and executed tick count, and label replay coverage. No fresh claim of hardware validation.

No body, optimizer, gain, test, weight or default changes are part of this report.
