---
name: rummage
description: >-
  Work on lucidleangoose/rummage - the muscle-driven arm that learned by practice to find an apple core by touch and lift it out of a
  bin (Rust AVBD solver with friction contacts, muscle pairs, touch senses, PPO learner, scripted opponent, WebAssembly page). Use for
  growing a new physical skill the same way, retraining, changing senses or body, or checking that a policy does not win by a physics
  fault.
---

# Rummage: grow a physical skill by practice

Record and numbers: `lucidleangoose/docs/people-body/rummage.md`. Page: `lucidleangoose/docs/studies/rummage/`.

## What made practice work (measured 2026-12-22)

- Muscle excitation alone gave no wins in 5 minutes: the learner first had to hold up a 38 kg trunk. Excitation = posture reflex (weight of a
  nominal body, damping) + policy drive worked. Give the script the same reflex, or the comparison is not equal.
- Fine drive on large joints (0.07 to 0.14 of peak) and coarse on the digits (0.30).
- Start 70% of practice trials part-way (around, over, or above the core), but test only from the rest pose.
- Reward each touching digit a little. Before that, a grip happened in 5% of trials and learning stood still.
- Wins stayed near 0 for 3 minutes, then rose fast (6% at 5 minutes, 66% at 12). Do not stop a run at 3 minutes.

## Check for a false win before you report

A learner finds solver faults. Run `honest`: penetration, joint gaps, and Newton's second law on the object. The first policy won with overlaps
up to 31 mm in rare jams, because the AVBD contact stiffness grew to 1e9; the limit is now 1e5. More sweeps with the old limit made it worse.
Test zero friction too, and find out why it wins if it wins.

## Rules

- Tests use the same unseen cases for all controllers, from seeds apart from practice and tuning.
- Page and practice use one Rust source. After a change to `src/`, rebuild the wasm and raise the `?v=` numbers.
- `runs/` is not in git. Copy a policy or a table that matters into `docs/`.
