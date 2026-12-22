# Rummage in 3D: Ana stands on her own feet

## Status (2026-12-22, work in progress)

- **Stands.** Ana (74 kg, 17 bodies, 31 hinges, 62 muscles that only pull) stands for 20 s with the reflex alone. The feet move
  2.5 mm. The mean ground force is 725.9 N, equal to her weight.
- **Falls.** Pushes of 5, 8 and 11 N·s from 8 directions: no fall. 14 N·s: she falls for a straight backward push only.
  18 N·s: 3 of 8 directions. 22 N·s: 5 of 8. She cannot take a step, so a large push always wins.
- **Reaches.** The scripted opponent (same muscles, same reflex) bends, puts the hand on the bin floor and touches the core, and does
  not fall. It almost never lifts the core yet (0 to 4 wins in 200, not tuned).
- **Learner.** It runs, but has no win yet (1.5 M steps, 6 minutes). Her sight is the present weak point: a network that learns the
  place of the core from the image still has an error of about 45 to 50 mm.
- **Cost.** About 25 µs for each step of 1/240 s on one core. Practice: about 4,000 control steps per second on 2 threads.
- **Next.** Better sight, tune the script, long practice run, pass rule, test, then her skinned mesh on a page.

Raw output: `rummage/ana/check3.txt` and `rummage/ana/reflex-tuning.txt` in this folder.
Code: `lucidleangoose/rummage/src/d3/`, programs `src/bin/*3.rs`. The planar arm (`rummage.md`) is unchanged.
