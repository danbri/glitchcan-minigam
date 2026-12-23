# Hands with all joints and tendons (body 3)

Status: 23 December 2026. The hands work on a bench and on a public page. Ana at the bin still uses body 2: with body 3 she grips but does not yet lift often enough.

- Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/hands/
- Code: `rummage/src/d3/hand.rs` (bones, joints, tendons), `bench.rs`, `play.rs` (poses), `rummage/hands-bin` (WebAssembly), `src/bin/hand3.rs` (measures and tests).
- Only Ana is in use now. Owner, 22 December 2026: "Suspend all characters except Ana as they are lower quality". The data and results of the other eleven stay in the repository; no new tests of them.
- Picture: `docs/studies/hands/hand-skin.js`, `scripts/build-hand-skin.py`, `docs/studies/rummage/figure.js`.
- The wrist of body 2, measured: [hands/wrist-body2.md](hands/wrist-body2.md).

Owner, 22 December 2026: "I think also sensors on each finger, and a signal for when their limbs aren't in normal restong position. Maybe muscles tire? We need to get away from them having weird upside down wrist/hand poses. How accurate are they in terms of bones/muscles/joints? Fingers should be perfect."

## What the model has

| | Body 2 (at the bin) | Body 3 |
|---|---|---|
| Links, joint directions | 17, 31 | 49, 71 |
| Right hand | palm, two digits and a thumb with one hinge each | five digits |
| Left hand | one rigid piece with the forearm | the same as the right hand |
| Finger | one hinge | knuckle bend, knuckle side movement, middle joint, end joint |
| Thumb | one hinge | base in two directions, knuckle, end joint |
| Muscles of a hand | a pair for each hinge | 34 tendons that only pull |
| Touch | near part and tip of each digit, palm | 15 finger parts and the palm: pad side, back, sideways |

Body 3 is a build option: `cargo build --features hands`. Without it the code gives body 2, and the results of the present networks are the same bit for bit (`same3`).

## Sources

| What | Source |
|---|---|
| Bone lengths as shares of the length of the hand | Buchholz, Armstrong and Goldstein 1992, https://doi.org/10.1080/00140139208967812 (**not verified**: the table of the paper is not open to us. The finger bones agree with MyoHand within 0.01 of the hand length, but the ring middle bone is 0.165 against 0.147. Our two outer thumb bones are 0.251 and 0.196, MyoHand has 0.212 and 0.184) |
| Ranges of the finger joints | Mallon, Brown and Nunley 1991, https://doi.org/10.1016/s0363-5023(10)80155-8 |
| Directions and range of the thumb base | Cooney and others 1981, PubMed 7320028 (no DOI found) |
| Distances of the finger tendons from the joints | Lee and others 2015, https://doi.org/10.1371/journal.pone.0121712, tables 3 to 6 |
| Distances at the wrist and the long thumb muscles, largest forces | MyoHand model (MyoSuite 3.1.0, Apache 2.0, from the ARMS model), https://github.com/MyoHub/myo_sim |
| Wrist muscles: distances and forces | see "The wrist muscles" below |
| Short thumb muscles | near An 1983, https://doi.org/10.1016/0021-9290(83)90074-x, and Smutz 1998, https://doi.org/10.1016/s0021-9290(98)00043-8 |
| Fibre lengths | Lieber 1992, https://doi.org/10.1016/0363-5023(92)90444-t; Jacobson 1992, https://doi.org/10.1016/0363-5023(92)90446-v; Loren 1996, https://doi.org/10.1016/0021-9290(95)00055-0 |
| Passive tension of a muscle | Zajac 1989, all of the peak force at 60 % stretch |
| Mass of the hand | de Leva 1996, https://doi.org/10.1016/0021-9290(95)00178-6 |
| Strength of women and men by age | Dodds 2014, https://doi.org/10.1371/journal.pone.0113637 |
| Finger pulp: soft below 1 N, then stiff | Serina 1998, https://www.sciencedirect.com/science/article/abs/pii/S0021929098000670 (secondary text only) |

The medical papers were found through PubMed.

### The wrist muscles (corrected 23 December 2026)

Rule, set before the test: the value of MyoHand stays if it is within two standard deviations of the measurement of Garland 2018 (https://doi.org/10.1016/j.jbiomech.2017.12.024); if not, the measured value replaces it. No value was chosen to get a good grip.

| Muscle | Largest force | Distance, bend (minus is back) | Distance, side (minus is little finger side) |
|---|---:|---:|---:|
| Wrist flexor on the thumb side, with the palmaris | 509 N | 14.8 mm | 9.6 mm |
| Wrist flexor on the little finger side | 480 N | 11.3 mm | -10.4 mm |
| Two extensors on the thumb side, together | 589 N | -13.4 mm | 19.6 mm |
| Extensor on the little finger side | 193 N | -4.0 mm | -27.8 mm |
| Deep finger flexors | | 13.5 mm | |
| Superficial finger flexors | | 16.5 mm | |
| Finger extensors, index to little | | -15.4, -18.0, -17.2, -10.6 mm | |

The flexor distances grow when the wrist bends and get smaller when it goes back. Further sources: Horii 1993, https://doi.org/10.1016/0363-5023(93)90250-7; Loren 1996; Gonzalez 1997, https://doi.org/10.1016/s0021-9290(97)00015-8; Armstrong and Chaffin 1978, https://doi.org/10.1016/0021-9290(78)90004-0 (secondary text only).

Check against the strength of real wrists (Delp 1996, https://doi.org/10.1016/0021-9290(96)00029-2, men 7.1 to 12.2 N m): Leon back 17.8 N m, Ana back 11.8 and bend 24.2 N m. The model wrist is already stronger than the measured one, so we do not make the extensors stronger.

### Our choices, not measurements

- The direction of the thumb base (36 degrees to the side, 30 to the palm) and the turn of its near bone (30 degrees toward the fingers). In a person this turn grows when the thumb closes; here it is fixed.
- The soft ligaments of each joint: their stiffness and their rest angle. We put the rest angles near the published relaxed posture.
- The pad law: 1 N at 2 mm, 4 N at 3 mm, 200 N at 6 mm.
- The damping of tendons and joints, the roll of the finger axes, and the ligament between the two end joints (end joint at most 0.85 x middle joint + 14 degrees).

### What is reduced

- The small muscles between the fingers and the lumbricals are two groups for each finger. The extensor hood is a tendon with fixed distances; at the end joint its pull gets smaller when the middle joint bends.
- The two wrist extensors on the thumb side are one muscle, and the palmaris is part of the wrist flexor on the thumb side.
- The palm is one piece. In a person the ring and little finger bones of the palm move by some degrees.
- A tendon has no stretch of its own. Neighbour tendons do not pull on each other.
- Hand size scales with the length of the hand of each person, muscle force with age, sex and hand size.

## Results

`hand3 rest | grip | pinch | meet | hold | test [person]`.

### Relaxed hand

No muscle is active. Angles in degrees, Ana, the same in both hands within 0.02. In 4 s no angle moves more than 0.01.

| Posture | Wrist bend | Knuckles | Middle joints | End joints | Thumb: across, away, knuckle, end |
|---|---|---|---|---|---|
| Arm hangs | -11 | 28 to 38 | 29 to 40 | 12 to 13 | 18, -8, 8, 10 |
| Elbow 90, forearm in the middle | -16 | 34 to 42 | 31 to 41 | 13 to 15 | 18, -4, 9, 15 |
| Elbow 90, palm down | +5 | 27 to 41 | 27 to 40 | 8 to 11 | 18, -5, 1, 5 |
| Elbow 90, palm up | -27 | 33 to 41 | 34 to 42 | 15 to 17 | 18, -10, 13, 17 |

The index finger is the straightest and the little finger bends most. The thumb lies beside the index finger: from the middle of its tip to the middle joint of the index 27 mm (before: 41; the two parts touch at about 17). `hand3 thumb` measures it.

Published: the relaxed wrist is about 16 degrees back, the middle joint bends most, and the fingers bend more with the palm up (Lee and Jung 2014, https://doi.org/10.1080/10803548.2014.11077038). The model agrees. **The posture is a choice in part:** the rest angles of the soft ligaments (`HOME`) are set by us, so this is not a prediction.

When the wrist goes from 55 degrees back to 55 bent, relaxed fingers open. Published for a passive hand: the knuckle by 65 degrees, the middle joint by 16 (McFarland 2023, https://doi.org/10.1109/TBME.2022.3217722). Index of Ana: 42 and 14.

### Grip and pinch

We changed two things in the long finger flexors: the posture where the fibres have their best length (more open: knuckle 30, middle joint 35, end joint 15, wrist 20 back) and stiffer ligaments at the middle and end joints. Both are choices, made with the two measures above.

The grip in newtons, all closing muscles at full effort. "Two bars" is like the hand meter of the doctor (two bars of 22 mm, 48 mm across; the bar size is our choice). To measure it, set `BARS=1`; without it `hand3 free` gives one round bar, about half.

| Ana, two bars. Wrist (minus is back) | -60 | -35 | -15 | 0 | +30 | +60 |
|---|---:|---:|---:|---:|---:|---:|
| Wrist fixed | 248 | 227 | 211 | 199 | 133 | 47 |
| Wrist free, held by her own muscles | 288 | 235 | | 165 | 77 | 40 |

With the wrist free she holds it at -57, -34, +4, +33 and +63: **her own muscles now hold the wrist in a full grip** (before the correction of the distances: 72 N at -35). Leon, fixed, before the last change of the thumb: 409, 397, 346, 309, 216, 79.

| | Model | Published |
|---|---|---|
| Woman of 31 | 248 N at best | median 304 N (Dodds 2014) |
| Young man | 409 N at best | 402 (SD 131) in the experiment, 436 in the model of McFarland 2023 |
| Straight wrist against the best wrist | Ana -20 % (wrist free -43 %) | -41 % |
| Wrist 60 bent against the best | Ana -81 % (wrist free -86 %) | -46 % |
| Share of index, middle, ring, little (Ana, two bars) | 30, 38, 20, 11 % | 23, 42, 23, 12 % |
| Pinch, thumb pad to index pad | Ana 58 to 68 N at full effort | 51.9 (SD 20.4) N |

Still wrong:

- **Ana is 18 % below the middle woman.** Most of the earlier shortage came from the round bar: a round bar gives less than a meter. The rest is not explained.
- **A straight wrist costs half of what it should**, and a bent wrist costs too much. The best grip is flat between 35 and 60 back; a person has it at about 35. **The goal of a loss near 46 % at 60 bent is not met.** A longer change of fibre length for each degree of the wrist would be necessary; the published tendon distances do not give it in this model.
- **The extensor on the little finger side is the limit**: it works at 100 % in each full grip, the two on the thumb side at 20 to 50 %.

### The resting right hand of body 2

The solver of body 2 has two digits and a thumb, and the drawn fingers lie on them. That is right while she reaches, but in the push and the dance her right hand looked different from the left one. `matrices()` in [`figure.js`](../studies/rummage/figure.js) takes `use` from 0 to 1; the app gives 0 in all tasks without a grip, and `bin.js` raises it at the start of the reach.

**The line across the wrist** (24 December 2026). Hand and forearm come from two meshes. The hand has an extra point in the middle of each edge of the arm, and the normal of that point was up to 16.6 degrees from the edge, so the light broke in a line. [`wrist.js`](../../src/engine/ana/wrist.js) gives these points the normal of the edge and makes the normals of the skin smooth up to 20 mm from the border; no point moves. It is the last step of `clothes-fit.js`, because the file of the clothes replaces the normals of the forearm; a first try in `figure.js` had no effect for that reason. After a change here run `scripts/garments/mesh-file.mjs`. Test: `tests/wrist.test.js` (it fails with the old file).

**Grey smudges between the knuckles.** The picture of the hand has painted shade there, and the shader took 60 % of its colour out, so the shade became grey. Now such shade makes the skin redder: green and blue go down more than red.

The finger nails are form, not picture, since 23 December 2026: [`nails.js`](../../src/engine/ana/nails.js) gives the skin shader one plate for each digit in the straight hand (width and length in mm, half-moon, free edge, fold). The picture of the hand had rough nails from a coarse map and none on the right thumb. The left hand is the mirror image. Each plate has a height limit, because the area of the little finger also touched the side of the ring finger; `tests/nails.test.js` looks for that.

A hanging thumb lies beside the index finger. Ours stood 20 to 29 mm away, and the hand looked as if it held a cup. The root of the thumb turns 9 degrees towards the finger now (`BESIDE` in [`hand-skin.js`](../studies/hands/hand-skin.js)), and the gap is 9 mm. Check: `node scripts/layers/hands-look.mjs out.png stand 420 back,palm,thumb`. The two hands differ by 1.0 mm on the average and 3.5 mm at most.

### Tests

`hand3 test` stops with an error if one fails. All pass: a relaxed falling hand never gains energy; no drift at rest; with all muscles at full force no joint goes far past its end; skin presses at most 5.0 mm into skin; a held bar gets forces that add to zero; the end joint follows the middle joint; relaxed fingers follow the wrist. The deepest press of a bar in a full grip is 5.3 mm for Ana (at most 5.5 for all twelve).

**The limit for the bar is 6 mm.** One time we raised it to 7 mm after a failure of 6.3 mm (Leon). That was wrong. The limit is 6 mm again. The cause was the palm: its thick skin and the ball of the thumb had the pad law of a finger tip. The palm is now three times as stiff.

`hand3 change`: 64 changes from each pose to each pose. The simulation must stay finite, no finger may press deeper than 6 mm, no force may be more than 150 N, and the ball or cup must stay. All pass. This test found a fault that could stop the page: the ball could start inside a finger (36 mm deep, 640 N). Now the hand opens first, and the object comes only when its place is free. For a short time a faster search for contacts made the press 7.7 mm in one change; we did not move the limit, we made the search wider and closed the hand slower.

`cost3`: the force under the feet is 725.9 N for a weight of 725.9 N, with both bodies.

`hand3 hold`: a ball (60 g) and a cup (250 g) slip less than 1 mm in 4 s. The cup turns by 2 degrees or less when it becomes free (before: 25).

### Picture against simulation

Both source meshes have new hands with finger bones. We measured each skin point that follows one finger bone against the contact shape of that bone: mean 0.6 mm (women) and 0.9 mm (men), largest for Ana 4.2 mm (thumb); for the men 6.2 mm. The measure is `gaps()` in `hands.js`; it leaves out the joints, the web and the thumb part next to the palm. So these are not the largest distances of all skin: at a bent joint the difference can be larger, and we did not measure it. At the bin (body 2) the picture has the same hands, but that simulation has only two fingers, so a visible finger can be about 8 mm from the simulated one.

### Cost

Time of one step, one thread, on a busy machine (`prof3`; middle values of 6 runs of each):

| | Objects at rest | Objects move |
|---|---:|---:|
| Body 2 | 120 us | 148 us |
| Body 3, both hands move | 307 us | 397 us |
| Body 3, left hand rigid and relaxed | 180 us | 222 us |

Before the work, body 3 was about 4 times slower than body 2. Now it is about 2.5 times slower with both hands and **about 1.5 times slower with a still left hand** (1.2 to 2.1 from run to run). The target was 2. In the bin task the left hand is still (`Sim::still`).

What made it faster: the left hand is out of the equations when it is still; finger pairs are looked for only when they are near; the contact rows use the real number of moving joints. The grip tests with and without these changes gave the same numbers. We did not need closed-form tendons or a lower rate for the ring and little finger.

## Ana at the bin with body 3

The present networks know one hinge for each digit. An adapter in `hand.rs` lets them see and drive body 3 as body 2: the bend joints of a digit are added with fixed shares, the second finger is the mean of middle, ring and little finger, and the palm is seen turned, because the real place where thumb and fingers meet lies further in front of the palm. We searched the 13 fixed numbers with Ana on 48 cases (2 searches of 40 minutes) and then measured on 80 other cases.

| Start network, Ana, step 0 | Wins | Gripped one time or more | Falls |
|---|---:|---:|---:|
| Body 2, `people-policy.bin` | 100 % | 100 % | 0 % |
| Body 3 before the wrist correction, `ana-eyes.pi` | **22 %** | 86 % | 0 % |
| Final body 3 (corrected wrist and rest angles), `ana-eyes.pi`, same adapter, 240 new cases | 13 % | 57 % | 0 % |
| Final body 3, `ana-eyes.pi`, adapter of a new search of 45 minutes, 160 new cases | 8 % | 45 % | 0 % |
| Body 3, `ana-state.pi` | 15 % | 71 % | 0 % |
| Body 3, `people-policy.bin` | 8 to 10 % | 54 to 61 % | 0 % |
| Body 3, `ana-start.pi` | 6 % | 38 % | 0 % |

The corrected wrist makes the start worse, not better: `ana-eyes` learned with the old balance of the wrist muscles. A new search of the adapter won on its search cases and lost on new ones, so the adapter did not change. Practice must do the rest.

The search numbers were too good: 29 % and 38 % on the search cases became 2 % and 18 % on new cases. Use only new cases for a decision. The script of body 2 does not grip at all with body 3 (0 of 40), so it cannot be the teacher.

The numbers in this table that do not say "final body" are from 22 December, before the wrist correction.

The wrist gets no better by the new body alone (final body, 12 trials, `ana-eyes`, `wrist3`):

| Part | Joint | Median | Near the end | Far from rest |
|---|---|---:|---:|---:|
| Reach | wrist bend | -41 | 5 % | 93 % |
| Reach | wrist side bend | -18 | 28 % | 83 % |
| Hold | wrist bend | -46 | 16 % | 100 % |
| Hold | wrist side bend | -19 | 59 % | 80 % |

The palm never faces up more than a little (0 %; body 2, all persons: 16 to 19 %). The wrist is more bent back than with body 2, because the adapter turns the palm by 23 degrees. Practice with the cost of the pose must correct this.

### Plan to move the practice

The long practice of body 2 cannot simply continue on body 3. It needs a new practice from `ana-eyes`, not a start from nothing: she stands, finds the core and grips it; the lift is what she must learn.

1. Build `train3` with `--features hands`. It works: a 3-minute test ran, and the starts part-way work (`pose.rs`). With 1 thread on the busy machine it made 0.05 million steps in 3.4 minutes, with 16 % wins in the practice mix.
2. Practise Ana only, on CI, from `ana-eyes`, first 90 minutes with two seeds. One step costs about 1.5 times body 2. Continue only if the wins on 80 new cases go above 50 %; if not, look at the lift first (slip of the core between the pads).
3. Then give weights to the new senses. **This part is not built:** the sense blocks for each finger joint and pad, and the separate drives for each digit, are agreed but the network does not have them. The adapter gives only the sums.
4. Pain on a soft pad counts the force and not the depth, because a soft pad gives way more. This is in `task.rs`.
5. Go to body 3 on the page when Ana wins as often as with body 2 (exam) and `wrist3` shows less time near the end of the side bend.
## Tiredness

A tendon gets tired with the same function as the other muscles (`felt.rs`, `fatigue`). The page can switch it on. Measured for the deep flexor of the index finger at full effort: 95 % of the force is left after 5 s, 75 % after 30 s, 56 % after 60 s, 33 % after 120 s. In the fist pose (5 % activation) it loses 4 % in 120 s.
