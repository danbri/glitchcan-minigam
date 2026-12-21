# Lucid Goose session guide · 21 December 2026

Use this guide to choose the next experiment. It records decisions, open questions and rejected approaches from the working conversation. Keep dated measurements in the linked studies. Never assume that a historical link still selects the same rig or controller.

## What we are building

Lucid Goose is a **system of graphics**. The worlds and games exercise reusable ideas about SDF, splats, compositing, avatars, green screen, collaboration, real-time communication, XR, mobile and portable content. The proposed introduction is “Lucid Goose presents Glich Canary and the halfbaked API”. Preserve the owner's wording when discussing it. Moglob, also discussed as “more globe” and “mobile globe”, is one use case. Do not turn every experiment into a separate engine.

Keep the new work at Hampstead Heath on Earth −1. South Dock is historical. A screen is a way into an experiment. The owner wants to manipulate live bodies and scenes, see a failure and try again. Put the working link first. Do not build a new cinema to compensate for a poor gait. The [December handback](../../docs/handback-20261220.md) closed a timed sprint. Later owner feedback supersedes its recommendation to retain the earlier walk. Do not restart the hourly schedule from a historical brief. The user values a lead who can also converse, bounded inexpensive parallel checks when requested, and no duplicate rendering. Keep Foafnaut and Factoidal out of unrelated work.

## Choose the correct implementation

| Question | Read first | Avoid this inference |
|---|---|---|
| What did the walker actually do? | [Push accounting](../../docs/people-body/reactions.md), [new comparisons](../../docs/people-body/variation.md), [whole-body](../whole-body/SKILL.md) | Matching step counters or staying upright in a short film proves correct impulse response. |
| What makes a place usable? | [Affordances](../../docs/people-body/affordances.md), [placed scenes](../placed-scenes/SKILL.md) | A semantic chair label guarantees safe sitting or standing up. |
| What did a visitor know? | [Crowds](../goose-crowds/SKILL.md), [street assignments](../../docs/people-body/heath-human.md), [direction](SKILL.md) | A screen full of AVBD walkers has inherited the older planner, till transactions and routing. |
| Which geometry actually simulates? | [VBD volumes](../../docs/people-body/vbd.md), [AVBD contact](../../docs/people-body/avbd.md), [articulated body](../../docs/people-body/avbd-body.md), [splats](../../docs/people-body/surface-splats.md) | A fitted mesh or a muscle-shaped field is a volumetric actuator. |
| How should it look? | [Visual studies](../goose-visual-studies/SKILL.md), [tetrapods](../tetrapods/SKILL.md), [material studies](../../docs/visual-studies.md) | One flattering front view establishes a good profile, gait or silhouette. |
| What can we borrow? | [Motion sources](../../docs/people-body/motion-sources.md), [Houdini exchange](../houdini-interop/SKILL.md) | A recording must prescribe bone angles at runtime, or any Houdini capability has already been reproduced. |

## Body and behaviour research priorities

* Start with the owner's v44 Anatomy Lab idea of reusable sensing and acting blocks. Aim for high-quality muscle, fat, fascia, tendon, ligament, joint, bone, skin and garment behaviour. Make each layer inspectable. A plausible goal is a controller for a declared task family with contact, abort and recovery. General unscripted humanoid manipulation is still a research goal. The [underactuated robotics notes](https://underactuated.csail.mit.edu/) are useful for studying balance and the transition between contact modes.
* Test the limits of what is real. Trace a contraction to a force path, net moment, acceleration, measurable distal movement, sensed error and corrective action. Trace interoception separately from vision and social inference. A staged event is acceptable. Faking the response to an unexpected event is not. Build a small interaction vocabulary that can fail honestly.
* Work up from firm and rolling ground to risers and unknown objects, lateral pushes, tennis balls and volleyballs, wind, waist-deep water, then grasping, hinged lids and doors. Repeat under different gravity, drag, payload and buoyancy. Keep controls with zero input, reversed perturbation, delayed response, missing support and a deliberately weaker muscle. Stop an experiment if the rig teleports, support drifts or force accounting fails.
* For a first seat task, estimate the surface, free area, normal, support polygon, friction, approach and room for knee and hand clearance. Predict the cost of getting up. A person can decline. Detect first touch from measured pressure. When the seat moves, redistribute support, brace or step. The current seat demo begins seated. Hand collision, self-contact, free furniture and arbitrary sitting remain open.
* For manipulation, distinguish reach, hand closure, grip, load transfer and release. Sense hinge axis, resistance, handle motion and slip. Let the arm yield under load and the feet respond to the changed balance. Use an end-effector impedance goal to recruit muscle pairs. Never pull a door through the hand or teleport a held object. Check work and momentum on both sides.
* Benchmark against the best human animation and FX practice. General background from the full Houdini talk is kept separately. There is no access to a Houdini workstation in this session. Code and proofs require independent sources. A scene graph or UI of nodes is useful only if it exposes explicit inputs, units, state, update rates, ownership and reproducible tests.

## People's appearance and agency

The Voyager Golden Record and Pioneer plaque were references for adult anatomical studies. Preserve the ability to make individual people of different sex, height, mass, shape, strength, health and degree of stylisation. The range includes lean, muscular, heavy, heroic and deliberately exaggerated physiques. A silhouette or fitted garment can reveal errors in proportions. Treat regional softness, support, strength, clothing and personality as separate variables. Avoid making every woman a smaller version of one male shape. Avoid tying sex, body size, age or job to one temperament.

The portraits, ordinary clothing, hair and expression remain a quality target. The main complaints were the same face, the same hair, artificial photo patches, stiff expressions, conspicuous occupational costumes and rubber motion. Inspect each named identity, the entire cast together and close profile transitions. Keep a reproducible way to select the offending person. Use the user's supplied character sheets as visual direction. Check source rights before adding training or scan assets. Do not attach personal facts from the working conversation to NPCs.

## How to resume

1. Read root CLAUDE.md, the current worklog, git status and recent master. Preserve work in progress. Inspect the page query and the actual built module. Distinguish a study under docs from the released app.
2. Pick one falsifiable question. Find the smallest useful mechanism, then verify it with more than one actor, angle or environment. Save inputs, units, timing, preconditions, adverse cases and a direct link. Keep the current failure visible. Power and speed claims require target hardware.
3. For solver work pair a small Lean statement with WebGPU readbacks. Include group-size and timestep checks. Trigger actions using the same user controls on desktop and a narrow touch viewport. Test switching scene, person, view, pausing and reset. A responsive-looking still is insufficient.
4. Keep the decision in the appropriate skill. Keep experiments and actual numbers with the study. Link both in the worklog. Use the repository save and release procedure, verify the public HTML and referenced assets, and give full clickable URLs that work in Safari.
