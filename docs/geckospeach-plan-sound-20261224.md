# Plan: the sound of the voice (2026-12-24)

**Use it if the listening test `which.html` says: our SOUND is the robot, also with human rhythm** (record: branch `wip/geckospeach-which`; K = its clips of the engine fitted to the recording).
[M] measured by us, [L] other work, [I] inferred. Nobody has listened to anything of this plan. `ear` is not used as a proof.

## 1. Answer

1. **First (b): a discriminator in the training of our present controls.** Engine, page and file size stay.
2. **Exception: K is clearly under the recording (result K2). Then (a) first.** A network cannot pass its own engine.
3. (c) only if (b) fails and the owner accepts a last step that is not physical. (d) can feed (b) later; alone it does not change the training goal.

Reason: with free controls the engine comes near the recording, our networks do not [M]. The nearest published work, with 71 minutes of speech, falls from MOS 3.74 to 3.10 without a discriminator [L].

## 2. Measured today

Eight sentences of bdl, recorded times and pitch, behind a phone loudspeaker filter. One part of the recording is replaced by ours; the number is the distance over chance. Level = colour in 20 ms, dB; beat = form of the loudness inside 20 ms.
Damage = 0.3 dB or 0.020 and more (rule before the numbers; a simple model of an ear, not a listener). `u0` = network of one man. Files: `geckopeach/research/natural-20261222/plansound/`.

| our part in the recording | level: fit, `u0`, man 3 | beat: fit, `u0`, man 3 |
|---|---|---|
| all | 0.50, 3.5, 5.0 | 0.032, 0.049, 0.061 |
| breath, change from period to period | 0.23, 0.37, 0.39 | 0.009, 0.012, 0.007 |
| phase of the harmonics | 0.36, 0.43, 0.47 | **0.051, 0.056, 0.068** |
| size of the harmonics | 0.55, **2.5, 3.7** | 0.012, 0.029, 0.035 |
| 10 ms on each side of a border of sounds | 0.39, **1.5, 1.6** | 0.026, 0.044, 0.044 |
| parts without voice | 0, 1.3, 1.7 | 0, 0.010, 0.013 |

- **The networks are 7 to 10 times farther away in level than the fit.** A part of this is only another way to say the sentence, and man 3 is another voice; how much is not measured.
- **The phase is damage in all our sounds, and the engine is probably its limit.** A fit with a goal that hears inside the period took away only 10 to 16 % of it (`shortfit.txt`; 3 sentences of 4, the last run was stopped from outside). My forecast was 40 %. So a discriminator will not repair the phase; that needs a richer pulse.
- Breath is small here: free noise bands are not the next work. The page is 0.4 dB farther away than its training copy (0.50, 0.08).
- **Correction: two discriminators were tried** (`ctrl/README.md`): 1,000 steps, worse, it won at once; 3,000 steps, no gain (-1 +- 1). They saw mel bands in windows of 16 ms or more, got 1.3 and 4 hours of sound, and only `ear` judged them. So the question is open.

## 3. Other work [L]

| source, how much I read | values, speech, training | listeners |
|---|---|---|
| Liu 2024, arXiv 2409.02451, almost all: tongue and lip positions to speech | 9 million; 71 min of one man; 226,000 steps, 2,000 h of sound [my calculation] | MOS 3.74, without discriminator 3.10, recording 3.91 |
| Agrawal 2024, arXiv 2401.10460, full: pulses, noise, free filter | 12 h of a man; 400,000 steps; one A100 | 4.33, recording 4.58 |
| HiFi-GAN, arXiv 2010.05646, main part | 0.9 to 14 million; 24 h | without the discriminator for periods 4.10 falls to 2.28 |
| FARGAN, arXiv 2405.21069, parts | 0.8 million; 205 h | not used here. It warns: discriminators on the wave "quickly win" against engines that work in blocks |
| LACE, arXiv 2307.06610, parts; NoLACE, 2309.14521, full: finish for coded speech | 0.3 million, 0.1 GFLOPS; 1.8 million, 0.6 GFLOPS; 165 h | both help; a discriminator made LACE worse |
| Kokoro, model card | 82 million; 1,000 h of A100, about 1,000 dollars | 10 of 10 in our test. Its base StyleTTS 2 has discriminators (arXiv 2306.07691, parts); the card names none |

None of these has a tube. The method is proven, but not for our engine.

## 4. The options

| | can repair | how physical | on the phone | main risk |
|---|---|---|---|---|
| (a) pulse, borders, copy | phase, the rest of the fit; not the 3 to 5 dB of the networks | fully | small cost | early gains came from short fits: 33 became 13 (`attack/verdict.md`) |
| **(b) discriminator** | size, borders, sounds without voice | **as today**: it acts only through the controls | **no change** | it hears our phase, which no control can repair, and wins |
| (c) finish, 10,000 to 300,000 values | in theory all | the last step is not | 0.1 GFLOPS; real time [I] | too small for a discriminator [L]; hides faults |
| (d) speech of Kokoro | quantity, exact times | as today | no change | 39 for 28 minutes gave no gain with the present goal (`geckopeach-naturalness-20261222.md`) |

Licence of (d): weights Apache-2.0, no rule on the card for the sound that it makes. A part of its training sound came from closed voices of large companies; their terms were not read. The owner decides. Work: branch `wip/geckospeach-kokoro`.

## 5. First experiments

**(b), if K is not clearly under the recording**
- Man 3's network (0.3 million values, 181 minutes, four speakers) from its present weights. Arms with the same steps, seed and crops: control = loss of today; D = the same + six small networks on log spectra (windows 4 to 128 ms, together 0.1 million values, 1/100 of the main learning rate as in Liu). If D wins at once: D2, without the windows of 4 and 8 ms, which hear the phase. Both sounds get the same band and noise floor.
- **Night 1, 4 cores, no money:** 20,000 steps of 4.8 s for each arm = 27 h of sound. A step needs 1.3 s, and 1.4 s of CPU more for D [M, `disctime.py`]: 8 to 15 h on a free machine [estimate]. It tests the program and the stop rules; it is 1/75 of Liu.
- **Then a rented GPU:** 500 h of sound, two arms, two seeds: 7 to 20 h at 100 to 300 s of sound for each second (estimate of 23 December, never measured). **2 to 18 dollars** at 0.34 to 0.89 for an hour (RTX 4090, RunPod, web search today, not the live page). The owner must agree.
- Before listening (`damage.py`): size and borders 20 % under the control = as wanted. Over 1 point more wrong words = fault.
- **The listening test that decides:** phone, five answers, 12 clips, 2 for each kind, new sentences, recorded times and pitch: recording, Kokoro, man 3 of today, control, D, K. **D 3 points of 10 or more over control and today:** go on to 2,000 h with D only (the same price again). **D 8 or more, no clip under 3:** candidate for the homepage, then from text. **Else:** failed at this size.
- **Stop:** the discriminators are right in over 95 % for 2,000 steps, for D and D2; or 50 dollars are used; or the test fails at 500 h. Then (a) if K was not near person, else the owner chooses (c) or (d).

**(a), if K is clearly under it:** 1 to 2 days, these cores, no money, no network.
1. Ask the ear first: recording with our phase, with our borders, cut and added again (control), and the fit; two clips each. A part 3 points or more under the control is the work. If there is none, stop.
2. For the phase: fit measured pulse shapes in place of pure LF, with the goal that hears inside the period (`shortfit.py`); 8 new sentences, until the gain stops.
3. Stop if the beat damage of the phase does not fall by half. If it falls, ask the ear about K again, then (b).

## 6. Not known

If this ear model agrees with the owner; if 27 or 500 h are enough; the speed on a GPU (`diff/scripts/model_xla.py` never ran on one). One man, eight sentences, one fit each; one listener and two clips for a kind are a weak test.
