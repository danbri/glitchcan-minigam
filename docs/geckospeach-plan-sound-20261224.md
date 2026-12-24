# Plan: the sound of the voice (2026-12-24)

**For the case that the listening test `which.html` says: our SOUND is the robot, also with human rhythm** (record on branch `wip/geckospeach-which`; K = its clips of the engine fitted to the recording).
[M] = measured in our records or today, [L] = other work, [I] = inferred. Nobody has listened to anything of this plan. `ear` is not used as a proof.

## 1. Answer

1. **First (b): a discriminator in the training of our present controls.** Engine, page and file size stay as they are.
2. **Exception: if K is clearly under the recording (result K2), first (a), section 5.** A better network cannot pass its own engine.
3. (c), a learned finish, only if (b) fails and the owner accepts a last step that is not physical. (d), speech of Kokoro, can feed (b) later; alone it does not change the training goal.

Reason: with free controls the engine comes near the recording, our networks do not [M]. The nearest published work, with 71 minutes of speech, lost 0.64 MOS without this part of the training [L].

## 2. Measured today

Rules, programs, tables: `geckopeach/research/natural-20261222/plansound/`. Eight sentences of bdl, recorded times and pitch, behind a phone loudspeaker filter. One part of the recording is replaced by ours; the number is the distance over chance.
"Level" = colour in 20 ms, dB. "Beat" = form of the loudness inside 20 ms. From 0.3 dB or 0.020 I call it damage (rule before the numbers; a simple model of an ear, not a listener). `u0` = network of one man.

| our part in the recording | level: fit, `u0`, man 3 | beat: fit, `u0`, man 3 |
|---|---|---|
| all | 0.50, 3.5, 5.0 | 0.032, 0.049, 0.061 |
| breath and change from period to period | 0.23, 0.37, 0.39 | 0.009, 0.012, 0.007 |
| phase of the harmonics | 0.36, 0.43, 0.47 | **0.051, 0.056, 0.068** |
| size of the harmonics | 0.55, **2.5, 3.7** | 0.012, 0.029, 0.035 |
| 10 ms on each side of a border of sounds | 0.39, **1.5, 1.6** | 0.026, 0.044, 0.044 |
| parts without voice | 0, 1.3, 1.7 | 0, 0.010, 0.013 |

- **The networks are 7 to 10 times farther away in level than the fit.** A part of this is only another way to say the sentence, and no fault; how much is not measured. Man 3 is also another voice.
- **The phase is damage in all our sounds, also in the best fit.** Breath and period change are small, so free noise bands are not the next work.
- The networks are not too still: quick movement 1.08 to 1.15 of the recording, but only in part the same movement (correlation 0.73 and 0.79, fit 0.94). My forecast (0.8) was wrong.
- The page is 0.4 dB farther away than its training copy (0.50, 0.08): a small fault of the copy stays.
- My first rule could not be used (shares over 100 %, `lack.py`); the table is from the second one (`damage.py`).
- Is the phase a limit of the engine or of the goal? A short fit runs (`shortfit.py`); its result comes here.

**Correction: two discriminators were tried** (`ctrl/README.md`): 1,000 steps, it won at once, worse; 3,000 steps, weaker, no gain (-1 +- 1). They saw mel bands in windows of 16 ms or more, so nothing inside a period of 8 ms; they got 1.3 and 4 hours of sound; only `ear` judged them. So the question is open.

## 3. Other work [L]

| source | values, speech, training | listeners |
|---|---|---|
| Liu 2024, arXiv 2409.02451 (read, without the last page): tongue and lip positions to speech, harmonics + noise | 0.4 to 9 million; 71 min of one man; about 226,000 steps of 32 s = 2,000 h of sound [my calculation] | 9 million: MOS 3.74, **without discriminator 3.10**, recording 3.91; its spectral error was better WITHOUT it. 0.4 million: only machine scores |
| Agrawal 2024, arXiv 2401.10460 (read in full): pulses, noise, free filter | 12 h of a man; 400,000 steps; one A100 | 4.33, recording 4.58 |
| HiFi-GAN, arXiv 2010.05646 (sections 2.4 to 4) | 0.9 to 14 million; 24 h | without the discriminator that sees periods: 4.10 to 2.28 |
| FARGAN, arXiv 2405.21069 (parts) | 0.8 million; 205 h | discriminators on the wave "quickly win" against engines that work in blocks; it uses spectrograms, windows 4 to 128 ms |
| LACE and NoLACE, arXiv 2307.06610 (parts), 2309.14521 (in full): small finish for coded speech | 0.3 million, 0.1 GFLOPS; 1.8 million, 0.6 GFLOPS; 165 h | both help; a discriminator made LACE worse, so only the large one has it |
| Kokoro (model card) | 82 million; a few hundred hours; 1,000 h of A100, about 1,000 dollars | 10 of 10 in our test. The card does not name a discriminator; its base StyleTTS 2 has them (arXiv 2306.07691, parts) |

The first two have a free filter and not a tube. So the method is proven, but not for our engine.

## 4. The options

| | can repair | how physical | on the phone | main risk |
|---|---|---|---|---|
| (a) pulse, borders, copy | the rest of the fit, not the 3 to 5 dB of the networks | fully (measured pulse shapes) | small cost | early gains came from short fits: 33 became 13 +- 6 (`attack/verdict.md`) |
| **(b) discriminator** | size, borders, sounds without voice; phase as far as the engine can | **as today**, it acts only through the controls | **no change** | it finds a mark of our engine that no control can remove, and wins |
| (c) finish, 10,000 to 300,000 values | in theory all | engine physical, last step not | about 0.1 GFLOPS; real time [I] | too small for a discriminator [L]; it hides faults |
| (d) speech of Kokoro | quantity, exact times | as today | no change | 39 for 28 minutes gave no gain with the present goal (`docs/geckopeach-naturalness-20261222.md`) |

Licence of (d): weights Apache-2.0. The card gives no rule for the sound that it makes, but a part of its own training sound came from closed voices of large companies; their terms were not read. The owner decides. Work on it: branch `wip/geckospeach-kokoro`.

## 5. First experiments

**If K is not clearly under the recording: (b).**
- Network of man 3 (0.3 million values, 181 minutes, four speakers) from its present weights. Two arms, same steps, seed and crops: control = loss of today; D = the same + six small networks on log spectra, windows 4 to 128 ms, 0.1 million values, least squares + matching of features, rate 1/100 of the main network (as Liu). Both sounds get the same band and noise floor, so that there is no easy mark.
- **Night 1, these 4 cores, no money:** 20,000 steps of 4.8 s for each arm = 27 h of sound. One step: 1.3 s (`signal/README.md`) + 1.4 s of CPU for D [M, `disctime.py`], so 8 to 15 h on a free machine [estimate]. It tests the program and the stop rules; it is 1/75 of Liu.
- **Then a rented GPU:** 500 h of sound, two arms, two seeds: 7 to 20 h at 100 to 300 s of sound for each second (estimate of our plan of 23 December, never measured). **2 to 18 dollars** at 0.34 to 0.89 for an hour (RTX 4090, RunPod, web search today, not the live page). Measure the speed in the first 15 minutes. The owner must agree.
- Before listening (`damage.py`, set V): borders and beat 20 % under the control = as wanted; a larger level alone is no fault (Liu); more than 1 point more wrong words = fault.
- **Listening test that decides:** phone, five answers of `real.html`, 12 clips, 2 for each kind, new sentences, recorded times and pitch: recording, Kokoro, man 3 of today, control, D, K. **D 3 points or more over the control and over today:** go on to 2,000 h, then from text. **D 8 or more, no clip under 3:** candidate for the homepage. **Under 3 points:** failed at this size.
- **Stop:** the discriminators are right in over 95 % for 2,000 steps, also after one lower rate; or 50 dollars are used; or the test fails at 500 h and at 2,000 h. Then the owner chooses (c) or (d).

**If K is clearly under it: (a),** 1 to 2 days on these cores, no money, no network.
1. Ask the ear first: recording with our phase, recording with our borders, recording cut and added again (control), fit; two clips each. A part 3 points or more under the control is the work. If there is none, stop (a).
2. Fit with a goal that hears inside the period (`shortfit.py`), then with measured pulse shapes in time; 8 new sentences, until the gain stops.
3. Stop if the beat damage of the phase does not fall by half. If it falls, ask the ear about K again, then (b).

## 6. Not known

If this ear model agrees with the owner; if 27 or 500 h are enough; the speed on a GPU (`diff/scripts/model_xla.py` is the form for it, never run on one). One man, eight sentences, one fit for each.
