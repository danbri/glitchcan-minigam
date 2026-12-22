# Hands with all joints and tendons (body 3)

Status: 22 December 2026. The hands work on a bench and on a public page. The people at the bin still use body 2.

- Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/hands/
- Code: `rummage/src/d3/hand.rs` (bones, joints, tendons), `bench.rs`, `play.rs` (poses), `rummage/hands-bin` (WebAssembly), `src/bin/hand3.rs` (measures and tests).
- The Rust code is on the branch `wip/hands` until it goes to `master`.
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
| Bone lengths as shares of the length of the hand | Buchholz, Armstrong and Goldstein 1992, https://doi.org/10.1080/00140139208967812 (the numbers are from memory; check them against the paper) |
| Ranges of the finger joints | Mallon, Brown and Nunley 1991, https://doi.org/10.1016/s0363-5023(10)80155-8 |
| Directions and range of the thumb base | Cooney and others 1981, PubMed 7320028 (no DOI found) |
| Distances of the finger tendons from the joints | Lee and others 2015, https://doi.org/10.1371/journal.pone.0121712, tables 3 to 6 |
| Distances at the wrist and the long thumb muscles, largest forces | MyoHand model (MyoSuite 3.1.0, Apache 2.0, from the ARMS model), https://github.com/MyoHub/myo_sim |
| Short thumb muscles | near An 1983, https://doi.org/10.1016/0021-9290(83)90074-x, and Smutz 1998, https://doi.org/10.1016/s0021-9290(98)00043-8 |
| Fibre lengths | Lieber 1992, https://doi.org/10.1016/0363-5023(92)90444-t; Jacobson 1992, https://doi.org/10.1016/0363-5023(92)90446-v; Loren 1996, https://doi.org/10.1016/0021-9290(95)00055-0 |
| Passive tension of a muscle | Zajac 1989, all of the peak force at 60 % stretch |
| Mass of the hand | de Leva 1996, https://doi.org/10.1016/0021-9290(95)00178-6 |
| Strength of women and men by age | Dodds 2014, https://doi.org/10.1371/journal.pone.0113637 |
| Finger pulp: soft below 1 N, then stiff | Serina 1998, https://www.sciencedirect.com/science/article/abs/pii/S0021929098000670 (secondary text only) |

The medical papers were found through PubMed.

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

No muscle is active. Angles in degrees, Ana, the same in both hands within 0.02. In 4 s no angle moves more than 0.03.

| Posture | Wrist bend | Knuckles | Middle joints | End joints |
|---|---|---|---|---|
| Arm hangs | -11 | 39 to 44 | 46 to 47 | 19 to 23 |
| Elbow 90, forearm in the middle | -15 | 46 to 48 | 48 to 52 | 20 to 24 |
| Elbow 90, palm down | +4 | 37 to 44 | 39 to 40 | 12 to 14 |
| Elbow 90, palm up | -24 | 44 to 48 | 53 to 57 | 23 to 26 |

Published: the relaxed wrist is about 16 degrees back, the middle joint bends most, and the fingers bend more with the palm up (Lee and Jung 2014, https://doi.org/10.1080/10803548.2014.11077038). The model agrees. The posture itself is partly built in by the rest angles; the change with the forearm is a result.

With a wrist 55 degrees back the relaxed knuckles are at 69 and the middle joints at 68 degrees; with a wrist 55 degrees bent, at 10 and 13. Published for a passive hand: the knuckle changes by 65 degrees, the middle joint by 16 (McFarland 2023, https://doi.org/10.1109/TBME.2022.3217722). **Our middle joint moves too much.**

### Grip and pinch

| | Model | Published |
|---|---|---|
| Grip, bar of 48 mm, young man (Leon), wrist 35 back | 361 N | 402 (SD 131) in the experiment, 436 in the model of McFarland 2023 |
| Grip, woman of 31 (Ana) | 223 N | median 31 kg = 304 N (Dodds 2014) |
| Wrist straight, against 35 back (Leon) | -7 % | -41 % |
| Wrist 60 bent (Leon) | -44 % | -46 % |
| Share of index, middle, ring, little (Leon) | 23, 46, 19, 12 % | 23, 42, 23, 12 % |
| Pinch, thumb pad to index pad, plate of 16 mm | Ana 51 N, Leon 61 N | 51.9 (SD 20.4) N |

**Ana grips about a quarter too weakly**, and the grip falls too late when the wrist bends.

### Tests

`hand3 test` stops with an error if one fails. All pass for Ana and Leon: a relaxed falling hand never gains energy; no drift at rest (0.013 degrees in 6 s); with all muscles at full force no joint goes more than 3.3 degrees past its end; skin presses at most 4.9 mm into skin; a held bar gets forces that add to zero; the end joint follows the middle joint (1.0 degree for each degree); relaxed fingers follow the wrist. The deepest press of a bar in a full grip is 6.0 mm (Ana) and 6.3 mm (Leon). The first limit was 6 mm. We changed it to 7 mm after a repair of the pad force, because the pad law itself gives 6.3 mm at the largest force (321 N on the palm).

`cost3`: the force under the feet is 725.9 N for a weight of 725.9 N, with both bodies.

`hold`: a ball (60 g) does not slip in 4 s (0 mm) and a cup (250 g) slips 1 to 3 mm. Checked for Ana and Leon; the cup also turns by about 25 degrees when it becomes free.

### Picture against simulation

Both source meshes have new hands with finger bones. We measured each skin point that follows one finger bone against the contact shape of that bone: mean 0.6 mm (women) and 0.9 mm (men), largest 4.2 mm (thumb) and 5.4 mm (little finger). The measure is `gaps()` in `hands.js`; it leaves out the joints, the web and the thumb part next to the palm. So these are not the largest distances of all skin: at a bent joint the difference can be larger, and we did not measure it. At the bin (body 2) the picture has the same hands, but that simulation has only two fingers, so a visible finger can be about 8 mm from the simulated one.

### Cost

Standing, one thread, on a busy machine: body 2 about 6,800 to 9,200 steps each second, body 3 about 1,700 to 2,400. Body 3 is about 4 times slower. Real time needs 240.

## Tiredness

A tendon gets tired with the same function as the other muscles (`felt.rs`, `fatigue`). The page can switch it on. Measured for the deep flexor of the index finger at full effort: 95 % of the force is left after 5 s, 75 % after 30 s, 56 % after 60 s, 33 % after 120 s. In the fist pose (5 % activation) it loses 4 % in 120 s.
