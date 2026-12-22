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

## The pass rule (written 2026-12-22, before the final test)

A trial is a **win** when the thumb and at least one finger press the core from opposite sides, the core is more than 60 mm above the rim, and
the place where she must press to stop is inside her soles, for 10 control steps (1/3 s). A **fall** ends the trial as a failure. The limit is 12 s.
Every trial starts from quiet standing. The test cases are not used for practice, for tuning, or to choose a network.
There are 6 sets of 400 cases: Practice, Height, Place, Strength, All three, and Push (4 to 8 N·s at an unknown time and direction).

The practised skill **passes** when all of these are true:

1. It wins at least 70 % of the Practice set.
2. Over all sets together it wins more than the tuned script on the same cases, and the 95 % interval of the difference is above zero.
3. It is not more than 5 points below the script in any set.
4. It falls in at most 5 % of the Practice set, and in no set more than 5 points above the script.
5. At least 95 % of its wins have no overlap over 3 mm with the bin or the core. The force that is not explained by momentum change is below
   1 % of her weight for the whole body, and below 5 % of the weight of the core for the core (medians).
6. It uses its senses: with eyes closed, and with touch removed, it wins at least 10 points less than with all senses.
