# Ana picks an apple: task, limits and pass rule

Written 2026-12-23, before the first practice. Results come below the pass rule, with their date. The pass rule does not change after the final test.

## Status

- 2026-12-23: task and pass rule written, before any code.
- 2026-12-23: branch, stalk, apple, leaves and script work (`rummage/src/d3/orchard.rs`, `rummage/src/bin/pick3.rs`). The trials of the bin are bit-identical (`same3`).
- False forces, 10 practice cases with the script (`pick3 force 10`): apple 0.0000 N; body median 0.06 N, most 1 N, of 726 N; the stalk broke at 1.00 to 1.04 of its limit, never below it.
- The untuned script, 60 practice cases for each set: Practice 38 %, High 22 %, Low 7 %, Far 32 %, Strong 37 %, Push 38 %, No reach 0 %. No falls. So the task is possible. Tuning is next.
- 2026-12-23, step 2 done: the script after 60 minutes of tuning wins 107 of 200 practice cases that tuning did not use (High 72, Low 16, Far 77, Strong 106, Push 118, No reach 0; no falls). The table below has 100 cases for each set, exact body sense.
- False forces with the tuned script, 20 cases: wins 10; apple, force minus momentum change (N): median 0.00000, 99 % 0.0000, max 0.000; body (weight 726 N): median 0.02, 99 % 0.3, max 1; load at the break: least 1.000, most 1.122 of the limit, 15 breaks
- Lessons: a first script won 52 %, but it squeezed the apple with 50 to 100 N and the soft contact gave way by 5 to 10 mm. Her own hand is red too, so the script leaves out the part of the picture where her body sense says that her arm is. One noisy pixel must not turn her gaze.

### Practice, first run

Two seeds on CI, job `orchard-practice`, body 2, from the bin networks `ana-long1` and `ana-long3`. Nothing comes from the script. From the start: a cost for a press deeper than 1.5 mm, body senses late and noisy
in different amounts, tired muscles in half of the trials, danger state in three of four. Apples: 33 % as Practice, 18 % High, 32 % Low, 13 % Far, 4 % No reach. About 70 % of the part-way starts succeed. Body 3 (five fingers) comes only
when its bin practice is above 50 % on new cases.

### The tuned script

| Set | Wins | Held after 3 s | Stalk broken | Gripped | Falls | Left | Median time (s) | Wins under 3 mm |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Practice | 50.0 | 50.0 | 76.0 | 65.0 | 0.0 | 0.0 | 3.8 | 36.0 |
| High | 36.0 | 36.0 | 61.0 | 56.0 | 0.0 | 0.0 | 5.6 | 13.9 |
| Low | 5.0 | 5.0 | 17.0 | 8.0 | 0.0 | 0.0 | 4.6 | 80.0 |
| Far | 40.0 | 40.0 | 68.0 | 45.0 | 0.0 | 0.0 | 4.2 | 50.0 |
| Strong | 54.0 | 54.0 | 67.0 | 67.0 | 0.0 | 0.0 | 3.8 | 38.9 |
| Push | 55.0 | 55.0 | 76.0 | 65.0 | 0.0 | 0.0 | 3.8 | 34.5 |
| Never | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | NaN | 0.0 |

Its weak points: low apples (it bends badly), and overlap: it presses too hard, so many of its wins go deeper than 3 mm.

## The task

Ana stands on her own feet in front of one apple on a branch. She finds it with her eyes, reaches (up, forward, or down with a bend), closes the digits on
it, and pulls or twists until the stalk breaks. Then she brings the apple down in front of her and holds it. There is no basket yet.

She has the same body as at the bin (body 2: 17 bodies, 31 joint pairs, 62 muscles; the hand has two fingers and a thumb), the same senses, the same
reflexes (posture, balance, step), the same costs for a bad pose and for effort, and the same tiredness. Practice starts from the network of the bin.

Physics decides. No force moves the apple to the hand, nothing holds her pelvis, and no program sets an angle or a place.

## The tree

**Apple.** One ball, 0.10 to 0.20 kg. Its radius follows from a density of 850 kg/m3 (my value; an apple floats): 30 to 38 mm. The apples in the source
below are larger (70 to 86 mm wide, 181 to 284 g); her two-finger hand of body 2 is the reason for the smaller ones.

**Branch and stalk.** The end of the branch is a spring without mass. The stalk is a cord of 20 to 30 mm (my value) between branch and apple: it can pull, it cannot push. So the
pull is T = k (d - L), along the line from the apple to the place where the branch rests; d is the distance, L the stalk, k the stiffness of the branch. The branch
gives way when she pulls and springs back when the stalk breaks. A small damping acts along the same line. The hand and arms can touch the branch; it gives way with the same stiffness k.

**Turning.** The stalk also resists a turn of the apple against its rest direction, by bend or twist: M = c * angle.

**The stalk breaks** when T / F + M / M0 = 1. F and M0 belong to each apple. She never gets them.

| Value | Source |
|---|---|
| F, pull that breaks the stalk: 7, 11, 15, 28, 38 N (least, quartiles, most) | Velasquez, Grimm and Davidson 2024, table III, "net FDF", 22 apples picked in an orchard with a straight pull (https://arxiv.org/abs/2408.06674). I read the table. |
| k, branch: 71, 234, 410, 780, 1324 N/m | the same table, 34 branches |
| M0 / F = 9.1 mm | A thesis of Michigan State University gives 28.3 N and 0.257 N m as the pull and the twist that remove 95 % of the apples (https://d.lib.msu.edu/etd/50260). I saw only the summary in a web search; the site is not open from here. |
| Straight sum of the two shares | My choice. The first source says that a straight pull needs the most force, and that the force depends on the picking pattern. |
| c: the turn alone breaks the stalk at 1.2 rad | My choice. No source found. |

**Leaves** are only a picture in her eyes: green balls round the apple. They can hide a part of it. They have no contact.

## What she sees, and one gap

The eyes are the same. The apple is red, so it makes a red pop. A pixel has no distance. At the bin the floor gives the distance; here only the size of the
apple in the picture, the change when her head moves, and touch can tell it. She has no sense of depth from two eyes. If practice fails for this reason, I say it here.
The head reflex holds the head at a fixed pitch at the bin (30 degrees down). Here it follows the height of the place where she believes the apple is, for every controller.

## Cases

Height of the apple above the ground, distance in front of the middle of her feet, and place to her right (m). F and k come from the table: a random place between the quartiles.

| Set | Height | In front | Right | Other |
|---|---|---|---|---|
| Practice | 1.00 to 1.70 | 0.35 to 0.55 | 0.00 to 0.35 | |
| High | 1.70 to 1.90 | 0.35 to 0.50 | 0.05 to 0.30 | |
| Low | 0.60 to 1.00 | 0.40 to 0.60 | 0.00 to 0.35 | she must bend |
| Far | 1.00 to 1.60 | 0.55 to 0.70 | 0.00 to 0.35 | |
| Strong | as Practice | | | F between 28 and 38 N |
| Push | as Practice | | | a push of 4 to 8 N s at an unknown time |
| No reach | 2.25 to 2.50 | 0.35 to 0.55 | 0.00 to 0.30 | she cannot get it: her hand comes to about 2.0 m |

Strength is 88 to 115 % and the friction of skin on the apple 0.6 to 1.0, as at the bin.

**Win.** The stalk is broken; the thumb and a finger press the apple from opposite sides; the apple is below 1.30 m, at most 0.45 m in front of the middle of her
feet, and above 0.70 m; and she stands steady (the place where she must press to stop is inside her soles), all for 10 control steps (1/3 s). **Loss:** the time ends (12 s), the apple falls to the ground,
she falls, or she goes more than 0.40 m away. "Held" means that the win still stands 3 s later.

## Pass rule

Final test: 400 new cases for each set, first case 9.5e9, the same cases for each controller. These cases are not used for practice, for tuning or to choose a network. Body sense late and noisy, as a person has it.
The skill passes when all are true:

1. She wins at least 70 % of the set Practice.
2. Over the six sets that she can reach she wins more than the tuned script, and the 95 % interval of the difference is above zero.
3. In no set is she more than 5 points below the script.
4. She falls or leaves in at most 5 % of the set Practice, and in no set more than 5 points above the script. This includes No reach.
5. False forces: at least 95 % of the wins have no overlap over 3 mm between a digit and the apple. The force that momentum does not explain is below 1 % of the weight of the body and below 5 % of the weight of the apple
   (medians). The stalk never breaks below its own limit.
6. She uses her senses: with eyes closed, and with touch removed, she wins at least 10 points less.
7. In the hold, trunk, neck and wrist are beyond 80 % of their range in less than 10 % of the time each.

## Order of the work

1. This page. 2. A script with the same muscles, reflexes and senses, to prove that the task is possible. 3. Checks for false forces. 4. Practice on CI. 5. The task `orchard` for `#ana`.

After this skill passes or is clearly blocked: falling well (`fall-well.md`, branch `wip/fall-well`), as the owner agreed on 2026-12-23. It does not start before.
Later, after falling well: standing up again by her own muscles after any fall, and falls against furniture (first an armchair of simple solids with soft surfaces). Tests: `many-bodies.md`, "Order of work". So the contacts for the practice of
falling must allow boxes and rounded solids that can move and give way, touched by all body parts, and each fall must end in a pose from which she can get up.

## First practice, without lessons: failed (23 December 2026)

Run https://github.com/danbri/glitchcan-minigam/actions/runs/51228501790, 150 minutes, two seeds, start from the bin networks `ana-long1` and `ana-long3`. 200 new cases for each set, late body sense. Files: `rummage/ana/orchard/first-practice-*`.

| Set | Seed 1: wins | gripped | stalk broken | Seed 2: wins | gripped | stalk broken | Script: wins |
|---|---:|---:|---:|---:|---:|---:|---:|
| Practice | 0 % | 0.5 % | 15.0 % | 2.5 % | 5.0 % | 31.5 % | 65.0 % |
| High | 0 % | 0 % | 0.5 % | 0 % | 0 % | 0 % | 44.5 % |
| Low | 0 % | 0 % | 1.0 % | 1.0 % | 1.5 % | 5.5 % | 8.5 % |
| Far | 0 % | 0.5 % | 8.0 % | 1.5 % | 3.0 % | 23.5 % | 33.5 % |
| Strong | 0 % | 1.0 % | 12.5 % | 1.0 % | 4.0 % | 22.0 % | 46.0 % |
| Push | 0 % | 0 % | 17.0 % | 0.5 % | 3.5 % | 33.5 % | 52.5 % |

- No falls. She never had the skill: the grips were near 0 from the first minute. This differs from body 3, which had grips and lost them.
- She breaks the stalk much more often than she grips. So she strikes the apple down. That is not a win.
- Posture over the whole trial: palm up 22 % and 40 % of the time (script 8 %). Trunk folded 3 % and 0.2 %.
- **The script has a bad wrist:** forearm or wrist beyond 80 % of the range in 47.5 % of the trial. The lessons copy this script. So the posture must be watched after the lessons, and the comfort price in practice must correct it.

## Lessons before practice (23 December 2026)

Practice from the bin network starts with 0 % wins at the tree. The first practice of body 3 showed what can happen then: she stops trying (`hands.md`). So the network first copies a teacher (`lessons3`).

The teacher is the tuned script, but it is told where the apple is. It acts through the drives of the network, with the late body sense. The network must find the apple with her own eyes. The opponent in the test stays the script that is not told.

| Finger force of the teacher | Practice | Low | High | Falls |
|---|---:|---:|---:|---:|
| 100 % | 32 | 31 | 40 | 0 |
| 70 % | 26 | 29 | 39 | 0 |
| 50 % | 24 | 27 | 24 | 0 |

Wins of 40 practice cases for each set. A softer squeeze loses wins and does not give more wins under 3 mm of overlap (Practice 17, 13, 13 of 40). So she copies the full force, and practice prices the overlap.

The practice now goes in short stages of about 40 minutes (`rummage/stage.sh`, job `orchard-stage`). A running job may not push, so each stage ends with a table and a checkpoint on the branch `ml/results`, and the next stage starts from there. A longer run (51251164623) was stopped after ten minutes for this reason.

- Stage 1, lessons, 2 seeds: https://github.com/danbri/glitchcan-minigam/actions/runs/51251521576
- Next stages, practice: both seeds with the fair drop cost and a pull to the lessons that fades with success. Seed 1 also with growing costs and near starts.

## The teacher with a natural wrist (23 December 2026)

The script turned the hand with the wrist until the wrist was at the end of its range. Now a torque toward the end fades to zero at 70 % of the range, and from 60 % on a small torque (5 N m for a full range) pulls back. Shoulder and elbow do the rest. 40 practice cases for each set, late body sense, no falls:

| Set | Old: wins | wrist or forearm beyond 80 % | New: wins | wrist or forearm beyond 80 % | shoulder or elbow beyond 80 %, old / new |
|---|---:|---:|---:|---:|---:|
| Practice | 32 | 40 % of the time | 34 | 0 % | 2 / 1 % |
| Low | 31 | 19 % | 37 | 0 % | 0 / 0 % |
| High | 40 | 41 % | 40 | 0 % | 16 / 17 % |

Stronger pulls (20 and 60 N m) win 34 / 33 / 40 and 35 / 32 / 39. The use of the shoulder in the high set is not corrected. She takes no side step for the wrist.

Palm up is not counted as odd here: a person also takes an apple from below. The test counts forearm, wrist, shoulder and elbow.

**Strike.** In practice the speed of the hand at the first touch now has a price (`STRIKE=2`: 2 points for each m/s over 0.35 m/s). The script comes with about 0.3 m/s. The lessons have no reward, so this starts with the practice.

## Where the overlap is (23 December 2026)

`pressed3`, the told teacher with the natural wrist, 40 practice cases for each set. 70 of 111 wins are over 3 mm. In 66 of these 70 the thumb is in the apple while she pulls and carries. The branch and her own body are not the deepest contact in any of them. The force there is about 58 N.

It is a steady squeeze. Two fingers press against one thumb, so the thumb carries the sum. Letting go of the stored pull at the break of the stalk changed nothing.

| Teacher | Wins of 120 | Wins under 3 mm, of 120 |
|---|---:|---:|
| Natural wrist, full squeeze | 111 | 41 |
| Limit 10 N on the thumb | 68 | 64 |
| Limit 26 N | 103 | 43 |
| Limit 16 N + 0.8 N for each N of pull, slow way to the hold, double damping | 77 | 62 |
| Limit 20 N + 0.5 N for each N of pull, slow way, double damping | 81 | 60 |

With a light grip she lost the apple after the break. The reason came later: see the next part. The common tuning (run 51257620373) and the lessons with
the full squeeze (run 51253442664) were stopped, because the motion below replaces them.

## Turn the apple off, do not pull it off (23 December 2026)

The limits of the stalk did not change: it already breaks by pull and by turn together, T / F + M / M0 = 1. Only the teacher changed (`Roll` in `orchard.rs`).

1. She lifts the apple 12 mm, so the stalk is slack. She turns it with forearm and wrist, away from the nearer end of their range, at 2 rad/s, up to 1.2 rad.
2. She pulls only if the stalk still holds.
3. Until the break the grip force is 22 N. After it the grip goes softly, with a time constant of 0.3 s, to the carry force: 1.75 times weight and acceleration over the friction
   of two sides, for the heaviest apple (0.2 kg) and the least friction (0.6), and never under 12 N. The numbers are my choice.
4. She judges a grip by the force on both sides, and both fingers must press. The old test looked how far the digits close. With a light squeeze it said "no grip", and she opened a good grip.
   This was the reason for most of the lost apples.

40 practice cases for each set, told teacher, late body sense, natural wrist. No falls. These cases were also used to make the motion.

| | Wins: Practice, High, Low | Wins under 3 mm | Pull at the break, middle value (N) |
|---|---|---|---|
| Pull it off | 34, 40, 37 | 11, 4, 26 | 6.9, 9.5, 6.7 |
| Turn it off | 32, 36, 32 | 32, 36, 32 | 4.4, 5.4, 3.5 |

On 60 new cases for each set the wins are lower, and all are under 3 mm: Practice 73 %, High 70 %, Low 82 %, Far 70 %, Strong 68 %, Push 62 %. Falls 0 %. These are the honest numbers of this teacher. She gripped in 87 to 100 %,
so most losses are a lost apple. (`tuneteach3 test 60`, `ROLL=1`.)

The wrist and forearm are never beyond 80 % of their range. Shoulder or elbow is, for 18 % of the time in the high set. Of the 20 losses, 15 are an apple lost after the break and 5 are no grip.

The 3 mm rule did not change. A finger pad that gives way under force can be a later, separate property of the body.

## Lessons from the old teacher (run 51251521576, 40 minutes, 2 seeds)

The copy is weak. Corrected later on the same day: the first text said "the copy works", from a mean over six sets, and that mean hid the weak sets (see "Why the copy of the new teacher was weak"). Practice wins, 100 cases: 30 and 21 %, the script with its own eyes 54 %. Mean over the six sets: seed 1 is 1.5 points under the script (95 % interval -7.5 to +4.5), seed 2 is 17.8 points under it. No falls.
She copied the bad wrist too: in the hold, forearm or wrist beyond 80 % for 97 and 87 % of the time. So these networks are not the start of the practice.

Lessons from the new teacher: run 51262521535.

## Why the copy of the new teacher was weak (23 December 2026)

Lessons run [51262521535](https://github.com/danbri/glitchcan-minigam/actions/runs/51262521535), two seeds, 40 minutes, hard ends: 7 and 16 % wins in Practice. No practice starts from these networks.

**Which part fails.** `gap3`: she drives, and one part comes from the teacher. 30 Practice cases, wins:

| From the teacher | Seed 1 | Seed 2 | First lessons, seed 1 |
|---|---:|---:|---:|
| nothing | 1 | 4 | 12 |
| her memory = the true phase | 1 | 2 | 10 |
| her belief = the true place of the apple | 3 | 3 | 6 |
| both | 2 | 4 | 7 |
| exact body sense, not late | 6 | 2 | not tested |
| all drives after the grip | 6 | 3 | 10 |
| all drives until the grip, then she drives | 16 | 16 | 21 |
| the teacher alone | 22 | 22 | 23 |

So the hidden phase, the two grip forces and the belief error are not the main cause. The reach fails. (The memory was replaced in a finished network; lessons with a true memory were not tried.)

**Cause in the lessons.** The teacher had an integral force. While she drives, it runs on without control: 51 to 79 N, against 25 to 45 N on the teacher's own way. Test on her own states (`level3`): the drives of the teacher against the same
teacher started again at that moment differ by 1.16 to 1.25 in arm and wrist (root of the mean square). That is as large as her whole copy error there (1.21 to 1.36). So the lessons gave her two answers for one state.
If this repair also repairs the copy, is the question of the next run.

**Correction of an earlier sentence.** The first lessons (run 51251521576) were reported as "-1.5 points against the script". That is not a good copy. The script of that table must find the apple with its own eyes and wins only 9 % in Low, so the mean over the
six sets hid the weak sets: she won 30 and 21 % in Practice, and the copy error rose to 0.50 there too. The exam of the lessons now has the teacher in the script column (ROLL=1 WRIST=5 LEVEL=10). The final test keeps the script with its own eyes.

**The new teacher** (`Picker::now`). The force that carries the arm and works against the posture reflex is computed from the present state (`holding`). The integral is a trim of at most 10 N. The goal is a fixed distance before the hand.
For a low apple she pushes more, because she must lean. More stiffness than before makes the hand unstable at 30 commands in a second. 60 new cases of each set, body with soft ends:

| Teacher | Practice | Low | High | All, of 180 | Palm to apple at the first closing | Shoulder or elbow beyond 80 % | Difference after a new start: go, near, close |
|---|---:|---:|---:|---:|---:|---:|---:|
| with its integral | 50 | 46 | 42 | 138 | 3.0 cm | 2 % | 1.16, 1.25, 1.20 |
| without | 45 | 54 | 42 | 141 | 3.2 cm | 0 % | 0.13, 0.15, 0.21 |

All wins are under 3 mm, no falls, wrist and forearm never beyond 80 %. Practice alone is 5 of 60 lower, which is more than the limit of 3 points but inside chance; all sets together are not lower.
An earlier version lost 14 of 60 in Low on other new cases; the push for low apples came after that, and these 180 cases are new again.

**Next run: lessons side by side.** 20 minutes, body with soft ends. Seeds 1 to 3: teacher with its integral. Seeds 4 to 6: without. Seeds 7 and 8: without, and half of her own trials start with a hand-over just before the reach or later (two seeds do not rank it).
Condition for practice, written before the run: at least half of the teacher's wins in Practice and in High.

**High apples.** The soft ends cost some high apples (30 of 40 in the first test). That price is accepted. An apple that needs an extreme pose is one that she should leave, or reach with a step, later.

### Result of the lessons side by side

Run [51283683150](https://github.com/danbri/glitchcan-minigam/actions/runs/51283683150), 20 minutes, 100 new cases of each set, late noisy body sense. The three seeds of each kind have the same practice cases. Wins in %, no falls:

| Labels | Seed | Copy error | Practice | High | Low | Far | Strong | Push |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| old | 1 | 0.47 | 1 | 0 | 20 | 9 | 5 | 5 |
| old | 2 | 0.47 | 3 | 3 | 30 | 17 | 10 | 10 |
| old | 3 | 0.49 | 10 | 0 | 23 | 25 | 5 | 5 |
| new | 4 | 0.10 | 41 | 43 | 33 | 30 | 37 | 40 |
| new | 5 | 0.10 | 38 | 14 | 24 | 24 | 32 | 41 |
| new | 6 | 0.10 | 47 | 26 | 41 | 37 | 42 | 52 |
| new, with hand-over | 7 | 0.09 | 43 | 26 | 17 | 43 | 37 | 39 |
| new, with hand-over | 8 | 0.09 | 21 | 22 | 33 | 29 | 18 | 22 |
| the teacher | | | 70 | 67 | 83 | 81 | 74 | 75 |

- The running integral was the main cause. All three seeds with the new labels are better than all three with the old ones in Practice, High, Strong and Push. The hand-over shows no gain, but two seeds do not rank it.
- Only seed 4 meets the condition for practice (at least 35 in Practice and 33.5 in High). Seeds 5, 6, 7 and 8 fail it in High. So one of five networks passes, and High is still weak.
- Her losses are now after the grip: in seed 4 she grips 78 % and wins 41 %. In a typical loss the apple comes off the stalk, slips out of the hand and falls.
- In the 3 s hold after a win she keeps the apple in 73 % of the wins (seed 4).
- Wrist, forearm and trunk never go beyond 80 % of the range in the hold. The neck did, for 40 to 66 % of the time: the head reflex bent it to look at the apple. At the tree the reflex now stops at 65 % of the range.
  On the same 210 cases the neck goes from 43 to 0 %, and the wins from about 36 to 34 % (within chance).

![First row a win, second row a typical loss](rummage/orchard/lessons2/strip.jpg)

What the pictures show (seed 4, neck limit on). Win: she looks at the apple, reaches with a natural arm and takes it, and in the hold she pulls the elbow far back. (Corrected: an earlier text said that the apple drops. The title in the picture says so, but it compares the height with the rim of a bin. She still holds the apple 3 s later: `held.cjs`.) Loss: she grips the high apple and it comes off, then it falls; she stands with the arm out until the time is up.

**Next run:** [51292474820](https://github.com/danbri/glitchcan-minigam/actions/runs/51292474820), 60 minutes. Seeds 1 to 4: practice with points from seed 4 (cost for overlap, for the speed of the hand at the first touch, and for discomfort). Seeds 5 and 6: longer lessons.

## Why she loses the apple after it comes off (23 December 2026)

Network: seed 4 of the lessons, 60 new Practice cases, no training. She gripped 48, the apple came off in 44, she won 29. The teacher won 49. Program: `slip3`.

At the moment when the stalk breaks (mean values):

| | She lost (15) | She won (29) | The teacher won (49) |
|---|---:|---:|---:|
| Digits that press over 0.5 N | 1.2 | 2.8 | 2.7 |
| Thumb, normal force | 5 N | 16 N | 15 N |
| Finger 1 and finger 2, normal force | 3 and 1 N | 10 and 8 N | 10 and 6 N |
| Largest mean share of the friction limit at a digit | 0.39 | 0.48 | 0.51 |
| Speed of the hand | 0.47 m/s | 0.33 m/s | 0.27 m/s |
| Acceleration of the hand | 5 m/s2 | 5 m/s2 | 3 m/s2 |
| Drive of the digits (+ closes) | -0.27 | +0.27 | +0.27 |
| Apple against the hand, 0.27 s later | 1.5 m/s | 0.04 m/s | 0.04 m/s |

**Answer to the three candidates.** Too few digits hold: yes. The pull is released too fast: no, the acceleration is the same in her wins. The grip relaxes at the break: no, it was never closed; her digits already open 0.2 s before. She does not lose a held apple, she
turns or pushes it off with one digit on it. The friction is far from its limit, so the apple does not slide out of a grip. The apple is lost in 0.5 s or less.

One part of the drives from another source, wins of 60:

| | From the break on | From the closing on |
|---|---:|---:|
| she drives all | 29 | 29 |
| digits of the teacher | 33 | 39 |
| arm of the teacher | 29 | 37 |
| all of the teacher | 31 | 48 |
| the teacher alone | 49 | 49 |

So the reach is good enough now, and the fault is in the closing.

**Cause: again one state with two answers.** The phase of the teacher ran on a clock. It judged the grip once, after 0.44 s, and then opened the digits, also when she was only later than the teacher. Or it turned the apple with one digit on it. Test on her states: the teacher that
watched from the start, against a second one that knows only the last 0.5 to 1.5 s. The first test of this kind kept the phase and could not see this.

| Teacher | Digits: close | Digits: turn | Arm: close | Arm: turn | Same phase |
|---|---:|---:|---:|---:|---:|
| phase by the clock | 1.52 | 2.52 | 0.32 | 0.72 | 61 % |
| phase follows the grip | 0.56 | 0.18 | 0.12 | 0.38 | 86 % |

**The teacher now** (`Picker::sync`). It turns only while the thumb and a finger press. It closes again when the grip is weak and the apple is in reach of the digits, for 1.2 s at most, then it starts a new try. When the apple is off and out of the hand it does nothing, so
the reflex lowers the arm and she stands relaxed.
180 new cases (Practice, Low, High): phase follows the grip 50, 52, 39 = 141; phase by the clock 44, 52, 38 = 134; with the integral 46, 50, 45 = 141. All wins under 3 mm, no falls. Two earlier versions lost 8 of 60 in High, because the turn began too early;
it now begins after 0.4 s of closing.

**Next:** lessons with these labels, 3 seeds, 60 minutes, from the same start as the longer lessons that run now.

## Practice with points, run 1 (23 December 2026)

Run [51292474820](https://github.com/danbri/glitchcan-minigam/actions/runs/51292474820), 60 minutes, all six from seed 4 of the lessons. 100 cases of each set (first case 7.7e9, used for all practice stages), late noisy body sense, no falls. Wins in %:

| Seed | What | Practice | High | Low | Far | Strong | Push | Practice wins under 3 mm |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | points, costs grow with skill | 70 | 59 | 57 | 64 | 70 | 66 | 89 % |
| 2 | points | 55 | 44 | 60 | 41 | 64 | 57 | 98 % |
| 3 | points, costs grow with skill | 70 | 57 | 68 | 69 | 79 | 71 | 96 % |
| 4 | points | 62 | 67 | 61 | 48 | 63 | 61 | 100 % |
| 5 | longer lessons | 51 | 26 | 50 | 51 | 47 | 53 | 90 % |
| 6 | longer lessons | 42 | 31 | 53 | 38 | 44 | 50 | 98 % |

- Points take her further than longer lessons. Seed 3 is 5.8 points under the teacher over the six sets (95 % interval -10.5 to -1.1), and the teacher is told where the apple is.
- In the hold, trunk, neck, forearm and wrist are never beyond 80 % of the range. She keeps the apple for 3 s in 87 to 99 % of the wins.
- The wins were still rising. This is not the final test.

![Practised, seed 3: two wins, a high win, a high loss](rummage/orchard/practice1/strip.jpg)

What the pictures show: the reach and the way down look natural. In the hold the hand sinks to the hip and the elbow goes back. In a loss of a high apple she stops under the apple, leans back and does not touch it again. After a lost apple she still holds the arm up, once in front of her face;
the labels that lower the arm came after this run.

**Running now.** [51306463369](https://github.com/danbri/glitchcan-minigam/actions/runs/51306463369): lessons whose phase follows the grip, 3 seeds, 60 minutes. [51307095512](https://github.com/danbri/glitchcan-minigam/actions/runs/51307095512): practice goes on from seeds 3, 4 and 1, 5 seeds, 150 minutes, all costs in full and a deep press costs double.

## Lessons whose phase follows the grip: better (23 December 2026)

Run [51306463369](https://github.com/danbri/glitchcan-minigam/actions/runs/51306463369), 60 minutes, same start, time and test cases as the longer lessons with the clock phase. Wins in %, no falls:

| Phase of the teacher | Seed | Practice | High | Low | Far | Strong | Push | Stalk broken, Practice |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| by the clock | 5 | 51 | 26 | 50 | 51 | 47 | 53 | 90 |
| by the clock | 6 | 42 | 31 | 53 | 38 | 44 | 50 | 84 |
| follows the grip | 1 | 64 | 56 | 58 | 48 | 60 | 62 | 99 |
| follows the grip | 2 | 64 | 52 | 58 | 46 | 47 | 50 | 100 |
| follows the grip | 3 | 62 | 48 | 70 | 53 | 56 | 63 | 99 |

All three new seeds are better than both old ones in Practice, High and Low. Far is not better. The copy error falls from 0.08 to 0.05. She now takes the apple off in almost all cases but still loses about a third of them.
Next: practice with points from these three networks, 90 minutes (`practice3` in `stage.sh`).

## Check for false forces: the tool, and a first result (23 December 2026)

`honestpick3` compares forces and momentum in each solver step. First result with `orchard-p3`, 40 cases of the kind Practice (this is not the final test):

| | As practised | 40 solver sweeps | Friction 0.05 |
|---|---:|---:|---:|
| Wins | 25 | 25 | 13 |
| Wins with no overlap over 3 mm | 23 | 23 | 13 |
| Apple: force that momentum does not explain, median, % of its weight | 0.000 | 0.000 | 0.000 |
| Whole body: the same, median, % of her weight | 0.004 | 0.004 | 0.003 |
| Least load at which the stalk broke, share of its limit | 1.000 | 1.000 | 1.000 |

The forces are correct, and a more exact solver gives the same wins. With almost no friction she wins about half as often.
Overlap is the open point: 23 of 25 wins (92 %) are under 3 mm here, and the rule asks for 95 %. The sample is small.

## Why the arm stays up after a lost apple (23 December 2026)

`after3` lets her go on after the loss and measures how far the wrist is under the elbow. An arm that hangs has 23 cm. Less than 0 means that the hand is higher than the elbow. Kind Practice, 30 cases, 8 of them lost, network `orchard-g1`:

| After the loss | 0 s | 1 s | 2 s | 6 s |
|---|---:|---:|---:|---:|
| She drives | -13 | -13 | -13 | -11 |
| No drive, only the reflex | -13 | -15 | -16 | -17 |
| Old label of the teacher: do nothing | -13 | -15 | -16 | -17 |
| New label: a weak, slow pull to the arm at her side | -13 | 11 | 19 | 20 |

There were two causes:

1. A practice trial ended when the apple touched the ground, less than 0.5 s after the loss. So she had almost no practice of this moment.
2. The teacher did nothing, because I expected the reflex to lower the arm. It does not: the posture reflex carries the weight of the arm, so an arm with no drive stays where it is.

Now the teacher lowers the arm (`Picker::relax`). With `AFTER=1` practice goes on for 2 s after the apple is on the ground, and a raised arm costs. Tests do not use `AFTER`. No network has practised with this yet: it goes into the next stage.

## Second practice stage: 78 to 90 % in Practice (23 December 2026)

Run [51307095512](https://github.com/danbri/glitchcan-minigam/actions/runs/51307095512), 5 seeds, 150 minutes, all costs in full. Seeds 1 and 2 go on from seed 3 of the first stage, seeds 3 and 4 from its seed 4, seed 5 from its seed 1.
100 cases for each set, first case 7.7e9 (cases to choose a network, not the final test). Wins in %, no falls:

| Seed | Practice | High | Low | Far | Strong | Push | Held 3 s, Practice wins | Practice wins under 3 mm |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 85 | 85 | 73 | 84 | 85 | 86 | 100 | 100 |
| 2 | 82 | 81 | 69 | 88 | 86 | 83 | 98 | 99 |
| 3 | 82 | 82 | 70 | 87 | 88 | 84 | 98 | 100 |
| 4 | 78 | 88 | 82 | 89 | 77 | 82 | 96 | 100 |
| 5 | 90 | 80 | 69 | 90 | 89 | 84 | 93 | 100 |
| Teacher that is told where the apple is | 80 | 60 | 83 | 82 | 80 | 84 | | 100 |

- She is now 3 to 6 points better than the told teacher over the six sets (interval above zero for seeds 1, 4 and 5). In High she is 20 to 28 points better. In Low she is 1 to 14 points worse.
- Overlap: 98.6 % or more of the wins are under 3 mm in every set and seed.
- Posture in the hold: trunk, neck, forearm and wrist are never beyond 80 % of the range, and the palm is up in less than 1 % of the time.
- New: over the whole trial the palm points up for 17 to 49 % of the time (teacher 6 %). In the pictures this is the reach: she takes the apple from below with a cupped hand.
- Still wrong: seed 4 holds the elbow out to the side in the hold, and after a loss the arm stays half up. These networks had no practice after a loss.

Pictures of 6 cases, five moments each: `rummage/orchard/practice2/strip-seed4.jpg` and `strip-seed5.jpg`. All 12 are wins.

Next: `practice4`, 90 minutes from seeds 4, 5 and 1, with practice after a loss. The waiting run from the lessons (51330804923) was cancelled: it would start far below these networks.

## The twig and the head (23 December 2026)

In the first pictures the twig seems to go through her head. It does not. The branch is in the simulation: a rod that bends, and that touches every part of her body. The leaves are only drawn.
`branch3` measures the least distance to the surface of her head, 40 cases of each of the 7 sets, network seed 5, with the 3 s after a win:

- Branch or leaf in the head: 0 of 280 cases. Nearer than 3 cm (the hair): 0 of 280.
- Least distance: 20.4 cm for the branch and 20.9 cm for a leaf (set Practice).

The branch always grows away from her. The camera looked along it, so it was before her face in the picture. The strips now look from her right front (`YAW=.9` in `tree.cjs`). The task did not change, so no test must be repeated for this.
An app page needs the same care: do not start with the camera at the far end of the branch. The state text of the strips now says "apple".

## The elbow in the hold (23 December 2026)

`elbow3`, 40 cases of Practice, 0.5 to 3 s after each win:

| Seed of the second stage | Wins | Upper arm from straight down, median | Elbow out to the side, median | Height of the hand |
|---|---:|---:|---:|---:|
| 1 | 33 | 40° | 18 cm | 0.98 m |
| 2 | 31 | 43° | 19 cm | 1.05 m |
| 3 | 31 | 44° | 18 cm | 1.04 m |
| 4 | 30 | 48° | 21 cm | 0.96 m |
| 5 | 34 | 33° | 14 cm | 1.07 m |

An arm at her side is under 15°. All seeds hold the elbow out; seed 5 the least. The pay for the hold hardly counted this, because these angles are in the middle of the range of the shoulder.
So `practice4` has a new term (`WING=6`): the pay for holding falls with each degree over 15. Run 51351657359 was stopped after some minutes and started again with it.

## She leans back when she starts to reach (23 December 2026)

`lean3`: angle of the trunk (pelvis to top of the chest) in the first 1.5 s against its angle in quiet standing, 40 cases of Practice.

| Network | Mean lean in 1.5 s | Most back in a case, median | Worst case | Cases over 10° back | Hips forward, worst |
|---|---:|---:|---:|---:|---:|
| Second stage, seed 1 | -4.3° | 9.9° | 13.1° | 20 | 7.3 cm |
| seed 2 | -0.9° | 7.0° | 11.1° | 2 | 6.0 cm |
| seed 3 | -4.3° | 9.8° | 14.0° | 20 | 6.1 cm |
| seed 4 | -4.3° | 9.0° | 13.1° | 14 | 7.7 cm |
| seed 5 | -7.5° | 13.3° | 17.2° | 32 | 8.6 cm |
| Lessons, seed 1 (`orchard-g1`) | -3.3° | 11.1° | 13.0° | 31 | 6.8 cm |
| Only the reflex, no reach | -0.6° | 1.3° | 1.6° | 0 | 3.5 cm |

The most lean is at about 0.7 s. As a counterweight for the arm about 5° is enough (estimate: an arm of 4 kg, 0.5 m forward, against a trunk of 45 kg). So the lean is too large in every network, and the worst case is over 10° in all.

**The cause** is her own drive of the legs. Seed 5, 40 cases of each set, worst lean back and wins:

| Set | As practised | No drive of the legs | Teacher |
|---|---|---|---|
| Practice | 17.2°, 34 wins | 6.8°, 33 wins | 12.7°, 32 wins |
| High | 18.9°, 33 wins | 7.3°, 26 wins | 10.1°, 26 wins |
| Low | 17.9°, 29 wins | 6.9°, 22 wins | 6.2°, 32 wins |
| Far | 15.0°, 35 wins | 5.0°, 36 wins | 11.4°, 36 wins |

The teacher pushes with the hips to help the hand, so she learned it in the lessons, and practice made it larger. In Practice and Far it gains nothing. In High and Low she needs the legs, so the drive stays.
In practice each step now costs when the trunk leans back more than 5° (`LEAN=1`). It goes into one more short stage from the chosen network, after the run that is on now. No cost ever looked at the angle of the trunk against vertical: only joint angles had one, and each joint was in its comfortable range.

## Condition for the network after the lean stage (written before the run, 23 December 2026)

Agreed with the coordinator. On the cases to choose a network (7.7e9), after `practice5`, a network is accepted when all are true:

1. Trunk, first 1.5 s, set Practice: worst lean back under 10°, median of the most back in each case under about 6°.
2. Wins in High and in Low are at most 3 points under those of the network that it started from.
3. The lean did not only move to another joint: low back and neck are not nearer to their limits than before (bend backward in the first 1.5 s, and share of the time beyond 80 % of the range).

Between accepted networks: the elbow nearer to the body wins if the wins are within a few points. Lean, elbow (`elbow3`) and the arm after a loss (`after3`) are measured together. Then honesty check and the final test, once.
100 cases in a set give a chance error of about 4 points for one number, so point 2 is measured on the same 400 cases for both networks, not on 100.

The tables of poses of both tasks now show the trunk angle for every set (`exampick3`, `exam3`; `Env::stance`), also for falling well and standing up later.
Later work: take the push of the hips out of the teacher itself, because the next skills start from the same lessons.

## Third practice stage: the elbow is at her side (23 December 2026)

Run [51353631076](https://github.com/danbri/glitchcan-minigam/actions/runs/51353631076), `practice4`, 5 seeds, 90 minutes, with `WING=6` and 2 s of practice after a loss. Wins in %, 100 cases for each set (7.7e9), no falls:

| Seed (start) | Practice | High | Low | Far | Strong | Push | Upper arm in the hold, median | Lean back, median | worst |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 (4) | 91 | 84 | 85 | 85 | 87 | 87 | 10° | 10.5° | 14.6° |
| 2 (5) | 86 | 85 | 78 | 89 | 83 | 81 | 10° | 13.5° | 18.1° |
| 3 (1) | 90 | 74 | 87 | 96 | 88 | 85 | 7° | 13.0° | 16.5° |
| 4 (4) | 84 | 84 | 83 | 89 | 89 | 87 | 13° | 11.7° | 15.3° |
| 5 (5) | 92 | 85 | 72 | 87 | 89 | 88 | 8° | 13.9° | 17.7° |

- The elbow: from 33 - 48° to 7 - 13°. An arm at her side is under 15°.
- At least 98.8 % of the wins are under 3 mm in every set.
- After a loss the wrist is 0 to 12 cm under the elbow after 2 s (an arm that hangs: 23). Better than before (-10 to 5), but only half way. Few cases: 3 to 11 losses for each seed.
- The lean has not changed; nothing in this stage priced it.

Next: `practice5`, 60 minutes, 6 seeds from seeds 1, 3, 4, 5, 1, 5, with the price for lean. After a loss it now goes on for 3 s, and a raised arm costs three times as much.

## The teacher no longer pushes her hips back (23 December 2026)

The push of the legs that helps the hand now fades out when the trunk leans back: full to 2°, none from 6° on (`Picker::upright`). Only the told teacher has this. The script of the final test is unchanged.
`lean3` with `OFF=teacher`, 60 cases of each set, worst lean back in the first 1.5 s and wins:

| Fade | Practice | High | Low | Far | Wins, sum of 240 |
|---|---|---|---|---|---:|
| none (old) | 12.7°, 50 | 10.1°, 41 | 6.2°, 48 | 11.4°, 51 | 190 |
| 5° to 10° | 10.6°, 48 | 9.2°, 42 | 6.2°, 48 | 10.3°, 47 | 185 |
| **2° to 6°** | 8.6°, 51 | 7.6°, 43 | 6.0°, 50 | 8.5°, 46 | 190 |
| 0° to 3° | 7.5°, 50 | 6.6°, 41 | 4.7°, 49 | 7.6°, 42 | 182 |

So the next skills can start from lessons without this fault. No network has had lessons from this teacher yet. The median of the most back is still 7 to 8° in Practice, High and Far, so practice needs the price for lean too.

## The price for lean did not work: no network accepted (23 December 2026)

Run [51376513676](https://github.com/danbri/glitchcan-minigam/actions/runs/51376513676), `practice5`, 6 seeds, 60 minutes, `LEAN=1`. 100 cases for each set (7.7e9), no falls. All wins are under 3 mm in every set. Wins in %, and the lean in the first 1.5 s of Practice:

| Seed (start) | Practice | High | Low | Far | Strong | Push | Lean back, median | worst |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 (r1) | 92 | 87 | 79 | 91 | 92 | 90 | 10.9° | 14.8° |
| 2 (r3) | 79 | 71 | 77 | 91 | 79 | 79 | 11.3° | 15.0° |
| 3 (r4) | 88 | 79 | 83 | 88 | 88 | 88 | 12.5° | 15.9° |
| 4 (r5) | 92 | 85 | 80 | 90 | 88 | 90 | 12.3° | 16.9° |
| 5 (r1) | 86 | 86 | 85 | 87 | 89 | 88 | 13.0° | 17.9° |
| 6 (r5) | 89 | 85 | 80 | 88 | 91 | 92 | 12.7° | 16.4° |

Point 1 of the condition (worst under 10°, median under about 6°) fails for all six. The lean is as before. The final test does not run.

**Why:** the price was too small. At 11° for about half a second it takes about 0.4 from a trial (estimate), and a win with a good hold pays many times that. The pay for the elbow worked because it is a share of the pay for the whole hold.
**Next:** `practice6`, from seeds 1, 3 and 4, each with 5 times and with 12 times the price, and the price starts at 3° (before 5°). GitHub also measures the acceptance numbers: start and new network on the same 400 cases in Practice, High and Low, elbow, lean, arm after a loss.

**To watch:** in Low the trunk goes forward up to 68 to 90° in the worst case, and seed 5 has the neck beyond 80 % of its range in 31 % of the whole trial (0 % in the hold). I have not looked at pictures of these cases yet.

## A higher price for lean works: one candidate (23 December 2026)

Run [51391961773](https://github.com/danbri/glitchcan-minigam/actions/runs/51391961773), `practice6`, 75 minutes. Start network and new network on the same 400 cases of each set (7.7e9). Change of the wins in points, lean back in the first 1.5 s of Practice. No falls.

| Seed (start, price) | Practice | High | Low | Lean, median | worst | Points 1 and 2 |
|---|---:|---:|---:|---:|---:|---|
| 1 (u1, 5 times) | -5.0 | -5.0 | +6.2 | 7.9° | 13.2° | no |
| 2 (u3, 5 times) | -5.2 | -0.5 | -0.8 | 6.5° | 10.6° | no |
| 3 (u4, 5 times) | -7.0 | -11.5 | -6.0 | 7.4° | 10.8° | no |
| 4 (u1, 12 times) | -10.2 | -1.2 | -5.5 | 4.6° | 8.1° | no (Low) |
| **5 (u3, 12 times)** | -4.5 | +2.5 | +2.8 | 2.9° | 7.3° | **yes** |
| 6 (u4, 12 times) | -11.2 | -5.2 | +0.5 | 5.0° | 8.8° | no (High) |

With 5 times the price the lean falls by about 40 % and is not yet inside the limit. With 12 times it is inside in all three seeds, but the wins in Practice fall by 4 to 11 points. The condition does not look at Practice; the record must say it.

**The candidate, seed 5** (`checkpoints/orchard-v5`): wins on 400 cases Practice 83.0 % (its start 87.5 %), High 86.2 % (83.8), Low 80.0 % (77.2). 100 cases: Far 90, Strong 87, Push 86. All wins under 3 mm. Upper arm in the hold 14°.
After a loss the wrist is 10 cm under the elbow after 2 s (an arm that hangs: 23): still half way.

**Point 3 is not fully clean.** The lean did not move to the low back: that bends back 0° now, before 7.5° (median) and 10.4° (worst). But compared with its start:

- the neck bends back farther in the worst case of Practice (32.4° against 27.9°) and Low (36.6° against 34.7°), less in High (33.9° against 36.8°). The limit is 45°;
- the time with the neck beyond 80 % of its range falls from 5.0 to 0.0 % of the whole trial, but that of the trunk rises from 0.1 to 2.1 %. In the hold both are 0.

`limits3` (stage `check7`) finds the joint and the moment. The final test waits for that and for the decision about point 3.

### Where the trunk and the neck come near a limit, and the forces (run [51410391009](https://github.com/danbri/glitchcan-minigam/actions/runs/51410391009))

`limits3`, 100 cases of each of six sets, start `orchard-u3` against the candidate `orchard-v5`, time beyond 80 % of the range in the whole trial:

- **Neck, bent back:** High 2.7 % before, 0.0 % now; Low 0.4 and 0.3 %; other sets 0.1 % or less.
- **Low back, bent back:** 0.0 % in every set, before and now. So the lean did not go there.
- **Trunk, bent forward and turned left:** new, only in Low: 9.5 % (forward) and 6.5 % (turn) of the time, before 0.0 and 0.3 %. It is in 11 of 100 cases, and 93 % of that time is in trials that she loses. The bend is forward, so it is not the backward lean in another joint. (I first wrote that she follows an apple on its way to the ground. That is wrong: see the next section.)

Point 3 as I wrote it says that no joint is nearer to its limit than before. In that strict sense it does not hold: the trunk in lost Low trials, and the worst neck angle in Practice (32.4° against 27.9°, limit 45°). I also wrote that its purpose, that the lean did not only move, holds. That is wrong too: see the next section.

`honestpick3`, candidate, 300 cases of Practice (7.9e9): 244 wins, all under 3 mm (deepest 2.7 mm). Force that momentum does not explain, median: apple 0.000 % of its weight, whole body 0.016 % of her weight. The stalk never breaks below its limit (294 breaks, least 1.000).
With 40 solver sweeps 250 wins. With friction 0.05 only 37. So point 5 of the pass rule holds on these cases.

## Pictures of the candidate: she bends the back, not the hips (23 December 2026)

Tool `bend3` (angles are changes from quiet standing at the start; "low back" is the one hinge that stands for the whole spine) and strips from her right side and from the front (`ana-bin/tree.cjs`, `VIEWS`, `TIMES`). Results: `rummage/orchard/check8/`.
Choice of the cases: the win with the values nearest to the medians of the first 40 strip cases; for the lost trials the deepest bend of 2,000 strip cases without a touch (1283) and one of the deepest with a broken stalk (1797); for the time after a loss the second lost case of Practice (5).

**Correction.** The lean did move. The price looked only at the line from the pelvis to the chest. She now keeps this line upright with the pelvis tipped back and the back rounded forward. Medians of the wins, 400 cases, degrees, forward +:

| Network | Set | Moment | Trunk | Low back | Pelvis tilt |
|---|---|---|---:|---:|---:|
| start `orchard-u3` | Practice | first grip | -6 | -2 | -5 |
| start `orchard-u3` | Practice | 2 s after the win | -1 | 23 | -23 |
| candidate `orchard-v5` | Practice | first grip | 1 | 11 | -10 |
| candidate `orchard-v5` | Practice | 2 s after the win | 8 | 36 | -28 |
| candidate `orchard-v5` | Low | first grip | 26 | 35 | -8 |
| candidate `orchard-v5` | Low | 2 s after the win | 12 | 44 | -33 |
| teacher of the lessons | Practice | 2 s after the win | -5 | -9 | 3 |
| teacher of the lessons | Low | first grip | 30 | 18 | 11 |

The rounded back in the hold is an old fault: the start network has it too, and so have the other networks of `practice6`. The price for lean made it about 13 degrees worse. The limits of the joints did not show it, because the hinge may bend 70 degrees forward. The teacher does not have it, so she learned it in the practice for points.

**Lost Low trials.** Not a collapse: the pressure point stays inside the soles in all of them, the pelvis goes down 1 cm at most, and she comes up again. But it is not how a person bends: in the deep cases the back gives 54 to 68 of the 47 to 69 degrees, the hips 6 to 30, and the knees do not bend (0 to 5). The apple still hangs on the tree at that moment. She does not see it, reaches past it and goes lower. The deepest trunk in 400 cases is 69 degrees in Low and 74 in High (one lost case).

**After a loss** the hand stays in front of the body with the palm forward, and the back stays round. She does not stand relaxed.

**Why Practice fell from 87.5 to 83.0 %** (400 cases): the stalk breaks before thumb and finger hold the apple: 16 cases before, 31 now. The other kinds: never touched 0 and 1, touched but the stalk stays whole 7 and 11, gripped and then lost 27 and 25.

Older strips (`practice2`) have a small fault: the simulation went on for some hundredths of a second for each picture, so late pictures are up to about 1 s later than their mark. `tree.cjs` now holds it still.

## Anchor or price: two methods side by side (written on 23 December 2026, before the run)

Three prices in a row (lean, round back, pay for the hold) each moved a fault to another place. The teacher stands and bends well. So half of the next stage uses the teacher as an anchor for the posture during the practice for points.

**The teacher bends better now** (`Picker::fold`). Before, her knees did not bend (-1°). For an apple under the height of the hips the teacher now also crouches (knee, hip and ankle 1 : 0.5 : 0.5) and tilts the pelvis forward, and the back gets less of the reach. In the hold the back does no work for the hand. Medians at the first grip in Low, hand under the hips, 100 cases:

| Teacher | Wins | Trunk | Low back | Pelvis | Hips | Knees |
|---|---:|---:|---:|---:|---:|---:|
| before | 86 | 29° | 18° | 11° | 20° | -1° |
| now (first search value, 15° at hip height and 40° for each metre lower) | 90 | 32° | 13° | 19° | 39° | 21° |

The numbers are choices from a short search with six settings, not from a source. No falls. The script of the final test does not change: it has no `now`.

**Practice 7**, 120 minutes, body and costs as in practice 6 with 12 times the price for lean, and a new price for a stalk that breaks before the grip (`SNAP=3`), because that kind of loss grew. Pairs have the same start, random numbers and cases:

| Pair | Start | Anchor (seeds 1 to 4): weight at the start, from half of the time on | Price (seeds 5 to 8): `STOOP` |
|---|---|---|---|
| 1 and 5 | v5 | 1, 0.1 | 4 |
| 2 and 6 | v5 | 1, 0.3 | 10 |
| 3 and 7 | v2 | 1, 0.3 | 10 |
| 4 and 8 | v4 | 1, 0.3 | 10 |

The anchor asks what the teacher would do in her present state, for back, legs, neck and the free arm; for the reaching arm only after a loss. It never touches the reaching arm and the hand before that.

**Limits for a network that may go to the final test** (medians of the wins, 400 cases of each set):

1. 2 s after the win: back at most 15° from quiet standing, pelvis at most 10°, head at most 15° from level, or the eyes on the apple (at most 10° away).
2. First grip in Low: hips at least as much as the back; knees at least 10° when the hand is under the hips.
3. After a loss: the arm hangs within 2 s. Measure: wrist at least 18 cm under the elbow (a hanging arm: 23, the teacher: 19 to 20).
4. High and Low at most 3 points under `orchard-v5` (86.2 and 80.0 %), Practice at least 80 %.
5. As before: lean back in the first 1.5 s of Practice, worst under 10°, median under about 6°.

### Result: both hold the back, no network is inside all limits (23 December 2026)

Run [51422298946](https://github.com/danbri/glitchcan-minigam/actions/runs/51422298946), 400 cases for each set, the same cases for all. Tables: [practice7](rummage/orchard/practice7/). No fall in the short exam. Numbers at 2 s after the win are Practice, High, Low.

| Seed | Method | Practice % | High % | Low % | Back at 2 s | Pelvis at 2 s | Low, first grip: hips, back, knees | Wrist under the elbow 2 s after a loss (cm) | Not inside the limits |
|---|---|---:|---:|---:|---|---|---|---:|---|
| `orchard-v5` | start | 83.0 | 86.2 | 80.0 | 36, 27, 44 | -28, -23, -33 | 5, 35, 2 | 10 | posture, arm |
| 1 | anchor to 0.1 | 82.0 | 63.2 | 79.2 | 9, 10, 16 | -8, -10, -11 | 29, 22, 18 | 7 | High; back and pelvis in Low; arm |
| 2 | anchor to 0.3 | 89.0 | 77.2 | 81.0 | 6, 8, 7 | -6, -8, -4 | 34, 18, 21 | 10 | High; arm |
| 3 | anchor to 0.3 | 85.2 | 74.2 | 77.5 | 6, 8, 7 | -6, -8, -1 | 31, 18, 20 | 11 | High; arm |
| 4 | anchor to 0.3 | 80.8 | 77.8 | 82.5 | 5, 6, 3 | -4, -7, 2 | 33, 17, 20 | 13 | High; eyes; arm |
| 5 | price 4 | 86.8 | 86.8 | 75.0 | 5, 5, 12 | -2, 0, -12 | 10, 17, 1 | 7 | Low; hips; knees; pelvis in Low; arm |
| 6 | price 10 | 91.0 | 86.5 | 68.0 | 5, 10, 5 | 0, 0, -3 | 17, 3, 1 | 4 | Low; knees; eyes a little; arm |
| 7 | price 10 | 86.2 | 84.2 | 79.2 | 6, 7, 4 | -5, -6, -1 | 19, 9, 2 | 9 | knees; arm |
| 8 | price 10 | 81.8 | 79.5 | 77.8 | 2, 9, -1 | -1, -6, 1 | 23, 1, 1 | 9 | High; knees; arm |

The expectation before the run was: a price moves the fault to another place, an anchor does not. This is only half true.

- With a high price for the back (10) the back is straight and the hips bend. The fault did move, but to one place only: her knees stay straight, so she bends at the hips with stiff legs.
- With the anchor, back, hips and knees are right together. But she loses 8 to 23 points in High. The teacher wins only 66 % there. An anchor also copies what the teacher does badly.
- The arm after a loss did not come down with either. The anchor had advice for it, but at the end its weight was 0.1 to 0.3 and such moments are rare.

## Advice in parts: practice 8 (written before the run)

The teacher advises only where it is better than she is (`PART=3` with `ANCHOR=1,0.5`): an apple lower than 0.15 m over the hips, the hold after the apple is off, and the time after a loss. There is no advice in the reach to a higher apple. After a loss the weight is 3 to the end. Starts: seeds 7, 6, 5 and 2 of practice 7. Seeds 1 to 4 have no price for the back, seeds 5 to 8 are the same with `STOOP=10`. 120 minutes, same cases, same limits. Run [51451394407](https://github.com/danbri/glitchcan-minigam/actions/runs/51451394407).

**Results.** 400 cases for each set, the same cases for all. Tables: [practice8](rummage/orchard/practice8/). No fall in the short exam. Numbers at 2 s after the win are Practice, High, Low.

| Seed | Start, price for the back | Practice % | High % | Low % | Back at 2 s | Pelvis at 2 s | Low, first grip with the hand under the hips: hips, back, knees | Wrist under the elbow 2 s after a loss (cm) | Not inside the limits |
|---|---|---:|---:|---:|---|---|---|---:|---|
| 1 | 7, no | 84.2 | 70.8 | 75.5 | 6, 8, 4 | -7, -9, -1 | 38, 18, 21 | 17 | High; Low; eyes in High (11°); arm |
| 2 | 6, no | 76.8 | 72.5 | 78.0 | 8, 11, 5 | -6, -9, -1 | 38, 16, 21 | 17 | Practice; High; arm |
| 3 | 5, no | 88.0 | 84.2 | 77.2 | 5, 6, 5 | -4, -5, -2 | 36, 16, 21 | 17.7 | arm, by 0.3 cm |
| 4 | 2, no | 83.8 | 74.2 | 80.5 | 7, 8, 4 | -7, -9, -1 | 39, 20, 22 | 18 | High; eyes (11°, 12°) |
| 5 | 7, 10 | 83.5 | 43.0 | 77.8 | 4, 6, 3 | -4, -8, 1 | 39, 17, 22 | 16 | High; arm |
| 6 | 6, 10 | 80.8 | 68.2 | 75.0 | 4, 4, 2 | -2, -2, 1 | 39, 14, 22 | 17 | High; Low; arm |
| 7 | 5, 10 | 82.5 | 76.8 | 79.0 | 4, 6, 4 | -3, -3, 0 | 38, 15, 21 | 15 | High; arm |
| 8 | 2, 10 | 86.0 | 71.2 | 77.8 | 5, 8, 2 | -5, -7, 3 | 40, 18, 23 | 17 | High; eyes (11°); arm |

- **No network is inside all limits.** Seed 3 is nearest. The table of the run shows 18 cm for its arm, but that number is rounded. With one more digit it is 17.7 cm, the mean of 33 lost apples, and the limit is 18 cm. `after3` now prints one digit more.
- Advice in parts did what the other two methods did not do: hips and knees fold for a low apple in all eight seeds, and the arm goes down after a loss (15 to 18 cm; in practice 7 it was 4 to 13 cm).
- High is still the weak side: only seed 3 keeps it. All eight lost points there against their starts (3 to 44 points), although there is no advice in that reach.
- At the six apples of the page the order is different: the network on the page (seed 2 of practice 7) wins 48 of 60 in a row, seed 3 wins 43 of 60, no falls. Six apples are too few to choose a network.

## A short practice for what was only just inside: practice 9 (written on 24 December 2026, before the run)

The limit for the arm stays 18 cm: a limit does not change after a result is known. So the final test stays closed, and seed 3 of practice 8 practises again for 90 minutes, with three seeds. The prices are the same as before. Only the choice of the trials is different (`rummage/stage.sh`, `practice9`):

| Option | Seeds 1 and 2 | Seed 3 | Before |
|---|---|---|---|
| `MIX`: usual, high, low, far (the rest hangs out of reach) | 28, 20, 38, 11 % | 25, 19, 43, 10 % | 33, 18, 32, 13 % |
| `AGAIN`: trials that begin where an apple was just lost | 10 % | 18 % | none |
| `SPOTS`: apples within 1.5 cm of a place of the page that seed 3 misses, more of the places that it misses more | 15 % | 10 % | none |

The advice of the teacher has the weight 0.5 from the start (`ANCHOR=0.5,0.5`), the value at the end of practice 8.

**Limits: not changed.** Wins of 400 in each set: Practice 80 % or more, High 83.2 % or more, Low 77.0 % or more. 2 s after a win: back 15 degrees or less, pelvis 10 or less, head 15 or less from level or eyes 10 or less from the apple. First grip in Low: hips at least as much as the back, knees 10 degrees or more when the hand is under the hips. 2 s after a loss: wrist 18 cm or more under the elbow. Lean back in the first 1.5 s: worst under 10 degrees, median under 6. No rounding: the tables now print one digit more than the limit has.

**Expectation.** The arm passes in all three seeds (19 cm or more). Low gains 1 to 4 points. High is the risk: seed 3 was the best of eight, so a part of its 84.2 % can be luck. If a seed is inside all limits, the final test is opened with it, one time. If two are inside, the one with the most wins over the three sets together goes in. If none is inside, the page keeps seed 2 of practice 7.

The six places of the page are now a part of the practice. So her wins on the page can be higher than on new apples. The page and this record must say so. The final test uses new apples only.

### Result: worse than its start, no network is inside the limits (24 December 2026)

Run [51490635679](https://github.com/danbri/glitchcan-minigam/actions/runs/51490635679), 90 minutes, 3 seeds, 400 cases for each set. Tables: [practice9](rummage/orchard/practice9/).

| Network | Practice % (80) | High % (83.2) | Low % (77.0) | Back 2 s after the win, 3 sets (15°) | Pelvis (10°) | Head from level, eyes from the apple (15° or 10°) | Low, hand under the hips: hips, back, knees (hips ≥ back, knees ≥ 10°) | Wrist under the elbow 2 s after a loss (18 cm) | Not inside |
|---|---:|---:|---:|---|---|---|---|---:|---|
| Start: seed 3 of practice 8 | 88.0 | 84.2 | 77.2 | 5, 6, 5 | -4, -5, -2 | inside | 36, 16, 21 | 17.7 | arm |
| Seed 1 | 81.50 | 78.25 | 71.25 | 6.0, 7.2, 4.6 | -4.9, -6.0, -0.3 | eyes 4.7, 4.9, 5.6 | 39.4, 18.0, 21.1 | 19.4 | High, Low |
| Seed 2 | 80.75 | 85.50 | 64.00 | 5.3, 5.5, 4.6 | -4.3, -5.4, 0.5 | eyes 4.0, 3.2, 5.3 | 34.7, 16.9, 20.3 | 16.9 | Low, arm |
| Seed 3 | 82.25 | 80.00 | 70.50 | 4.1, 4.3, 3.6 | -4.6, -4.1, -0.4 | eyes 3.2, 2.9, 3.7 | 35.4, 15.8, 19.6 | 19.0 | High, Low |

- The final test stays closed. The page keeps seed 2 of practice 7.
- All three seeds lost points in Low, although they practised more low apples. The expectation was wrong.
- The wins in practice did not change in 90 minutes (0.71 at the start, 0.70 at the end). The practice only moved the network away from its start. The mean of the weights of the three seeds (`soup3`) is better than each of them,
  82.8, 86.2 and 74.5 % ([table](rummage/orchard/practice9/soup.txt)), but Low is still outside. So `train3` now also keeps the mean of the walk (`policy.mean`).
- The moments after a loss (`AGAIN`) did help the arm in two of three seeds.
- A part of the 88 % of the start is luck: it was the best of eight on the same 400 cases.

## The page after build J (24 December)

- **Each try has new noise in her senses.** Before, the same apple gave the same try each time. Now the page says what was measured: 70 % of 1,200 apples in the row of the page (196, 194, 69, 128, 122 and 136 of 200; the third is the
  high one), no falls. In new places 83 %.
- **Firm feet**: the orchard on body version 3 (`checkpoints/orchard-w2-firm.pi`, the same weights as seed 2 of practice 7) and the balance on version 2. Tests: [orchard/firm](rummage/orchard/firm/). Orchard: 90.0, 77.0 and 80.0 % of 400
  in Practice, High and Low, no falls in seven sets, no false force (body 0.014 % of her weight, median). Balance: 22 falls of 400 hard pushes, before 33; all 64 pushes of the table `step3` up to 50 N s are caught. Bin and dance keep their body.
- **Two camera views** ([hands](orchard-pictures/2026-12-24-hands.jpg), [feet](orchard-pictures/2026-12-24-feet.jpg)): no branch before her hands, no apple before her shoes. The grass where she stands is 28 mm high or less, so no blade
  comes through a shoe.
- The network of the page is still not the final one, and the final test is still closed.

## Rows of apples: practice 10 (written on 24 December 2026, before the run)

**A new measure: what a visitor sees.** `row3` gives one body 30 apples, one after the other, in new places and with new noise in her senses, 40 rows. Table: [row3](rummage/orchard/row3.txt).

| Network | Apples won | Hand 30 to 50 cm from the apple: won | stalk broken before the grip | farther: won | stalk broken before the grip |
|---|---:|---:|---:|---:|---:|
| Of the page (seed 2 of practice 7) | 83.8 % | 77.7 % | 10.1 % | 86.0 % | 5.2 % |
| The same, firm feet | 82.7 % | 77.6 % | 10.9 % | 84.5 % | 5.5 % |
| Seed 3 of practice 8 | 79.8 % | 70.6 % | 14.6 % | 83.4 % | 5.6 % |

No falls. So the network of the page is better than the start of practice 9, and near apples are the weak side of both.

**The body.** This practice is on body version 3: soft ends as before, and firm feet (`fall-well.md`, "The foot that spins"). Without new practice the network of the page wins the same on it: 90.0, 77.0 and 80.0 % against 89.0, 77.3 and 81.0 %.

**What is new in the practice** (`rummage/stage.sh`, `practice10`, 150 minutes):

| Option | What it does |
|---|---|
| `ROW=0.4` | 4 of 10 trials begin with the body as the last trial left it, after a rest of 0.5 to 2.6 s, sometimes up to 10 s. Before, each trial began in the same exact pose. |
| `NEARBY=0.15` | 15 % of the apples hang 30 to 50 cm from the resting hand. |
| `SNAP=9` | The price for a stalk that breaks before the grip is three times as high. |
| `CALM=0.6` | The noise that practice adds to her muscles is 0.6 times as large, and there is no pay for noise. With the old noise she wins 71 % in practice and 88 % without noise, so practice improved another skill than the one in the test. |
| `policy.mean` | The mean of the weights over the last 150 passes. **The candidate of each seed is this mean, not the last step.** |

Seeds 1 to 3: with `CALM`, from seed 3 of practice 8. Seeds 4 to 6: the same without `CALM`. Seeds 7 and 8: with `CALM`, from the network of the page.

The teacher does not advise the reaching arm. With its arm fewer stalks break before the grip (5 % against 19 % at 40 to 50 cm), but in new places it does not win more ([table](rummage/orchard/touch3-places.txt)).

**Limits: as for practice 9, not changed, no rounding.** One more: after 30 apples each foot points where it did before the second apple, within 1 degree (median) and within 5 degrees in each row. If a seed is inside all limits, the final test is
opened with it, one time. If two are inside, the one with the most wins over the three sets together goes in.

**Expectation.** The near apples get better (over 80 %). `CALM` is better than the old noise. High stays the risk for all seeds: the seeds from the network of the page must gain 6 points there.

### Result: five of eight seeds are inside all limits (24 December 2026)

Run [51513081405](https://github.com/danbri/glitchcan-minigam/actions/runs/51513081405), 150 minutes, 8 seeds, the mean of the walk of each seed, 400 cases for each set. Tables: [practice10](rummage/orchard/practice10/).

| Seed | Practice % (80) | High % (83.2) | Low % (77.0) | Back 2 s after the win, 3 sets (15°) | Pelvis (10°) | Eyes from the apple (10°) | Low, hand under the hips: hips, back, knees (hips ≥ back, knees ≥ 10°) | Wrist under the elbow 2 s after a loss (18 cm) | Lean back, median and worst (6°, 10°) | Rows of 30 apples: won, near apples won | Not inside |
|---|---:|---:|---:|---|---|---|---|---:|---|---|---|
| 1 | 89.50 | 89.75 | 84.25 | 1.5, 1.8, 1.3 | -2.3, -2.3, 2.0 | 4.4, 4.7, 5.3 | 37.5, 16.0, 21.0 | 18.5 | 3.1, 4.9 | 86.9 %, 81.9 % | **inside all** |
| 2 | 88.00 | 86.75 | 83.75 | 2.4, 2.6, 1.7 | -2.7, -2.4, 0.3 | 2.8, 2.2, 4.9 | 37.5, 17.8, 21.2 | 18.2 | 2.6, 4.9 | 87.2 %, 84.0 % | **inside all** |
| 3 | 91.50 | 85.00 | 88.25 | 1.8, 2.4, 1.0 | -2.1, -0.6, -0.8 | 4.4, 5.8, 4.1 | 37.4, 17.6, 21.1 | 19.4 | 3.3, 5.4 | 88.1 %, 86.2 % | **inside all** |
| 4 | 89.00 | 86.25 | 79.25 | 2.0, 2.1, 0.9 | -3.3, -3.2, 0.9 | 2.7, 2.8, 4.7 | 40.4, 17.6, 23.4 | 18.8 | 2.7, 6.0 | 84.4 %, 81.6 % | **inside all** |
| 5 | 88.00 | 76.50 | 84.50 | 0.2, 0.6, 0.8 | -0.2, 1.5, 0.0 | 3.9, 3.9, 4.2 | 39.9, 19.2, 22.6 | 18.9 | 2.8, 5.9 | 83.3 %, 85.2 % | High |
| 6 | 92.00 | 84.00 | 80.75 | 0.7, 1.4, 0.2 | -0.7, -0.3, 2.2 | 4.1, 4.9, 5.6 | 37.0, 16.5, 21.6 | 18.9 | 3.0, 6.5 | 85.5 %, 80.5 % | **inside all** |
| 7 | 92.00 | 82.75 | 88.25 | 2.0, 4.7, 1.9 | -4.4, -6.8, 0.5 | 7.0, 6.1, 4.2 | 38.1, 17.1, 23.2 | 17.0 | 4.0, 7.1 | 88.8 %, 87.4 % | High, arm |
| 8 | 88.00 | 77.50 | 84.25 | 4.1, 6.0, 0.9 | -5.7, -7.6, 1.8 | 11.0, 9.3, 6.1 | 36.9, 17.4, 21.9 | 16.7 | 3.6, 5.8 | 86.9 %, 87.0 % | High, arm, posture: eyes |

- After 30 apples both feet of every seed point as before: 0.1 degree or less (median), 1.8 degrees at most. She fell in none of the 9,600 apples in rows.
- **Seeds 1, 2, 3, 4 and 6 are inside all limits.** By the rule above the one with the most wins over the three sets goes to the final test: seed 3 (366 + 340 + 353 = 1,059; seed 1 has 1,054). It is `checkpoints/orchard-y3.pi`, and the same file is `orchard-final.pi`.
- In rows, seed 3 wins 88.1 % and 86.2 % of the near apples; the network of the page wins 82.7 % and 77.6 % on the same body.
- `CALM` helps: with it, High and Low together are better in seeds 1 to 3 (mean 172.6 of 200 points) than without it in seeds 4 to 6 (163.8). Three seeds each, so this is a sign, not a proof.
- The seeds from the network of the page (7 and 8) stay outside in High and in the arm, as expected.
- A part of these numbers is luck, because the best of eight is chosen on the same 400 cases. The final test uses new cases.

### The final test: passed (24 December 2026)

One time, with `orchard-final.pi`: run [51540764484](https://github.com/danbri/glitchcan-minigam/actions/runs/51540764484), 400 new cases for each set, first case 9.5e9. The rule was written before. Tables: `rummage/orchard/final/exam.txt` and `honest.txt`.

| Set | Network: wins | fell or left | Script with its own eyes: wins | fell or left |
|---|---:|---:|---:|---:|
| Practice | 91.8 % | 0 % | 51.8 % | 0 % |
| High | 86.5 % | 0 % | 34.5 % | 0 % |
| Low | 83.8 % | 0 % | 5.8 % | 0 % |
| Far | 89.8 % | 0 % | 35.8 % | 0 % |
| Strong stalk | 90.0 % | 0 % | 53.0 % | 0 % |
| Push during the reach | 90.0 % | 0 % | 60.0 % | 0 % |
| Never (the stalk is too strong) | 0 % | 0 % | 0 % | 0 % |

| Point of the rule | Limit | Result | |
|---|---|---|---|
| Wins in Practice | 70 % or more | 91.8 % | passed |
| Better than the script, six sets | 95 % interval above 0 | +48.5 points, +46.2 to +50.8 | passed |
| No set far below the script | not more than 5 points below | above it in all six | passed |
| Falls | 5 % or less; script + 5 or less | 0 of 2,800 | passed |
| Wins with no overlap over 3 mm | 95 % or more | 99.4 to 100 % (honesty check: 270 of 270, deepest 2.3 mm) | passed |
| Force that momentum does not explain, medians | body under 1 %, apple under 5 % of the weight | 0.018 %, 0.000 % | passed |
| The stalk holds up to its limit | never breaks below 1.0 | least 1.000 in 293 breaks | passed |
| Eyes closed | 10 points or more are lost | 91.8 to 3.0 % | passed |
| No touch | 10 points or more are lost | 91.8 to 3.2 % | passed |
| In the hold: trunk, neck, wrist beyond 80 % of the range | less than 10 % of the time | 0.0 % each | passed |

What the test also shows:

- She needs the other senses too: without the length of her muscles 1.2 %, without their load 28.5 %, without balance 77.5 %, without red 0.5 %.
- With twice the solver sweeps she wins 271 of 300, and 270 with the usual ones. So she does not live from a fault of the solver. With almost no friction she wins 23 of 300.
- In the whole trial her palm points up for 39 % of the time. In the hold it is 0.7 %.
- The script is weak here: 6 % at low apples. "Better than the script" is a low bar. The wins themselves say more.
- The final cases are now used. A later network needs new ones.

**On the page** (`node scripts/ana-six-places.mjs`, 50 rows of the six apples in the rhythm of the page, new noise in each trial). The six places were a part of the practice, so these are not new places:

| Wins of 50 at each apple | 1 | 2 | 3 (high) | 4 (low) | 5 (far) | 6 (at her side) | All | Falls |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Before (practice 7, seed 2) | 49 | 47 | 27 | 36 | 33 | 31 | 74.3 % | 0 |
| Now (practice 10, seed 3) | 46 | 49 | 50 | 50 | 29 | 33 | 85.7 % | 0 |

**In the built app** (`ana-pick-check.mjs`): 11 of 12 apples, no fall; the network before had 9 of 12. Six pictures at phone size, looked at (far, high, low and side apple; reach and hold): for the low apple she bends hips and knees, for the high one she stretches the arm with a straight back, in the hold she stands straight and the free arm hangs. No limb is turned the wrong way. In the reach to the far apple her open palm points up, which looks a little unusual.

The high and the low apple are solved. The far one and the one at her side are not better: this is what practice must work on next.

## The page: `#ana?do=pick&place=orchard`

https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=pick&place=orchard

**The network on the page is the one of the final test** (`checkpoints/orchard-final.pi`, practice 10, seed 3). Before 24 December it was seed 2 of practice 7, which the coordinator chose by posture. The page says how often she misses: here about one apple in seven, with new places about one in nine.

![She looks for an apple, reaches for a high one, holds one, her face, and her hand at an apple on the tree](../img/orchard-place/release-views.jpg)

*The built app on 24 December 2026, software WebGPU, 390 x 780 at 3x. In the face view the collar of the present shirt stands away behind her bent neck; the new clothes come later.*

- **Six apples on one tree.** The first tree grows a bough to six places, and an apple of the solver hangs at each of them (`src/engine/ana/crop.js`: two at the usual height, one high, one low, one far, one with a strong stalk). A script chose them among 80 cases of each set for the most space between the apples and beside her arm (least distance 0.33 m), without a look at wins. So the picture and the solver agree about the place, the size and the end of the bough (test in `tests/ana-places.test.js`). When she pulls, the end of the bough in the picture goes where the solver has it. After the break it springs back.
- **What the picture has and the solver has not:** the other apples, the wood and leaves of the tree, trunks, basket and windfalls. The nearest trunk stands more than 1.7 m from her. The solver has 4 to 8 leaves of its own at each apple, which can hide it from her eyes; the leaves in the picture are those of the tree.
- **Wins with these six apples:** from quiet standing 5 of 6 (the high one is lost). For one body that goes on for 60 apples: 48 wins, no fall. In the order of the page: usual height in front 10 of 10, strong stalk 10, high 10, low 10, far 8, usual height at her right side 0. The last one is won from quiet standing (1.3 s) and lost after the far one: she still leans when it starts. With another order of the six it was 4 or 5 of 10. The first apple of the page is one that she wins often; no apple and no number was changed.
- **Known faults of the look:** a trunk can stand between the camera and her when a person turns the camera to her front right. It stays, because the trees are real things there; the usual view is free. A limb of the tree that comes nearer to the camera than the near side of the view is cut by a straight line.
- **Leaves close to the camera** go as whole leaves: the middle of the leaf decides, over 2 cm. In a close view of the hand (camera 0.7 m from it) all leaves nearer than about 0.6 m are away; with a limit of 0.43 m they stood before her hand. Before, each point of a leaf decided, over 20 cm, and a close view of the hand was full of half transparent leaves. Wood fades over 4 cm.
- **The view:** the camera stands at her right side (72 degrees from the front). There no bough is before her hands or her body, and the first tree keeps this space free. No tree part nearer to the camera than 1.5 m is drawn (in a close view: nearer than her).
- After a win she holds the apple for 3.4 s. Then her arm rests: a weak pull of the arm muscles to their resting place (the teacher after a loss), and the hand opens. The apple falls by its weight and stays on the grass. The text says "She lets it go". She has not learned to put it into the basket. When all six are off the tree, they come back.
- In the rest her eyes and head get the place of the next apple as their goal (`Env::glance`). The eyes go first; the head takes half of the angle, at most 0.8 rad/s. For the high apple the head tips back 13 degrees (before: 27 to 30). This is a goal of the eyes, not a force. In practice and in tests it is not in use.
- The next apple is for the same body: posture, speed and tiredness stay. Before the hand opened in the rest she won only 20 of 28 in place of 26, because she started with an apple between her fingers.
- The bin gives the same numbers with the new WebAssembly file as with the old one (1,800 steps, difference 0).
- For the other tasks (balance, dance, hands, moods, bin) the boughs in her space are not drawn, because her hands would go through them.

## Time of a picture

**The limit changed on 23 December 2026.** The first limit was 1.15 times the old `#orchard`. The first measurement was 8.42 times (250 to 2,096 ms), and 7.06 times for the face (727 to 5,164 ms). The limit was wrong: the old page drew a scan of a figure with simple light. The shared Ana alone, in the studio, costs 3.4 times the old page (846 ms). So the coordinator now compares the orchard with the studio of the same build, because both have the same Ana. **The new number does not mean "as fast as before": the ratio to the old page stays in the table.**

Limits, software WebGPU, 390 x 780 at 3x, one fixed build, 9 rounds:

| View | Limit |
|---|---|
| Whole figure, camera at rest or in slow follow | 1.30 times the studio, whole figure |
| Face | 1.30 times the studio, face |
| While a finger turns the camera | 1.80 times the studio |
| The longest picture at rest | 1.50 times the longest one of the studio at rest |
| The longest picture while the camera turns | 2.00 times the longest one of the studio at rest |
| Studio against the build before (e710979a) | 1.02 |

**Nine rounds, 24 December 2026**, before the merge with build H; the released build of that day was a00a6a35. All pages are open at the same time and draw in turn. Two numbers: the time until the picture is ready, and the processor time of the software GPU. Other programs ran on the computer (load 6 to 10). They change the first number, most of all the longest picture; the second number changes little.

| `#ana?do=pick&place=orchard` against the studio of the same build | Time | Processor time | Limit |
|---|---:|---:|---:|
| Whole figure, at rest | 1.12 | 1.06 | 1.30 |
| Whole figure, the camera turns | 1.66 | 1.64 | 1.80 |
| Face, at rest | 1.11 | 1.10 | 1.30 |
| Face, the camera turns | 1.20 | 1.23 | 1.80 |
| Studio against the released build, whole and face | 1.01, 1.01 | 0.97, 1.01 | 1.02 |
| Longest picture at rest, whole and face | 1.13, 1.39 | 1.10, 1.19 | 1.50 |
| Longest picture while the camera turns, whole and face | 2.03, 1.20 | 1.60, 1.23 | 2.00 |
| Longest of the 10 pictures after a turn, whole and face | 1.92, 2.19 | 1.60, 1.27 | 1.50 |
| The same number for the studio of the released build, which stores nothing | 1.50, 1.60 | 1.10, 1.01 | |

Against the old `#orchard`: at rest 4.5 times as long (1,951 to 432 ms), 6.2 times the processor time; face 5.1 and 5.5 times; while the camera turns 3.8 and 3.8 times. In 10 seconds of picking apples in the usual view the scenery is not stored again at all. In the face view the camera follows her head: 202 of 300 pictures use the store, 66 are half pictures, and the full picture is stored 4 times.

**Accepted on 24 December 2026, with known faults.** The medians are what a person feels, and all are inside the limits. Three of the longest pictures are not, and they stay as they are:

- One picture while the camera turns: 2.03 by time, 1.60 by processor time (limit 2.00).
- One picture after a turn, whole figure: 1.92 by time, 1.60 by processor time (limit 1.50, later 1.55). It is a half picture, not a strip: see "The half picture after a turn". `cost-of-parts.mjs` can now tell the two apart (last lines: 'half', 'strip'), but it did not run on this build.
- One picture after a turn, face: 2.19 by time, 1.27 by processor time. The studio of the released build has 1.60 and 1.01 there, so other programs cause a part of it.

What keeps the time down (`src/worlds/place-orchard.js`):

- **Stored picture.** The trees and the ground stand still, so their picture is stored with its depth. The store also holds the share of the sun in each point and how much of the sun comes through the trees. Only where her shadow can fall, the light map is read for each picture. The shadow of the near boughs on the ground is in the store too; close to her it is live.
- **Half picture.** While the camera moves, the scenery is drawn with half of the lines and columns, four samples for each point. The four samples stand in the four quarters of the point, so the edges of leaves stay as fine as in the full picture; only the colour inside of a leaf is coarser. No old picture is bent to a new view, so there are no holes behind branches.
- **Full picture in eight parts.** When the camera rests, the full picture is made in eight strips, one for each picture, and shown when all are ready. So no single picture takes long.
- **Pieces** (`src/engine/pieces.js`, tests in `tests/pieces.test.js`). The triangles are sorted by place into cells of 0.5 m (ground), 0.6 m (her tree) and 1.5 m (the other trees). Only the cells inside the view, or inside the strip, are drawn. In the usual view these are about 150,000 of 436,000 triangles, and 50,000 to 90,000 for a strip. Trees come first, from near to far, then the ground: what is hidden costs no light.
- **Near boughs, depth first.** The first pass writes only the depth and cuts the teeth of the leaves. The second pass draws light where the depth is the same, with no cut. So each point gets its light one time. Both passes use the same vertex function with an `@invariant` place, or single points would fail the test.
- **One shader for each material** (leaf, wood, fruit; grass, things on the grass). Before, one shader had a branch for each material. The software GPU works out both sides of each branch, so each leaf paid for bark and for apples too. With one shader for each material the near boughs fell from about 2,190 to 660 ms of processor time, and the picture is the same: no point differs by more than 6 %. A real GPU can skip a branch, so the gain can be smaller there; this is not measured.
- **Fewer shadow reads** (`sunQuick`). Eight reads look round the point first. If all eight are free or all eight are dark, this is the answer. Only points in the half shadow need the 8 or 16 further reads.
- **The camera rests** while she stays within 12 cm (whole figure) or 4.5 cm (face) of the middle of the view.
- Tool: `scripts/cost-of-parts.mjs` (time of each part, a turning camera, how often the scenery is drawn again).

## The half picture after a turn: counted (24 December)

The question was if the longest picture after a turn is a half picture that comes back because the camera follows her. One count, no time measurement: nine turns, and the kind of each of the next 10 pictures.

| View | Half pictures among the 10 after a turn | How far the camera went |
|---|---:|---|
| Whole figure | 12 of 90 | less than 0.005 mm in all 12 |
| Face | 31 of 90 | 0.1 to 8 mm in 27; less than 0.005 mm in 4 |

So the longest picture is a half picture: **right**. The reason was only half right. In the face view the camera does follow her head. In the view of the whole figure it stands still, and only the last digits of its place change for some
pictures after a turn. The stored picture compared all digits, so each change started it again. Now it compares to 0.01 mm. The same count after the correction: whole figure 0 of 90; face 27 of 90, all with a real way of the camera (0.1 to 8 mm).

## Why she misses the apple at her right side (24 December)

The page shows 0 wins of 10 at this apple. The page repeats the same case, also with the same noise in her senses, so this is one bad case shown ten times. With new noise each time she wins 54 of 100 there in the row of six apples, and 69 of
100 from the pose in which practice starts. She touches the apple every time and she never falls.

One part replaced at a time, 100 trials each, start in the row (`side3`, full table in `rummage/orchard/side3.txt`):

| Replaced | Wins of 100 | What it says |
|---|---:|---|
| nothing | 54 | |
| she knows the true place of the apple | 51 | not sight |
| eyes and head told where it is | 57 | not sight |
| fingers driven by the teacher | 52 | not the fingers |
| trunk, legs and neck driven by the teacher | 60 | hardly balance |
| legs and pelvis as in the pose of practice | 72 | the start pose costs some wins |
| **right arm driven by the teacher** | **100** | **the way of the arm** |

What the arm does (`touch3`): the apple hangs near her resting hand. Her hand is there after 0.60 s, the teacher's after 1.13 s. At the first touch her grip point is 3 cm too high, and her fingers push the apple off its stalk before they
close: 25 of 60 trials, the teacher's arm 0 of 60.

It is not only this apple. In 500 new places she breaks the stalk before a grip in 17 % of the trials when the hand has 30 to 50 cm to go, and in 5 to 8 % when it has more. Over all places this is about half of her losses.

Two more facts from the same work:

- **She does not keep the pose in which practice and all tests begin.** In one second her pelvis comes 3 cm forward and her trunk goes back. Practice never starts with a second apple. For whole sets the difference is small (200 cases: Practice
  89.5 and 90.0 %, High 74.5 and 68.0 %, Low 79.5 and 77.0 %, Far 93.5 and 87.5 %, Strong 89.0 and 89.5 %, after 2.6 s of standing), and with 200 cases the differences for High and Far are not proved.
- **Both feet turn in while she stands**, about 0.3 degrees for each apple and never back: 9 degrees after 30 apples. A page that stays open for long will show it.
  Corrected on 24 December: it was a fault of the ground contact, see `fall-well.md`, "The foot that spins". After 30 apples the feet have now turned by 0.1 degrees, before by 8.6.

My first table was wrong. It used one noise for all 20 trials, and "she knows the true place" then looked like the cure (14 against 2 wins). With new noise in each trial this effect is gone.

## Her face (2026-12-24)

`src/engine/ana/pick-face.js`, made by hand, not learned. Without it her face stayed at rest, and with the head bent to the apple it looked tired, also when she had won.
- While she looks and reaches: attentive and at ease, 42 % of the smile of the dance.
- When she has the apple: the full smile after half a second; it goes slowly.
- When one gets away: lips together and one corner up for a moment, brows a little up. No sad corners.
Blinks, effort and tiredness come from the reflexes as in the other tasks. Test: `tests/ana-pick-face.test.js`.

## Visible grip, 28 December 2026

Orchard had no hand-use signal. The actor's default of zero kept the visible hand relaxed even while the solver reported opposing digit forces. The older success rates in this document belong to their corresponding networks. They do not describe the 84-path preview.

The hand now uses the same interpolated solver sample as the apple. It follows the index, second finger group and thumb. The five visible digits have more joints than the controller. To account for their shape, hand-contact.js tests the phalanges against the solver sphere and resolves penetration with bounded angular compliance at their roots. This is one-way contact for the visible hand. It cannot pull the fruit in, hold it up, change the physics links or supply voluntary motion. Only the current fruit is a dynamic object.

In the phone preview with the preserved preview weights, first crop and deterministic noise (start(0)), at 2.13 s the minimum thumb vertex gap to the solver sphere was 0.47 mm. Minimum finger clearance was −4.86 mm. Failed grabs still show deeper penetration, around 20 mm in a strong-stalk trial. The fruit surface has dimples, so distance to the ideal sphere is only an approximation. A full five-digit contact solver would require controller work.

Run `node --test tests/ana-pick-contact.test.js` for the source policy. It compares skinned hand vertices with the previous resting hand over 30 held frames. It also checks clearance at a distance, release and free fall. The preview and source use different policy checkpoints.

## Resting wrist, 28 December 2026

The teacher's maximum approach aperture was also being requested for the entire 2.6 s release. Opposing tendons could stay heavily recruited and keep the wrist near an end stop. Orchard mode 3 now uses touch to request an opening under load and a shallow resting curl when unloaded. In the 84-path build a local stretch reflex requests wrist and digit excitation each physics step. During release only, hand paths can request up to 3.5% excitation. Existing activation decays with the usual time constant. This tuning is empirical. The allocator still computes all voluntary moments from tension and leverage. There is no wrist-angle clamp or pose reset.

The palm frame now starts exactly at the wrist. The 8 mm registration offset in the reduced hand belongs to the digits. It previously shifted the palm too. The body fields, hand skin and inner layers still share the same palette.

In the six independent preview trials (start(0) to start(5)), peak bends in the final second of rest were 3, 57, 3, 3, 52 and 3 degrees before and 2, 2, 4, 1, 5 and 2 degrees after, rounded. Measure the angle between the forearm and palm longitudinal axes. The original reaches still peak at 30–52 degrees. The preview weights and the reach controller are unchanged. The new state after release can change the following attempt. No improvement in pick success is claimed.

Run `node --test tests/ana-pick-contact.test.js` to check attachment, recovery, grip and release with the WIP policy. Run `cargo test --locked --manifest-path rummage/Cargo.toml --features paths --lib paths::tests` for the disabled-muscle comparison. Rebuild ana-bin with the paths feature for the preview.

## Matching the rendered body to the solver

The movement studio reads the parent links from the generated anatomy table and the joint offsets from the active WASM body. Between ticks it interpolates rotations on the unit quaternion sphere and carries each joint in its parent's frame. This prevents a fast turn from shrinking the hand. The same fraction selects the position and rotation of the fruit, the 62 activation channels and the 84 path samples. Contact events remain discrete. The interpolation is display-only and never feeds the controller.

In six seconds at 60 Hz with WIP weights, the old component-wise blend shortened a rotation axis by up to 13.93% in Bin and 3.45% in Orchard. Maximum changes in distance between adjacent joints were 1.26 mm and 0.68 mm. Both now measure under 0.001 mm, including the head and torso. This checks the joint frames, not the distance between a skin vertex and a collider.

The studio no longer turns the head toward the camera or straightens the neck in Hands. The right hand follows the two simulated finger groups and thumb throughout Bin and Dance. Hands still has a separate 49-link solver. Changing tasks refreshes the anatomy rig and overwrites the previous left palm. Secondary anatomy such as the individual vertebrae, shoulder blades and soft tissue is derived from the solver frames. These structures do not all have independent dynamics in the policy.

Orchard still has one-way contact for the five visible digits. The contact rotation budget is now 15° per digit, down from 30°. A 10° limit failed the held-thumb check. Over 103 held frames of the preview's first apple, the 15° limit kept mean absolute thumb and finger surface gaps at 0.48 and 4.63 mm. Worst finger penetration into the solver sphere was 7.04 mm. A five-finger collision and control model is still missing.

Run `node --test tests/ana-body-sample.test.js tests/ana-pick-contact.test.js` for joint anchoring, layer agreement, hand transitions, path timing and grip checks.
