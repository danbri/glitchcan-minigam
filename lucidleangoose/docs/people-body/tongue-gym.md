# Tongue gym: can speech movements grow by practice, as rummage did?

22 December 2026. The owner approved the study below on this day and asked for paired muscles, senses, 3D, breath, neck, nose, and a wet
against a dry mouth and voice. This page is the record of the build.

- Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/tonguegym/
- Code: [`lucidleangoose/tonguegym/`](../../tonguegym/) (Rust; practice, tests and page use the same source)

**State:** done, 22 December 2026. **Practice passed the pass rule.** It is much better than the script on unseen words. It is weak with a blocked jaw and a dry mouth,
and it fails when all changes come together. See [Results](#results).

## The body

This is a simulation for characters. It is not a medical model.

| Part | Model |
|---|---|
| Tongue | **3D soft body.** 132 nodes, 60 cells for the left half; the right half is its mirror image. 50 g. Each cell keeps its volume |
| Tongue muscles | 218 strands in the tissue along the fibre directions. A strand can only pull |
| Palate, back wall, teeth | Hard 3D surface. Contact gives a force and friction |
| Jaw | Hinge: one angle, with mass |
| Lips | Three numbers: upper height, lower height, protrusion |
| Hyoid bone with larynx | Two numbers: forward and up. The tongue root, the jaw openers and the strap muscles pull on it. Its height changes the tract length |
| Breath | Lung air and two pressures (below the glottis, in the mouth). Air leaves by the real openings of mouth and nose |
| Vocal folds | Gap and tension |
| Velum | Port area. The nose tube is not in the judged sound yet, so /m n/ are not possible yet |
| Water | One saliva value for the mouth and one water value for the vocal folds |

**Muscle pairs** (22 muscles): back genioglossus and hyoglossus; styloglossus and front genioglossus; superior and inferior longitudinal; transverse
and vertical; jaw closers and openers; lip closer and openers; mylohyoid with geniohyoid and strap muscles; breath in and out; folds shut and open;
folds long and short; velum up and down. Each has an activation delay (15 ms up, 50 ms down). The first seven pairs also have a limit from length and speed.

**Sources.** Tissue stiffness, density, damping, hyoid springs and the relative strengths of the tongue muscles: Buchaillard, Perrier and Payan 2006
([arXiv physics/0701285](https://arxiv.org/abs/physics/0701285)). Activation times: Thelen 2003. **Chosen, without a source:** twice their
muscle strength factors, the shape of the palate and tongue, jaw inertia, all lip values, the masses of hyoid, folds and velum, the wetness values.

**Reflexes** (all controllers have them): tone and a stretch reflex about the neutral shape, and quiet breathing. When a word is due, the breath
reflex stops breathing in and holds 8 cm of water below the glottis, and the folds and the velum shut. The controller adds drive to all 22 muscles at 100 Hz.

**Wet and dry.** A usual film slides and hardly pulls. A partly dry one rubs and sticks, up to a limit of 0.43 N at each contact node, so a release is later.
A quite dry one rubs and does not stick. A flooded one slides and pulls a little. These values are chosen. Air through the mouth dries it, air through the nose
dries less, and saliva flows in slowly. A swallow is a short action between words, not a skill: it shuts the airway for 0.7 s, clears a flooded mouth and spreads
what a dry mouth has. Lip licking is not built. Dry folds need more pressure to start the voice. According to PubMed, a double-blind test with 12 speakers found
that voice effort and threshold pressure rise when hydration falls, mostly at high pitch ([DOI](https://doi.org/10.1044/jshr.3705.1001)). The size of the
effect here (up to 80% more pressure), and the rougher and breathier voice, are chosen.

## Sound

The shape gives 31 cross-section areas, then teeth and lips, then 44 equal tube sections with the solved length. The judge uses a Rust port of the closed-form tube
response of `geckopeach/src/transfer.js` (commit `6d503066`). On 40 random tubes the port differs by 0.06 Hz on average and 0.2 Hz at most.

The page and the clips use geckopeach's own `VoiceCore` (`geckopeach/src/tract-core.js`), imported and not changed. It gets the solved areas, the length, the pressure,
the fold gap and the velum. Geckopeach has sections of fixed length, so another tract length is another playing speed with the pitch corrected.

## Reach, before any practice

Constant drive, held for 0.45 s, found by search. All eight vowels are inside the tolerance (10% for F1 and F2, 14% for F3). /b d g/ shut
from every vowel. No target moved. The geometry changed before this passed: a longer lower throat and longer lips, a softer arch at the soft palate, and doubled
tongue muscle strength. The full table is in [tongue-gym/reach.md](tongue-gym/reach.md).
The table is from before the last correction of the lip contact. A new search after it also reached all eight vowels (largest error 1.2%) and shut all stops.

| vowel | target F1, F2, F3 (Hz) | reached | largest error | jaw (rad) | lip area (cm2) | greatest activation |
|---|---|---|---:|---:|---:|---:|
| IY | 343 2323 3005 | 340 2309 2991 | 0.9% | 0.02 | 5.8 | 0.43 |
| IH | 429 2034 2687 | 429 2037 2667 | 0.8% | 0.05 | 5.2 | 0.30 |
| EH | 588 1803 2604 | 588 1797 2610 | 0.3% | 0.07 | 7.5 | 0.35 |
| AE | 591 1930 2595 | 590 1926 2601 | 0.2% | 0.04 | 7.7 | 0.44 |
| AA | 756 1309 2535 | 755 1307 2530 | 0.2% | 0.23 | 5.6 | 0.11 |
| AO | 656 1023 2521 | 651 1028 2524 | 0.7% | 0.05 | 2.1 | 0.26 |
| UH | 469 1123 2435 | 464 1120 2445 | 1.0% | 0.02 | 1.6 | 0.23 |
| UW | 380 992 2355 | 383 994 2381 | 1.1% | 0.22 | 0.9 | 1.00 |

## Task and judge

Vowel - /b d g/ - vowel, eight vowels (American English men, Hillenbrand et al. 1995). A word is correct when all three parts are correct:

- Vowel: the mean F1, F2 and F3 in a window of 50 ms are inside the tolerance, with voice and a shut velum in the whole window.
- Stop: the tract is shut (0.05 cm² or less) at the correct place within 30 ms of the set time, for 20 to 120 ms, and is not shut elsewhere or at another time.

The same word comes three times in the same body. The body starts from rest each time. Between the attempts the controller keeps only one memory: the sum of the
errors of F1, F2 and F3 that it heard. Its own sound arrives 100 ms late. So a change from attempt 1 to attempt 3 can show slow learning by ear.

**Senses:** length, speed and load of each muscle; jaw angle and speed; eight touch zones; hyoid place, chest stretch, two pressures, two air flows, need for air, felt
dryness; own sound 100 ms late; the goal with its times.

**Script, the opponent.** It uses the same body and reflexes. Its targets are the best static postures from the reach search, for each vowel and for each stop beside each vowel. It
uses lead times, critically damped target filters as in Geckopeach, control of muscle length and speed, and a correction by ear through the measured slope of
the formants. Seventeen numbers are tuned on practice words. It does not use touch, load or the breath senses.

Tuning of the script: covariance search, 24 members, 128 new words in each generation, 90 minutes on four cores, from three seeds, each with its own postures. The best
mean on 400 fixed practice words is kept. This was done two times, because the lip contact was corrected after the first. On the corrected body the first set was
better (58.6% against 53.1%), so the first set is the opponent. Logs: [tongue-gym/](tongue-gym/).

**Practice:** PPO, a network of 112 senses, two layers of 128 and 22 drives. 60 minutes on four cores on GitHub CI for each of three seeds. No babble, no example from the
script. The reward has the three judged parts, a slope towards the closure, and small costs for effort and for a pitch or a pressure that is not normal.

## Pass rule, written before the final test

1. 1,000 unseen words for each set, the same words for each controller, three practised policies from three seeds. Measure: correct words, mean of the three attempts.
2. Practice passes when the mean of the three policies is at least 10 points better than the script on held-out vowel pairs, **and** at least 10 points better with
   the jaw blocked open or with a changed palate, each with a 95% interval without 0.
3. Hearing passes when, with a blocked jaw or a changed palate, the gain from attempt 1 to attempt 3 is larger with hearing than with hearing removed, with a 95%
   interval without 0.
4. If the difference is smaller than 10 points, the text must say that muscles and practice add little here.

Points 1 and 3 are more exact than in the design. The design did not say how one attempt could show adaptation. Sound that is 100 ms late cannot
correct the same vowel, so the test needs repeated attempts. Sets for faster timing, strength, a dry mouth, a flooded mouth and all changes together are
reported, but they are not in the rule.

## Results

Final test: 1,000 unseen words for each set, the same words for each controller, three attempts at each word. Numbers are correct words in percent.
Complete output: [tongue-gym/final-test.md](tongue-gym/final-test.md).

| set | practised (three seeds) | script | difference, 95% interval |
|---|---:|---:|---:|
| Practice words | 98.9 (97.7 99.2 99.7) | 55.6 | +43.3 ± 2.9 |
| **Held-out vowel pairs** | 99.0 (97.8 99.2 99.8) | 58.1 | **+40.9 ± 2.9** |
| Faster timing | 79.0 (85.3 62.9 88.9) | 27.1 | +51.9 ± 2.4 |
| Weaker or stronger muscles | 97.7 (97.2 96.7 99.1) | 51.5 | +46.2 ± 2.9 |
| **Changed palate** | 96.6 (93.9 97.0 99.0) | 51.7 | **+44.9 ± 2.8** |
| **Jaw blocked open** | 27.0 (28.7 26.0 26.2) | 10.1 | **+16.9 ± 2.1** |
| Dry | 46.4 (32.3 43.0 63.9) | 32.8 | +13.6 ± 3.7 |
| Flooded | 96.2 (95.2 95.3 98.0) | 61.1 | +35.1 ± 2.8 |
| All changes together | 1.9 (1.8 1.4 2.5) | 2.3 | -0.4 ± 0.9 |

With the reflexes only, no word is correct. The intervals are for the words, not for the seeds; three seeds are few.

**Pass rule: met.** Point 2: +40.9 on held-out pairs, and +44.9 (palate) and +16.9 (jaw). Point 3, the gain from attempt 1 to attempt 3:

| set | with hearing | hearing removed | difference |
|---|---:|---:|---:|
| Practice words | +1.0 | -1.9 | +2.9 ± 1.0 |
| Changed palate | +4.0 | -1.8 | +5.7 ± 1.3 |
| Jaw blocked open | +3.6 | -0.6 | +4.2 ± 0.9 |

So it adapts by ear, but only by a few points. With a blocked jaw it stays at 28.5% on the third attempt.

**Senses removed** (set to zero in the test), change of correct words in points:

| sense removed | practice words | changed palate | blocked jaw |
|---|---:|---:|---:|
| muscle length | -82.2 | -80.3 | -23.0 |
| muscle load | -75.5 | -74.3 | -19.3 |
| jaw | -48.0 | -48.9 | -17.5 |
| hearing | -31.9 | -30.4 | -19.8 |
| muscle speed | -24.2 | -25.3 | -9.5 |
| breath, pressure, hyoid, wetness | -16.8 | -21.1 | -3.3 |
| touch | -11.0 | -13.9 | -6.4 |

This shows what the learned network uses. It does not show what the skill needs: a network that practises without a sense can learn another way. That was not tested.

**What limits these claims**

- The script loses mostly at the stop (65% of the stops, 97% of first vowels). It drives to static postures, and it does not plan the movement on the body. A planner that does
  that can be much better. The result is "practice is better than this script", not "better than all planners".
- "Correct" means correct for our judge: three formants, the place and time of the closure, voice. No person has judged it.
- Three policies practised before the last correction of the lip contact. On the corrected body they win the same number of 300 words as before (284, 300, 299).

**Honesty check** (300 practice words, winning first attempts; worst of the three policies): overlap with the palate 0.03 cm in the middle case and 0.12 cm at worst; with the lower
teeth and mouth floor 0.02 cm at worst; lips 0.03 cm at worst; volume error 0.9% at worst; least volume of one cell 81%; forces that do not balance 5.4% of the outer forces at worst.
A tongue node moves at up to 216 cm/s for a moment. That is faster than usual speech and probably not human. 5,298 formants of winning words agree with `geckopeach/src/transfer.js`:
0.07 Hz mean and 0.2 Hz greatest difference. The script is less clean: 0.16 cm in the palate, 0.12 cm in the lower teeth, and one cell squeezed to 21% of its volume in one of its words.
About 1% of the script's words have such a cell.

**Faults in the physics that these checks found, now corrected**

- The tip jumped 2 mm into the lower teeth, because the wall was chosen before the step. Practice started again after the correction.
- Fast lips passed 1 cm through each other. This helped the script more (78 of 300 words) than practice (2 of 300). A final test that had started was stopped and not read,
  the contact was solved exactly, and the opponent was tuned again.

**Sound.** Clips of the page's sound, measured. "Heard peaks" come from linear prediction on the sound; the numbers in brackets come from the tube.

| word | judged correct | level in the closure, dB from the vowels | pitch asked | heard peaks at vowel 1 (tube F1 F2 F3) | heard peaks at vowel 2 (tube F1 F2 F3) |
|---|---|---:|---:|---|---|
| AA-d-IY | yes | -11 (90 ms) | 115 | 750 1330 2470 3020 (747 1331 2479) | 340 2300 3010 (351 2305 3021) |
| IY-g-AA | yes | -15 (100 ms) | 118 | 340 2320 3010 (333 2322 3014) | 760 1340 2490 3200 (756 1333 2501) |
| AA-b-AA | yes | -17 (100 ms) | 113 | 780 1300 2490 3060 (764 1295 2515) | 770 1300 2530 3150 (767 1295 2548) |
| UW-d-AE | yes | -8 (100 ms) | 122 | 360 1040 2410 3050 (357 1034 2429) | 590 1890 2590 3170 (580 1898 2630) |
| EH-g-AO | yes | -17 (90 ms) | 118 | 590 1770 2540 3170 (595 1768 2556) | 650 1040 2470 3260 (653 1034 2483) |
| AA-d-IY-dry | yes | -17 (100 ms) | 114 | 760 1360 2430 3060 (745 1346 2463) | 310 2250 2990 (342 2259 3029) |
| AA-d-IY-flooded | yes | -11 (100 ms) | 117 | 740 1310 2470 3030 (752 1313 2491) | 340 2290 2930 (355 2314 2987) |

The peaks agree within some percent. The closure is not silent: the voice goes on through the closed mouth, as in a voiced /b d g/. **The owner's ear has not judged
the sound**, and nor has any speech recogniser. Listen on the page, or in [clips](../studies/tonguegym/clips/). The clips use seed 3, the policy on the page.

**Not done**

- /m n/: the nose tube is not in the judged sound. Fricatives, /p t k/ and longer words are also not there.
- Lip licking, and different wetness in different parts of the mouth.
- Practice without a sense, practice with a dry mouth or a blocked jaw, and a planner that knows the body.
- A test on a real phone. The screenshots are from a headless browser.
- No claim about better geckopeach speech. Nothing here is connected to it.

# The design study, before the build

The text below is the study that the owner approved. Its body was 2D and smaller.

**Short answer then.** The method transfers. The analogy is weaker in two places: the outcome judge, and hearing as a sense.

## What Geckopeach has now

- Body: 11 numbers (four tract-shape modes, lip opening and length, tip place and degree, body place and degree, velum;
  `geckopeach/src/articulators.js:31`) that set about 43 tube areas.
- Drive: a rule planner sends targets at set times; each number follows a critically damped spring with a fixed speed (`:37-43`, `:152-163`).
- Missing: muscle, force, articulator mass, tongue volume, a jaw state, contact force (degrees are clamped at 0, `:164-173`), and all senses.
- Cost: 7.7 to 25.7 times real time on one core, by record.
- That movement between sounds matters most is **not proved**: the boundary frames that closed 88-102% of the loss gap (interim, 13 sentences) are
  also about 64% of the speech time. The physics audit says that the articulators are not too slow; releases are late, and the tongue body does
  not move for /t d n s z/.

## Where the analogy breaks

- Outcome: "core lifted" is clear and cheap. "Understood" is slow and noisy, and a policy can exploit a recogniser.
- Inversion: many tract shapes give similar spectra. Spectral distance alone is a bad reward (copy synthesis: closer match, worse speech).
- Body: a tongue is soft and keeps its volume. The rummage arm has rigid links.
- Time: a median sound lasts about 80 ms. Hearing is too late to correct the same sound, but helps over many attempts.
- Discovery: rummage must search. Speech knows its target, so a good script is a stronger opponent.

## Smallest experiment

- **Body:** side view. Jaw, tongue body (x, y), tongue tip (two values), lips; six antagonist pairs. Constant tongue area. Contact with palate,
  teeth and lips. Fixed voicing.
- **Task:** vowel - /b d g/ - vowel, eight vowels. Action at 100 Hz: muscle drive added to a posture reflex.
- **Senses:** position, speed, muscle load, touch, the goal sounds with times, and its own formants 100 ms late.
- **Judge:** F1-F3 inside a tolerance, closure at the correct place and time, low effort. No recogniser in the loop.
- **Unseen tests:** held-out vowel pairs, faster timing, changed muscle strength, changed palate, jaw blocked open.
- **Opponent:** the present planner's targets, tracked by a tuned controller on the same muscle body.
- **Pass rule, set before the run:** 1,000 cases per set, three seeds; at least 10 points better on held-out pairs and on blocked jaw or changed
  palate, 95% interval without 0. With hearing removed, adaptation must get worse. If it only ties, muscles and practice add nothing here.
- **Cost estimate:** 1-2 hours for one run, 5-10 hours with seeds and ablations, on 4 cores.

## Limits and conflicts

- Do not promise better Geckopeach speech from this. Do not edit `geckopeach/`; its session has work in progress.
- `docs/geckopeach-text-to-control-20261215.md`, section 14, says to wait for the results of the 21 December plan. The owner decides.

## Prior work

[Teaching Machines to Speak Using Articulatory Control](https://arxiv.org/abs/2510.05619) (2025; read through a page summary): PPO, six syllables, one
policy each. [Jaw muscle activation by reinforcement learning](https://doi.org/10.3389/fnhum.2020.00188) (Abdi et al. 2020).
[Partial compensation for a blocked jaw](https://doi.org/10.1121/1.412060) (McFarland and Baum 1995).
[DIVA model review](https://doi.org/10.1016/j.neuroimage.2009.10.023).
