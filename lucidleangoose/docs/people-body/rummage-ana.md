# Rummage in 3D: Ana stands on her own feet

## Status (2026-12-22, work in progress)

- **Stands.** Ana (74 kg, 17 bodies, 31 hinges, 62 muscles that only pull) stands for 20 s with the reflex alone. The feet move
  2.5 mm. The mean ground force is 725.9 N, equal to her weight.
- **Falls.** Pushes of 5, 8 and 11 N·s from 8 directions: no fall. 14 N·s: she falls for a straight backward push only.
  18 N·s: 3 of 8 directions. 22 N·s: 5 of 8. She cannot take a step, so a large push always wins.
- **Reaches and lifts.** The scripted opponent (same muscles, same reflex, same pixels) wins 73 of 200 practice trials from standing after 6 rounds
  of tuning, with 10 falls. When she starts with the hand around the core, close and lift works in 29 to 30 of 30.
- **Learner.** A network that copied the script for 2 minutes wins its first trials. Long practice now runs on GitHub CI.
- **Sight.** Two fields (8 by 6 and 16 by 12 pixels). The eyes turn to the place where she believes the core is.
- **Cost.** About 25 µs for each step of 1/240 s on one core at first; this machine became about 2 to 3 times slower after a restart.
- **Next.** Tune the script, long practice, pass rule, test, then a page with her mesh and the bin.

Raw output: `rummage/ana/check3.txt` and `rummage/ana/reflex-tuning.txt` in this folder.
Code: `lucidleangoose/rummage/src/d3/`, programs `src/bin/*3.rs`. The planar arm (`rummage.md`) is unchanged.
