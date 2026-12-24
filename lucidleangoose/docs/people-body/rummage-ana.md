# Rummage in 3D: Ana stands on her own feet

## Status (2026-12-22, work in progress)

- **Stands.** Ana (74 kg, 17 bodies, 31 hinges, 62 muscles that only pull) stands for 20 s with the reflex alone. The feet move
  2.5 mm. The mean ground force is 725.9 N, equal to her weight.
- **Falls.** Pushes of 5, 8 and 11 N·s from 8 directions: no fall. 14 N·s: she falls for a straight backward push only.
  18 N·s: 3 of 8 directions. 22 N·s: 5 of 8. She cannot take a step, so a large push always wins.
- **Reaches and lifts.** The scripted opponent (same muscles, same reflex, same pixels) wins 202 of 400 practice trials from standing, with 20 falls,
  after 40 minutes of tuning with 4 threads.
- **Learner.** After lessons from the script and 230 minutes of practice on CI, the network wins 89 % of 500 practice cases from standing, with no falls.
  The script wins about half. The final test on unseen sets is not done.
- **Sight.** Two fields (8 by 6 and 16 by 12 pixels). The eyes turn to the place where she believes the core is.
- **Cost.** About 25 µs for each step of 1/240 s on one core at first; this machine became about 2 to 3 times slower after a restart.
- **Page.** https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/ana.html (her mesh, the bin, and what her eyes see).
- **Human limits.** Joint, shoulder and self contact faults in a reach: 13.2 % of the time before, 0.0 % now. After a fall: 96.9 % before, 3.5 % now.
- **Next.** Long practice, then the final test with the pass rule below.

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

## Body 2: human limits (2026-12-22)

The owner said that she often looks unnatural: an arm twisted backwards, or a fall "as if deflated". We measured it first (`human3`, 300 trials
for each line; a fault is any joint more than 2 degrees past its human range, a shoulder pose that a person cannot make, or a part of her more than 10 mm inside another
part). Then we changed the body and measured the same cases again.

| Part of the time with a fault | Before | After |
|---|---:|---:|
| Practised network, reach | 13.2 % | **0.0 %** |
| Script, reach | 30.0 % | **0.6 %** |
| Reflex alone, stands | 0.0 % | 0.0 % |
| 5 s after a fall (network) | 96.9 % | **3.5 %** |
| 5 s after a fall (script) | 97.1 % | **5.3 %** |

| Skill on the same 300 cases, same network, no new practice | Before | After |
|---|---:|---:|
| Practised network: wins / falls | 211 / 0 | 217 / 0 |
| Script: wins / falls | 138 / 20 | 137 / 28 |

Full tables, with each joint: `rummage/ana/human-before.md` and `rummage/ana/human-after.md`.

**What was wrong in the physics.** The upper arm turned up to 26 degrees too far in a reach and up to 113 degrees too far after a fall. The hinges of the
shoulder had separate limits, so impossible combinations were possible. The left arm and the legs went through her body. After a fall the page
set the muscles to 2 % of their strength.
**What was wrong only in the picture.** The mesh took all of the forearm turn at the elbow, and all of the upper arm turn at the shoulder. Now the
skin turns little by little along the arm (`docs/studies/rummage/twist.js`).

**What changed.**

- **Joint ranges** come from `d3/human.rs`, with a source letter for each joint. Hip and knee: Soucie et al. 2011
  (https://doi.org/10.1111/j.1365-2516.2010.02399.x). Others: usual clinical values (AAOS, from memory; we could not open the book). Fingers and
  thumb: our choice, because her hand has one hinge for each digit.
- **Shoulder.** The arm must stay inside a reach cone, and its turn has a range that depends on the direction of the arm. Wang et al. 1998 measured
  94 to 157 degrees of turn (https://doi.org/10.1016/s0021-9290(98)00098-0). The shape between the directions is our choice.
- **Coupled ranges.** A bent spine has less side bend and twist; a bent wrist has less sideways range.
- **Ligaments.** A soft force starts about 12 degrees before each limit. A stiff stop follows. The idea is from Riener and Edrich 1999
  (https://doi.org/10.1016/s0021-9290(99)00009-3); the numbers are ours. (These articles were found through PubMed.)
- **Her own parts touch each other.** 18 shapes press on each other with friction: arms and hands on trunk, head and legs, and leg on leg.
- **Falls: a designed reflex, not a learned skill.** `d3/fall.rs`. When she cannot stay up, she bends hips and knees, tucks the chin (or lifts
  it on a forward fall) and puts her arms out to the side of the fall. When she lies still, the tone goes down to 16 % and she relaxes. All of it goes
  through the muscles. It starts after the trial is lost, so it cannot help her to win.
- **The free arm** hangs when the trunk bends.

**Cost.** One step was 88.9 and 62.3 µs before, and 90.0 and 75.9 µs after (two runs on a busy machine): between 1 % and 22 % more.

**What stayed the same.** Standing 20 s: foot moved 2.51 mm (2.50), ground force 725.9 N, equal to her weight. The push table is the same: no fall at
11 N·s, 1 of 8 directions at 14, 3 at 18, 5 at 22.

**Step reflex, tuned again on body 2** (`step3`, 22 minutes, 3 threads; 60 new trials for each push, up / quiet at the end):

| Push (N·s) | 20 | 30 | 40 | 50 | 60 | 70 |
|---|---:|---:|---:|---:|---:|---:|
| Body 1 | 60 / 59 | 59 / 48 | 60 / 50 | 52 / 31 | 5 / 1 | 0 / 0 |
| Body 2, old values | 60 / 58 | 60 / 56 | 60 / 44 | 53 / 40 | 4 / 1 | 0 / 0 |
| Body 2, new values | 60 / 60 | 60 / 60 | 60 / 60 | 57 / 56 | 17 / 13 | 0 / 0 |

**Weak muscles: a fault of the reflex, corrected.** With 65 % strength or less the balance reflex alone fell in 60 of 60 trials, also when she only
stood. The cause: the reflex asked for torque as if she had her usual strength. Now it counts on the strength that she feels (`Sim::know`: her tendons
report the force; a sudden change is felt with a delay of 0.4 s). Now the reflex alone does not fall in 60 trials at each strength from 40 % to 150 %. The script
gets the same correction and now wins 28 to 34 of 60 at every strength. Before the correction: `rummage/ana/weak3-body2.txt`; after:
`rummage/ana/weak3-know.txt`.

**Falls on the bin.** The coordinator saw her go through the bin after a fall. Now the 4 legs of the bin have shapes (only when she is down), her
feet touch the bin, and a part that is pressed through a thin wall is pushed back to the side that it came from. In 59 falls forward onto the bin the
deepest part in the bin was 12 mm (median) and 21 mm (95 %), and later 5 and 9 mm. She hangs on the bin or slides off. The bin itself is fixed: she cannot
push it over. After a fall the arms are loose, so their weight brings the hands down: hand height 4 to 5 cm (median) 5 s after a fall backward (`fall3`).

## Long practice on CI: 6 seeds (2026-12-22)

Run 50979955253: 40 minutes of lessons, then 230 minutes of practice on body 1, 4 threads for each seed. Then we measured each network on body 2, on
the same 200 practice cases (falls 0 to 1 %):

| Seed | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---:|---:|---:|---:|---:|---:|
| Million steps | 65 | 41 | 65 | 129 | 65 | 64 |
| Wins, last network | 86.5 % | 84.0 % | 91.0 % | 81.5 % | 90.5 % | 90.0 % |
| Wins, network with the best practice exam | 90.5 % | 82.0 % | 87.5 % | 82.0 % | 89.5 % | 88.5 % |

On 500 other practice cases: seed 1 (best) 89.4 %, seed 3 83.4 %, seed 5 89.0 %, seed 6 88.8 %. We chose seed 1. All choices use practice cases
only. The earlier network of the page won 66 % of 100 such cases. The new one is also much better with weak muscles (25 of 60 at 60 % strength, before 1), but
it still never wins at 50 % and less. It has a pose fault for 1.5 % of the time (a joint more than 2 degrees over its range), because it learned
on body 1.

### She jabs: found before the final test

`honest3` on this network (100 practice cases): the force that momentum change does not explain is 0.0000 N for the core and 0.25 N for the whole body
(weight 726 N), so the solver adds no force. But only 10 of 91 wins stay under the 3 mm overlap of condition 5. `deep3` shows why: thumb tip and middle
finger tip knock on the floor of the bin for one or two control steps, with up to 98 N and 7 mm. The contact is soft (15 kN/m), so 3 mm is 45 N.
The script does it too (36 of 60 trials over 3 mm). It is a rough movement, not a way through the wall. We do not change the rule. From 10:35 UTC
practice has a **pain cost**: more than 2.5 mm costs 0.3 for each mm in each control step, at most 1 (a win gives 5).

### Why she fell at a high rim (the body is able; the controllers were not)

The map of chances showed many falls at rim 0.80 m, for the script too. `high3` gives the reasons (40 cases for each cell, no paper, wins / got a grip / falls):

| Rim, strength | Network | Script | Script that is told the rim |
|---|---:|---:|---:|
| 0.67 m, 100 % | 40 / 40 / 0 | 25 / 34 / 3 | 25 / 34 / 3 |
| 0.75 m, 100 % | 31 / 34 / 1 | 12 / 20 / 10 | 24 / 36 / 1 |
| 0.75 m, 140 % | 14 / 18 / 9 | 15 / 20 / 9 | 23 / 40 / 2 |
| 0.80 m, 100 % | 6 / 12 / 3 | 2 / 7 / 23 | 18 / 35 / 6 |
| 0.80 m, 140 % | 1 / 2 / 25 | 1 / 7 / 27 | 17 / 38 / 6 |

- **The body and the fall rule are not the cause.** The third column is the same body, the same reflex and the same rule. Only three numbers of the script
  follow the rim: hand height over the bin, the height where a touch counts, and the height where it expects the core. It gets a grip in 35 of 40.
- **The cause.** The script carries the hand at a fixed 0.89 m, so at a rim of 0.80 m the finger tips meet the rim. It also expects the core 13 cm too low and so aims too far. Then it presses down
  on the rim or the far wall with 50 to 150 N, and the wall pushes her over backward. Nearly all falls are "mass centre more than 0.32 m behind the feet". That is a
  real fall, not a lean. The network does the same: it learned from this script and practised only rims from 0.62 to 0.72 m.
- **The running practice** has 9 % of its cases above 0.75 m, and about two thirds of these start part-way; 2 % are above 0.75 m and stronger than 130 %.
- **A stronger opponent for the final test.** A script that does not know the rim is too weak at unusual heights. So the test also reports the
  script that is told the true rim. This is a help that the network does not get. The pass rule still compares with the usual script.

### A teacher that is told the rim (2026-12-22)

The script that is told the rim was tuned for 25 minutes on the new practice cases (`rummage/ana/script-told-1.txt`). Wins of 80 cases, step reflex on, almost no falls for the scripts:

| Rim, strength | Network | Usual script | Script told the rim |
|---|---:|---:|---:|
| 0.72 m, 100 % | 77 | 41 | 53 |
| 0.76 m, 100 % | 45 | 18 | 53 |
| 0.80 m, 100 % | 11 | 11 | 48 |
| 0.72 m, 140 % | 35 | 40 | 51 |
| 0.76 m, 140 % | 15 | 16 | 51 |
| 0.80 m, 140 % | 3 | 5 | 44 |

So the program `teach3` uses two teachers: this script in high bins (rim above 0.745 m, or above 0.70 m with a strength above 130 %), and the network as it was at the start in all other
cases. The pupil gets only its own senses. After 25 minutes on 3 threads (400 practice cases, `rummage/ana/teach3-1.txt`): Wide 57.8 % to 66.8 %, falls or leaving 2.5 % to 0 %;
Practice 87.8 % to 83.2 %. This is one run with one seed.

**Overlap.** Condition 5 of the pass rule (95 % of the wins under 3 mm) is hard. 150 practice cases: the network is under 3 mm in 19 % of its wins (median of the deepest overlap 4.2 mm, 95 %: 5.9 mm),
the usual script in 50 % (3.0 mm, 4.0 mm). The finger tip has 15 N for each mm, so 4.2 mm is about 63 N. The limit was written before these figures and it does not change.

**Longer tuning on CI (run 51041753036, 70 minutes, 4 threads, `rummage/ana/script-tune-51041753036.txt`).** The usual script is now seed 2 and the told script is seed 3, chosen on
practice cases only. The tables and overlap figures above are with the older script values. New figures, 200 fresh practice cases, old rule / rule with steps (`rummage/ana/both-rules.txt`):

| Controller | Practice: wins | falls or left | Wide: wins | falls or left | wins under 3 mm of overlap, Practice |
|---|---:|---:|---:|---:|---:|
| Network (`ana-start`) | 88.5 / 89.0 % | 0 / 0 % | 66.0 / 66.0 % | 4.5 / 1.5 % | 13.5 % |
| Usual script | 51.5 / 51.5 % | 12.5 / 6.0 % | 45.5 / 46.0 % | 15.0 / 5.0 % | 91.3 % |
| Told script | 65.0 / 65.0 % | 5.0 / 1.0 % | 62.0 / 62.0 % | 6.0 / 0 % | 72.3 % |

So the overlap limit is close to possible: the usual script nearly meets it. The network presses too hard.

### How the eyes are chosen (written 2026-12-22, before the results of run 51035863741 were read)

Six networks of Ana, the same practice time: seeds 1 to 3 have the wide retina, 4 to 6 have the two old images. Each does the same 500 Practice and 500 Wide validation cases
(first case 7,100,000,000, `STEPS=1`, `exam3 ... pick`). The score of a network is the mean of its two win shares.

- **The wide retina is chosen** when the mean score of its three seeds is not more than 2 points below that of the old images, and its falls (with leaving) are not more than 2 points higher.
- In all other cases the old images stay.
- A tie goes to the wide retina, because the owner asked for a wide field with a sharp centre and red that stands out.

**Choice: the wide retina.** The coordinator decided this on the validation cases of the eyes agent (`ana-eyes.md`): the three wide retina networks win 99 to 100 % of Practice
and 90 to 92 % with all changes together; the old images 92 to 96 % and 61 to 72 %. The exact test of my rule (Practice and Wide with steps) was not run, because the difference is far larger than its margin.

## Inner body sense, tiredness and comfort (2026-12-22, work in progress)

The owner, 2026-12-22: "Most normally functioning bodies should have a direct internal (even if noisy when pld or not sporty or ill) sense pf the angle of each joint, or the
stretch % of each muscle and the remaining capacity it retains." And: "a signal for when their limbs aren't in normal restong position. Maybe muscles tire? We need to get away
from them having weird upside down wrist/hand poses."

Code: `src/d3/felt.rs` and `src/d3/comfort.rs`. With `Case.dull` = 0 and `Case.weary` below 0 the noise, the delay and the tiredness are off, and `same3` gives the same fingerprints as before.

**New inputs (191), all with zero weights in an older network, so at step 0 it does exactly the same:**

| Input | Number | Meaning |
|---|---:|---|
| Joint angle | 31 | -1 and 1 at the two ends of the human range |
| Capacity | 62 | force that the muscle still has against its fresh value at usual strength (includes the strength setting and the tiredness) |
| Distance from rest | 31 | 0 in the resting posture, -1 and 1 at the ends of the range; for the shoulder also the edge of the reach cone and of the arm turn |
| Ache | 5 | right arm, left arm, trunk and neck, right leg, left leg: rises in about 4 s to the worst discomfort of the limb, goes in about 2 s |
| Own drives | 62 | the drives that she sent in the last step, exact and immediate, because they are her own commands |

**Late and noisy.** What she feels is an old state of her body with an error: joint angles and speeds, and from them muscle length and speed, the place of the hand, trunk tilt; also load and
capacity.

| Value (person of 22 years) | Size | Source |
|---|---|---|
| Error of a joint angle | 0.8 degrees (one standard deviation), it changes in about 1 s | my choice; mean errors in position tests are 2 to 2.5 degrees for young adults (Rahlf et al. 2019, seen through a web search: https://pmc.ncbi.nlm.nih.gov/articles/PMC7739624), but these tests also contain memory and aim |
| Error of a joint speed | 1.7 degrees/s | my choice |
| Error of load and of capacity | 8 % and 10 % | my choice |
| Delay | 20 ms at dullness 1, 30 ms at 2 (first 40 and 60 ms) | my choice: only the path of the nerve signal. The control step (33 ms) and the rise of the muscle force (about 40 ms) come after it, so the whole reaction is near 100 ms |
| Growth with age | x 1.76 from 22 to 65 years, a straight line; no data for older people, so it stays at 1.76 after 65 | the ratio 4.4 to 2.5 degrees at the knee, Rahlf et al. 2019 |

**Tiredness.** The three-compartment model: active, tired and resting muscle. dMF/dt = F MA - R MF, and the tired part cannot act, so it limits the force in the simulation. F and R for each joint are from
table 1 of Frey-Law, Looft and Heitsman 2012 (according to PubMed, https://doi.org/10.1016/j.jbiomech.2012.04.018). At rest the recovery is 15 times faster, 30 times for the hand
(Looft, Herkert and Frey-Law 2018, according to PubMed, https://doi.org/10.1016/j.jbiomech.2018.06.005; the two numbers came through a web search). Choices: hip and neck use the general values, the forearm turn and wrist use the hand;
the target of a muscle is taken as its present activation. A trial has only 12 s, so half of the wider practice trials start with some tired muscles: each of right arm, left arm, trunk and legs up to 70 %.

**The reflex on the felt body** (`inner3`, files `inner3-1.txt`, `inner3-why.txt`, `inner3-2.txt`, `inner3-3.txt` in `rummage/ana/`). With the old gains and a delay of 40 ms Ana fell in 4 of 6 quiet
trials of 20 s and in 4 of 6 pushes of 8 N·s. Noise alone gave no fall, the delay alone 1 of 12. With 20 ms she stood, but the old bodies fell. So `reflex3` with `FELT=1` searched new gains (`SOFT` in `felt.rs`): the pelvis and the legs
became much softer. Then: Ana 0 of 12 quiet, 0 of 12 pushes. Nine of the twelve bodies had no fall. Still falling: Alma (76 years) 3 quiet and 6 pushes, Ian (67) 1 and 0, Finn (78) 2 and 4, each of 12.
A longer search on CI (run 51116285513, 3 seeds, 25 minutes) did not remove these falls (`inner3-4.txt`), so its gains are not used. I had made the oldest people duller than any data: the growth now stops at 65 years, the mean age of the measured group (`inner3-5.txt`): then nobody falls in quiet standing (0 of 288), and only Alma falls after the push (8 of 24). At a dullness of 3 everyone falls. The environment `SOFT=1` selects this reflex; without it the reflexes use the exact state.

**The delay breaks the present networks; the noise does not** (`inner-why.txt`, Ana with the new eyes, 90 Practice cases, exact reflex): nothing 98.9 % wins, noise only 98.9 %, a delay of 20 ms 86.7 %, 40 ms 26.7 %.
All twelve bodies at 40 ms (`inner-base2.txt`, 300 cases): the shared network 95.3 % to 9.7 %, the new-eyes network 83.7 % to 12.3 %. Forty minutes of practice on this machine did not repair it (12.3 to 20.3 %, `inner-short2.txt`),
but that was only 0.7 million steps: a CI machine does about 250,000 steps in a minute with these eyes, this machine about 18,000.

**She let go after the win** (`drop3`, `drop3-eyes.txt`, 40 cases for each body, exact senses). Drops within 3 s: Ana 16 of 39 wins, Omar 35 of 38, Alma 24 of 36. At the loss the finger drives go from +1 to -1.5: she opens the hand on command. The core moved
only 6 to 8 mm in the hand. With the finger drives of the win kept, the drops are 6, 10 and 7; there the core rolls 36 to 48 mm in a weak grip. Cause: practice stopped at the win, so she never saw what comes after it. Change: a quarter of the practice trials
start with the core in the hand, just won, and 3 of the 5 points of a win come only when she still holds it after 5 s. The win of the tests is not changed; the share still up after 3 s is reported.

**Trial of the parts on CI** (`inner-try-51116279037.txt`: 60 minutes, all bodies, 600 Practice cases, from the new-eyes network):

| Practised with | Tested with | Wins | No overlap over 3 mm | Core still up after 3 s | Wrist side bend beyond 80 % | Palm up |
|---|---|---:|---:|---:|---:|---:|
| the start (300 cases) | exact senses | 83.7 % | 64.5 % | 27.9 % | 27.9 % | 3.7 % |
| exact senses, new costs, hold | exact senses | 96.0 % | 84.7 % | 97.4 % | 31.8 % | 13.7 % |
| late senses, exact reflex | exact senses | 94.7 % | 86.4 % | 96.8 % | 26.1 % | 9.7 % |
| late senses, exact reflex | late senses | 70.8 % | 77.2 % | 92.7 % | 22.3 % | 8.4 % |
| late senses, late reflex | late senses and late reflex | 0.0 % | | | | |
| the same after 15 minutes of lessons | late senses and late reflex | 2.2 % | | | | |

So the hold is repaired, the grip is softer, and the late senses can be learned. The discomfort cost did nothing for the wrist: its first shape cost almost nothing at 80 % of the range, where she keeps the wrist. It is now steeper from the middle.

**Why the late reflex gave no wins.** The delay alone did it, not the noise (Ana, 60 cases: 85 % with noise off and no delay, 0 % with the delay). The arm part of the reflex damps the light joints of arm and hand, and with 20 ms delay
this damping shakes them. A real muscle resists a movement at once, without a nerve. So the arm part now uses the true angle and speed of the arm joints at once, and legs, trunk and balance use the late body. With no more practice, the network of row 4 then wins 70 % with
late senses and late reflex (`Practice`, Ana, 60 cases). Quiet standing did not get worse (`inner3-6.txt`).

**The four versions and the start under the same senses** (240 `Practice` cases, twelve bodies, the solver after the repair of the arm reflex; `inner-try-table.txt`, `start-compare.txt`).
"Late" = late and noisy senses and muscles that tire. "Late reflex" = the posture reflex uses them too. Effort = (activation / capacity that is left)², mean over muscles and time.

| Network | Test | Wins | Falls | Left the bin | Up after 3 s | Forearm turn over 80 % | Wrist side over 80 % | Palm up | Effort | Right arm tired at the end |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ana-eyes (before) | exact | 84.2 | 0.0 | 0.0 | 28.2 | 1.0 | 28.4 | 3.7 | 0.0235 | 0 |
| version 1, exact senses | exact | 97.1 | 0.0 | 0.0 | 96.6 | 0.7 | 35.7 | 16.3 | 0.0235 | 0 |
| ana-eyes (before) | late | 57.5 | 0.0 | 0.0 | 13.8 | 1.0 | 29.9 | 8.7 | 0.0307 | 1.21 |
| version 2, late senses (`people-inner`) | late | 71.2 | 0.0 | 0.0 | 92.4 | 0.2 | 19.6 | 8.2 | 0.0278 | 0.78 |
| ana-eyes (before) | late, late reflex | 42.9 | 3.8 | 18.3 | 26.2 | 2.8 | 22.8 | 10.5 | 0.0447 | 1.30 |
| version 3, late reflex | late, late reflex | 35.4 | 2.1 | 7.9 | 74.1 | 4.7 | 16.1 | 4.6 | 0.0429 | 1.57 |
| version 4, late reflex after lessons | late, late reflex | 77.1 | 0.8 | 2.9 | 81.1 | 19.2 | 14.9 | 5.4 | 0.0370 | 0.65 |
| version 2 | late, late reflex | 63.3 | 2.9 | 5.0 | 77.0 | 8.1 | 12.5 | 8.8 | 0.0402 | 0.92 |
| `ana-state` | exact | 88.3 | 0.0 | 0.0 | 42.5 | 2.9 | 29.4 | 1.6 | 0.0239 | 0 |
| `ana-state` | late | 57.5 | 0.4 | 0.0 | 37.0 | 6.1 | 24.1 | 7.5 | 0.0312 | 1.34 |
| `ana-state` | late, late reflex | 55.8 | 4.2 | 12.1 | 45.5 | 17.9 | 21.3 | 6.6 | 0.0471 | 1.26 |

Versions 3 and 4 practised with the old reflex, in which the arm part was late too. The late reflex costs effort: 0.037 to 0.047 against 0.028 to 0.031. The start of the long run is `people-inner`, not `ana-state`: more wins and a better hold in all three
tests. `ana-state` keeps the palm down more with exact senses (1.6 % against 11.3 %). The long run has the body state on (STATE=1), so it can learn the effort at rest again. A tired limb now raises the state (`feel(5, tired)`).

**Check on the page's own WebAssembly before publishing** (`page-check/`, `scripts/check-ana-page.mjs`; bins 2001 to 2200, rim 0.55 to 0.80 m, strength 70 to 130 %, 0 to 2 pieces of rubbish, exact senses, step reflex on). Of 200 bins: lifted / still up after 3 s.

| Person | Networks before | `people-inner` |
|---|---:|---:|
| Ana | 199 / 111 | 194 / 186 |
| Anya | 177 / 124 | 142 / 135 |
| Nell | 180 / 161 | 184 / 168 |
| Jules | 178 / 147 | 168 / 166 |
| Ruth | 181 / 150 | 187 / 181 |
| Alma | 160 / 135 | 158 / 156 |
| Eli | 188 / 160 | 194 / 193 |
| Leon | 184 / 161 | 197 / 194 |
| Omar | 183 / 157 | 191 / 186 |
| Robin | 187 / 157 | 187 / 166 |
| Ian | 169 / 151 | 145 / 125 |
| Finn | 182 / 151 | 175 / 172 |
| Eleven without Ana | 89.5 % / 75.2 % | 87.6 % / 83.7 % |

Fewer lifts but more cores held, so the page uses `people-inner` for all twelve. Anya and Ian lift fewer; Ian also holds fewer. With the usual late senses (bins 3001 to 3100) Ana lifts 77, Jules 50, Eli 85 and Ian 66 of 100.
In the pictures the trunk and the neck are near the end of their range while a person holds the core: they lean back.

**Size of the discomfort and effort costs** (60 minutes each from `people-inner`, twelve bodies; logs and tables in `cost-trials/`; exact senses in the test; "over" = beyond 80 % of the range).

| Discomfort cost | Effort cost | Reflex in practice | Wins | Up after 3 s | Reach: wrist side over | palm up | Hold: trunk over | neck over | wrist over |
|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| start | 0 | | 96.8 | 97.1 | 27.7 | 10.5 | 80 | 97 | 100 |
| 0.008 | 0 | late | 95.8 | 80.9 | 26.3 | 4.3 | 75 | 98 | 100 |
| 0.02 | 0 | late | 89.4 | 87.6 | 14.4 | 2.3 | 21 | 94 | 89 |
| 0.05 | 0 | late | 78.1 | 3.6 | 7.4 | 0.1 | 1 | 75 | 60 |
| 0.02 | 0 | exact, state on | 0 | | | | | | |
| 0.02 | 0.5 | exact, state on | 89.2 | 94.2 | 5.2 | 0.1 | 32 | 96 | 11 |
| 0.02 | 2 | exact, state on | 90.5 | 43.6 | 5.0 | 0.2 | 32 | 82 | 41 |
| 0.05 | 0 | exact, state on | 0 | | | | | | |

- The cost moves the wrist. Best is 0.02 with 0.5 for effort: the wrist is mostly good, but she wins 7.6 points less and the trunk still leans back in a third of the hold. In other rows, where the cost is larger than the pay, she drops the core at once (a drop ends the trial and the cost) or does not reach at all.
- **A better pose in the hold is possible for the body** (`hold-possible.txt`, `pose4`). When the drives of trunk or wrist are replaced by a pull to rest right after the win, she keeps 53 (trunk), 49 (wrist side), 45 (whole wrist) and 39 (all) of 57 cores, against 55
  with no change, and the joints go to rest. So the approach direction of the grasp is not the cause. The network itself drives the wrist to the side and the neck down into the limit.
- **The change:** after the win, discomfort is no longer a cost. It makes the pay for holding smaller: 0.05 + 0.2 / (1 + discomfort) for each step. So a drop never pays. Before the win, forearm and wrist cost in full and the joints that a reach must bend a quarter.
  Trial: `pose-try`.
- **Bodies:** a body that fails more gets more trials in practice, from its own share of failed trials. The fixed list is gone.

**Soft-grip trial (25 minutes from the shared network, all bodies, 600 cases, `soft-grip-short.txt`).** Wins with no overlap over 3 mm: Practice 4.1 to 27.7 %, Wide 12.9 to 29.4 %. Wins: 93.5 to 89.7 % and 88.0 to 83.8 %.
Core still up after 3 s: 90.9 to 87.0 % and 83.3 to 84.3 %. So the pain cost works; the cost for a dropped core did not help in this short time.

**Discomfort cost in practice.** For each step 0.008 x weight x (0.1 d² + e²), with d the distance from rest and e = (d - 0.5) / 0.5 above 0.5 (first 0.004, from 0.7). Weight 3 for forearm turn and wrist, 1 for the
other joints of arms, trunk and neck, 0 for fingers and legs. The upward part of the palm costs up to 0.032 more: the hands agent measured that the palm never faces down (`hands/wrist-body2.md`). The resting angles: wrist straight, forearm in the middle of its turn, trunk and upper arm upright, as the lowest score of
RULA (McAtamney and Corlett 1993, https://doi.org/10.1016/0003-6870(93)90080-S, from memory, not opened again). Elbow 20, fingers 20, arm 8 degrees out: my choice.

### Pay for a good pose in the hold, Ana only

**Chance map of this network** (2026-12-23, run 51202391409, 1,151 trials for each of 363 settings, exact body sense): lifted 84.4 to 100 %, held after 3 s 81.8 to 99.4 %. Both minima are at half strength, the lowest bin and two pieces of rubbish. Falls 0.3 % at most. The script: 11 to 80 %.
 (2026-12-22, evening)

The owner decided: Ana only, the other people are suspended. The practice still uses 15 random bodies near hers, so that small changes of mass,
strength and limb length do not break the skill.

**What did not work.** A cost for a bad pose after the win taught her to drop the core, because the drop ended the cost. A pay of
0.2 / (1 + discomfort) had almost no slope at her bad pose, so the wrist stayed bent (`cost-trials/p1` to `p3`).
**What worked.** For each step that she holds the core she gets 0.05 plus up to 0.3. The second part goes down in a straight line as the discomfort
of all joints goes up; trunk and neck count twice, and the raised left arm and an upward palm also count.
`task.rs`, `Env::step`, `ease`. Before the win the costs stay 0.02 (discomfort) and 0.5 (effort).

75 minutes of practice (run 51172368663), 600 practice cases, exact body sense. No falls. In brackets: late and noisy body sense.
Seeds 1 and 3 started from `ana-hold` (wrist already straight), seeds 2 and 4 from `ana-hold2` (wrist still bent).

| Network | Wins | Still up after 3 s, of the wins | Wrist side beyond 80 %, whole trial | Hold: trunk | neck | forearm or wrist | palm up | left arm away |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| on the page before (`people-inner`) | 99.0 (88.2) | 98.1 | 29.6 | 70 | 96 | 100 | - | - |
| seed 1 (`ana-long1`) | 99.5 (97.7) | 98.7 | 3.3 | 0.0 | 0.0 | 0.4 | 0.2 | 39 |
| seed 2 | 99.2 (96.2) | 98.3 | 3.5 | 0.7 | 87 | 58 | 78 | 100 |
| seed 3 (`ana-long3`) | 98.8 (96.0) | 97.8 | 2.6 | 0.0 | 0.1 | 0.3 | 0.6 | 15 |
| seed 4 | 98.8 (96.3) | 99.0 | 3.4 | 0.0 | 84 | 55 | 78 | 96 |

All numbers are in %. The start decides the pose that practice finds: seeds 2 and 4 keep the old habit.

**Overlap is not solved.** 84 to 88 % of the wins stay under 3 mm (74 to 78 % with the late body sense). The pass rule needs 95 %. `jab3` shows
the cause: a finger or the thumb knocks on the floor of the bin or on rubbish for one or two control steps, never while she grips. The next stage has an
extra cost that starts at 1.5 mm, in two sizes (`KNOCK`).

**Comparison on all seven sets** (run 51191413123, 400 cases for each set, first case 7.5e9; these are not the cases of the final test; `ana/ana-long/full-*.txt`).
Wins in %, exact body sense / late and noisy body sense. The highest fall rate of a network in any set is 0.2 %.

| Set | `people-inner` | `ana-long1` | `ana-long3` | Script (falls or left the bin, exact) |
|---|---:|---:|---:|---:|
| Practice | 98.2 / 86.5 | 99.8 / 95.5 | 99.8 / 96.8 | 60.8 / 60.0 (2.8) |
| Height | 98.0 / 80.5 | 99.0 / 97.0 | 98.2 / 96.5 | 36.0 / 35.8 (6.0) |
| Place | 93.2 / 73.0 | 97.0 / 92.2 | 96.2 / 93.8 | 9.2 / 9.8 (12.2) |
| Strength | 97.0 / 79.8 | 99.0 / 94.0 | 99.0 / 92.8 | 56.5 / 56.8 (4.0) |
| All three | 84.0 / 61.2 | 90.0 / 82.5 | 92.2 / 86.2 | 6.2 / 6.5 (15.8) |
| Push | 98.8 / 85.8 | 99.8 / 96.5 | 99.2 / 95.2 | 57.0 / 57.2 (3.0) |
| Shape | 97.0 / 71.8 | 92.8 / 89.0 | 95.8 / 90.8 | 39.0 / 39.0 (2.8) |
| Wins under 3 mm overlap, Practice | 93.6 / 85.8 | 86.2 / 80.6 | 86.2 / 80.4 | |

- The new networks are better with the late body sense in every set (5 to 25 points).
- **The overlap became worse**, from 93.6 to 86.2 %. In the set Place only 62 % (`ana-long3`) stay under 3 mm. Shape is 1 to 4 points lower with the exact sense.
- With eyes closed `ana-long3` wins 17 %, without touch 0 %. Newton's law holds: median error 0.41 N for the body (weight 726 N), 0.0000 N for the core.
- Danger, large red ball from the side, 120 new bins: `people-inner` 55 wins and 1 fall, `ana-long1` 116 and 0, `ana-long3` 108 and 0.
- Three timing checks in `state3` (no event, push, dark ball) fail for all three networks with the same numbers. So the practice did not cause it.
- On the page since 2026-12-22, 23:40 UTC: `ana-long3`.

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

## How she learns

1. **Lessons** (`clone3`). The network watches the script and learns to give the same drives, but from its own senses. More and more often the network
   drives and the script only says what it would do (the DAgger method). So the first skill is a copy, not a discovery.
2. **Practice** (`train3`). Then she tries, and proximal policy optimisation (PPO) makes the actions that helped more probable. The judge rewards a hand
   that comes nearer to the core, touching digits, a grip, height, and a win. A fall costs 4 points; a win gives 5. 40 % of the trials start
   part-way. In the first 12 rounds only the judge's own estimate learns.

**The memory helps the copy, but practice can do without it.** After lessons without the memory numbers, the network won 1 to 6 of about 50 trials
that it drove itself. With 13 memory numbers it won about 25 %. But 40 minutes of practice after 20 minutes of lessons without memory
(CI run 50971113901, 4 seeds) reached 55, 60, 65 and 74 % of 100 practice cases. So I first wrote here that the memory was necessary, and that was wrong.
The runners had different speeds, so these numbers are not an equal comparison of the two networks. Logs: `rummage/ana/no-memory-*.log`.

**Practice from zero failed.** Five seeds practised for 150 minutes with no lessons (CI run 50971110841, 39 to 83 million steps, the network without
memory). All five won 0 of 100 trials from standing. Two of them learned to win about 8 % of the part-way trials. So the skill below starts from the
script; practice improves it. Logs (each 8th line): `rummage/ana/from-zero-*.log`.

## The pass rule (written 2026-12-22, before the final test)

**Changes before the test (2026-12-22, 09:10 UTC; no final test was done yet).** (1) She has body 2. (2) From now she practises bin heights 0.55 to
0.80 m and strengths 50 to 150 %, because the map of her chances showed that she was weak there. So the sets Height and Strength are **practised**
ranges, not new ones. New to her stay: Place (the core near a wall), Push, and a 7th set, **Shape** (a bin of another width, deeper, nearer or farther).
"All three" has practised heights and strengths and a new place. The six conditions below do not change; they apply to all 7 sets.

**Second change before the test (2026-12-22, 11:15 UTC; still no final test).** She may now step to catch herself (`STEPS=1`, `Case.steps`). This changes the fall rule:

- *Without steps (rule 1):* a fall is a low trunk, pelvis or knee, a mass centre below 0.58 m, **or** a mass centre more than 0.32 m in front of or behind the
  middle of her feet (0.36 m to a side).
- *With steps (rule 2):* the part after "or" is gone, because a step can still save her. A fall is only a low trunk, pelvis, knee or mass centre. Three things are new:
  - **She must stay at the bin.** When the middle of her feet is more than 0.40 m from its start, the trial ends and is lost ("left the bin"). It counts with the falls
    in condition 4, so walking away gains nothing.
  - **A win needs both feet down.** The 1/3 s of holding does not count while a foot swings.
  - Her feet and shins can touch the bin and its legs, so she cannot step through them.
- The script gets the same step reflex. The final test uses rule 2. The table also gives rule 1 for the same network.
- The step reflex is still a reflex: the network does not choose where she steps. In practice each step costs 0.2 and leaving costs the same as a fall.

The present network (CI run 50979955253, seed 1), 200 **practice** cases, one error of about 3 points:

| Set | Rule 1: wins | falls | Rule 2: wins | falls | left the bin |
|---|---:|---:|---:|---:|---:|
| Practice | 88.0 % | 0.5 % | 87.5 % | 0.0 % | 0.0 % |
| Wide (new, with more high bins and strong bodies) | 60.0 % | 6.5 % | 60.0 % | 0.5 % | 3.0 % |

So the easier fall rule does not give more wins. About half of the lost balance now ends as "left the bin". With steps the physics stay honest (`honest3`, 100 cases:
whole body median 0.25 N, 99 % 0.9 N of 726 N).

**Third change before the test (2026-12-22, 15:55 UTC; still no final test).** She now has a late and noisy body sense and her muscles tire. The final test therefore uses `INNER=1`: every person has the dullness of their age.
The conditions do not change. The script reads exact joint angles and places from the simulation, so this change helps the script, not her. Two tests are added, with no pass limit: the set **Body** (dullness 1.5 times
that of the person, muscles tired by up to 60 %), and Practice with each new sense removed (joint angles, capacity, comfort, own drives). The wrist figures are reported before and after:
share of the time with the forearm turn or the wrist beyond 80 % of the way from rest to the end of the range, and with the palm up.

**New practice cases (`Set::Wide`).** 40 % are from Practice. A quarter of all cases has a rim above 0.75 m (up to 0.80 m), and a fifth has a strength above 130 %; 9 % have both.
The test sets do not change.

**The other bodies** (measured by the agent of `twelve-people.md`, network of 10:18 UTC, 40 bins for each rim, Anya, Nell, Alma and Ian). At rims of 0.60 to 0.72 m
no trial ended by a fall or by leaving. At 0.76 to 0.80 m, 0 to 20 % left the bin. The script that is told the rim still wins at 0.80 m (Anya 30 %, Nell 62 %, Alma 47 %, Ian 45 %),
so the wider practice is possible for them. Ian needs own values of this script: with Ana's values it wins only about 30 % at 0.60 to 0.68 m, less than the usual script.

A trial is a **win** when the thumb and at least one finger press the core from opposite sides, the core is more than 60 mm above the rim, and
the place where she must press to stop is inside her soles, for 10 control steps (1/3 s). A **fall** ends the trial as a failure. The limit is 12 s.
Every trial starts from quiet standing. The test cases are not used for practice, for tuning, or to choose a network.
There are 6 sets of 400 cases: Practice, Height, Place, Strength, All three, and Push (4 to 8 N·s at an unknown time and direction).

The practised skill **passes** when all of these are true:

1. It wins at least 70 % of the Practice set.
2. Over all sets together it wins more than the tuned script on the same cases, and the 95 % interval of the difference is above zero.
3. It is not more than 5 points below the script in any set.
4. It falls (or leaves the bin) in at most 5 % of the Practice set, and in no set more than 5 points above the script.
5. At least 95 % of its wins have no overlap over 3 mm with the bin or the core. The force that is not explained by momentum change is below
   1 % of her weight for the whole body, and below 5 % of the weight of the core for the core (medians).
6. It uses its senses: with eyes closed, and with touch removed, it wins at least 10 points less than with all senses.

## Final test of `ana-clean` against the network on the page (23 December 2026)

Condition for the page, set before the test: the pass rule, and better than the old network on wins **and** on overlap. Result: **not met. The page keeps `ana-long3`.**

400 cases for each of the 7 sets, first case 9.0e9, the same cases for both. These cases are now used; a next network needs new ones.

| All 7 sets | Old, exact body sense | New, exact | Old, late | New, late |
|---|---:|---:|---:|---:|
| Wins | 96.9 % | 94.6 % | 92.0 % | 90.3 % |
| Wins under 3 mm, share of the wins | 78.5 % | 94.7 % | 69.6 % | 91.9 % |
| Wins under 3 mm, share of all cases | 76.1 % | 89.6 % | 64.1 % | 83.0 % |

- The new network loses wins mostly at Place (97.0 to 90.2 %) and All (92.2 to 88.8 %). On Practice it is equal: 98.2 and 98.0 %.
- Pass rule, new network: points 1, 2, 3, 4 and 6 hold. Point 5 asks for 95 % of the wins under 3 mm. It has 95.2 % on Practice, but 94.7 % over all sets and 91.9 % with the late
  body sense. So it is not passed. The force part of point 5 holds: core 0.00 N, body 0.45 N of 726 N (medians).
- Falls: 0 % with exact sense, at most 0.2 % with late sense. With the step reflex off: 0.8 % in Push. Eyes closed 21.5 % wins, touch removed 0 %.
- The checks of the danger state hold. Chance map of the new network: `rummage/ana/final/new-ana-clean-chances.json`. It is not on the page.

Files: `rummage/ana/final/`. Runs: https://github.com/danbri/glitchcan-minigam/actions/runs/51246135617 (new) and https://github.com/danbri/glitchcan-minigam/actions/runs/51251819376 (old).

### One more short stage for the bin, and the condition for the page (written before the run, 23 December 2026)

The owner's coordinator decided: the page keeps `ana-long3`. The new network gets one short stage with more cases of the type Place, after the orchard lessons, with 2 to 4 seeds.
The best seed is chosen on practice cases. Then old and new network do the same new cases, 400 for each of 8 sets, first case 12.0e9, with exact and with late body sense. Program: `versus3`; job `ana-place-test`.

It can go on the page when all of these are true, with exact sense and also with late sense:

1. Wins under 3 mm, counted over all cases, are clearly higher than those of the old network: the 95 % interval of the difference over the same cases is above zero.
2. Total wins are at most 1 point under the old network.
3. No set is more than 3 points under the old network.
4. Falls and momentum stay in the limits of the pass rule (its points 4 and 5, force part).

The rule of 95 % of the wins under 3 mm does not change. The record says if it is passed or not. If points 1 to 4 hold, the coordinator looks at pictures before the change of the page.
If they do not hold, the work on the bin stops there; the orchard and falling well come first.

**A limit of this test.** Place was a set that she never practised, so it tested something new. In this stage 40 % of the practice bins have the core in the outer band of the floor (`PLACE=0.4`).
After it, Place is a practised range, and so is that part of the set All. Push and Shape stay new. The report must say this.

**A new set that nobody practised: Beside.** The bin stands farther to a side than any practice bin: -0.04 to 0.03 m or 0.19 to 0.26 m to her right (practice: 0.04 to 0.18 m).
All else is as in Practice. Neither network has seen it. The limit of 3 points per set applies to it too. In every table from now on Place is marked "practised", and its new number is not
compared with the earlier one as a test of something new.

**Correction before the run.** The first text said 9.3e9 as the first case. The test program adds 100,000,000 for each set, so these seeds meet those of the test of 23 December (9.0e9 to 9.6e9),
and some bins would be nearly the same. So the first case is 12.0e9.

**The body in this test (written before the run).** The new network practises on the body with soft ends (version 1, `soft-end.md`), and its test runs on the same body, as the page would. The old network
is tested on the body that it has on the page now (version 0, hard ends). `versus3` takes each body from the network file. So the test compares old network with old body against new network with new body.

### The short bin stage: result, and the choice of the seed (23 December 2026)

Run [51331882659](https://github.com/danbri/glitchcan-minigam/actions/runs/51331882659), 3 seeds, 120 minutes, body with soft ends. Then `versus3` on choice cases (first case 3.0e9, 200 for each of 8 sets): network on the page (body with hard ends) against each seed (soft ends).

| | Page now | Seed 1 | Seed 2 | Seed 3 |
|---|---:|---:|---:|---:|
| All wins, exact sense | 97.6 % | 97.0 % | 96.4 % | 95.6 % |
| All wins, late sense | 92.0 % | 92.8 % | 94.8 % | 92.0 % |
| Wins under 3 mm of all cases, exact | 76.7 % | 91.0 % | 89.1 % | 91.2 % |
| Wins under 3 mm of all cases, late | 65.8 % | 84.8 % | 85.8 % | 85.4 % |
| Largest loss in one set, exact | | -3.0 (All) | -7.5 (Shape) | -7.0 (All) |
| Largest loss in one set, late | | -2.5 (Beside) | -1.0 (Beside) | -4.0 (Place) |

Only seed 1 meets points 1 to 3 on these cases, so it is `checkpoints/ana-place.pi`. It is exactly at the limit in one set, so the deciding test can fail. That test (job `ana-place-test`, first case 12.0e9, 400 for each set) runs once.
Tables: `rummage/place/`.

### The deciding test: not passed. The page keeps `ana-long3` (23 December 2026)

Run [51369494043](https://github.com/danbri/glitchcan-minigam/actions/runs/51369494043), once, 400 new cases for each of 8 sets, first case 12.0e9. Page now (body with hard ends) against `ana-place` (soft ends).

| Condition | Exact body sense | Late body sense |
|---|---|---|
| 1. Wins under 3 mm, of all cases, clearly higher | 76.0 to 90.7 %, +14.6 (13.0 to 16.2): holds | 64.8 to 83.9 %, +19.1 (17.2 to 21.0): holds |
| 2. All wins at most 1 point lower | 97.2 to 96.4 %, -0.8: holds | 92.9 to 91.8 %, **-1.2: does not hold** |
| 3. No set more than 3 points lower | Beside 98.5 to 94.5 %, **-4.0: does not hold** | Shape 89.5 to 86.8 %, -2.8: holds |
| 4. Falls and momentum | no falls; force that momentum does not explain, median: core 0 N, body 0.44 N of 726 N: holds | 1 of 3,200 fell or left; the same forces: holds |
| Rule of 95 % of the wins under 3 mm | 94.1 %: not passed | 91.5 %: not passed |

Points 2 and 3 fail, each in one of the two parts, by 0.2 and 1 point. The set Beside, which nobody practised, decided point 3: she learned the outer places in the bin, and lost a little when the whole bin stands farther to a side.
The rule was written before the run, so it is not changed now, and the test is not repeated. The bin work stops here. `ana-place` stays in `checkpoints/` as the network with the cleanest grip.
Its gain is real: 15 to 19 points more clean wins, on the body with a natural end of the joints. If the bin is opened again, start from it, and practise the place of the whole bin more widely. Then a new unseen set and new cases are needed.
