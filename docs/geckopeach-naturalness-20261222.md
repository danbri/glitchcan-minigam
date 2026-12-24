# Geckopeach: the plan for a natural voice (2026-12-23)

The owner, 2026-12-22, after he heard the newest man: "Both sound like 1970s tech demos ... mostly comprehensible ... but appallingly non-natural, dalek foghorn."
This plan uses four studies of 2026-12-22 and 23 and the tests after them. It replaces the search with small knob changes.

**Numbers.** `ear` = the new measure `ear.py`, given here x 100: 0 = real recordings, 100 = our voices of today, +- 1 SE over sentences. [M] = measured here. [I] = inferred. [L] = literature.
**No person has listened to the new sounds yet.** `ear` agrees with the owner's words about the old versions; this does not prove that it agrees about the new ones.

**CORRECTED at 07:35 UTC on 2026-12-23 after an independent attack** (https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/attack/verdict.md): the gain of the new pulse was mostly an effect of short fits;
the gate of the first milestone was wrong; the forecast for more speech and some data numbers were wrong. The corrected text is below. Confirmed: the control values are the largest fault, the measure puts systems in the correct order, vowels stand still, prices, licences.

## 1. The answer in short

1. **The largest fault is that rules send wrong values to the mouth and the voice. The tube is not the largest fault.** The same tube with values fitted to a real man goes from 110 +- 5 to 56 +- 8 (ten sentences) [M]. The times and the pitch of the recording are not the reason: our rules at the recorded times have 113 +- 6.
2. **A better voice pulse gives a small gain, not a large one.** Paired gain of the pulse that is not only LF: 36 +- 5 with 250 steps (ten sentences), but 13 +- 6 with 750 steps (four new sentences) and 8 +- 13 with 2,250 steps (two sentences) [M]. It makes the fit faster. With enough steps the present pulse comes near the WORLD vocoder (0.27 against 0.25 on two sentences).
3. **So: train a small neural network that turns text into the controls, with gradients through the physical engine, on recordings of real people. Keep the tube and, for now, the pulse.**
4. **Not solved yet: new sentences.** A first network for the mouth copies the sentences of its training (63 +- 9 with 12 sentences, 64 to 75 with 48), but on four NEW sentences it has 168 +- 11 and **143 +- 9**. That is not better than a simple table (146)
   or our rules (143), and worse than the live man (109). The voice part was copied from the recording in all these tests [M]. It learned by heart: 48 sentences are about 2.4 minutes of speech, and nothing stopped the training in time.
   More speech is the obvious answer, but it is not proved. So the first milestone starts with a cheap test of exactly this.
5. **RL: we use none, and it is not the missing part.** We can calculate the gradient through the physics, and that is more direct (section 4).
6. **Money: zero for the first two milestones.** After that, about 10 to 50 US dollars of rented GPU time (estimate).

**To hear now (33 s):** https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/design/clips/what-a-better-source-can-do.mp3
Two sentences. For each: (1) our live man; (2) our tube and present pulse with fitted values; (3) our tube with the new pulse, its shape made by the rule of section 3, fitted; (4) the recording. Versions 2 and 3 are copies of one recording; they cannot speak new text.
Version 2 had 750 steps and version 3 only 250, so this file does not decide about the pulse. The better file has one sentence in six versions, in mixed order, with a real dalek effect as a control: https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/attack/clips/which-is-a-dalek.mp3

## 2. First milestone: "a new sentence" (4 to 6 days, no money)

**What the owner gets:** one file of 40 s at most. Four sentences that the network never saw. For each: the live man, the new man, the recording.

**What makes the sound:** the network gives the mouth AND the voice (pulse level, pulse shape, breath, hiss) from the phones. Only the pitch and the phone times come from the recording. The file must say this.

**Step A (corrected).** All network tests until now copied the voice part from the recording of the test sentence. The planner with the same help has 143 on the four test sentences, the 48-sentence network 143 +- 9, simple tables 146 and 150.
A run with 192 sentences goes on (four test sentences, so it shows only a direction). The next test is stricter: the network gives the mouth AND the source, and nothing but pitch and phone times comes from the recording. Then no value of a test sentence is fitted, and a test on many sentences is cheap.

| result on at least 20 new sentences, paired against our planner at the same pitch and times | then |
|---|---|
| 85 or less, and at least 25 better than the planner | step B |
| no better than the planner | **STOP** the larger training. Change the network or the loss first |
| between | more speech: 7 speakers, or a free TTS voice as an unlimited teacher (idea, not tested) |

The earlier forecast (118, 105, 88 for more speech) is withdrawn: the two networks had different size and different numbers of passes.

**Step B, 3 to 5 days:**

| work | gate |
|---|---|
| Give the network the source as an output: values at 100 Hz, not one value for a phone. Align the 1,131 ARCTIC sentences of `bdl` (0.85 hours with silence; about 880 sentences and 0.64 hours are usable with the present limit of 3.4 s); put 40 aside for the test and 40 for choices | the 12-sentence test again, now with NO value copied from the recording: 75 or less |
| Train on about 800 sentences, two settings. A step on one sentence takes 0.26 s on a free machine and 0.33 s or more with two runs [M], so 60,000 steps are 4 to 6 hours for one run | the loss on the 40 choice sentences still falls |
| Render through the time-domain tract of the live engine, not only through the copy. Today this step costs +16 +- 2 [M]. Find the cause of the 13 dB fault at /s/ | cost of the step under 10 |
| Test once on the 40 sentences; make the file | see below |

**The gate (corrected).** One mean of 70 is not a safe limit: a real man through a 30 Hz ring modulator, which is the classic dalek effect, scores 63 to 80, and a real man at constant pitch 46 to 67 [M]. Also, the best COPY through the live tract has 72 +- 7, so 70 for new sentences was higher than any result that we have.
- **Necessary: the owner hears no dalek.**
- Mean `ear` 85 or less through the live tract, on 40 unseen sentences, paired against the planner and against WORLD.
- Each of the four parts must be better than in the live man, not only the mean. `fault7` and UTMOS22 must be better than for the ring modulator.
- `bdl` is in the reference of the measure. (Corrected 2026-12-23: the effect on his values is 5 points or less [M], not 10 to 20. `ear.py --ref nobdl` is the reference without him.)
- Word errors not more than 1 point over the live man.
- **STOP: no better than the planner** after one repair.

**My expectation is 70 to 110** [I, a judgement]. The attack gives the old limit of 70 clearly less than one chance in three. This is the largest risk of the plan, and we know the answer to step A after one day.

### State, 2026-12-23 12:20 to 2026-12-24 04:35 UTC

- **Step A: rule met.** The network gives mouth and source on 20 new sentences (T20): 81 +- 4 for the first network, 53 +- 4 for the largest one (`w574`), our planner 117, live man 105, WORLD copy 45. Pitch and phone times came from the recording. Record: `geckopeach/research/natural-20261222/ctrl/README.md`.
- **What helped** [M, 20 choice sentences]: 5,000 more steps -1 +- 1; the voice constants (finer equaliser, noise spectra, pulse shapes) -10 +- 3; the long sentences and 8,000 steps -8 +- 2. From 192 to 400 sentences there was almost no gain with the small form.
- **Live tract: done.** The live sound costs about 1 to 4 points against the training copy.
- **From text alone, in the browser code** ("man 2 (trial)", network `y574`, own timing and pitch): 50 +- 3 on 20 new texts, live man 111 +- 3; 0 of 257 words wrong for two recognisers. It is on the page: https://danbri.github.io/glitchcan-minigam/geckopeach/?voice=man2 . Record: `docs/geckopeach-netvoice-20261223.md`.
- **Independent check, 12:44 UTC** (`geckopeach/research/natural-20261222/check/README.md`): on 20 other new texts 56 +- 3, live man 109 +- 4, better in 20 of 20. Fewer word errors than the live man: not proven there (1.9 % and 3.8 %, difference 1.9 +- 1.5). No test sentence was in the training. The pitch uses a stored bank of movements measured in 574 training sentences, so "nothing comes from a recording" was too strong. The page loaded the trial code for all visitors (an old Safari would then have no voice): repaired, with the old Stop fault.
- **More speech helps, 14:07 UTC:** 8.5 to 27.8 minutes of the man, best form of the network: -10 +- 2 on T20 (`ctrl/README.md`). More steps on the same speech: no gain.
- **Decision on the reserve, 14:20 UTC (coordinator, before any use):** of the sentences after `bdl-b0148`, which nobody has heard or scored, **b0149 to b0450 are released for training**, for all speakers. **b0451 to b0539 stay sealed** for the final proof, for all speakers. Reason: the reserve was larger than a test needs, and more speech is the measured need. T20, V and all text sets stay out of the training, also through other speakers.
- **Attack on step A, 14:33 UTC** (`geckopeach/research/controller-20261223/attack2/verdict.md`). Confirmed: 53 +- 4 for `w574`, no leak from the recording, the live tract, the repaired hiss source, the gain from more speech. On 20 texts that are not from ARCTIC the gain is smaller: 72 +- 3 against 101 +- 4 of the live man (`w574`, old timing rules).
- **The gate has a hole:** recordings with a CONSTANT pitch, made by PSOLA in place of WORLD, get PASS (35 +- 4). So `ear` and the gate do not hear a monotone voice, and `ear` alone never proves "more natural". No PASS of the present gate counts for the milestone until it has a direct limit for the pitch movement.
- **A second family of measures disagrees:** DNSMOS puts the network 0.2 under the live man. It also puts the live man over the recording, so it cannot decide; roughness or noise in our voice is possible and must be measured.
- **New gate, 15:40 UTC** (`geckopeach/research/controller-20261223/measure2/README.md`, command `measure2/score2.py <folder> [--texts texts.json]`): the four old parts plus ten direct measures of pitch movement, regularity, roughness, phone lengths and vowel levels, with limits from 18 real speakers. Constant and half pitch and a 25 % ring modulator now FAIL. Known hole: half pitch by WORLD on `rms` passes when there is no recording of the same text. The older gate above is replaced. Three judges of another family were tested and rejected, so no machine gives a second opinion.
- **Man 2 in the new gate: FAIL, only by fault7** (0.88 +- 0.05, limit 0.86); all ten direct measures are inside the human range. In what it still differs from the same man: the fine sound of the voice; vowel levels too equal (spread 2.9 dB, person 4.9); phone lengths too near the table (0.33, person 0.39); voice 2 to 4 dB too regular; periods too even; pitch 15 % too slow.
- **Stops, 15:09 UTC** (`r3net/README.md`, on its wip branch): stops are the largest cause for each second of speech (13 % of the time, 13 of 57 points). The release rises 9 dB, in the recording 26 dB. A valve that opens in 1.5 ms repairs most of the rise; first scores show no gain in `ear`.
- **Numbers, 16:10 UTC:** all voices now say years, ordinals, dates, times, money, decimals, thousands, ranges and codes correctly (`geckopeach/src/numbers.js`, test `tools/number-test.mjs`). A text without a digit sounds the same by the bit.
- **Valve for the stops (`k6`), 15:45 UTC:** no gain (+1 +- 2 on V from text, words equal). The largest single loss was the light D in "steadily", closed too deeply. Next: a depth for each closure from its class (`k8`).
- **Stops repaired (`k8`), 17:55 UTC** (branch `wip/geckopeach-r3-net`, `r3net/README.md`; NOT live) [M, one training, one seed]: a depth for each closure, measured for its class. From text T20 33 against 41 of the page (-8.7 +- 1.6), 20 other new texts 41 against 51 (-10.5 +- 1.6), better in 18 of 20 on both. New gate from text: PASS (fault7 0.75, limit 0.86); with recorded times NOT SURE. Clicks of the release are still 4 to 12 dB too weak. Rejected: chance for each phone with a loss on single bands (`k9`, +85), clicks learned with a loss in dB (`k10`, +1.0 +- 1.4).
- **Variation, 18:56 UTC** (branch `wip/geckopeach-vary`, `vary/README.md`; NOT live) [M]: on T20 the spread of vowel levels goes from 2.9 to 3.6 dB (person 4.9), pitch movement 18.6 to 19.4 semitones/s (22.1), period change 0.52 to 0.57 % (0.69); phone lengths no gain; `ear` 41 against 42. The text explains 62 % of the vowel levels, 66 % of the lengths, 63 % of the syllable pitch, 27 % of the movement inside a syllable. A level control AFTER the network makes the sound worse, also with the true levels of the man; so the level is an input of the network. The agent changed its rule 9 after a result and says so; at recorded times the input is not proven to help (-0.8 +- 0.8).
- **More speech of the same man, 19:27 UTC** (branch `wip/geckopeach-more`): 39 against 28 minutes, two seeds: -1.2 +- 0.8, NOT SHOWN. **Another seed alone changes the score by up to 5.5 points. So a difference of 5 or less between two trainings with one seed is not a result**; this is also true for older lines of this list. `k8` has no second seed yet.
- **One network for four speakers** (branch `wip/geckopeach-r3-speakers`, `speakers/NET.md`; NOT live) [M, V from text, reference `none4`]: network `m2` bdl 32, rms 48, slt 37, clb 40; live woman 114, live man 111. The cause of the gain of bdl is not proven (7,500 more steps, one training). The women use the rhythm of the man.
  - Later, 2026-12-24 03:10 UTC [M]: two new voices between the speakers. **Man 3**: T20 33 +- 4, man 2 of the page 39 (-6.5 +- 2.1). **Woman 2**: T20 34 +- 4, live woman 112. Woman 2 is at the strict likeness limit; man 3 does not meet it. Listen: `geckopeach/research/natural-20261222/speakers/clips/man2-man3-livewoman-woman2.mp3`.
- **More speech of the same man, final:** -0.7 +- 0.5 (n = 40), no gain shown.
- **Join of `k8` and the variation, LIVE since 24 December, 00:42 UTC** as "man 2 (trial)" (`join2/README.md`, `join2chk/README.md`) [M]: T20 once 36.8 against 44.3 of the page before; gate PASS. The independent check refused the first form: only 153 of 240 yes/no questions rose. After the repair (227 of 240; the page before 240), on the 20 texts of the check, four seeds: **41.7 against 51.4, -9.7 +- 1.4, 20 of 20 lower**, words wrong 0.4 and 0.2 % against 0.8 %, gate PASS four times. These texts were used a second time after the repair, so they are not fresh. The variation itself is not proven on new texts (level spread by one of two measures, pitch speed under 2 SE). The level input gives almost nothing; the consonant pitch curves do most. No person has judged it and no phone was tested.
- **Man 3 and woman 2, LIVE as trials since 24 December, about 04:40 UTC** (`speakers/NET.md`; independent check `r3chk/README.md`) [M]: one network, two mixes of `bdl`, `rms`, `slt` and `clb`. On 20 fresh texts, used one time, four renders, reference `none4`: **man 3 36 against 46 of man 2 (-10.0 +- 2.5, 17 of 20 lower); woman 2 37 against 111 of the live woman (-73.9 +- 3.6, 20 of 20)**. Words wrong 1.0 to 1.7 % for all, no difference shown. Single clips: 0 % of man 3 and woman 2 pass as any of ten real speakers in three recognisers; **man 2 passes as `bdl` in 78, 99 and 91 %**. By the strict limit on means, man 3 is still too near to `bdl` and `rms`, and woman 2 is exactly at the limit. One training, one seed. All network voices use the rhythm of `bdl`, and their S sounds are 9 to 12 dB weaker above 7.8 kHz than those of the old voices. Text set E is used now. Listen: `geckopeach/research/natural-20261222/r3chk/clips/y574-man2-man3-livewoman-woman2.mp3` (three texts, each: y574, man 2, man 3, live woman, woman 2).
- **A better training goal** (branch `wip/geckopeach-signal`, `signal/README.md`; NOT live, check follows) [M]: the first layer of an open speech model (HuBERT base) as a part of the loss, 3,000 steps from `k8`. V + M from text, two seeds: 27 against 36 of the same training without it (-9.3 +- 0.7); in the page's code 28.7 against 36.8 of the live voice (-8.1 +- 0.7, 65 of 70 lower). Faults that stay: 4 dB too much breath at 2.5 to 4 kHz, and a voice that is as smooth as before (two vowels of one kind differ too little, most under 1.2 kHz).
- **The stop repair is no accident of the seed** (branch `wip/geckopeach-seeds`, `seeds/README.md`; check follows) [M, V + M, four pairs]: -7.0 +- 1.0; without the runs that had an accident in training -3.8 +- 0.8; better in each pair.
- **Independent check of the new goal and of the stop repair, 08:19 UTC** (`sigchk/README.md`) [M, 20 fresh texts S, used one time, four renders]: the new goal gives -9.5 +- 1.2 against its control (two seeds, 20 of 20 lower) and -8.0 +- 1.3 against the live man 2, also at other speeds and pitches; words not worse. **But the gain does not stay behind a phone loudspeaker (-2.6 +- 1.6), in a small room (-0.3 +- 1.4) or with both (+7.7 +- 1.4).** One of the four parts of `ear` (UTMOS22) turns round; the other three and DNSMOS P.808 stay better. By the rule written before, the network `h1` does NOT go live. No person has listened: https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/sigchk/y574-live-h1.mp3 (each sentence: older voice, live man 2, new goal). **The stop repair passes all of it** (-4.5 +- 1.2 with four seeds; -5.9, -2.6, -2.8 behind the devices); it is live in man 2.
- **Next training, from 08:30 UTC:** the same goal, but in each step our sound and the recording go through the same random loudspeaker, room and phase before HuBERT hears them; the breath is held to the man (branch `wip/geckopeach-device`).
- **The judge `ear` against people, 24 December, 10:55 UTC** (`geckopeach/research/natural-20261222/judge/README.md`, `CHECK.md`) [M]: rated speech of about 200 other synthetic systems. `ear` stays; no other weights were better. It orders older kinds of systems as listeners do (rank 0.98 in the closed English year 2012; 0.81 +- 0.08 in six fresh groups of the check). It is not reliable for modern neural voices (0.24 and -0.22).
  - **Size: 10 points between two versions of one voice are only about 0.11 to 0.16 MOS** (one year of ratings, 18 makers). So 20 points or more: safe; 10 to 20: probable; under 10: a hint, a person decides. The step of 14 points from man 2 to the next man is about 0.2 MOS [I].
  - It is nearly deaf to voices that are too even from phone to phone, does not hear speech melody, and gives no safety about the correct breath.
  - Use `judge/judge.py`; look also at `noUT`, the mean without UTMOS22, because UTMOS22 is 65 to 75 % of the variance.
- **Running since 03:05 UTC:** a loss that holds the breath of the man, less smooth vowels, the new goal for the four speakers, voices with a clear distance to each speaker, own rhythm for the women (branches `wip/geckopeach-g4-*`).
- **Not reached:** the strict gate (fault7 +0.88, limit 0.86) and the first condition, the owner's ear. T20 is used many times now; the final proof needs the sentences after bdl-b0148.
- **Corrected:** a direct copy of a recording (84) is NOT the best that the engine can do. Fitting one half of the control to the recording made the sound worse (56 to 73 and 79) while the loss fell. So a lower loss is not always a better sound.
- **Open:** four outputs (`asp`, `hf`, `fr`, `place`) never move in `n400`, `x400` and `y574`; yes/no questions; one man only; the trial voice sounds like `bdl`, and the owner has not decided on the speaker rule (section 13).

**2026-12-24, 12:15 UTC.**
- **People decide now.** Blind listening test, 14 pairs, one tap for each answer: https://danbri.github.io/glitchcan-minigam/geckopeach/listen/ . Record, key and rule: `geckopeach/listen/README.md` (do not read it before the test). Count the codes with `node geckopeach/listen/count.mjs`. One person gives a direction; a decision for people in general needs 7 or more who agree.
- **Why the new training goal is weak behind a loudspeaker** [M]: the gain of the HuBERT goal is all under 2.5 kHz and stays behind each device; all of the damage is over 2.5 kHz (exchange of bands, rule written before). In a man the breath at 2.5 to 7.5 kHz is strongest when the vocal folds close; in our engine it follows the air flow and is strongest when they are open. Repair training runs (branch `wip/geckopeach-device`, `device/README.md` sections 5 to 7). Random devices in the training did not help.
- **Four speakers with the new goal** [M]: `ear` on T20, man 3 33 to 20, woman 2 34 to 19 (branch `wip/geckopeach-g4-four`). Not live: the independent check runs.

**2026-12-24, 14:15 UTC: only man 3 continues, and the owner sets his sound himself.**
- The owner about the new homepage, about 14:00 UTC: "Only man3 is viable. Everything else is v robotic. Singing fails to make many sounds"; then "Best man3: rate 70% pitch 15% - set as defaults" and "Yes consolidate on man3. We can look into adding more physical realism, and perhaps elements of webaudio for polish?".
- Live since 14:09: man 3 starts at rate 1.3 and pitch 0.8 (the sliders had no numbers; read as positions), and the song has all its notes.
- **Lesson:** two sliders in his hand gave a better setting in a minute, and no judge had pointed to it. So the next step is a page with more sliders for man 3 (breath, folds, effort, melody, chest and nose, room, microphone), all off by default, and a code that he sends back. No training.
- Stopped: the release of the new man 2 and woman 2, the women's own rhythm, the breath repair by training (`m0`, not accepted: `geckopeach/research/natural-20261222/device/README.md`).
- Not tested: why faster and lower is better for him. Possible reasons, not measured: less time for flat vowels to be heard, and a pitch that is farther from the high buzz of the old voices.

**2026-12-24, 13:05 UTC: the first person has done the listening test, and he hears no difference.**
- The owner, phone loudspeaker, all 14 pairs: "no difference" 12 of 12 (man 2 of today against `u0`; `u0` against more variation; man 3 of today against the new man 3), and no false difference in the 2 pairs with the same file (`geckopeach/listen/results.txt`). His words: "They are indistinguishable. The intonation/rhythm is good but not so natural yet."
- So 13 to 14 points of `ear` were not audible for him on a phone loudspeaker. One person, no headphones: a direction, not a proof. It agrees with the size that the judge test gave (about 0.2 MOS).
- **What changes** [decision]: a step of less than 20 points of `ear` is no reason for more work on the sound of the voice. The next phase is about rhythm and intonation, because that is the fault that he names. In all pairs of the test the times and the pitch were equal, so the test did not measure this. The next listening test must compare timing and melody.

## 3. Changes of the engine, in the order of the effect that we measured

| # | change | evidence (`ear` x 100) | decision |
|---|---|---|---|
| 1 | Pulse shape that is not only LF | paired -36 +- 5 with 250 steps, but -13 +- 6 with 750 and -8 +- 13 with 2,250 [M] | later. Test again with fits of equal quality |
| 2 | Close the difference between the training copy and the live tract | costs +16 +- 2 (one target per phone) and +24 +- 3 (free tracks), n = 10 [M] | **first.** GOLF has the same problem: training in frames does not carry over to sample-by-sample rendering [L: arXiv 2406.05128] |
| 3 | Free noise bands that follow the pulse | -12 +- 3, n = 10 [M] | later, with 4 to 6 bands |
| 4 | More freedom of the area over 2.5 kHz | -11 +- 4, n = 10 [M] | after milestone 1: two more shape modes |
| 5 | Lung pressure and breath in | UTMOS22 -0.03 +- 0.03; near to 39 readers after a fit [M] | with paragraphs (milestone 3) |
| 6 | Folds that oscillate by themselves | the source measures come nearer, but UTMOS22 -1.01 +- 0.02 [M] | research only |
| - | Sinuses, trachea, moving length | no gain: +4 +- 1 [M]; a listener test found less natural or no preference [L: Birkholz and Drechsel 2021] | stop |
| - | A free smooth filter on the output | -33 +- 6 [M] | refused: it is not physical, and the pulse gives more |

**How the pulse stays physical.** Today each period has one LF shape with one number (Rd). New: LF plus a small set of measured shapes.
- One mean shape for each voice and at most 4 shapes that all voices share: 24 harmonics each, up to about 3 kHz. The numbers are learned from ARCTIC speakers. They are stored in the voice file (about 280 numbers with the rule for the weights).
- In the browser this is one table look-up for each period and a weighted sum. It adds almost nothing to the CPU load [I].
- Limits: no negative air flow, a closed phase, no DC, and these limits are not built yet.
- The weights are not free controls. They follow Rd, level and pitch, as muscles and lung pressure set the shape of a real pulse. The control tests below are the reason.
- Later the table can come from the simulated folds (prototype A), when their pulses fit real speech. Until then we call the shapes "measured", not "simulated".

**Control tests of the pulse** (ten sentences, only 250 steps, so the differences are too large; see row 1; https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/design/source-tests.md):

| source, mouth fitted each time | `ear` x 100 | against the present pulse, paired |
|---|---|---|
| present LF pulse | 82 +- 8 | |
| LF + ONE constant shape for the sentence | 56 +- 6 | -26 +- 4 |
| **LF + shapes whose weights are a fixed function of Rd, level and pitch (no new tracks)** | **46 +- 7** | **-36 +- 5** |
| LF + four shapes with free tracks | 36 +- 7 | -46 +- 4 |

- **More than half of the gain needs no control at all**: one constant shape. The ten shapes are alike (78 % of the energy is common), so one shape for each voice is probable.
- **Most of the rest is source state.** With no new control track the pulse gets 36 of the 46 points. So this can be a rule in the engine: the pulse level, its Rd and the pitch select the shape. Free tracks add only 10 +- 2, and that part can be work of the mouth. **Decision: use the rule, not the free tracks.**
  Not tested: ONE set of constants for all sentences of a voice (here each sentence had its own 276 constants).
- **It is not a quick repair.** We put the mean shape into the live man, from text, without new training: 110 +- 5 became 130 +- 5, worse (+20 +- 2). The pulse and the mouth must be learned together.

## 4. The training signal and the method

**Step 1, now: gradients through the engine.** Loss: log-mel spectra at four resolutions against the recording of the SAME sentence. Never train on tracks that were read out of a fit: this lost everything (56 to 143 or 212) [M].

**Step 2, after milestone 1: a loss that does not reward the average.** A mean spectral error makes flat, average controls. We saw it: with one value for each phone in the source, the envelope parts stay good (29 to 31), but the fault detector goes to 116 [M].
- First, matching of features: the WavLM layers 6 and 9 of our sound against those of the SAME recorded sentence. This is stricter than `near6`, which accepts any near frame and can be cheated.
- Then a small discriminator (real or ours) on periods of the wave and on spectra. It can act only through the controls of the engine, so it cannot add free sound.
- `ear.py` stays the judge and is not the loss. UTMOS22 and the word errors are guards.

**Precedent [L]** (it had much more: 12 and 37 hours of speech, 400,000 steps, a discriminator and a free filter; the 15 MFLOPS are for the vocoder only)**:** a source-filter synthesiser with a jointly trained controller reports MOS 4.36 and "quality comparable to neural vocoders" at 15 MFLOPS (arXiv 2401.10460). Another with 0.4 million values, driven by measured tongue movements, has MOS 3.74 (arXiv 2409.02451).
Both have a FREE filter and not a tube. So the method is proved, but not for our physics. diffTLM (arXiv 2609.36737) proves the gradient through a tube, from speech to speech and not from text.

**The network.**
- In: phones, two or more neighbours on each side, stress, place in the word and phrase, durations, a speaker code.
- Out, mouth: one target and one time for each phone and articulator (this form is as good as free tracks: 0 +- 4 [M]).
- Out, voice: about 10 values at 100 Hz (level, Rd, breath, hiss level, place and colour). The pulse shape follows from level, Rd and pitch. One target for each phone is not enough here (95 against 56 to 60, four sentences [M]).
- Size: 0.1 million values now (2 x 256). That is already enough to learn 48 sentences by heart, so size is not the limit; speech and protection against learning by heart are. I expect 0.3 to 1 million at the end, only with hours of speech [I].
- One reason for the failure on new sentences can be that many mouth shapes give one sound. Then each sentence gets its own private solution. The start from the planner, a cost on fast movement and several speakers all push the network to ONE solution [I].
- The jitter of the pulses is random with a learned size. It is not copied.
- The network sees the next phone and the word end. So it can learn a /t/ without release, a flap, or a late tongue in "cheap ship". Rules for each case are then not necessary [I]. Today we release almost every final /t d/ and two real speakers mostly do not [M].

**Pitch and times (milestone 2).** A second small network predicts them from text. It is necessary: vowel share 46 % (real men 35 to 39), 8.7 phones per second (10.3 to 12.8), pitch fall 1.4 semitones (2.5 to 3.9) [M].
The old test with the timing of a teacher failed because our rule gestures did not fit fast speech. A controller that learned from real times removes that reason [I].

**Reinforcement learning, honestly.** RL is for a result without a gradient. The arm and the tongue in Lucid Goose need it because of contacts and long plans. Our sound has a gradient, and RL would only estimate the same direction with more noise and more CPU time.
RL, or simpler preference learning, can add three things, all at the END and only with a few values:
1. the words that a recogniser writes down (its loss also has a gradient, so try that first);
2. choices that are yes or no: a pause, a release or no release, a weak or full vowel;
3. the owner's choices between A and B. This is the best use. One study needed a few hundred pairs of human choices for each round. It also found that a word-error reward made the speech monotone [L: arXiv 2509.18531].

## 5. Data

| use | corpus | size | licence | note |
|---|---|---|---|---|
| milestone 1 | CMU ARCTIC `bdl` | 1,131 sentences, 0.85 h; usable now about 880 and 0.64 h (estimate from 620) | card of the copy: MIT; CMU: free licence | 16 kHz, recorded to make synthetic voices |
| milestone 2 | the 7 or more ARCTIC speakers, one network with a speaker code | about 6 h or more | the same | men and women; the same sentences |
| pitch and times | Hi-Fi TTS, reader 9017 (58.0 h) and 6097 (33.5 h); LJ Speech (about 24 h, woman) | 24 to 58 h | CC BY 4.0; public domain | use only times and pitch relative to the reader |
| breath | LibriSpeech dev-clean | 212 breaths already measured | CC BY 4.0 | done |

- **Whose voice is it?** A network that learns from one man sounds like him. The ARCTIC speakers recorded for speech synthesis. The LibriVox readers did not, so we do not copy their sound. The published voice gets its own tract length, pitch and a speaker code between the speakers. **The owner must agree with this rule.**
- ARCTIC ends at 8 kHz. Over 8 kHz the engine keeps its own values, inside the limits of real speakers.

## 6. Compute

| where | what it can do | cost | who must act |
|---|---|---|---|
| **These 4 cores** | 20 to 31 s of speech for each second with two processes [M]. Milestone 1: one night for each pair of runs. 6 hours of speech x 100 passes: about 1 day with the spectral loss; about 3 to 4 days if WavLM is in every step (about 0.5 CPU s for each second of sound [M]) | 0 | nobody |
| **20 GitHub runners** | 4 cores, 16 GB, 14 GB disk, 6 hours for each job; 20 jobs at once on the Free plan; free for public repositories [source: GitHub docs, `limits.md` and `supported-github-runners.md`]. Together 480 core hours in 6 hours. Good for many separate jobs: copy fits, seeds, tests. Not good for ONE training, because the runners cannot share gradients quickly | 0 | the owner adds the workflow file and accepts the risk: the terms allow work for the software project of the repository, and say that excessive use can limit the account |
| **Rented RTX 4090** | estimate 1,000 to 6,000 s of speech for each second for the engine alone, and 100 to 300 with WavLM and a discriminator. One full training (6 h x 100 passes): 2 to 6 h. With ten tries: 20 to 60 h | 0.34 to 0.69 US dollars for an hour (RunPod, web search of 2026-12-23; one page says 0.89; check before use). So 7 to 41; ask for a limit of 50 | the owner pays and opens the account. The corpora are public, so no private data goes out |

- For scale: Kokoro used 1,000 hours of an A100 and about 1,000 dollars for a few hundred hours of audio [L: its model card]. We need much less, because the engine already knows how a mouth makes sound. This is an advantage only if the engine is correct.
- **Do not buy anything before milestone 1 says GO.**
- Our C kernel does not run on a GPU. `model_xla.py` does the same work in pure JAX and is the start for that; its GPU speed is not measured.

## 7. In the browser

- **Size:** 0.1 to 1 million values = 0.1 to 1 MB with 8 bits. Kokoro has 82 million. The dictionary stays larger than the network.
- **Speed:** the tract runs 9 to 10.7 times faster than real time on one core in Node [M]. The network must run about 12 times (mouth) and 100 times (voice) in a second. With 1 million values this is about 0.1 thousand million multiplications per second: a few percent of a core with WebAssembly [I].
- **Place:** the network runs in a worker, one phrase ahead, and writes a score. The audio worklet reads the score as now. The first sound can start in well under 0.1 s [I].
- **WebGPU:** not necessary to speak. A tract is a loop from sample to sample, and a GPU does not help one voice.
- Not measured: Safari, a phone, a worklet with the network. This is part of milestone 2.

## 8. What stays physical and what does not

| physical | not physical |
|---|---|
| the tube from folds to lips, nose, side branch, yielding walls, radiation | the network that decides where the articulators go (a brain, not a body) |
| the places where noise starts, and the flow that makes it | the measured pulse shapes, until folds can make them |
| speed limits of tongue, lips, jaw and velum | one fixed equaliser of 6 terms (the microphone) |
| lung pressure, pitch and level of the pulse | the values of phone times and pitch, learned from readers |

No free filter in time and no neural vocoder after the tube. If only such a filter gives a natural sound, we say so, and the project has a different name.
**Caution:** the fitted tongue moves 2 to 3 times faster than in our planner, and many shapes give one sound [M]. The sound can be right with a wrong mouth. Do not show it as anatomy before milestone 3.

## 9. Lucid Goose

- **It has no better sound model for us.** It has no acoustics of sinuses, chest or neck, no vibrating folds and no heartbeat. More anatomy did not improve the copy.
- **After milestone 1:** the face reads jaw, lips and breath from the voice, 100 times in a second, through one body record. A first test in Node worked. The page must correct the audio delay.
- **With milestone 3:** effort, arousal and tiredness set lung pressure, tension and breath, for the voice and the face together. This needs emotional speech with a free licence. We have not searched for it.
- **Later:** the soft tongue (tonguegym) can supply a limit for possible movements in the training. Today it knows only /b d g/ between vowels, so the voice does not wait for it.
- The heartbeat is only for the eye.

## 10. Milestones

| # | result that the owner hears | go | time |
|---|---|---|---|
| 0 | the mixed file with controls | the best copy is not a dalek for the owner | today |
| 1 | new sentences; pitch and times from a recording | section 2, "The gate" | 4 to 6 days |
| 2 | **any text**, in the page, man and woman: own pitch and times | 70 or less from text; words not worse than the live voices | 2 to 3 weeks after 1 |
| 3 | paragraphs with breath, and the loss of section 4 step 2; first GPU | 50 or less, and the owner prefers it to the live voice in 9 of 10 pairs | about 1 month after 2 |

The times are estimates for sessions like this one, not promises.

## 11. How natural can it get? What makes us stop?

| system | `ear` x 100 | |
|---|---|---|
| real recordings | -7 to 7 | [M] |
| Kokoro, four voices | -19 to 4 | [M] |
| recording through WORLD | 36 +- 6 | [M] |
| our tube with the new pulse, **copy** of a recording: free weights / weights by rule | 36 +- 7 / 46 +- 7 (250 steps) | [M] |
| our tube today, copy | 56 +- 8 | [M] |
| **our tube, from text, if milestones 1 to 3 succeed** | **50 to 85** | [I], wide |
| our live voices | 96 and 103 | [M] |
| eSpeak NG | 172 and 200 | [M] |

- **I do not expect that it becomes as natural as Kokoro.** I expect a voice that is clearly a person type of sound and clearly synthetic, like a good vocoder voice. A copy is the upper limit of what a controller can reach with the same engine and the same loss.
- **Against other physical models:** the authors of VocalTractLab found it equal to non-commercial systems and clearly worse than commercial ones (Krug, Stone and Birkholz 2021 [L], read only in a search summary). We made no test against it. A learned controller through a tube from text would be new, as far as our short search shows.
- **What we have that Kokoro does not:** a very small size, singing, full control of body and mouth, and a face that moves with the cause of the sound.

**Stop signs:**
1. The owner hears a dalek in version 3 of the first file: stop the training plan before it starts, repair the measure and the physics.
2. Step A of milestone 1 shows no gain from more speech, or milestone 1 is 95 or more after one repair.
3. Milestone 2 from text is not under 85, or the owner does not prefer it to the live voice.
4. The gain comes only from parts that are not physical.
If 2 or 3 occurs, the honest product is Kokoro for speech, and Geckopeach for singing, effects and teaching.

## 12. What stops now

- Searches with knobs against recognisers and UTMOS22, and the second round of the man (`wip/geckopeach-round2`, `wip/geckopeach-targets`).
- Single rules for single phones, if the learned controller can take the case. Exception: a real fault in the live page (clipping).
- More anatomy in the sound loop. More tests of tables of targets, copied tracks, or equalisers.
- UTMOS22 as a target. It is a guard only.

## 13. Decisions for the owner

1. Listen to the 27 s file with six versions in mixed order. Which numbers are a dalek? https://danbri.github.io/glitchcan-minigam/geckopeach/research/natural-20261222/attack/clips/which-is-a-dalek.mp3
2. Is the rule for the speakers correct: sound only from ARCTIC speakers, and a published voice that is none of them?
3. Not now: a limit of 50 dollars for a GPU, and a workflow file for GitHub runners. Both only after milestone 1 says GO.

## 14. Sources and limits

- Reports, in https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/natural-20261222 : `ear`, `ladder`, `diff`, `anatomy`, `design`. Records: `docs/geckopeach-ear-20261222.md`, `docs/geckopeach-diff-20261222.md`.
- I calculated again from the files: all `ear` values of the copy tests, the paired differences and the ranked list. They agree with the reports. For the ladder and the anatomy I calculated the UTMOS22 means and the errors of the breath test, and compared the main ladder values with the data file. I did not calculate the word errors of the copy tests again.
- All copy tests have one man, ten sentences, 16 kHz, recorded pitch and times. The ear measure was selected after its authors saw results; it does not check words.
- `ear` values under about 40 can be a difference of the recording and not of the voice (LibriSpeech has 40). So the scale is weak near the goal.
- Papers were read as abstracts, but for diffTLM (read by the diff study).

**2026-12-24, 17:00 UTC: one voice, one readable engine, and a sound lab.**
- The homepage has man 3 only and runs an engine of two files; the other voices and the experiments are the worklog, https://danbri.github.io/glitchcan-minigam/geckopeach/details.html . Two independent checks (accessibility, engine) said "safe to publish" after repairs.
- Man 3 is the new training `h1t` (mix M5) now. The score is 16 points better at the start values; no claim about the sound.
- The sound lab, https://danbri.github.io/glitchcan-minigam/geckopeach/lab.html , has 16 sliders. **Next step: the owner's settings code.** It goes into `src/`, then into the compact engine as constants, then `compact-check`, clips and npm package.
- Best open idea for the melody: another reading of the same text (the seed) changes the pitch more (1.1 semitones) than the Melody slider at its top (0.8).

**2026-12-24, 19:00 UTC: where does the robot enter?**
- Live: a listening test in steps, https://danbri.github.io/glitchcan-minigam/geckopeach/ladder.html . Four sentences, five forms from our text voice to the real recording, about 2 minutes. What each result means for the next work was written before anybody listened: `geckopeach/research/natural-20261222/ladder2/README.md`. Read it only after the test.
- Live: "Another reading" in the sound lab. The npm package starts man 3 at rate 1.3 and pitch 0.8 (not published).
- The meaning of the words (a language model as an additional input) lowers the error of the pitch by 2.7 % and of the lengths by 1.7 %. The limit written before was 3 %: not taken.
- Found with the same work: each statement ended 1.4 semitones too deep, and the main word was that of a real man in 40 to 46 % of the sentences (two men with each other: 52 %). The repair is on branch `wip/geckospeach-meaning`; it goes live only after a check and the owner's ear.
- To examine: the fitted sound has `ear` 44 in the training copy of the engine and 55 in the page's code (4 sentences).
