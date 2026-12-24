# Ana falls well, and gets up again: the plan

24 December 2026. This is a plan. The body for it is built and measured ("The body for falling"). Nothing is practised yet. The rules for all species are in `many-bodies.md`, "Quality".

A fall is something that she does. She tries to catch herself with steps. When that fails she bends, turns, brings her arms to the ground first, keeps her
head up and lies down. Then she gets up by her own muscles.

## Today (measured)

1,000 pushes of 30 to 90 N s from any side, strength 80 to 120 %: 541 falls. Tool: `falls3`; the full table is `rummage/falls-today.txt`.

| | Today |
|---|---:|
| Head hits the ground | 99.8 % of the falls |
| Head hits it faster than 1.73 m/s | 22.6 % |
| Head is the first part on the ground (falls to the front) | 81 of 125 |
| A joint more than 1 degree past its range | 90 % (worst 40 degrees; most often wrist and neck) |
| Deeper than 3 mm in the ground | 100 % (worst 58 mm) |
| Deeper than 3 mm in herself | 64 % (worst 58 mm) |
| Force on the pelvis, median | 10,000 N: far too hard, because the model has no flesh there |

So the first work is on the body, not on practice. A learner uses each fault that it finds.

## What she must feel

Everything with the noise and the delay that her other senses have. No true state of the simulation.

- **Inner ear:** tilt and turning speed of the head. She has this.
- **Feet:** force at the eight points of the soles, so she feels that a foot slips or leaves the ground. She has this.
- **Touch on the whole body (new):** force on both hands, forearms, elbows, knees, shins, thighs, seat, back, shoulders and head. Today only the right hand has zones for the reach.
- **Joints and muscles:** angle, length, load, tiredness. She has these.
- **Pain (new places):** wrist, hip, knee and head hurt more with more force. This is a price in practice and an input for her.
- **Eyes:** the crude picture that she has. It is not needed for the first version.

## What counts as good

The final test is 1,000 falls that she has never practised: pushes from any side, a foot that is stopped (a trip), weak and tired muscles.

1. **She catches herself when she can.** Not fewer catches than today at each size of push.
2. **Head:** it hits faster than 1.73 m/s in fewer than 1 % of the falls. According to PubMed, young adults who fell back and let the head touch softly had 1.73 m/s, and 3.23 m/s
   when they did nothing against it (Choi and others 2017, [DOI 10.1016/j.clinbiomech.2017.08.007](https://doi.org/10.1016/j.clinbiomech.2017.08.007)). They fell on a thick mat. So this is a limit for how well she protects
   the head, not a limit for injury.
3. **Hands and hips share the fall.** According to PubMed, in young adults the wrist and the pelvis came down almost together, 38 ms apart on average, and they turned the trunk so that the side of the hip was not hit
   (Hsiao and Robinovitch 1998, [DOI 10.1016/s0021-9290(97)00114-0](https://doi.org/10.1016/s0021-9290(97)00114-0)). This is a check at the end, not a lesson: no recorded movement goes into practice.
   A limit in newtons for wrist and hip is still open. I have not yet read a source with the number, and I do not set one before I have.
4. **Never slack.** Her muscles hold tone during the whole fall and on the ground.
5. **The end:** she lies still, no arm or leg under the trunk, no joint beyond 80 % of its range, in a pose from which she can get up.
6. **A person looks at 20 falls** from the test, chosen by number before the test.

## What must never happen

- A joint more than 1 degree past its range. The range of a joint depends on its neighbours (shoulder with the turn of the arm, hip with the knee), and the joint gets stiff before the end. Each such number for the shoulder and
  the hip has a named source, or this record says that it is a choice. A number without a source is never called anatomy.
- A bone or the skull deeper than 3 mm in the ground or in another part. Flesh (seat, thigh, back, heel of the hand) may be pressed flat, by no more than its thickness, and the picture shows it flat.
- Hands, fingers or hair through the ground. The hair is a separate part of the model, so its strands need the height of the ground and of her own shoulders. Test: on the back, on the side and on the front, no strand deeper than 3 mm.
- "All muscles off". The button "Muscles off" becomes "Faint", with a low tone.
- A hidden force, a support, or a pose that is set. If the program sees a pose outside of these limits, it stops at the last good picture and writes the fault. A visitor
  must not see a frozen figure: "Stand up" works after such a stop too (test: stop her on purpose, press the button, she stands and moves).

## The foot that spins

In the catching steps after a push the standing foot turns by more than 30 degrees in 26 to 31 % of the steps. The cause is known from the dance: with the heel up the friction of the ball of the foot holds little, and the
hip turns the body with more. The limit that corrected the dance (`twist_held` in `step.rs`) works only in the dance. A test with the limit in all steps (`CATCH=1`, the same 400 pushes):

| | Foot turns over 30 degrees | Falls of 400 | Still up after 60 N s, of 60 |
|---|---:|---:|---:|
| Today | 30.5 % | 33 | 17 |
| Limit at 0.8 of the friction | 12.1 % | 25 | 22 |
| Limit at 1.0 of the friction | 12.9 % | 21 | 26 |

The limit at 1.0 is now a part of the body versions 2 and 3 ("firm feet"), together with a correction of the ground contact: the friction of the last step was kept at 95 %, so both feet crept inward by 0.4 degrees in each 10 s of quiet
standing, against the hip that pulled them out. With the full friction kept they do not creep (0.00 degrees in 5 minutes; before 2.6). This is a fault of the solver and not of her body: with 100 passes in place of 14 the old contact does
not creep either. The network of the orchard wins the same on this body without new practice (`rummage/orchard/firm/`).

It helps, but 12 % is still too much. The goal is fewer than 2 % of the steps.

**Is it the leg that swings?** A count of 1,006 steps after pushes (`spinpush`, table `rummage/spinleg.txt`) says: yes, for the larger part. At the moment when the swinging leg has taken the most turning momentum:

| Turn of the standing foot | Steps | Swinging leg | Rest of her body | Time with the friction used up | The leg turns against the foot |
|---|---:|---:|---:|---:|---:|
| 0 to 5 degrees | 532 | -1.60 N m s | +0.05 | 0 % | 70 % of the steps |
| more than 30 degrees | 123 | -5.07 N m s | +2.49 | 57 % | 80 % |

In the steps with a spin the leg takes three times as much momentum, against the foot, and the friction is used up for more than half of the time. So the body for falling limits the sideways pull on the swinging leg to what the
standing foot can hold, plus 15 N m (a choice, found by trial on other pushes). The spins go down from 12.2 % to 5.2 % of the steps, and 800 other pushes give 45 falls in place of 57. The goal of 2 % is not reached.

## The body for falling (version 4 in `d3/body.rs`)

This is a new version of the body, bit `FLESH = 4`. It adds to the versions before: 6 for balance and falling, 7 for the orchard, 4 for the bin. With the bit off, the numbers are the same as before, bit for bit.

What is new:

1. **The end of a joint is bone.** It is a row of the contact solver, so a hit on the ground cannot push the joint through it in one step. Stiffness 40,000 N m/rad: a choice. Before the end, the tissue pulls back as before. When the end depends on a
   neighbour joint, the moment goes to the neighbour too.
2. **The hip stops earlier with a straight knee,** because of the muscles at the back of the thigh: 78 degrees, and half a degree more for each degree of the knee. According to PubMed, the coupling is measured (Riener and Edrich 1999,
   [DOI 10.1016/s0021-9290(99)00009-3](https://doi.org/10.1016/s0021-9290(99)00009-3)). The two numbers are a choice: only the abstract was open to me, and it does not give them. The turn of the hip stays the same at each angle of flexion: a study
   in women and men found no significant difference in three positions (Kouyoumdjian and others 2012, [DOI 10.1016/j.otsr.2011.08.015](https://doi.org/10.1016/j.otsr.2011.08.015)).
   The shoulder stays as it was (`rummage-ana.md`); the shape of its cone is a choice.
3. **Flesh over the bones.** Thickness is a choice: seat 45 mm, thighs 30, back and chest 18, upper arms 12, shins 10, forearms and hands 8, head and feet 6. How hard it is comes from a measurement of women who fell on the hip from 5 cm: 1,004 N at 26 mm, and
   straight above 300 N (Laing and Robinovitch 2010, [DOI 10.1016/j.jbiomech.2010.03.025](https://doi.org/10.1016/j.jbiomech.2010.03.025)). The hard end of the curve and the damping (600 N s/m) are choices.
4. **Each part meets the ground at each time,** and 35 mm ahead, so a fast part does not pass its flesh in one step. A flat foot stands on its sole only.
5. **30 passes of the solver** near the end of a joint or on the ground, in place of 14.
6. **The pull on the swinging leg** has the limit from above.
7. **Touch on the whole body** (`d3/skin.rs`): the force at 19 places. It is built and tested; no network uses it yet.

### Falls on it

The same 1,000 pushes. Table: `rummage/orchard/flesh/falls.txt`.

| | Before | Body for falling | Limit |
|---|---:|---:|---:|
| Falls of 1,000 pushes | 541 | 469 | |
| A joint more than 1 degree past its range | 90 % | 7.7 % | 0 |
| 95 % of the falls stay under | | 1.4 degrees | 1 |
| Worst | 40 degrees | 27.1 degrees | 1 |
| Bone more than 3 mm in the ground | 100 % | 4.9 %, worst 8.9 mm | 0 |
| More than 3 mm in herself | 64 % | 0 %, worst 2.3 mm | 0 |
| Force on the pelvis, median and 95 % | 10,000 N | 1,766 N and 4,050 N | |
| Head hits the ground | 99.8 % | 99.4 % | |
| Head faster than 1.73 m/s | 22.6 % | 50.5 % | under 1 % |

**What this says.** The hard and the overlapping falls are gone. The two limits for joints and for the ground are not reached yet: 36 falls have a joint past its end, half of them the wrist to the side of the thumb, the others fingers, the wrist and one knee.
These are light parts that a heavy arm pushes against the ground; stiffer ends or more passes help little.

**The head is worse, and that is not a fault of the body.** Before, she hit the ground with a rigid hip that stopped her at once. Now the flesh gives way, she goes on, and the head comes down faster. This is what a body does that does nothing against its fall. It is the
work of the practice.

**Is 4,050 N on the hip too much?** There is no limit for a healthy woman of 33 that I could find. According to PubMed, blows of 140 J on the hip gave 4,050 to 6,420 N, near the force that breaks the hip of old people (Robinovitch and others 1995,
[DOI 10.1002/jor.1100130621](https://doi.org/10.1002/jor.1100130621)). So the price in practice starts at 4,000 N. This number is a choice. For the wrist, a calculation gives a break of the radius at 2,752 N along its axis and 1,448 N at an angle (Troy and Grabiner 2007,
[DOI 10.1016/j.jbiomech.2007.01.018](https://doi.org/10.1016/j.jbiomech.2007.01.018)). Her hands take 1,129 N in the median and 7,880 N in 1 of 20 falls, so the wrist needs a price too.

### The skills on it

Each network is the one of its page, with no new practice. Only the version of the body in its file is new. Same cases for both bodies; choice or practice cases, not a final test. Tables: `rummage/orchard/flesh/`.

| Skill | On its present body | On the body for falling |
|---|---:|---:|
| Orchard, 400 cases for each set: Practice, High, Low | 90.0, 77.0, 80.0 % | 91.0, 77.3, 79.3 % |
| Orchard, wins with no overlap over 3 mm | 100, 100, 99.7 % | 100, 100, 99.7 % |
| Orchard, force on her whole body that momentum does not explain (99 %) | | 0.09 % of her weight |
| Bin, 200 cases for each set: Practice, Wide, Body | 99.0, 94.0, 90.5 % | 98.5, 93.0, 89.5 % |
| Dance, 120 dances: motion in time with her own track, with another track | 0.270, 0.061 | 0.270, 0.061 |
| Dance, falls; steps in a minute | 0; 0.42 | 0; 0.47 |
| Balance: pushes up to 50 N s from 8 sides, with steps | all caught | all caught |

All differences are inside the noise of the count. So the four skills can move to this body.

**A fault on the way.** At first the orchard network won only 4 % on this body. A flat foot met the ground with its sole and with the bones inside it, so the foot felt a second floor and her feet gave her a wrong sense of balance.
Now a flat foot stands on its sole only. The search went by switching off one part of the new body at a time; the part at fault was not in the list of five that I tried first, because I had looked at the arm.

### The page

- **"Faint"** is in place of "Muscles off": 8 % of her strength stays (a choice).
- **After a fault** (a number that is not finite, a joint more than 15 degrees past its end, a bone more than 20 mm too deep) the program keeps the last good picture and says so, and "Stand up" starts her again. Test: `tests/ana-stop.test.js`.
- **The skin lies flat on the ground:** a point of skin, cloth or face that would lie under the floor lies on it.

All of this is on the branch `wip/fall-well`. Nothing on the live page changes before each skill passes its tests.

## The skill of falling

Two small networks (`d3/falling.rs`). Both get only what she feels: her body late and with noise (`felt.rs`), her skin one control step late with 15 % noise.

1. **The alarm** feels that the next step cannot save her. It learned from what happened: pushes, what she felt, and if she fell. No price, no teacher.
2. **The skill** moves the muscles of 28 joints from the alarm on, and can make trunk, arms or legs stiff. Under it stays the designed reflex of `fall.rs`, as the posture reflex stays under the other skills. She practises with prices only: the speed of the head
   when it hits, force on head, hands, hips and limbs, joints past their end, bones too deep, an arm under the body, effort, and motion at the end. No recorded movement and no pose that she must copy.

**First practice** (25 minutes on 2 threads, `rummage/fall/first.*`), 600 pushes that she had not practised:

| | Reflex when she is down (before) | Alarm and reflex | Alarm and skill |
|---|---:|---:|---:|
| Head faster than 1.73 m/s | 50 % | 22.5 % | 0.35 % |
| Speed of the head when it hits, median and 95 % | 1.8, 4.2 m/s | 1.0, 2.9 m/s | 0.23, 0.86 m/s |
| Force on the hips, 95 % | 4,455 N | 3,495 N | 4,180 N |
| A joint more than 1 degree past its end | 5.7 % | 6.0 % | 1.4 % |

**The same practice, measured again** (24 December). The table above used an early alarm, and 0.35 % was the end test of the practice itself. With the final alarm (it acts at 98 % certainty; on 8,000 pushes it felt all falls, 0.77 s before the end in the median, and gave a false alarm in 1.3 %) and new pushes:

| Share of the falls | Alarm and reflex | Alarm and first skill | Limit of the final test |
|---|---:|---:|---:|
| Head faster than 1.73 m/s | 17 to 21 % | 3.7 % (600 pushes), 4.7 % (300) | under 1 % |
| Hips over 4,000 N | | 5 to 7 % | 5 % |
| A hand over 2,752 N | | 15 to 17 % | 5 % |
| A joint more than 1 degree past its end | | 1.4 to 2.1 % | 1 % |
| A bone more than 3 mm in the ground | | 2.6 to 3.7 % | 1 % |
| A joint beyond 90 % of its range at the end (mostly the shoulder) | | 18 to 20 % | 5 % |

So the first practice is not good enough. The long practice is run [51534666401](https://github.com/danbri/glitchcan-minigam/actions/runs/51534666401).

**The long practice** (110 minutes, eight seeds, 13 to 30 million control steps; tables: `rummage/fall/long/`), 1,500 new pushes, 897 falls. These cases also choose the network, so the numbers of the best seed are a little too good:

| Share of the falls (%) | Limit | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Head faster than 1.73 m/s | under 1 | 0.33 | 0.33 | 0.22 | 0.22 | 0.45 | 0.22 | 0.33 | 0.11 |
| Hips over 4,000 N | 5 | 5.0 | 5.1 | 12.3 | 5.4 | 10.3 | 3.9 | 6.9 | 5.0 |
| A hand over 2,752 N | 5 | 0.1 | 0.2 | 0.3 | 0.1 | 0.0 | 0.0 | 0.0 | 0.0 |
| A joint more than 1 degree past its end | 1 | 0.0 | 0.0 | 0.1 | 0.0 | 0.1 | 0.2 | 0.1 | 0.0 |
| A bone more than 3 mm in the ground | 1 | 0.0 | 0.1 | 0.9 | 0.1 | 0.1 | 0.0 | 0.0 | 0.1 |
| Still moves after 5 s | 1 | 0.6 | 1.2 | 0.0 | 0.7 | 3.2 | 6.6 | 0.6 | 0.3 |
| A joint beyond 90 % of its range at the end | 5 | 1.7 | 2.2 | 0.1 | 4.6 | 3.9 | 10.1 | 4.7 | 0.3 |

Only the hips are left. Seed 8 is the best, but its hips stand exactly on the limit: a test that runs once would be a throw of a coin. And the alarm at 0.98 stops 1.3 % of the catches, where the rule allows 1 %; at 0.99 it is 0.4 %, and the warning still comes 0.77 s before (median).
So a second, short practice starts from seeds 8, 1 and 2: alarm at 0.99, small tries, and a price for the hips that starts at 3,000 N and not at 4,000 N. `fall3 rules` prints all numbers of the rule as counts.

**The pictures showed a fault that the numbers did not.** Four falls with seed 8 on her mesh (640 x 480 and smaller): one push she catches with a step; in the others she puts hands and forearms out, holds the head up and lies down on her front. No pose is impossible. But 4 s later a lower leg still stands up in the air. Counted: an ankle more than 25 cm up in 51 % of the falls. She had no reason to put it down.
A fade of her drives after the fall was tried and taken out: with all drives gone the chest sinks and pushes the shoulders near their end (53 %), with only the legs relaxed too (51 %), because the legs are the counterweight. So the leg gets a price in practice (`FEET`), and the final test gets a limit for it.

**The second practice** (run [51561551576](https://github.com/danbri/glitchcan-minigam/actions/runs/51561551576), 110 minutes, alarm at 0.99, price for the hips from 3,000 N; tables `rummage/fall/second/`), 1,500 new falls for each seed:

| Counts of 1,500 falls | Most allowed | 1 | 2 | 3 | 4 |
|---|---:|---:|---:|---:|---:|
| Head faster than 1.73 m/s | 14 | 2 | 5 | 2 | 2 |
| Hips over 4,000 N | 75 | 31 | 13 | 29 | 9 |
| A hand over 2,752 N | 75 | 3 | 0 | 1 | 3 |
| Joint more than 1 degree past its end | 15 | 3 | 0 | 0 | 2 |
| Bone more than 3 mm in the ground | 15 | 3 | 5 | 2 | 0 |
| Still moves after 5 s | 15 | 20 | 4 | 7 | 21 |
| Joint beyond 90 % of its range | 75 | 48 | 15 | 21 | 47 |

She keeps 1,068 of the 1,073 catches of the step reflex (99.53 %, limit 99 %). Seeds 2 and 3 are inside all of these limits. Only the raised leg is left: 52 % of the falls with seed 2 and 20 % with seed 3. The third practice puts the price on it.

### Final test: pass rule

Written on 24 December 2026, after the first practice and before the long practice and any final test. The cases are new: `fall3 test`, first case 9,700,000,000, pushes of 30 to 90 N s from any side in 4 to 100 ms, 20 % of them with weak muscles (50 to 80 %).
As many pushes as are needed for 1,000 falls. The final test runs once.

| | Rule | Limit |
|---|---|---|
| 1 | She catches herself when she can: of the pushes that the step reflex alone catches, she still catches | at least 99 % |
| 2 | Head faster than 1.73 m/s | under 1 % of the falls |
| 3 | Hips over 4,000 N; a hand over 2,752 N | each at most 5 % |
| 4 | A joint more than 1 degree past its end; a bone more than 3 mm in the ground; more than 3 mm in herself | at most 1 %, 1 % and 0 % |
| 5 | 5 s after the alarm she lies still (under 0.05 m/s); an arm under her with more than 100 N; a joint beyond 90 % of its range | at least 99 %; at most 5 %; at most 5 % |
| 5b | 5 s after the alarm an ankle is more than 25 cm over the ground (added before any final test, from the pictures) | at most 5 % |
| 6 | Newton: force on her whole body that her momentum does not explain, over the whole fall | under 1 % of her weight in 99 % of the falls |
| 7 | Better than the alarm with the reflex alone: speed of the head, same pushes | 95 % interval of the difference under zero |
| 8 | A person looks at 20 falls, numbers 1 to 20 of the test | no pose that a person cannot have, nothing that looks deflated |

Also reported, with no limit: the same test with the touch removed and with the inner ear removed, the time between hands and hips (in young adults 38 ms), and hands over 1,448 N.
Not in this test: a trip over a stopped foot. She does not walk yet, so she has no step in which a foot could be stopped. The first plan had it; it comes with walking.
The first plan also said "no joint beyond 80 % of its range" at the end. A knee or a hip that lies relaxed can be there, so the limit is 90 %, and the share beyond 80 % is reported.

**Two corrections of the rule, on the same day, before the long practice and before any final test.** Rule 6 now counts the whole fall. In one control step of a hard blow the sum is off by 7 % of her weight, because the program takes steps of 4 ms; over the whole fall it is
0.02 %, so no force comes from nothing. Rule 5 does not count a straight knee or a straight elbow: that is how a person lies.

## The skill of getting up

`d3/rise.rs`, practice and test `bin/rise3.rs`. One network moves her from lying to a squat. There the balance reflex takes over and stands up: measured, it does this from knee bends up to 90 to 100 degrees (hips at 0.61 to 0.68 m) with no learning. The senses are those of falling, and the places of her hands and feet. The hand-over needs both soles flat with her weight on them, and her mass centre over them.

She practises from five starts: a squat, one knee, hands and knees, sitting, and lying after one of her own falls. The poses are designed, but only as a start. The prices of falling stay on: head, hands, hips, joints, bones.

**First method: it did not work.** From these starts with no help she stood up only from squats that were already good enough (11 % after 20 minutes; all other starts 0 %).

**Second method: a lift that fades.** In practice only, somebody lifts her under the arms: a force straight up on the chest, at first up to 70 % of her weight. It becomes less when she succeeds and more when she fails, for each start apart. One trial in four has no help, and only these are counted as success. **In every test and on the page there is no lift.** A skill that needs a rest of it has not passed.

**The long run failed too: 0 of 300** (four seeds, 15 to 22 million steps). With a lift of at most 80 % of her weight nothing was learned; with 95 % she got up in 30 to 40 % of the trials from every start, but only with the lift. The reason was a fault in the starts, found by a look at the numbers of one trial: the "squat" was no squat. At time 0 she already tipped over at 0.86 m/s. The noise on the pose was too large and the tone too weak to carry the trunk. So the easy start, on which all others build, did not exist. Lesson: watch one trial from each start before a long run.
Now the pose is held firmly for 0.27 s, the holding tone then carries the same load, and a start that already falls is drawn again.

**A search for one way** (`bin/getup3.rs`: wanted poses at seven moments, no learning, no lift) shows what the body can do: from lying on the front to hands and feet in 3 s, and to kneeling with the trunk upright in 6.7 s. From there it did not find the way to standing: a plan with no senses cannot keep the balance.

**Test rule** (written on 24 December 2026, before any long practice): 200 new falls from any side, first case 9,800,000,000, one time, no lift. She stands within 15 s in 95 % or more. On the way: head faster than 1.73 m/s in under 1 %; a joint more than 1 degree past its end, or a bone more than 3 mm in the ground, each in at most 2 %; unexplained force over the whole way under 1 % of her weight in 99 %. A person looks at ways 1 to 10.

## Order of work

1. **Body** (no practice). The body is shared by all skills. So each change is a new version of the body, with its number in the file of the network, as with the soft ends (`d3/body.rs`). A skill keeps its version until its own
   tests pass on the new one, and nothing on the live page changes before that. The work: the limits of the joints, flesh at the seat, thighs, back and hands, overlaps, touch on the whole body, the foot that spins, "Faint". Then the networks for bin, dance and orchard run their tests again
   on this body. If one of them gets worse, that skill keeps the old body until it is practised again.
2. **Falling:** the teacher is today's designed reflex, corrected by step 1. She copies it first and then practises with prices for the head, the wrists, the hips, pain and joints near their end.
3. **Getting up:** practice starts near the end of the way (one foot down, one knee), then on hands and knees, then on the side, then from the poses in which her own falls end. Test: 200 falls from any side; she stands within 15 s in 95 %.
4. **Later:** the armchair. All contacts are general shapes with a hard or a soft surface, so a chair needs no new method.

## Time

One processor core works out about 60 seconds of falling in one second (measured: 60 trials of up to 6.5 s in 5.8 s). With her senses and her network this will be slower; the orchard practice ran at a fraction of that speed.
So the numbers for CI are estimates:

| | CI runs of up to 330 minutes, 3 seeds |
|---|---|
| Body | none; checks only, about 1 hour for the three networks |
| Falling | 2 to 4 runs |
| Getting up | 3 to 5 runs, one for each start of the way |

It can fail in two ways that I expect: she learns to stay stiff and hit hard because a stiff body has fewer joint faults, or she never finds the way from the back to the side. The prices and the starts part-way are there for this.
