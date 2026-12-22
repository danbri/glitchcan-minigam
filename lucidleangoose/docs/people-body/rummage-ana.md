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

## Body

- **Source.** Masses, lengths, mass centres and radii of gyration come from `parts` and `fitLinks` (`src/engine/characters/avbd-body.js`),
  `runningRig` (`avbd-run.js`) and Ana's values in `scripts/heath-presets.mjs` (74 kg, shoulders 49 mm lower, arm length 0.957). Hip, shoulder and
  sole widths come from `reflex-lateral.js`, `avbd-frontal.js` and `reflex-balance.js`. The head of `rummage/src/d3/body.rs` lists each source.
- **My choices.** The rig has one trunk. I split it into pelvis and upper trunk at the lower back. I also chose the split of forearm and hand, the
  ranges and peak moments of the joints that the rig does not have, and all of the hand: the rig has no physical hand.
- **Hand.** Palm, index finger, a second finger, and a thumb with one hinge each. The thumb is longer than a real one, so that its tip meets the
  finger tips. With the shorter thumb no grip held.
- **Muscles.** Two muscles pull against each other on each of the 31 hinges. A muscle cannot push. Force depends on length, speed and activation
  (rise 25 ms, fall 50 ms). There are no muscles over two joints and no elastic tendons.
- **Contacts.** Four points under each foot (heel and toe, inner and outer), capsules for the rest, friction everywhere. Nothing holds the pelvis.
- **Solver.** Reduced coordinates in Rust (`d3/world.rs`): the joints cannot open, so there is no joint gap to report. 240 Hz, 14 sweeps for the
  contacts. This is not the AVBD solver of the flat arm. I estimated a 3D AVBD body at about 10 times the cost.

## Balance reflex

The reflex has 17 gains, found by a search on standing, bent poses and pushes (`reflex3`). It asks for torques, and the muscles give them if they
can. The policy, the script and the "reflex only" control use the same reflex.

**Limit:** the reflex reads exact joint angles, joint speeds and the exact place of her mass centre from the simulation. It is not made from noisy
senses. It also carries the weight of a body of usual strength. She does not step in these tests; the step reflex of `ana-push` is off.

## Senses of the controller

| Sense | What it gives |
|---|---|
| Muscle length, speed, load | one value for each of the 62 muscles |
| Touch | force on 11 zones, a fast and a slow memory of it, sideways force on the digits, and where the hand last felt something |
| Feet | force on 4 points under each foot |
| Balance | tilt and turning speed of the trunk |
| Own hand | place and direction of the hand, from the joint angles |
| Sight | two pictures, 8 by 6 pixels (wide) and 16 by 12 pixels (narrow); brightness and redness, noise, 10 pictures each second, 0.1 s late |
| Belief | her own last guess of the core and the bin |
| Memory | 13 numbers that she writes for the next step |

The eyes turn to the place where she **believes** the core is, not to the true place. She gets no depth, no labels and no coordinates of the bin
or the core. In training only, the guess is compared with the true place, and the judge of the practice reads the true state.

## The script

The script has the same muscles, reflex and pixels. Its detector looks for the patch that is redder than its surround in the narrow picture and
puts it on a floor of the usual height. It moves the hand above this place, goes down until it touches, closes, judges the grip from the angles of the
digits, and lifts or tries again. It has 21 numbers, tuned on practice cases only (`script3`).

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
