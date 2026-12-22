---
name: tonguegym
description: Work on lucidleangoose/tonguegym - the soft 3D tongue on a moving jaw that says vowel-/b d g/-vowel with muscle pairs (Rust, vertex block descent hexahedra with a volume constraint, contact, wet and dry film, reduced breath, larynx, hyoid and velum), the formant port of geckopeach, the reach search, PPO practice, the scripted opponent, the exam with sense ablation, and the page with sound through geckopeach's VoiceCore. Use for changing the mouth or its muscles, adding sounds such as /m n/, retraining, the page, or the wetness model.
---

# Tongue gym

Record, pass rule and results: `lucidleangoose/docs/people-body/tongue-gym.md`. Page: `lucidleangoose/docs/studies/tonguegym/`.
`geckopeach/` is read-only for this work. Its session owns it.

## Files (`lucidleangoose/tonguegym/`)

- `src/sim.rs`: tongue, jaw, lips, hyoid, contact, film, airway areas. `src/air.rs`: breath, folds, velum. `src/sound.rs`: formants.
- `src/task.rs`: cases, reflexes, judge, senses, sense groups. `src/play.rs`: controllers, test bench, `THREADS`. `src/web.rs`: page interface.
- `src/postures.rs` is written by `reach`. Do not edit it.

## Commands, in order (run in the crate folder, use `nice -n 15`)

1. `cargo run --release --bin check`: volume, contact, speed for each muscle.
2. `cargo run --release --bin tubes | node tools/check-sound.mjs`: port against geckopeach.
3. `cargo run --release --bin reach 90 3`: reach table, and new postures. **Do this again after each change of shape, muscle or reflex.** Practice and script are then stale too.
4. `cargo run --release --bin script 60 runs/script.txt`: tune the script; copy the numbers into `BEST` in `play.rs`.
5. `cargo run --release --bin train runs/s1 120 1`: practice. A fourth argument resumes from a checkpoint.
6. `cargo run --release --bin honest <policy> 60 out.txt`, then `node tools/check-sound.mjs < out.txt`.
7. `cargo run --release --bin exam 1000 <new seed> raw.txt <policies>`. Commit the pass rule first.
8. `./build-web.sh`, copy the policy to `docs/studies/tonguegym/policy.bin`, `node tools/clips.mjs <folder>` for WAV files and their measurements.
   Raise the `?v=` numbers in the page after each change.

## Lessons

- Hexahedra, not coarse tetrahedra: volume constraints lock coarse tetrahedra.
- Update the volume multiplier once for each substep, with factor 0.3. An update in each sweep blew up.
- Write the force-velocity curve as a secant (1 + k v). The tangent made strands flicker between pull and slack.
- Compute the contact with the lower teeth and the mouth floor in the frame of the jaw. Else the jaw shakes.
- Check reach before practice. Failures were geometry: a short lower throat gave F3 8% high, a high arch and weak muscles made /g/ hard.
- A reach search can end with the tract open. Start it again from postures that work beside other vowels.
- The page reads WebAssembly memory after the call. A call can grow the memory and detach an older view.
- Practice learns the vowels first (about 3 million steps) and the stops later.
- Solve the node contact in two passes: a free step finds each wall that a node would cross, then the step is solved again with these walls. With walls
  chosen from the place before the step, the tongue tip jumped 2 mm into the lower teeth and the force balance was wrong by up to 55%.
- A reward for closing must have a slope at the open tract. It was flat above 3 cm², and practice stayed at /b/ only (a third of the stops). With 8 cm²
  it learned /d/ and /g/.
- A drive without a cost or a goal drifts. Pitch went to 60 Hz. A small cost for normal voice in practice corrected this; the judge does not use it.
- When you tune the script, test its mean on fixed practice cases and keep the best. The search alone drifts with the noise of the cases.
- Long runs: the CI workflow `muscle-practice.yml`, jobs `tongue`, `tongue-script` and `tongue-exam` (see `docs/people-body/ci-practice.md`). GitHub allows a
  new job name only when it is in `options`. Build the crate before you push.
- Run the honesty check on the opponent too. Its lips passed through each other and this gave it words; the policies did not show the fault.
- After a change of the body, compare the old and the new script numbers and postures on the same practice words. The older set was better once.
- Final test of 22 December 2026: practice 99.0% and script 58.1% on held-out pairs; 27.0% and 10.1% with a blocked jaw; both near 2% with all changes.
