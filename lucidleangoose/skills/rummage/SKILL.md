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
- **Human limits belong in the body, before long practice.** Limits for each hinge alone let the shoulder reach impossible combinations. Use a reach cone, a turn
  range that depends on the arm direction, a soft zone before each stop, and contact of her own parts (`d3/human.rs`; measure with `human3`). The step cost rose
  1 to 22 %. A network from the old body won as often in the new one without practice.
- **A reflex must know the strength that she has.** It asked for torque as if strength were 1, so weak bodies fell while they only stood (`weak3`).
- **After a fall:** a designed protective reflex and low tone (`d3/fall.rs`), not strength 0.02. Check bin contact and hand height with `fall3`.
- **Thin walls:** keep the side of the contact from the step before, or a heavy part goes through.
- **Run `honest3` and `deep3` before the long run, not after it.** Our network learned to jab the bin floor with 100 N because nothing cost it.
- **Skin:** spread the turn of an arm along the arm (`docs/studies/rummage/twist.js`).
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

## Body state between rest and danger (measured 2026-12-22)

Record: `docs/people-body/state.md`. Code: `mood.rs`. Checks: `state3` (state off is identical, causes, a ball from the side), `move3` (movement path).

- A new state in the body: `None` skips the code, and new inputs start with zero weight. Then `same3` and `state3 … same` prove that the old skill did not change.
- Numbers chosen by hand on some bins prove nothing on those bins. Write the limits, commit, then run one time on new bins. Do this again after each change of the code.
- An alarm must not come from her own movement or from noise: count a cause only when two images in a row show it, and discount movement when her head travels.
  The page showed this fault; the averages of the test did not. Look at the live display too.
- To change muscle tone or reflex gains at rest does not save effort. A network that practised in one state meets the change as a disturbance, and the trial gets longer.
  90 minutes of practice with a random state (`STATE=1 train3`, effort costs more at rest) repaired this in 3 of 3 seeds; the same time without the state in 0 of 3.
- A test object must be in her field. She looks almost straight down into the bin, so a ball at chest height in front of her is not seen.
- More pixels (1056, 1920) gave 1.1 and 1.4 points after equal lesson time, less than the limit of 2. The code has them as `--features sharp2`, `sharp4`.
- In a workflow with `set -e`, a test that ends with an error for a failed claim also stops the job. Add `|| true` and read the text.

## Other bodies (twelve adults)

Record: `docs/people-body/twelve-people.md`. Parameters to model: `rummage/src/d3/people.rs`.

- Do not scale gains for a new body. Run the solver in the units of the body (length unit = size, mass unit = mass / 74 kg, gravity the same, time unit =
  square root of the size), and convert only the case (bin, objects, pushes) in `Sim::new`. All constants, reflex gains, fall limits and sense scales then hold. All twelve
  bodies stood and stepped with no new tuning.
- A state that goes to a page is in body units: multiply lengths by `len` (scale one Three.js group), forces by `mass`, and play time with `sqrt(len)`.
- `same3 <policy>` prints a fingerprint of Ana's motion. Run it before and after each change that must not touch her (1.5 s).
- `same3` prints three parts. A change of the practice set changes only the middle one; the first and last must stay.
- `STEPS=1` turns on the step reflex and its fall rule in every test program; practice (`Set::Wide`) always has it. `STEPS=0` turns it off everywhere.
- `TOLD=1 script3 …` tunes the script that is told the rim (`Script::aided`, `BEST_TOLD`): a teacher and a measure of the body, never the opponent.
- A practised network learns the length of the arm. With an arm 23 mm longer it lost half of its wins; size, mass and width cost little. `people3 why` shows which difference costs the wins.
- Scale the drives of the network with strength against own load (`Dim::ease`), or a strong body overshoots.
- The two meshes have different hands: M is curled, with the thumb at the inner side. Each mesh has its own places in `HANDS` (`docs/studies/rummage/figure.js`); with the F places the M thumb tears.
- `dressSource` mirrors some heads and leaves their triangles the wrong way round. `shape` in `figure.js` turns them, or a two-sided material makes those faces dark.
- A body that fails: run the usual script and the script that is told the rim (`people3 rims`) on the same bins. The usual script has the same blind spot as the network, so "the script falls too" does not clear the controller. Told the rim, Anya falls in 5 to 7 % and not in 17 to 52 %, and Ian wins more at a higher bin.
- **One network for many bodies is enough.** 4 hours of practice on all twelve, from Ana's network, with more trials for the weakest bodies and no size input, gave 89 to 98 % for each person (before: 20 to 92 %), and Ana did not get worse. Do this before you think of one network for each person.
- `people3 rims | why | ends` give wins against rim height, one body difference at a time, and the forces on the bin before a fall. Compare rims in units of the body (rim / `len`), not in metres.
- The rummaging task has no step reflex (`sim.stepper` is None). A forearm that rests on a high rim pushes a small person back slowly until the fall rule ends the trial. With `Stepper::new(STEP)` most of these falls go away and the wins stay equal.

## Dance to live sound (Ana, `d3/{ears,pulse,band,dance}.rs`; measured 2026-12-22)

Record, pass rule and numbers: `docs/people-body/dance.md`. Page: `docs/studies/dance/`, wasm from `rummage/dance-page`. Programs: `pulse3`, `dance3`, `danceexam3`, `dancetakes3`.

- **Print the size of the motion in cm and degrees from the first trial.** The first network scored well in time and was almost still. Print what the judge asks for at the usual input too: ours asked for half of the full size.
- **The balance reflex fights a dance.** Muscle drives alone moved the pelvis 1 cm. Two outputs that move the set point of the reflex (`Sim::wish`) gave 3 cm and a weight shift.
- **State a time tolerance in milliseconds, not as a part of the cycle.** A tolerance in phase let slow motions be 100 ms off, and each part of the body took its own delay.
- **Test with a measure that does not come from the judge** (order of the turning points). It showed the loose timing; the judge did not.
- **Check that a target can be heard.** The hidden arrangement level of the generator had a correlation of 0.05 to 0.2 with the ears.
- **Costs of comfort and effort make the motion a little smaller, not still,** when they are about 10 % of the points. They do not stop an arm that is held out: that needs little force. Cost the time.
- **Automatic clicks are no test of a drum pad.** The software renderer delays them. `dance-page/pad.cjs` makes the taps inside the page and prints their true intervals.
- **A judge that pays only for motion gives a hunch.** The reflex stood upright; the network bent the trunk 18 degrees. Pay for the mean posture over two seconds (`Dancer::posture`), so that a dip on the beat stays free. Measure with `posture3`.
- **A hard time limit kills a small motion.** No points beyond 55 ms and loose motion that costs took the bounce from 3 cm to 0.6 cm. Points that rise smoothly with size and time brought it back. Keep the strict limit in the test.
- **Check that a liking changes the pay.** With pay `w * size / (w * wanted)` the liking `w` cancels out. After the correction the styles still looked alike (0.58, rule above 1), in runs that began from the network before.
- **One session, one folder of scripts.** Agents share the scratchpad; another agent overwrote `land.sh`. Keep yours in a folder of your own.

### Music for her (`d3/{synth,book,tune}.rs`, `tune-page/`; measured 2026-12-23)
- **Before you practise a skill, count the points of a script that has the skill** (`examples/points.rs`). Four stages gave no steps with a groove, because a stepping dancer got 4 points a second and a standing one 11: a price for bent knees, made for standing, ate the pay for steps.
- **Test with the music that people hear.** A network fell in 0.75 % of the dances with the practice band and in 7 % of the songs of the app. Each table has a column for the music of the app (`Maker::Song`), and half of the practice uses it (`SONGS=0.5`).
- **Falls are rare, so count many.** With 2 falls in 60 songs the true rate can be 0.4 to 12 %. Use 240 songs or more. The best of many networks on the same songs looks better than it is: confirm it on songs that no choice has used, with the limit written before (`dance-check.sh`, parts 41 to 46).
- **Look from the side also.** From the front a dancer with real steps looked upright. From the side she looked half seated: knees at 38 degrees, hips behind the feet, the chest up to 18 degrees back. No table had these numbers, because nobody had asked for them.
- **Search your own rules first when a posture is wrong.** The posture cost allowed 14 degrees more bend of the knees in a dance with steps. It was put in for the first steps and stayed. It is removed. With that, a price for knees that do not come under 12 degrees in the last beat (`STRAIGHT`), a leg that gets longer slowly during practice (`LEG=0.855,0.877`) and a price for a chest that leans back (`BACKS`), the knees went from 38 to 25 degrees and the lean over 5 degrees from 19 to 1 % of the time. A fixed longer leg in the middle of a step did not do this and made falls.
- **Check that a switch acts.** Two rows of a table were identical to the last digit: the new limit was never reached. Equal numbers show a switch that does nothing, not a result.
- **A teacher for lessons must be a function of what the pupil feels.** Give the pupil the sense (count to eight), not the teacher a memory (`teach.rs`).
- **A fixed lead in beats is wrong.** The body needs a fixed time, so the lead grows with the tempo.
- **No samples is not silence.** A stopped audio context sends nothing: feed zeros, or the last sound stays in the ears.
- `band.rs` is the practice and test music: do not change it. The music that people hear is `tune.rs`, with its own `tune.wasm`, so `dance.wasm` and the exam stay bit-identical. Record: `docs/people-body/dance-music.md`.
- Low bass notes only between the kicks turn her beat by half a beat. Start the bass line with the kick, put the notes between the kicks one octave higher, and duck the bass. This also makes the groove clearer.
- Loud chords one sixteenth before the beat pull her by a quarter of a beat. Test with parts switched off (`SOLO=<mask> TRACE=<seed> tune3 beat 1 60 <style>`) before you blame an instrument.
- Balance instruments with `tune3 sounds`: level above 300 Hz is what a phone plays. Levels set by guess were 15 dB apart in one style.
- To stop sound, stop the blocks that already wait in the audio clock. `ctx.suspend()` alone keeps them, and the next start plays them on top of the new music.
- If her beat looks wrong on the page, first replay the song without a browser: `tune-page/heard.cjs` with the song number of the log. Then test the clocks with `clock.mjs`. Then compare the page with the replay, block by block. Do not blame the busy machine before that: here it only made a fault of the page visible.
- Read the state after each block of sound (`fetchState`), not the state after the last body step. A simulation that reads the state itself cannot show this fault.
- Give her ears the samples that the page makes. The messages of the tap come late by a time that changes.
- Sound that is made ahead must grow with the time between two pictures. A fixed number of blocks for each picture starves a slow page.
- A test in real time must compare times on the audio clock. On a busy machine the drawn state is late and shows errors that are not there.

## Hands with all joints (body 3)

Record: `docs/people-body/hands.md`. Build with `--features hands`; without it the code is body 2.

- Prove body 2 with `same3` against a clean build of `master` after each merge. Compare builds of the same commit.
- **Do not raise a limit after a failure.** Find the cause. The bar pressed 6.3 mm because the palm had the pad law of a finger tip.
- **A search score is not a result.** 13 numbers searched on 16 to 48 cases gave 29 to 38 % wins; new cases gave 2 to 18 %.
- Try each start network on the new body before a decision. `ana-eyes` won 22 %, the shared network 8 %.
- Put an object in a hand only when its place is free. A ball that starts inside a finger makes 640 N and stops the simulation.
- `hand3 change` tries each pose after each other pose. Single poses do not show these faults.
- Measure grip as the publication did. A round bar gives about a fifth less than a two-bar meter.
- A vector loop with a length that changes is slow unless it uses fixed blocks (`chunks_exact(8)`).
- **Test the hand with a fixed grip before you practise** (`grasp3`). Body 3 can hold the core: 17 to 19 of 20 new cases for 5 s. So its failed practice (0 % of 240 cases, both seeds) was not a hand that is too weak.
- The first practice paid 2 for a lift and took 4 for a drop. She stopped trying. Four corrections together stopped the fall, but no variant of seven came over its start (3 to 14 %, start 22 %). **Reward changes do not teach a grip that the start network does not have.** Write a teacher first. Two equal seeds differed by 13 points: 2 seeds of 20 minutes cannot rank variants.
- `floor3` shows if the digits meet the floor of the bin at the first grip. They do in body 2 also, so contact with the floor alone does not explain the failure.

## Pick an apple from a tree (`d3/orchard.rs`; measured 2026-12-23)

Record, pass rule and numbers: `docs/people-body/orchard-pick.md`. Programs: `pick3` (script), `lessons3` (copy the teacher), `tuneteach3` (tune the teacher), `pressed3` (where is the overlap), `exampick3` (test).

- **A cost larger than the pay makes her stop trying.** Let the costs grow with her success (`GROW=1`). A drop must cost no more than the lift paid (`FAIR=1`).
- **Practice from the bin network did not find the grip** (0 and 1 % wins; the script 42 %). She struck the apple down. Copy a teacher first, then practise. Price the speed of the hand at first touch (`STRIKE`).
- **The teacher may know more than the pupil.** Tell it the place of the apple; the pupil sees only with its own senses. Test the teacher through the drives of the network before the lessons (`lessons3 - - 0`).
- **Look at the postures of the teacher first; she copies them.** The script had the wrist beyond 80 % of its range for up to 41 % of the time. A torque that fades toward the end of the range, with a soft pull back, made this 0 % and lost no wins.
- Find the contact pair before you correct an overlap. It was the thumb against two fingers, a steady 58 N, and not the arm in the branch. A plain limit of the finger force cured the overlap but lost 40 % of the wins. What helped: use less force for the task (turn the apple off, do not pull), a firm grip only until the break, then a carry force.
- **Trace single losses before you tune.** The lighter grip lost apples because the test for "I have it" was how far the digits close. She opened a good grip. Judge a grip by the force on both sides.
- Start practice with late, noisy body senses (`INNER=1`). At the bin they came later and cost wins.
- `KNOCK=3` gave the cleanest bin network: 97 % of the wins under 3 mm. This was one seed, not proof of the value.
- The test programs add 100,000,000 to the first case for each set. Take a new first case far from the old ones (12.0e9 after 9.0e9), or two tests share seeds.
- **Use short CI stages** (`rummage/stage.sh`, 40 minutes). Results come only when the whole run ends; a run of 4 hours hides a failure for 4 hours.

## Skin and clothes of a moving mesh (2026-12-22)
- A lump at a joint is often a weight fault: measure sections along the limb in several poses (`scripts/arm-check.mjs`) before you change the shape. A bone with half of the turn repairs the lost width at a sharp bend.
- Paint is not a garment. A belt, a cuff and a hem need their own closed band with thickness. Hide the ragged edge of the source mesh in it.
- A change of the skin code has two readers: Three.js pages and WGSL in `src/engine/ana/`. Run `node scripts/check-ana-wgsl.mjs` and `scripts/ana-browser.mjs` each time. In WGSL, `a<b, c>d` in one argument list is read as a template: put the comparison in parentheses.
- `hand3 free` and `hand3 grip` give the sum of two bars only with `BARS=1`. Without it the value is about one half: do not compare the two.
- A seam line that no smoothing removes: first draw the normals and the wire mesh. Three repairs of Ana's shoulder failed because the smoothing used a wrong set of points (the new points go column by column: 13 of the shoulder cloth, 16 of the collar).
- `userData.part` (`docs/studies/rummage/parts.js`) says which garment a point is. Do not find a garment by its colour. The point order and count change with this file: bake nothing from them without its commit.
- A teacher for lessons must give one answer for one state. An integral in the teacher runs on while the pupil drives and spoils the labels. Test before each lesson run: `level3` compares the teacher with the same teacher started again on the pupil's states; near zero is the condition. Compute the holding force from the model (`holding` in `orchard.rs`) instead.
- To find why a copy is weak, replace one part of the pupil at a time by the teacher (`gap3`). A guess about the cause was wrong here.
- Compare a pupil with its own teacher, and look at each set. A mean over sets hid a weak copy.
- The body version is in the network file (`docs/people-body/soft-end.md`); BODY=soft or hard only in practice.
- The same fault has two forms. A teacher with a memory (a sum of old errors, a clock, a phase) gives two different answers for one state, and the pupil learns the middle of the two, which is good for neither. First it was the sum, which spoiled the reach; then the phase, which opened the digits. Make each part of the teacher depend on what is there now: force from the model, phase from the grip. Test with a second teacher that knows only the last second, not with a copy that keeps the phase.
- An apple that falls after it comes off was never held: log the force of each digit before the break (`slip3`) before you change the pull.
- **A price against a teacher as an anchor (practice 7, same starts and cases).** Both can hold a posture. A price holds only what it names: a high price for a round back gave straight knees and stiff legs. An anchor to the posture of the teacher gives back, hips and knees together, but it also copies what the teacher does badly: she lost 8 to 23 points on high apples, where the teacher wins 66 %. So look at the teacher in each set first, and take its advice only where it is better than the pupil.
- An advice for a rare moment needs a high weight to the end. The arm after a loss had a correct label at weight 0.1 to 0.3 and did not change.
- If trials follow each other without a new body, test them in a row too. She won less until the hand opened between two trials.
- She only learns what a trial contains. A trial that ends at the failure never shows her the time after it, so she stays in the failed pose for ever on the page. Let practice go on for some seconds after a win and after a loss, and measure the page's case (time goes on), not only the trial's. Check the teacher there too: "do nothing" is not a rest pose when a reflex carries the weight of the arm (`after3`).
- Joint angles that are all comfortable can still make an odd stance. Measure the whole body against vertical too (trunk lean, hips forward, upper arm from the side), in the first second as well as at the end, and look at the strips from the side and from the front. To find the cause, switch groups of drives off one by one (`lean3`, OFF=legs) and count wins and pose together.

## A network copies the faults of its teacher (2026-12-23)
- A spring with damping as the teacher of an arm can tremble: the muscles answer one control step (33 ms) late, and light joints (turn of the upper arm, elbow, wrist) then flip at each step. Keep the damping at 0.03 to 0.06 s times the pull, not 0.12.
- Still pictures and speeds of the whole body do not show a tremble. Measure for each joint how far its speed is from the mean of the steps before and after (`examples/still.rs`, line "tremble" of `dancefeat3`).
- When a learned body does not do what the points ask, look first at what moves (joint by joint, step by step) and only then change a price. Four times the price for stillness changed nothing, because the cause was in the lessons.
- Give a value itself and not only its share of another value. "21 % of the dance speed in a stop" looked as good as before, because the dance had become faster.

## A foot on its ball cannot turn the body (2026-12-24)
- With the heel up, the friction under the ball of the foot holds only about 20 N m about the vertical. If the hip of the standing leg turns the body with more, the foot spins 30 to 50 degrees and not the body. The next foot then comes down too near, both knees lock, and she falls 1 to 2 s later.
- So limit the turning moment of the standing hip to a share of what the friction holds now (`twist_held` in `step.rs`: load, friction and distance of the contacts from their middle). In the dance this took the falls from 17 to 1 of 504 with the same network. No price on falls had done it.
- The fault is in every reflex step, not only in the dance: after pushes of 12 to 60 N s the standing foot turns more than 30 degrees in about one quarter of the steps (`examples/spinpush.rs`). Expect it in falling well and in standing up.
- To find such a cause: read the last 1.7 s of each fall, guess what is unusual, then count that thing in ALL steps, also in the good ones (`examples/spin.rs`). Here 0.4 % of the steps had a spin, and a fall followed in 14 % of them, against 0.05 % of the others.

## Trials that repeat one case are one trial (2026-12-24)
- A page or a test that starts the same case again also repeats the noise of the senses. Ten losses are then one loss. Give each trial new noise before you say how often she wins, and before you compare causes: with one noise a wrong cause looked proved (`side3`).
- To find why one place fails, replace one part at a time from the same start, 100 trials with new noise each: the true place, the eyes, the fingers, the arm, the legs, the start pose. Then look at what the guilty part does at the first touch (`touch3`).
- Check a new tool against the page trial by trial. A small difference in the start (the apple put in place after a pause and not before it) changed 0 wins of 5 to 3.
- She does not keep the pose in which a trial begins. If the page goes on from one trial to the next, some of the practice must begin after some seconds of standing and after another trial.

## Falling well and getting up (`d3/{fall,falling,rise}.rs`; measured 2026-12-24)
Record and pass rules: `docs/people-body/fall-well.md`. Networks and tables: `docs/people-body/rummage/fall/`.
- **When the reflex starts matters more than its shape.** An alarm that feels 0.77 s before the end that the next step cannot save her more than halved the hard hits of the head, with the same designed reflex. The alarm learned from outcomes only: push, senses, did she fall. No price and no teacher.
- Set the limit of the alarm by the catches that it spoils, not only by the falls that it finds. At 0.98 it spoiled 1.3 % of the catches, at 0.99 0.4 %, with the same warning time.
- A price that starts at the limit of the test leaves her on the limit. The hips stayed at 5.0 % (limit 5 %) with a price from 4,000 N; with a price from 3,000 N they went to 0.9 %.
- Falling with prices alone needs about 13 to 30 million control steps (110 minutes on 4 cores). A try of 1 million steps says nothing about whether a method works.
- **Watch one trial from each start pose before a long run** (`rise3 watch none <way>`). A start pose that already falls (speed 0.86 m/s at time 0) cost a CI run of 110 minutes: the easy step, on which the others build, did not exist. Reject a start that does not rest, then look at which poses the rejection throws away: it can remove the very step that you need.
- Check each condition of a gate against the help that the practice gives. The hand-over wanted 80 % of her weight on the soles while the lift carried 70 % of it: no trial could succeed.
- The balance reflex stands up from a squat with knees up to 90 or 100 degrees. So getting up is only the way to there.
- A search of wanted poses with no senses (`getup3`) shows in minutes what the body can do: lying to kneeling. It cannot show standing, because a plan with no senses does not keep the balance.
- Numbers did not show a lower leg that stayed up in the air in half of the falls. The pictures did. Look, then count what you saw, then give it a price and a limit.
- Do not switch the muscles off at the end of a skill. The rest of the body leaned on what you switched off (53 % of the shoulders went to their end). She must practise the end too.
- Joint ends belong in the contact solver as rows, not as springs. A spring lets a blow push the joint far past its end.
- A rigid contact that acts while there is still a gap gives false blows. Compare the flesh of the body with a measured drop (`drop3`). Count the give of a sole as the sole, not as bone in the ground.
- Unexplained force in one control step of a hard blow can be some % only because the steps are 4 ms long. Sum it over the whole fall before you call it a fault, and change such a rule only before the final test, with the reason.

## Choosing and changing a network
- Choose by the mean of the walk of the weights, not by the last step, and by rows of new cases as the page plays them.
- A new body option must be bit-identical when it is off. Compare a trial with the old program step by step, and run the networks of the other skills on the new body before they change.
- A solver that did not converge lets a standing foot creep: 9 degrees after 30 apples. Test long rows, not only single trials.
- The learner cuts differences of chance that run away and counts them (`stray`), and leaves out steps that are not finite. If the count is not 0, look for the cause.
