---
name: houdini-interop
description: Plan and test two-way character and FX data exchange between Houdini 21 and Lucid Goose. Use for Otis, KineFX, tetrahedral muscle and tissue models, skin bindings, animated caches, material calibration and transferring a character between body shapes. Includes an offline validation plan and separate background notes on the full Houdini 21 talk.
---

# Houdini interoperability

For Ana read [Ana and Holosuite](../ana-holosuite/SKILL.md) first. Use Houdini as a tissue and interchange reference. Keep movement under muscle control. Derive runtime tetrahedra and meshes from the authored fields.

The wrap of a whole body in tetrahedra (attempts, numbers, tests) is in the skill `person-bodies`.

## Direction of control

Use the [primary-source comparison](../../docs/people-body/motion-control-references.md) to distinguish animated bones driving muscle activation, muscle forces driving an articulated body, clip-driven ragdoll motors and skin deformation. Record who supplied each channel and which values were requested, inferred, solved or cached. Preserve timestamps and units. Inspect constraint work, ground forces and muscle recruitment separately from pose similarity. The availability of trained deformers or procedural animation in a DCC does not establish an autonomous locomotion policy. The shared talk remains background only.

## Solver boundaries from the Heath · 21 December 2026

Follow [the session research map](../scene-direction/session.md). The goal is modular interchange between a mature FX authoring system and real-time WebGPU. The resemblance to Otis is a direction for research. Never claim solver equivalence or import support from a talk, a screenshot or a shared acronym.

* Keep [VBD](../../docs/people-body/vbd.md) and [AVBD](../../docs/people-body/avbd.md) distinct. VBD means Vertex Block Descent. For augmented constraints use the [Utah AVBD project](https://graphics.cs.utah.edu/research/projects/avbd/) and independent numerical checks. A probe on a tetrahedral muscle, an articulated endpoint, eleven rigid links and a crowd of such bodies are different evidence. None proves coupled volumetric whole-body musculature.
* Define data and execution nodes with topology, coordinate convention, SI units, rest lengths and shapes, attachment frames, wrap points, constitutive parameters, state lifetime and external inputs. Carry identifiers through analysis, simulation, SDF evaluation, surface fitting, Gaussian splats and caches. Separate fixed inputs, dynamic GPU state, readbacks and diagnostics. Use an explicit ordering for constraint colours, contacts, dual updates, sensors, control and draw.
* Reuse tissue integration where appropriate. Distinguish passive fat, active fibre direction and shortening limits, anisotropy, tendon stiffness, compression, volume and sliding boundaries. Test under load and on release. Compare thickness and displacement separately. Preserve a low-cost reduced model for a crowd. Escalate fidelity locally and measure any transition in contact, volume and stored energy.
* Use Lean 4 in `lean/VBD.lean` for the local mathematics and check the emitted shared plans with `npm run verify:lean`. State hypotheses and numerical tolerances. Compare the CPU oracle with actual WGSL across devices, timestep groupings and adversarial contacts. A proof over rationals does not cover f32 rounding, shader layout, parallel barriers, compiler restrictions or perceptual accuracy. Check for prohibited WGSL swizzle writes and reserved identifiers before sharing a link.
* Test an offline fixture round trip first. Then compare against an independently exported Houdini asset when one is available. Report any unsupported field, approximation or lost semantic.

Work from `lucidleangoose/`. No Houdini installation is needed to develop the Lucid side. No Houdini import, export or round trip has been validated here. Treat names in an incoming file as data and never run embedded scripts or load arbitrary digital assets.

[Background on the complete Houdini 21 talk](background.md) is for general context only. Keep it out of code citations, mathematical justifications, default values and acceptance criteria. Use published methods, independent derivations and test fixtures for implementation. Check Houdini-specific details against the versioned manuals and eventually an actual export. Distinguish observed fields from proposed mappings.

## Decide what must survive the exchange

| Deliverable | Preserve | Can we simulate from it? |
|---|---|---|
| Render playback | Stable surface topology, per-corner UVs and normals, material assignments, point IDs and time samples | Playback alone cannot reconstruct internal tissues. |
| Rig and application controls | Joint IDs, hierarchy, local rest transforms, inverse binds, rotation conventions, time samples, skin weights and explicit control semantics | Use recorded transforms for replay or boundary conditions. In an active avatar, movement goals drive muscle excitation and forces move the joints. |
| Editable physics asset | Rest volumes, region and fibre data, attachments, collision representations, masses and skin binding in addition to the rig | Only after validating the material and constraint translations. |
| Resume a solve | All hidden state, integrator version, time step and load history | Assume solver-specific. A position cache alone cannot resume a solve. |

For a first interchange test, use an inspectable manifest and arrays. Keep any original file intact. Consider USD/UsdSkel for scene, rig and sampled mesh exchange, with a separate physics payload when the reader cannot preserve tetrahedra, associations or solver data. Check both readers' supported schema versions. A native geometry cache may serve as a reference later. No file format has been chosen.

## Map at the asset boundary

1. Record origin, redistribution rights, source build, units, axes, handedness, transform order, rest time, sample times in seconds, frame rate and any preroll. Keep a reversible basis transform. Convert length and velocity, transform normals by inverse transpose, handle reflection and winding exactly once and verify the signed bending direction.
2. Keep explicit stable IDs for points, tetrahedra, joints, muscles, attachments and surface corners. Preserve the owner of each attribute (point, vertex/corner, primitive or detail), tuple size, storage type, space, default and time dependence. Carry unsupported data alongside its original IDs. Report anything lost on conversion. Reject topology edits that invalidate a binding.
3. Inspect the independent [simulation mesh](../../src/engine/characters/vbd-mesh.js). Its inputs are SI rest `points`, four-index `tets`, per-element `materials`, `fixed` point indices and optional `addedMass`. Build dense indices from IDs. Preserve shared points across continuous material interfaces and distinct coincident points across sliding interfaces. Reject repeated corners, degeneracy, invalid references and non-finite data. Record orientation before computing absolute volumes.
4. Keep original material fields. Lucid uses `mu`, `lambda`, `rho`, `kd`, `fibre` and `strength`. Record how fields were sampled or averaged. Normalize transformed directions and inspect sign consistency before interpolating. A stiffness multiplier, damping ratio or tension mask cannot be copied directly into those coefficients. Compare compression, shear, fibre shortening and ring-down on small specimens before fitting anything.
5. Preserve origin, insertion, guides, local frames, influence weights and constrained degrees of freedom. A fixed point in the current solver cannot stand in for a moving bone attachment. Verify the sign and magnitude of the moment arm against a finite difference of the path length throughout the range of motion. Flag paths that cross the pivot unexpectedly.
6. Bind render geometry separately. For embedded samples retain the rest tet ID and barycentric weights. For exterior samples keep offsets and a local frame or explicitly mark unbound. Keep the high-resolution rest surface and simulation blend masks. For SDFs and splats record the sample space and what gets regenerated, including gradients or covariance. Test the result under bending from two views.

## Work without Houdini

- Start with one asymmetric tet with unequal axes and a labelled fibre, then two tets sharing a face and a second coincident but disconnected region. Round-trip shuffled point order and a reflected, scaled coordinate basis. Check IDs, rest positions, face adjacency, signed volumes, total mass, fibre direction and a bound surface sample. Test a deliberately broken ID.
- Next use our [opposed muscle fixture](../../src/engine/characters/vbd-elbow.js). Save a rest frame, an unloaded movement, an impact and recovery. Compare the same time samples, impulse, moment arm, trajectory and minimum volume ratio after re-import. Test the two directions independently. Label Lucid-only tests as internal round trips.
- Existing numerical baselines run with `node --test tests/heath-vbd.test.js`, `(cd lean && lake build VBD)` and `CHROMIUM=/usr/bin/chromium node scripts/heath-vbd-check.mjs --island --avbd --ball`. These check our solver. They provide no evidence of another program reading the data.
- When a real interchange sample becomes available, inspect it before changing the mapping. Compare an untouched source export to a re-export and ask an independent reader to reopen it. Record versions, differences, tolerances, unsupported attributes and what was baked. Keep test data with clear reuse rights.

## Versioned references for field checks

[Overview](https://www.sidefx.com/docs/houdini21.0/muscles/overview.html) · [Configure](https://www.sidefx.com/docs/houdini21.0/nodes/sop/otisconfiguremuscleandtissue.html) · [Muscle properties](https://www.sidefx.com/docs/houdini21.0/nodes/sop/musclepropertiesotis.html) · [Tissue properties](https://www.sidefx.com/docs/houdini21.0/nodes/sop/tissuepropertiesotis.html) · [Solver](https://www.sidefx.com/docs/houdini21.0/nodes/sop/otissolver.html) · [Skin Deform](https://www.sidefx.com/docs/houdini21.0/nodes/sop/skindeform.html)

Inspect upstream fields before attribute cleanup. Look for `muscle_id`, `muscleendmask`, `tendonmask`, `axialramp`, `muscletension`, `solidmassdensity`, `solidshapestiffness`, `solidvolumestiffness` and `soliddampingratio`. Verify presence, association and meaning individually. In particular, check how the volume multiplier and shape stiffness interact. Do not require a named field on every model.
