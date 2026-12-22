---
name: rummage
description: >-
  Work on lucidleangoose/rummage - the muscle-driven arm that learned by practice to find an apple core by touch and lift it out of a
  bin (Rust AVBD solver with friction contacts, muscle pairs, touch senses, PPO learner, scripted opponent, WebAssembly page). Use for
  growing a new physical skill the same way, retraining, changing senses or body, or checking that a policy does not win by a physics
  fault. Also Ana in 3D (src/d3): a free standing body with 62 muscles, balance reflex, crude 2D sight, lessons from the script, then
  practice on GitHub CI, and the page ana.html with her mesh.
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

## Ana in 3D, standing on her own feet (`src/d3`, measured 2026-12-22)

Record: `lucidleangoose/docs/people-body/rummage-ana.md`. Programs: `check3` (standing, pushes), `reflex3`, `script3`, `clone3` (lessons), `train3`
(practice), `exam3` (final test), `honest3` (physics checks). Page: `docs/studies/rummage/ana.html`, wasm from `rummage/ana-bin`.

- **First the body, then the skill.** Check standing, pushes and bent poses with the reflex alone. Then check that a hand that starts round the core
  can close and lift (`grip3`). Both were broken at first (reflex gains; a thumb 22 mm too short), and no learner could have shown it.
- **Practice from zero gave no wins from standing:** 5 seeds, 39 to 83 million steps. Lessons first (copy the script through her own senses), then practice, worked.
- **After lessons, take small steps:** learning rate 3e-5, and train only the value network for the first 12 rounds. With 1e-4 the first update was
  5 times too large (KL 0.11).
- **A copy needs what the teacher remembers.** The script has phases. Give the network a few numbers that it writes and reads at the next step.
- **Sight:** the core must cover more than one pixel. A narrow field and eyes that turn to the believed place did more than more pixels.
- **Programs were 2 to 3 times slower without `target-cpu=native`.** It is in `rummage/.cargo/config.toml`. For wasm set `RUSTFLAGS=""`.
- **Page:** in JavaScript call the wasm function first, then make the typed array. A call can move the memory.
- Pictures of the page at chosen times: `rummage/ana-bin/shot.cjs`.

## Eyes (wide retina, red pops, attention; measured 2026-12-22)

Record and tables: `docs/people-body/ana-eyes.md`. Code: `eye.rs`, `brain.rs`. Checks: `eyes3` (gradients, red ball, cost), `exameyes3` (all sets and cuts).

- Measure what limits her before you build a sense. `oracle3` gave the network the true place of the core: 65 wins in place of 64, so it did not use its belief.
  `aid3` gave the old pictures the true gaze: 81 in place of 65. The place of the gaze was the limit.
- A teacher in lessons may have help that she never gets (the true gaze). The pupil then passes the teacher that has no help. Without that help the pupil only
  equals the teacher.
- Give the attention one inborn habit (one query looks at the red pops). Without it, short lessons won 19-23 of 100; with it 35-45.
- A new sense: append the inputs, start with zero output weight, and test that every output is the same to the last bit (`open3 <old> <new> 1 80`).
- To find what a part gives, remove it during learning (3 seeds). A cut after learning tells only if she uses the part: no colour 37 % against 7 %.
- The field beyond 25 degrees gives nothing in the bin task. Test it with a task that has things at the side.
- Her own arms are red to a red detector. Exclude her own arms from the reflex, not from the picture.

## Other bodies (twelve adults)

Record: `docs/people-body/twelve-people.md`. Parameters to model: `rummage/src/d3/people.rs`.

- Do not scale gains for a new body. Run the solver in the units of the body (length unit = size, mass unit = mass / 74 kg, gravity the same, time unit =
  square root of the size), and convert only the case (bin, objects, pushes) in `Sim::new`. All constants, reflex gains, fall limits and sense scales then hold. All twelve
  bodies stood and stepped with no new tuning.
- A state that goes to a page is in body units: multiply lengths by `len` (scale one Three.js group), forces by `mass`, and play time with `sqrt(len)`.
- `same3 <policy>` prints a fingerprint of Ana's motion. Run it before and after each change that must not touch her (1.5 s).
- A practised network learns the length of the arm. With an arm 23 mm longer it lost half of its wins; size, mass and width cost little. `people3 why` shows which difference costs the wins.
- Scale the drives of the network with strength against own load (`Dim::ease`), or a strong body overshoots.
- The two meshes have different hands: M is curled, with the thumb at the inner side. Each mesh has its own places in `HANDS` (`docs/studies/rummage/figure.js`); with the F places the M thumb tears.
- `dressSource` mirrors some heads and leaves their triangles the wrong way round. `shape` in `figure.js` turns them, or a two-sided material makes those faces dark.
